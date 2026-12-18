/*\
title: $:/poc2go/library/websocket/server.js
type: application/javascript
module-type: library
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT
\*/
"use strict";

// Server-side default encryption key
//  must match same in client-side WebSocketClient plugin:
//  $:/poc2go/macro/websocket/client.js!!!
const DEFAULT_WS_KEY = '_default_key_';
// All tiddlers from WebSocket server are tagged
const DEFAULT_WS_TAG = require('node:os').hostname();
// WebSocket heartbeat 30 seconds
const HEARTBEAT_INTERVAL = 30000;

const fs = require('node:fs');
const path = require('node:path');

// Shortcuts
const { log } = console;
const hue = (txt, code=214) => `\x1b[38;5;${code}m${txt}\x1b[0m`;

// Functions that perform actions on client wiki are
//  executed with the client's socket and encrytion instances
// Thus TW5-REPL apps loaded into REPL as 'receivers' do not have
//  to keep track of WebSocket encryption or routing
// These functions are passed to the REPL App 'message()' function
function replies(ws, encrypt) {
  return { 
    // Insure client wiki has time for story river to settle down before sending navigate
    navToTitle:  (title)   => { setTimeout(() => ws.send(encrypt({navToTitle: title})), 250); },
    openStory :  (title)   => { ws.send(encrypt({openStory:    title})); },
    closeStory:  (title)   => { ws.send(encrypt({closeStory:   title})); },
    deleteTitles:(titles)  => { ws.send(encrypt({deleteTitles: titles})); },
    writeToWiki: (tiddler) => { ws.send(encrypt({writeToWiki:  tiddler})); },
    addToWiki:   (tiddler) => { ws.send(encrypt({addToWiki:    tiddler})); },
    getFromWiki: (tiddler) => { ws.send(encrypt({getFromWiki:  tiddler})); },
    getWebSocket:() => { return ws; },
  };
};

// Placeholder when WebSocket server ($tw.repl.wss) has not started or broken
const wssPlaceholder = {
  send: (data) => { log(hue('WebSocket Server: Not available',9)) }
};

