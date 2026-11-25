/*\
title: $:/poc2go/macro/websocketserver.js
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
// Server-side REPL communicates with client side TiddlyWiki
//  Loaded if running 'TiddlyWiki on Node.js'
if ($tw.node) {
	// Startup REPL (which also starts up it's WebSocket server)
	require('$:/poc2go/library/repl.js').repl();
}
