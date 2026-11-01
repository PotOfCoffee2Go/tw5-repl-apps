/*\
title: $:/poc2go/startup/repl.js
type: application/javascript
module-type: startup
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

Start a REPL for 'server' edition

\*/
"use strict";

// Export name and synchronous status
exports.name = "load-repl";
exports.synchronous = true;

// WebSocket that signals a change to server-side wiki
//   and have browser wiki request a sync
exports.startup = function() {
	if ($tw.browser && $tw.syncer) {
		var hasConnected = false;
		function wsConnection() {
			// Connect to the WebServer's WebSocket (see 'Server-side' below)
			const ws = new WebSocket($tw.wiki.getTiddlerText('$:/info/url/origin').replace(/^http/, 'ws'));
			// Reason for socket is to have wiki sync
			ws.onmessage = (event) => {
				hasConnected = true;
				$tw.syncer.syncFromServer();
				console.log('ws.data:', event.data);
			};
			// Socket housekeeping
			ws.onopen = () => { console.log('ws.open'); };
			ws.onerror = (error) => { console.log('ws.error:', error); };
			ws.onclose = () => {
				if (hasConnected) { // attempt reconnect
					setTimeout(() => { wsConnection(); }, 10000);
				}
				console.log('ws.closed');
			};
		}
		// After a bit - startup socket connection
		setTimeout(() => { wsConnection(); }, 1000);
	}
}

// -------------------
// Server-side REPL and add WebSocket to TW WebServer
// Complements the WebSocket connection above
// Uses 'th-server-command-post-start' hook to add WebSocket to TW WebServer
if ($tw.node) {
	// The wiki's directory (ie: directory containing the 'tiddlywiki.info' file)
	const replPrompt = `${$tw.boot.wikiTiddlersPath.split('/').splice(-2, 2)[0]}> `; 

	// Candy & Helpers loaded into REPL context
	const { log, dir }     = console;
	const { argv, stdout } = process;
	const wrt = (txt) => stdout.write(txt);
	const hue = (txt, code=214) => `\x1b[38;5;${code}m${txt}\x1b[0m`;

	const path = require('node:path');

	// WebSocket server sends signal when wss.broadcast(data) called
	// Placeholder when wss broken
	const wssPlaceholder = {
		broadcast: () => { log(hue('WebSocket Server: Not available',9)) }
	};

	function wsServer($rt, nodeServer) {
		// Look for 'ws' library in 'TiddlyWiki on Node.js' TiddlyWikiFolder node_modules directory
		var dependencies = path.resolve($tw.boot.wikiTiddlersPath, '../node_modules');
		var WebSocket = null;
		try {
			WebSocket = require(path.resolve(dependencies, 'ws'));
		} catch (err) {
			log(hue(`WebSocket library not found.\nIn wiki's folder (containing the 'tiddlywiki.info' file) ->\n`,125),
				`npm install ws --prefix './'`, hue(`\nContinuing...`,125));
			return;
		}

		// Create a WebSocket onto TW WebServer server 
		const wss = new WebSocket.Server({ server: nodeServer });
		log(hue(`WebSocket on ws://${nodeServer.address().address}:${nodeServer.address().port}`,13));
		$rt.prompt();

		// Connection from browser
		wss.on('connection', (ws) => {
			// Reference socket server via REPL - $wss.broadcast('message')
			$rt.context.$wss = wss;
			//log(hue('Client wiki socket connected',13));$rt.prompt();

			// Send a welcome message to the client (browser)
			ws.send('Welcome from server');$rt.prompt();

			// Message handler
			//  currently unused - browser don't send messages
			ws.on('message', (message) => {
				//log(hue(`Client wiki socket received: ${message}`,13));$rt.prompt();
			});

			// Close event handler
			ws.on('close', () => {
				//log(hue('Client wiki socket disconnected',13));$rt.prompt();
			});
		});

		// Send to all connected clients
		wss.broadcast = function(data) {
			wss.clients.forEach(function each(client) {
				if (client.readyState === wss.options.WebSocket.OPEN) {
					client.send(data);
				}
			});
		}
	}

	// -------------------
	// REPL for interface and debugging
	function repl(replPrompt='', colour=6) {
		const $rt = require('node:repl').start({ 
			prompt: '', useColors: true, ignoreUndefined: true
		});
		$rt.on('reset', () => replContext($rt, $tw));

		// Inital context
		replContext($rt, $tw);
		$rt.setPrompt(hue(replPrompt, colour));

		// The REPL context
		function replContext($rt, $tw) {
			var $rtc = $rt.context;
			$rtc.$rt = $rt; $rtc.$tw = $tw;
			$rtc.$wss = wssPlaceholder;
			// Syntax candy
			$rtc.log = log; $rtc.dir = dir;
			$rtc.wrt = wrt; $rtc.hue = hue;
		}

		// Hook is invoked when TW WebServer is listening
		// Adds TW server and nodeServer to REPL context
		//  start the WebSocket server
		//  and displays initial prompt
		$tw.hooks.addHook('th-server-command-post-start', 
			function (server, nodeServer, servername) {
				$rt.context.$webserver = server; 
				$rt.context.$nodeserver = nodeServer;
				$tw.syncer.logger.enable = false; // stop dispatch msgs on console
				// wait for WebServer to finish output to console
				setTimeout(() => { wsServer($rt, nodeServer); $rt.prompt(); }, 100);
		});
	}

	// Startup REPL and WebSocket server
	repl(replPrompt);

} // if ($tw.node)