// WebSocket server handler
function wssServer($rt, nodeServer) {
  // --------------------------------------
  // Locate the WebSocket (ws) library
  
  // Is './node_modules/ws' found in this dirPath?
  const isWsLib = (dirPath) => fs.existsSync(dirPath) && fs.statSync(dirPath).isDirectory()
    && fs.existsSync(path.resolve(dirPath, './node_modules/ws'));

  // From wikiTiddlersPath
  //  recursive check parent folders for first 'node_modules' that has 'ws' installed 
  var dependencies;
  var folder = $tw.boot.wikiTiddlersPath.split('/');
  while (folder.length) {
    folder.pop();
    if (isWsLib(folder.join('/'))) {
      folder.push('node_modules');
      dependencies = folder.join('/');
      break;
    }
  }

  // Get 'ws' module - if not found exit displaying the npm command to install it
  var WebSocket;
  try {
    WebSocket = require(path.resolve(dependencies, 'ws'));
  } catch (err) {
    log(hue(`WebSocket library not found. Please install:`,125));
    log(`npm install ws --prefix '${$tw.repl.path}'`);
    process.exit(-1);
  }

  // --------------------------------------
  // Encryption

  // Set encryption key to default unless provided on command line
  // 'wskey' custom param https://tiddlywiki.com/static/NamedCommandParameters.html
  if (!$rt.context.$webserver.get('wskey')) {
    $rt.context.$webserver.variables['wskey'] = DEFAULT_WS_KEY;
  }

  // Set server tag to default unless provided on command line
  if (!$rt.context.$webserver.get('wshost')) {
    $rt.context.$webserver.variables['wshost'] = DEFAULT_WS_TAG;
  }

  // Encrypt JS object using 'wskey' parameter value
  const encrypt = (reply) => {
    reply = appendWsTag(reply);
    return $tw.crypto.encrypt(JSON.stringify(reply), $rt.context.$webserver.get('wskey'));
  }
  
  // --------------------------------------
  // WebSocket Server (wss)

  // Create a WebSocket riding on TW WebServer's base HTTP connection (nodeserver)
  const wss = new WebSocket.Server({ server: nodeServer });
  // Reference socket server via REPL - to broadcast use - $tw.repl.wss.send('message')
  $tw.repl.wss = wss;

  // Display what is happening
  // For pretty output (async stuff going on)
  //  - displaying this info here - upon WebSocket startup
  log(hue(`WebSocket  serving on   ws://${nodeServer.address().address}:${nodeServer.address().port}`,13));
  log(hue(`Assign REPL access to servers:`,104));
  log(hue(' $rt (REPLServer), $nodeserver (WebSocket server), $webserver (TW WebServer)',104));

  // Connected from browser - any type of wiki works - file://, content://, http(s)://, etc 
  wss.on('connection', (ws) => {
    //log(hue('Client wiki socket connected',13)); $rt.prompt();
    ws.isAlive = true;

    // Send a welcome message to the client (browser)
    ws.send('Welcome from server');

    var request = { wsStatus: 'connection'};
    receiverList.forEach(receiver => {
      if (receiver.connection) { receiver.connection({ ...request, ws, ...replies(ws, encrypt) }) };
    });

    // Handler calls all message receivers message() function
    ws.on('message', (message) => {
      try {
        var decrypted = $tw.crypto.decrypt(message.toString(),
          $rt.context.$webserver.get('wskey'));
        // if decryption error: response triggers client to ask for correct key
        if (!decrypted) {
          ws.send('Welcome: wskey does not match');
          return;
        }
        var request = JSON.parse(decrypted);

        request.wsStatus = 'message';
        request.wsMessage = require('node:crypto').randomBytes(8).toString('hex');
        if (!request.sender) { request.sender = {}; }

        var clientRequest = { ...request, ...replies(ws, encrypt) };
        receiverList.forEach(receiver => {
          if (receiver.message) { receiver.message(clientRequest) };
        })
      } catch (err) {
        log(hue(`ws.on message() error: ${err}`,9));
        log(hue(err.stack,9));$rt.prompt();
      }
      // log(hue(`Client wiki socket received: ${message}`,13)); $rt.prompt();
    });

    // Listen for pong responses
    ws.on('pong', () => { ws.isAlive = true; });

    // Close event handler
    ws.on('close', () => {
      var request = { ws, wsStatus: 'disconnected' };
      receiverList.forEach(receiver => {
        if (receiver.close) { receiver.close({ ...request, ws }) };
      });
      //log(hue('Client wiki socket disconnected',13)); $rt.prompt();
    });
  });
  
  // Heartbeat ping all connections
  const heartbeatInterval = setInterval(function() {
    wss.clients.forEach(ws => {
        if (ws.isAlive === false) { // Connection did not respond to last ping
            log('Terminating dead connection');
            return ws.terminate();
        }
        ws.isAlive = false; // Mark as potentially dead until pong received
        ws.ping();          // Send ping frame
    });
  }, HEARTBEAT_INTERVAL);

  // --------------------------------------
  // Tag all WebSocket tiddlers with wshost
  function appendWsTag(reply) {
    const wshost = $rt.context.$webserver.get('wshost'); 
    if (reply.writeToWiki) {
      if (!Array.isArray(reply.writeToWiki)) { reply.writeToWiki = [reply.writeToWiki]; }
      for (var t=0; t<reply.writeToWiki.length; t++) {
        reply.writeToWiki[t].wshost = wshost;
      }
    }

    if (reply.addToWiki) {
      if (!Array.isArray(reply.addToWiki)) { reply.addToWiki = [reply.addToWiki]; }
      for (var t=0; t<reply.addToWiki.length; t++) {
        reply.addToWiki[t].wshost = wshost;
      }
    }

    if (reply.navToTitle && typeof reply.navToTitle === 'object' ) {
      reply.navToTitle = reply.navToTitle.title;
    }

    return reply;
  }

  // --------------------------------------
  // WebSocket Message Receivers
  //  REPL Apps '$tw.repl.wss.addReceiver(this);'
  // app.message(request) called with stuff - including WebSocket message

  // List of WebSocket message receivers
  const receiverList = [];
  // Register/unRegister receiver
  wss.addReceiver = function(receiver) {
    receiverList.push(receiver);
  }

  wss.removeReceiver = function(receiver) {
    var r = receiverList.indexOf(receiver);
    while(r !== -1) {
      receiverList.splice(t,1);
      t = receiverList.indexOf(receiver);
    }
  }

  // Rarely used!! - Send to ALL connected clients
  // See './repl/utils/room.js' for a REPL app
  //  to broadcast to a room of clients using the app
  wss.send = function(data = { topic: 'sync' }) {
    wss.clients.forEach(function each(client) {
      if (client.readyState === wss.options.WebSocket.OPEN) {
        client.send(data);
      }
    });
  }
}

exports.wssServer = wssServer;
exports.wssPlaceholder = wssPlaceholder;
