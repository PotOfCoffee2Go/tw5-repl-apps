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

// Nothing to do on startup - REPL is run when this JS loads
//  (must be running for TW server hook
//     "th-server-command-post-start" to work)
exports.startup = function() { }

if ($tw.node) {
	// The wiki's directory (ie: directory containing the 'tiddlers' folder)
	const replPrompt = `${$tw.boot.wikiTiddlersPath.split('/').splice(-2, 2)[0]}> `; 

	// Candy & Helpers loaded into REPL context
	const { log, dir }     = console;
	const { argv, stdout } = process;
	const wrt = (txt) => stdout.write(txt);
	const hue = (txt, code=214) => `\x1b[38;5;${code}m${txt}\x1b[0m`;

	// -------------------
	// REPL for debugging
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
			// Syntax candy
			$rtc.log = log; $rtc.dir = dir;
			$rtc.wrt = wrt; $rtc.hue = hue;
		}

		// Hook is invoked when TW WebServer is listening
		// Adds TW server and nodeServer to REPL context
		//  and displays initial prompt
		$tw.hooks.addHook("th-server-command-post-start", 
			function (server, nodeServer, servername) {
				$rt.context.$server = server; 
				$rt.context.$nodeServer = nodeServer;
				$tw.syncer.logger.enable = false; // stop dispatch msgs on console
				// wait for server console output then display REPL prompt
				setTimeout(() => { $rt.prompt(); }, 100);
		});
	}

	// Startup REPL
	repl(replPrompt);
}
