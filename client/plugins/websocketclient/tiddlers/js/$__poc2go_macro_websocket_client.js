/*\
title: $:/poc2go/macro/websocket/client.js
type: application/javascript
module-type: macro
author: poc2go @ https://talk.tiddlywiki.org/
creator: poc2go
license: MIT

WebSocket macro for TiddlyWiki single-file wikis to communicate with a server

\*/
"use strict";

// Name of route
const route = 'websocket';

// Client-side default encryption key
//  must match same in server-side WebSocketServer plugin:
//  $:/poc2go/library/websocket/server.js!!!
const DEFAULT_WS_KEY = '_default_key_'

// Remains same until web page (tab) is reloaded
const wsPage = [...Array(16)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');

// Client side TiddlyWiki communicates with server-side REPL
if ($tw.browser) {
	// WikiText Macro <<websocket topic options>> calls this JavaScript code
	$tw.wiki.addTiddler({
		title: `$:/temp/poc2go/default/server/macro`,
		tags: '$:/tags/Macro',
		text: `\\define ${route}(topic:"" options:"") ` +
			`<$macrocall $name=${route}-io ` +
			`topic='$topic$' options='$options$' sender="$(currentTiddler)$" />`
	});

	// Client WebSocket JavaScript Macro 
	(function() {
		/*jslint node: true, browser: true */
		/*global $tw: false */
		"use strict";
		const { wsConnection } = require('$:/poc2go/library/websocket/client.js');

		// Default encryption
		if (!localStorage.getItem('wskey')) {
			localStorage.setItem('wskey', DEFAULT_WS_KEY);
		}

		exports.name = `${route}-io`; 
		exports.after = ['startup'];
		exports.params = [
			{name: 'topic'},   // topic the server is to process
			{name: 'options'}, // options for this topic - if any
			{name: 'sender'},  // Tiddler title sending request
		];

		// <<websocket topic options>>
		// note: sender is currentTiddler title
		exports.run = (topic, options, sender) => {
			// Check request values
			if (!topic)   { topic = 'default'; }
			if (!options) { options = '(none)'; }
			if (!sender)  { sender = 'GettingStarted' }

			// Got request to set encryption key from tiddler to localStorage
			//  set localStorage then reload web page
			if (topic === 'wskey') {
				const wskey = $tw.wiki.getTiddler('$:/tw5-repl-apps/ws/key').fields['wskey'];
				localStorage.setItem('wskey', wskey);
				window.onbeforeunload = null; location.reload();
				return;
			}

			// Got request to set WebSocket url from tiddler to localStorage
			//  set localStorage then attempt connection to new URL
			if (topic === 'wsurl') {
				if (options === 'clear') {
					localStorage.clear();
					$tw.wiki.setText('$:/tw5-repl-apps/ws/url', 'currentWsUrl', null, '');
					$tw.wiki.setText('$:/tw5-repl-apps/ws/url', 'wsUrl', null, '');
				} else {
					const wsurl = $tw.wiki.getTiddler('$:/tw5-repl-apps/ws/url').fields['wsUrl'];
					localStorage.setItem('wsurl', wsurl);
				}
				window.onbeforeunload = null; location.reload();
				return;
			}

			// Remember the sender - is ultimately used to honor 
			//  ControlPanel->settings->'Navigation from within the story river' setting
			localStorage.setItem('sender', sender);
			// Get fields from sending tiddler
			sender = JSON.parse($tw.wiki.getTiddlerAsJson(sender));
			delete sender.text; // make it a 'skinny' tiddler

			// Send request to REPL over WebSocket
			var encrypted = $tw.crypto.encrypt(
				JSON.stringify({ route, topic, options, sender, wsPage }), localStorage.getItem("wskey")
			);
			$tw.repl.ws.send(encrypted);
		}

		// Wait a bit and attempt the initial client socket connection
		setTimeout(() => { wsConnection(); }, 1000);

	})();

} // if ($tw.browser) {

if ($tw.node) {
	// Candy & Helpers
	const { log, dir } = console;
	const wrt = (txt) => stdout.write(txt);
	const hue = (txt, code=214) => `\x1b[38;5;${code}m${txt}\x1b[0m`;

	function displayVersions() {
		var wsVersion = ''
		try {
			var folder = $tw.boot.wikiTiddlersPath.split('/');
				folder.pop();folder.pop(); folder = folder.join('/');
			const pluginInfo = JSON.parse(require('node:fs')
				.readFileSync(folder + '/client/plugins/websocketclient/plugin.info', 'utf-8'));
			wsVersion = 'WebSocketClient plugin: ' + hue(`v${pluginInfo.version}`);
		} catch (e){ }

		log('Node.js:', (hue(`${process.version}`)+','),
			'TiddlyWiki:', (hue(`v${$tw.version}`)+','),
			wsVersion);
	}

	// -------------------
	// REPL
	function repl($tw) {
		const $rt = require('node:repl').start({
			prompt: '', useColors: true, ignoreUndefined: true
		});
		$rt.on('reset', () => resetContext($rt, $tw));

		// Inital context
		resetContext($rt, $tw);
		$rt.setPrompt(hue('client> ',6));
		return $rt;
	}

	// The REPL context
	function resetContext($rt, $tw) {
		var $rtc = $rt.context;
		$rtc.$rt = $rt; $rtc.$tw = $tw;

		// Syntax candy
		$rtc.log = log; $rtc.dir = dir;
		$rtc.wrt = wrt; $rtc.hue = hue;
	}

	// Uses TW WebServer 'th-server-command-post-start' hook
	// Hook is invoked when TW WebServer is listening
	// Adds TW server and nodeServer to REPL context
	$tw.hooks.addHook('th-server-command-post-start', 
		function (server, nodeServer, servername) {
			displayVersions();
			if (server.get('console') === 'yes') {
				var $rt = repl($tw);
				$rt.context.$webserver = server; 
				$rt.context.$nodeserver = nodeServer;
				$tw.syncer.logger.enable = false; // stop TW dispatch msgs to console
				// wait for TW webserver to display - 'Serving on ...'
				setTimeout(() => { $rt.prompt(); }, 100);
			}
	});

} // if ($tw.node) {
