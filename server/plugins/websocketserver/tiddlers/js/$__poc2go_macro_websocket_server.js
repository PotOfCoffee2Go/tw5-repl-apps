/*\
title: $:/poc2go/macro/websocket/server.js
type: application/javascript
module-type: macro
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

WebSocket for browser/server timely bi-directional communications

Start a macro for client-side TiddlyWiki WebSocket endpoint
Start a REPL  for server-side WebSocket endpoint

\*/
"use strict";

// Server-side REPL communicates with client side TiddlyWiki
//  Loaded if running 'TiddlyWiki on Node.js'
if ($tw.node) {
	// WebSocket Server
	const { wssServer, wssPlaceholder } = require('$:/poc2go/library/websocket/server.js');

	// Candy & Helpers loaded into REPL context
	const { log } = console;
	const hue = (txt, code=214) => `\x1b[38;5;${code}m${txt}\x1b[0m`;

	// The TiddlyWikiFolder (ie: directory containing the 'tiddlywiki.info' file)
	const replPrompt = `${$tw.boot.wikiTiddlersPath.split('/').splice(-2, 2)[0]}> `; 
	const promptColour = 6;

	function displayVersions($rt) {
	var wsVersion = ''
		try {
			var folder = $tw.boot.wikiTiddlersPath.split('/');
				folder.pop();folder.pop(); folder = folder.join('/');
			const pluginInfo = JSON.parse(require('node:fs')
				.readFileSync(folder + '/server/plugins/websocketserver/plugin.info', 'utf-8'));
			wsVersion = 'WebSocketServer plugin: ' + hue(`v${pluginInfo.version}`);
		} catch (e){ }
		log(new Date().toLocaleString());
		log('Node.js:', (hue(`${process.version}`)+','),
			'TiddlyWiki:', (hue(`v${$tw.version}`)+','),
			wsVersion);
	}

	function repl() {
		const $rt = require('node:repl').start({ 
			prompt: '', useColors: true, ignoreUndefined: true
		});
		$rt.on('reset', () => replContext($rt, $tw));

		// Inital context
		replContext($rt, $tw);
		$rt.setPrompt(hue(replPrompt, promptColour));

		// The REPL context
		function replContext($rt, $tw) {
			// Add REPL references to tiddlyWiki
			var wss = wssPlaceholder;
			var folder = $tw.boot.wikiTiddlersPath.split('/'); folder.pop(); folder.pop();
			$tw.repl = { rt:$rt, wss, path: folder.join('/') };
			// Add references to REPL context
			var $rtc = $rt.context;
			$rtc.$rt = $rt; $rtc.$tw = $tw;
			$rtc.log = log; $rtc.hue = hue;
		}

		// Uses TW WebServer 'th-server-command-post-start' hook
		// Hook is invoked when TW WebServer is listening
		// Adds TW server and nodeServer to REPL context
		$tw.hooks.addHook('th-server-command-post-start', 
			function (server, nodeServer, servername) {
				$rt.context.$webserver = server; 
				$rt.context.$nodeserver = nodeServer;
				$tw.syncer.logger.enable = false; // stop TW dispatch msgs to console
				// Wait for WebServer to finish output to console
				//  start the WebSocket server handler
				//  load REPL application modules
				displayVersions($rt);
				// Hack to prevent TW WebServer from displaying it's startup
				const prevLog = $tw.utils.log; $tw.utils.log = () => { };
				setTimeout(() => {
					$tw.utils.log = prevLog;
					var address = nodeServer.address();
					var url = "http://" + (address.family === "IPv6" ? "[" + address.address + "]" : address.address) + ":" + address.port;
					$tw.utils.log("TiddlyWiki serving on " + url,"brown/orange");
					wssServer($rt, nodeServer);
					require($tw.repl.path + '/repl/startup.js').startApps($rt, $tw);
				}, 200);
		});
	}
	// start REPL
	repl();
}
