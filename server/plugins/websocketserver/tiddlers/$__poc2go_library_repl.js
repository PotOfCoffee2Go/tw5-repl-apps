/*\
title: $:/poc2go/library/repl.js
type: application/javascript
module-type: library
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

\*/
"use strict";

// WebSocket Server
const { wssServer, wssPlaceholder } = require('$:/poc2go/library/ws/server.js');

// Candy & Helpers loaded into REPL context
const { log } = console;
const hue = (txt, code=214) => `\x1b[38;5;${code}m${txt}\x1b[0m`;

// The TiddlyWikiFolder (ie: directory containing the 'tiddlywiki.info' file)
const replPrompt = `${$tw.boot.wikiTiddlersPath.split('/').splice(-2, 2)[0]}> `; 
const promptColour = 6;

function displayVersions($rt) {
var wsVersion = ''
	try {
		var twFolder = $tw.boot.wikiTiddlersPath.split('/');
			twFolder.pop();twFolder.pop(); twFolder = twFolder.join('/');
		const pluginInfo = JSON.parse(require('node:fs')
			.readFileSync(twFolder + '/server/plugins/websocketserver/plugin.info', 'utf-8'));
		wsVersion = 'WebSocketServer plugin: ' + hue(`v${pluginInfo.version}`);
	} catch (e){ }

	log('Node.js:', (hue(`${process.version}`)+','),
		'TiddlyWiki:', (hue(`v${$tw.version}`)+','),
		wsVersion);
	
	process.stdout.write(hue('TiddlyWiki ',3));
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
		var twFolder = $tw.boot.wikiTiddlersPath.split('/'); twFolder.pop(); twFolder.pop();
		$tw.repl = { rt:$rt, wss, twFolder: twFolder.join('/') };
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
			setTimeout(() => {
				wssServer($rt, nodeServer);
				$rt.prompt();
				require($tw.repl.twFolder + '/repl/apps/startup.js').startApps($rt, $tw);
			}, 100);
	});
}

exports.repl = repl;
