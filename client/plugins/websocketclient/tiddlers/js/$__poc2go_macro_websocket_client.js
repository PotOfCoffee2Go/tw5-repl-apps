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
//  - MUST match same in server-side WebSocketServer plugin $:/poc2go/library/websocket/server.js!!!
const DEFAULT_WS_KEY = '_default_key_'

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
				const wskey = $tw.wiki.getTiddler('$:/poc2go/repl/ws/key').fields['wskey'];
				localStorage.setItem('wskey', wskey);
				window.onbeforeunload = null; location.reload();
				return;
			}

			// Got request to set WebSocket url from tiddler to localStorage
			//  set localStorage then attempt connection to new URL
			if (topic === 'wsurl') {
				const wsurl = $tw.wiki.getTiddler('$:/poc2go/repl/ws/url').fields['wsUrl'];
				localStorage.setItem('wsurl', wsurl);
				setTimeout(() => { wsConnection(); }, 100);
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
				JSON.stringify({ route, topic, options, sender }), localStorage.getItem("wskey")
			);
			$tw.repl.ws.send(encrypted);
		}

		// Wait a bit and attempt the initial client socket connection
		setTimeout(() => { wsConnection(); }, 1000);

	})();
} // if ($tw.browser) {
