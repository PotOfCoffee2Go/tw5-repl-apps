/*\
title: $:/poc2go/macro/websocket.js
type: application/javascript
module-type: macro
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

WebSocket for browser/server timely bi-directional communications

Start a macro for client-side TiddlyWiki WebSocket endpoint
Start a REPL  for server-side WebSocket endpoint

\*/
"use strict";

// Name of route
const route = 'websocket';
// Client-side encryption key - must match same in $:/poc2go/library/ws/server.js!!!
const DEFAULT_WS_KEY = '_default_key_'

// --------------------------------------
// Client side TiddlyWiki communicates with server-side REPL
if ($tw.browser) {

	// WikiText Macro calls this JavaScript Macro
	$tw.wiki.addTiddler({
		title: `$:/temp/poc2go/default/server/macro`,
		tags: '$:/tags/Macro',
		text: `\\define ${route}(topic:"" options:"") ` +
			`<$macrocall $name=${route}-io ` +
			`topic='$topic$' options='$options$' sender="$(currentTiddler)$" />`
	});

	// WebSocket JavaScript Macro 
	(function() {
		/*jslint node: true, browser: true */
		/*global $tw: false */
		"use strict";
		const { wsConnection } = require('$:/poc2go/library/ws/client.js');

		// Default encryption
		if (!localStorage.getItem('wskey')) {
			localStorage.setItem('wskey', DEFAULT_WS_KEY);
		}

		exports.name = `${route}-io`; 
		exports.after = ['startup'];
		exports.params = [
			{name: 'topic'},   // topic the server is to process
			{name: 'options'}, // options for this topic - if any
			{name: 'sender'},  // Tiddler title sending request - currentTiddler
		];

		exports.run = (topic, options, sender) => {
			// Check request values
			if (!topic)  { topic = 'default'; }
			if (!options) { options = '(none)'; }
			if (!sender) { sender = 'GettingStarted' }

			// Request to set WebSocket message encryption key from tiddler to localStorage
			if (topic === 'wskey') {
				const wskey = $tw.wiki.getTiddler('$:/poc2go/repl/ws/key').fields['wskey'];
				localStorage.setItem('wskey', wskey);
				window.onbeforeunload = null; location.reload();
				return;
			}

			// Request to set WebSocket url from tiddler to localStorage
			if (topic === 'wsurl') {
				const wsurl = $tw.wiki.getTiddler('$:/poc2go/repl/ws/url').fields['wsUrl'];
				localStorage.setItem('wsurl', wsurl);
				setTimeout(() => { wsConnection(); }, 100);
				return;
			}

			// Remember the sender
			localStorage.setItem('sender', sender);
			// Get fields from sending tiddler
			sender = JSON.parse($tw.wiki.getTiddlerAsJson(sender));
			delete sender.text; // skinny

			// Send request to REPL over WebSocket
			var encrypted = $tw.crypto.encrypt(
				JSON.stringify({ route, topic, options, sender }),
				localStorage.getItem("wskey"));
			$tw.repl.ws.send(encrypted);
		}
		// --------------------------------------

		// After a bit - startup client socket connection
		setTimeout(() => { wsConnection(); }, 1000);

	})(); // (function() {
}
// --------------------------------------

// --------------------------------------
// Server-side REPL communicates with client side TiddlyWiki
//  Loaded if running 'TiddlyWiki on Node.js'
if ($tw.node) {
	// Startup REPL (which also starts up it's WebSocket server)
	require('$:/poc2go/library/repl.js').repl();
}
