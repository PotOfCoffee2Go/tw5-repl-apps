/*\
title: $:/poc2go/library/ws/server.js
type: application/javascript
module-type: library
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT
\*/

"use strict";
const DEFAULT_WS_KEY = '_default_key_'
const fs = require('node:fs');
const path = require('node:path');

// Shortcuts
const { log } = console;
const hue = (txt, code=214) => `\x1b[38;5;${code}m${txt}\x1b[0m`;

// Functions that perform actions on client wiki are
//  executed with the client's socket and encrytion predefined
// Thus modules loaded into REPL as 'receivers' do not have
//  to track WebSocket connections
function replies(ws, encrypt) {
  return {
    ws,
    openStory :  (title)   => { ws.send(encrypt({openStory:    title})); },
    closeStory:  (title)   => { ws.send(encrypt({closeStory:   title})); },
    navToTitle:  (title)   => { ws.send(encrypt({navToTitle:   title})); },
    deleteTitles:(titles)  => { ws.send(encrypt({deleteTitles: titles})); },
    writeToWiki: (tiddler) => { ws.send(encrypt({writeToWiki:  tiddler})); },
    addToWiki:   (tiddler) => { ws.send(encrypt({addToWiki:    tiddler})); },
  };
};

// Placeholder when WebSocket server ($tw.repl.wss) has not started or broken
const wssPlaceholder = {
  send: (data) => { log(hue('WebSocket Server: Not available',9)) }
};

// WebSocket server handler
function wssServer($rt, nodeServer) {
  // Return true if dirPath './node_modules/ws' found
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

  // Get 'ws' module - if not found exit with npm command to install it
  var WebSocket;
  try {
    WebSocket = require(path.resolve(dependencies, 'ws'));
  } catch (err) {
    log(hue(`WebSocket library not found. Please install:`,125));
    log(`npm install ws --prefix '${$tw.repl.folder}'`);
    process.exit(-1);
  }

  // Set encryption key to default unless provided on command line
  // 'wskey' custom param https://tiddlywiki.com/static/NamedCommandParameters.html
  if (!$rt.context.$webserver.get('wskey')) {
    $rt.context.$webserver.variables['wskey'] = DEFAULT_WS_KEY;
  }

  // Encrypt JS object 'reply' using 'wskey' parameter value
  const encrypt = (reply) => $tw.crypto.encrypt(JSON.stringify(reply),
    $rt.context.$webserver.get('wskey'));

  // Create a WebSocket riding on TW WebServer's HTTP connection
  const wss = new WebSocket.Server({ server: nodeServer });
  // Reference socket server via REPL - to broadcast use - $tw.repl.wss.send('message')
  $tw.repl.wss = wss;
  log(hue(`WebSocket on ws://${nodeServer.address().address}:${nodeServer.address().port}`,13));
  $rt.prompt();

  // Connected from browser - any type of wiki works - file://, content://, http(s)://, etc 
  wss.on('connection', (ws) => {
    //log(hue('Client wiki socket connected',13)); $rt.prompt();

    // Send a welcome message to the client (browser)
    ws.send('Welcome from server');

    var request = { topic: 'connection' };
    receiverList.forEach(receiver => {
      if (receiver.connection) { receiver.connection({ ...request, ...replies(ws, encrypt) }) };
    });

    // Handler calls all message receivers run() function
    ws.on('message', (message) => {
      try {
        var decrypted = $tw.crypto.decrypt(message.toString(),
          $rt.context.$webserver.get('wskey'));
        if (!decrypted) {
          ws.send('Welcome: wskey does not match');
          return;
        }
        var request = JSON.parse(decrypted);
        receiverList.forEach(receiver => {
          if (receiver.run) { receiver.run({ ...request, ...replies(ws, encrypt) }) };
        });
      } catch (err) {
        log(hue(`receiver run(...) error: ${err}`)); $rt.prompt();
      }
      // log(hue(`Client wiki socket received: ${message}`,13)); $rt.prompt();
    });

    // Close event handler
    ws.on('close', () => {
      var request = { topic: 'close' };
      receiverList.forEach(receiver => {
        if (receiver.close) { receiver.close({ ...request, ...replies(ws, encrypt) }) };
      });
      //log(hue('Client wiki socket disconnected',13)); $rt.prompt();
    });
  });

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

  // Send to all connected clients
  wss.send = function(data = { topic: 'sync' }) {
    wss.clients.forEach(function each(client) {
      if (client.readyState === wss.options.WebSocket.OPEN) {
        client.send(data);
      }
    });
  }
  $rt.prompt();
}

exports.wssServer = wssServer;
exports.wssPlaceholder = wssPlaceholder;
