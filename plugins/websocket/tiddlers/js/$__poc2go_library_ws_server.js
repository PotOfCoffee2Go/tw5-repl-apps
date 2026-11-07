/*\
title: $:/poc2go/library/ws/server.js
type: application/javascript
module-type: library
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT
\*/

"use strict";
const DEFAULT_WS_KEY = '_default_key_'

// Candy & Helpers loaded into REPL context
const { log, dir }     = console;
const { argv, stdout } = process;
const wrt = (txt) => stdout.write(txt);
const hue = (txt, code=214) => `\x1b[38;5;${code}m${txt}\x1b[0m`;

// Functions that perform actions on client wiki are
//  preloaded with the client's socket
// Modules loaded into REPL as 'receivers' do not have
//  to track WebSocket connections
function replies(ws, encrypt) {
  return {
    openStory : (title)   => { ws.send(encrypt({openStory:   title})); },
    closeStory: (title)   => { ws.send(encrypt({closeStory:  title})); },
    navToTitle: (title)   => { ws.send(encrypt({navToTitle:  title})); },
    deleteTitle:(title)   => { ws.send(encrypt({deleteTitle: title})); },
    writeToWiki:(tiddler) => { ws.send(encrypt({writeToWiki: tiddler})); },
  };
};

// Placeholder when WebSocket server ($tw.repl.wss) has not started or broken
const wssPlaceholder = {
  send: (data) => { log(hue('WebSocket Server: Not available',9)) }
};

// WebSocket server handler
const path = require('node:path');

function wssServer($rt, nodeServer) {
  if (!$rt.context.$webserver.get('wskey')) {
    $rt.context.$webserver.variables['wskey'] = DEFAULT_WS_KEY;
  }

  // Look for 'ws' library in 'TiddlyWiki on Node.js' TiddlyWikiFolder node_modules directory
  var dependencies = path.resolve($tw.boot.wikiTiddlersPath, '../node_modules');
  var WebSocket = null;
  try {
    WebSocket = require(path.resolve(dependencies, 'ws'));
  } catch (err) {
    log(hue(`WebSocket library not found. Please install:`,125));
    log(`npm install ws --prefix '${$tw.repl.folder}'`);
    log(hue(`Continuing without WebSocket features`,125));
    return;
  }

  const encrypt = (reply) => $tw.crypto.encrypt(JSON.stringify(reply),
    $rt.context.$webserver.get('wskey'));
  // Create a WebSocket onto TW WebServer server
  const wss = new WebSocket.Server({ server: nodeServer });
  // Reference socket server via REPL - $tw.repl.wss.send('message')
  $tw.repl.wss = wss;
  log(hue(`WebSocket on ws://${nodeServer.address().address}:${nodeServer.address().port}`,13));
  $rt.prompt();

  // Connection from browser
  wss.on('connection', (ws) => {
    //log(hue('Client wiki socket connected',13));$rt.prompt();

    // Send a welcome message to the client (browser)
    ws.send('Welcome from server');$rt.prompt();

    // Handler calls all message receivers run() function
    ws.on('message', (message) => {
      try {
        var decrypted = $tw.crypto.decrypt(message.toString(),
          $rt.context.$webserver.get('wskey'));
        if (!decrypted) {
          ws.send('Welcome: wskey does not match'); $rt.prompt();
          return;
        }
        var request = JSON.parse(decrypted);
        receiverList.forEach(receiver => {
          receiver.run({ ...request, ...replies(ws, encrypt) });
        });
      } catch (err) {
        log(hue(`Processing ws msg error: ${err}`));$rt.prompt();
      }
      // log(hue(`Client wiki socket received: ${message}`,13));$rt.prompt();
    });

    // Close event handler
    ws.on('close', () => {
      //log(hue('Client wiki socket disconnected',13));$rt.prompt();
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
