/*\
title: $:/poc2go/startup/repl.js
type: application/javascript
module-type: macro
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

Start a REPL for WebServer 'server' edition programs and debugging
WebSocket to signal browser to 'sync from server' immediately

Install:
Next server start (--listen) will display the npm command
 required to install the WebSocket library

\*/
"use strict";

// Name of route - must be 'webserver' !!!
const route = 'websocket';
const DEFAULT_WS_KEY = '_default_key_'

// --------------------------------------
// Client side macros communicate with server-side REPL
if ($tw.browser) {

// WikiText Macro calls JavaScript Macro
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

// Default encryption
if (!localStorage.getItem('wskey')) {
	localStorage.setItem('wskey', DEFAULT_WS_KEY);
}

// Exports for the $:/core to load and run this macro
//  name must differ from the marco \define name above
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

	// Request to set WebSocket message encryption key
	// Put WikiText - {{$:/poc2go/repl/ws/key}} - in all receiver home tiddlers!
	if (topic === 'wskey') {
		const wskey = $tw.wiki.getTiddler('$:/poc2go/repl/ws/key').fields['wskey'];
		localStorage.setItem('wskey', wskey);
		$tw.wiki.deleteTiddler('$:/poc2go/repl/ws/key');
		return;
	}

	// Fields in the sending tiddler
	sender = JSON.parse($tw.wiki.getTiddlerAsJson(sender));
	delete sender.text; // skinny

	// Send request to REPL over WebSocket
	var encrypted = $tw.crypto.encrypt(
		JSON.stringify({ route, topic, options, sender }),
		localStorage.getItem("wskey"));
	$tw.repl.ws.send(encrypted);
}
// --------------------------------------

// --------------------------------------
// WebSocket Client
var hasConnected = false;
const story = new $tw.Story();

// Created when encryption key invalid
function wskeyUpdate() {
	const wscurrentkey = localStorage.getItem('wskey');
	$tw.wiki.addTiddler({
		title: '$:/poc2go/repl/ws/key',
		wskey: ``,
		wscurrentkey: `${wscurrentkey}`,
		text: '!! Invalid WebSocket Key\n' +
			'Current key: @@font-family:monospace; &nbsp;{{$:/poc2go/repl/ws/key!!wscurrentkey}}@@\n' +
			'\nEnter correct key: @@font-family:monospace; <$edit-text tiddler="$:/poc2go/repl/ws/key" \n' +
			'field="wskey" size="20"/>@@\n' +
			'\n<$button actions=<<websocket wskey>> > Submit valid key </$button>\n'
	});
}

// Establish client WebSocket connection
function wsConnection() {
	if (hasConnected) { console.log('ws.reconnecting') };

	// Connect to the WebServer's WebSocket (see 'WebSocket Server' below)
	const ws = new WebSocket(getWsUrl());
	$tw.repl = { ws };

	// Reason for socket is to exchange info with REPL
	ws.onmessage = (event) => {
		hasConnected = true;

		if (/^Welcome/.test(event.data)) { // Welcome from server
			console.log('onmessage:', event.data);
			if (/^Welcome: wskey does not match/.test(event.data)) {
				wskeyUpdate();
			}
			return;
		}

		if ($tw.syncer && /^sync/.test(event.data)) {
			$tw.syncer.syncFromServer();
		} else {
			var decrypted = $tw.crypto.decrypt(event.data.toString(),
				localStorage.getItem("wskey"));
			wsData(decrypted);
		}
	}

	// Socket housekeeping
	ws.onopen = () => { console.log('ws.open'); }
	ws.onerror = (error) => { console.log('ws.error:', error); }
	ws.onclose = () => {
		console.log('ws.closed');
		$tw.repl.ws = null;
		if (hasConnected) { // attempt reconnect
			setTimeout(() => { wsConnection(); }, 10000);
		}
	}
}

// Data to client from WebSocket 
function wsData(jsonstr) {
	console.log('wsData length:', jsonstr.length);
	try {	var wsCmd = JSON.parse(jsonstr); } catch(e) {
		console.log(`wsData error: ${e}`); return;
	}

	// Update client wiki
	if (wsCmd.writeToWiki) { $tw.wiki.addTiddler(new $tw.Tiddler(wsCmd.writeToWiki)); }
	if (wsCmd.navToTitle)  { story.navigateTiddler(wsCmd.navToTitle /*, fromTitle*/); }
	if (wsCmd.openStory)   { story.addToStory(wsCmd.openStory /*,fromTitle,options*/); }
	if (wsCmd.closeStory)  {
		let storyList = story.getStoryList();
		var t = storyList.indexOf(wsCmd.closeStory);
		while (t !== -1) {
			storyList.splice(t,1);
			t = storyList.indexOf(wsCmd.closeStory);
		}
		story.saveStoryList(storyList);
	}
}

// Use WebSocket URL in '$:/poc2go/repl/ws/url'
// if fails - attempts to use Node.js TW WebServer's connection (default)
const wsManualUrl = {
	title: '$:/poc2go/repl/ws/url',
	type: 'text/vnd.tiddlywiki',
	wsUrl: '',
	currentWsUrl: 'ws:&#47;&#47;rpi5:8085',
	text: 'Manual override current REPL WebSocket URL: ' +
		'@@font-family:monospace; &nbsp;{{$:/poc2go/repl/ws/url!!currentWsUrl}}@@\n' +
		'\n' +
		'WebSocket URL: @@font-family:monospace; <$edit-text tiddler="$:/poc2go/repl/ws/url" \n' +
		'field="wsUrl" size="30"/>@@\n' +
		'\n' +
		"> Normally left blank for 'TiddlyWiki on Node.js'\n" +
		'\n' +
		'Examples:\n' +
		'\n' +
		'|local system |ws:&#47;&#47;localhost:8080|\n' +
		'|local network IP|ws:&#47;&#47;192.168.1.100:8080|\n' +
		'|local hostname|ws:&#47;&#47;upstairs:8080|\n' +
		'|internet domain|wss:&#47;&#47;myhostsite.com|\n',
}

function getWsUrl() {
	const defaultWsUrl = $tw.wiki.getTiddlerText('$:/info/url/origin').replace(/^http/, 'ws');
	var wsUrlTiddler = JSON.parse($tw.wiki.getTiddlerAsJson('$:/poc2go/repl/ws/url'));
	// Create tiddler '$:/poc2go/repl/ws/url'
	if (!'text' in wsUrlTiddler) { $tw.wiki.addTiddler(new $tw.Tiddler(wsManualUrl)); }
	// Use wsUrl from the tiddler
	if (wsUrlTiddler.wsUrl) {
		$tw.wiki.setText('$:/poc2go/repl/ws/url', 'currentWsUrl', null, wsUrlTiddler.wsUrl.replace('//', '&#47;&#47;'));
		return wsUrlTiddler.wsUrl
	}
	// Use default
	$tw.wiki.setText('$:/poc2go/repl/ws/url', 'currentWsUrl', null, defaultWsUrl.replace('//', '&#47;&#47;'));
	return defaultWsUrl;
}

// After a bit - startup client socket connection
setTimeout(() => { wsConnection(); }, 1000);

})(); // (function() {

} // if ($tw.browser) {
// --------------------------------------

// --------------------------------------
// WebSocket Server
if ($tw.node) {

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

	function wssHandler($rt, nodeServer) {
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
					var decrypted = $tw.crypto.decrypt(message.toString(), $rt.context.$webserver.get('wskey'));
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
	// --------------------------------------

	// --------------------------------------
	// REPL

	// The TiddlyWikiFolder (ie: directory containing the 'tiddlywiki.info' file)
	const replPrompt = `${$tw.boot.wikiTiddlersPath.split('/').splice(-2, 2)[0]}> `; 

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
			// Add REPL references to tiddlyWiki
			var wss = wssPlaceholder;
			var twfolder = $tw.boot.wikiTiddlersPath.split('/'); twfolder.pop();
			$tw.repl = { rt:$rt, wss, folder: twfolder.join('/') };
			// Add references to REPL context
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
				$rt.context.$webserver = server; 
				$rt.context.$nodeserver = nodeServer;
				$tw.syncer.logger.enable = false; // stop TW dispatch msgs to console
				// Wait for WebServer to finish output to console
				//  start the WebSocket server handler
				//  load REPL application modules
				setTimeout(() => {
					wssHandler($rt, nodeServer);
					const diceModule = '/plugins/dice/tiddlers/js/$__poc2go_repl_dice_roller.js';
					$rt.write(`const { Dice } = require($tw.repl.folder + '${diceModule}');\n`); $rt.prompt();
					$rt.write(`var dice = new Dice($rt, $tw)\n`); $rt.prompt();
				}, 100);
		});
	}

	// Startup REPL which starts up WebSocket server
	repl(replPrompt);
	// --------------------------------------

}
