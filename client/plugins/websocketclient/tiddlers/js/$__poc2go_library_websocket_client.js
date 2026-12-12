/*\
title: $:/poc2go/library/websocket/client.js
type: application/javascript
module-type: library
author: poc2go @ https://talk.tiddlywiki.org/
creator: poc2go
license: MIT
\*/

"use strict";

// WebSocket Client
const RETRY_TIMER  = 5000;  // Millisec retry after failed connection
var hasConnected   = false; // Has successfully connect to ws:// URL at least once
var quickReconnect = false; // Bypass default reconnect timer interval

const { log } = console;     // Simple logger - just display on console
const story = new $tw.Story();

// Tiddler auto created when encryption key invalid - remove if exists
$tw.wiki.deleteTiddler('$:/tw5-repl-apps/ws/key');

// Encryption key management
// Used to set encryption key into localStorage
// Ask user for valid encryption key if message decryption fails
function wskeyUpdate() {
	const wscurrentkey = localStorage.getItem('wskey');
	$tw.wiki.addTiddler({
		title: '$:/tw5-repl-apps/ws/key',
		icon: '$:/core/images/locked-padlock',
		wskey: ``,
		wscurrentkey: `${wscurrentkey}`,
		created: $tw.utils.stringifyDate(new Date()),
		modified: $tw.utils.stringifyDate(new Date()),
		text: '!! Invalid WebSocket Encryption Key\n' +
			'Current key: @@font-family:monospace; &nbsp;{{$:/tw5-repl-apps/ws/key!!wscurrentkey}}@@\n' +
			'\nEnter correct key: @@font-family:monospace; <$edit-text tiddler="$:/tw5-repl-apps/ws/key" \n' +
			'field="wskey" size="20"/>@@\n' +
			'\nWeb page will automatically reload to activate correct key\n' +
			'\n<$button actions=<<websocket wskey>> > Submit valid key </$button>\n'
	});
	story.navigateTiddler('$:/tw5-repl-apps/ws/key');
}

// WebSocket URL management
// Used to set WebSocket URL into localStorage
//  Called if URL fails or user clicked WebSocket URL link in sidebar
const wsManualUrl = {
	title: '$:/tw5-repl-apps/ws/url',
	type: 'text/vnd.tiddlywiki',
	wsUrl: localStorage.getItem('wsurl') ? localStorage.getItem('wsurl') : '',
	currentWsUrl: localStorage.getItem('wsurl') ? localStorage.getItem('wsurl') : '',
	text: 'WebSocket server URL - currently is: ' +
		'@@font-family:monospace; &nbsp;{{$:/tw5-repl-apps/ws/url!!currentWsUrl}}@@\n\n' +
		'New WebSocket URL: @@font-family:monospace; <$edit-text tiddler="$:/tw5-repl-apps/ws/url" \n' +
		'field="wsUrl" size="30"/>@@\n\n' +
		'<$button actions=<<websocket wsurl>> > Submit URL </$button>\n' +
		'<$button actions=<<websocket wsurl clear>> > Reset </$button>\n' +
		'\nExamples:\n\n' +
		'|local system |ws:&#47;&#47;localhost:8080|\n' +
		'|local network IP|ws:&#47;&#47;192.168.1.100:8080|\n' +
		'|local hostname|ws:&#47;&#47;upstairs:8080|\n' +
		'|internet tunnel|wss:&#47;&#47;apps.poc2go.net|\n' +
		'|internet tunnel|wss:&#47;&#47;poc2go.a.pinggy.link|\n' +
		'|internet domain|wss:&#47;&#47;apps.poc2go.cv|\n'
}

// Remove any server tiddlers from prior session 
window.onload = function() {
	$tw.wiki.filterTiddlers('[has[wshost]]').forEach(title => $tw.wiki.deleteTiddler(title));
}

// Establish client WebSocket connection to server
function wsConnection() {
	// Already connected? close it - triggers a reconnect
	//  - which does housekeeping, makes $tw.repl.ws = null, and recalls this function
	if ($tw.repl && $tw.repl.ws) {
		quickReconnect = true; // bypass standard reconnect timer interval
		$tw.repl.ws.close();
		return;
	}

	// Already had a valid connection - so are reconnecting
	if (hasConnected) { log('ws.reconnecting') };
	var ws = null; // starting with a fresh WebSocket

	// Attempt connect to the server's WebSocket
	// Ask user for a valid ws(s):// URL if fails
	try {
		ws = new WebSocket(getWsUrl());
	} catch (err) {
		console.error(err);
		$tw.wiki.addTiddler(new $tw.Tiddler(wsManualUrl));
		story.navigateTiddler('$:/tw5-repl-apps/ws/url');
		return;
	}

	// Got a WebSocket!
	$tw.repl = { ws };

	// Messages from server
	ws.onmessage = (event) => {
		hasConnected = true;

		// Initial comm exchange is unencrypted
		//  may need a valid encryption key to continue
		if (/^Welcome/.test(event.data)) { // Welcome from server
			log('ws.message:', event.data);
			closeStoryTiddler('$:/tw5-repl-apps/ws/url');
			if (/^Welcome: wskey does not match/.test(event.data)) {
				wskeyUpdate();
			}
			return;
		}

		// Decrypt the message - got issues? ask user for valid key
		//  otherwise can process the decrypted message
		var decrypted = $tw.crypto.decrypt(event.data.toString(), localStorage.getItem('wskey'));
		if (!decrypted) { wskeyUpdate(); return; }
		wsData(decrypted);
	}

	// WebSocket housekeeping
	ws.onopen = () => { log('ws.open'); }
	ws.onerror = (error) => { log('ws.error:', error); }
	ws.onclose = () => {
		log('ws.closed');
		// catch rare race condition - sidebar tiddler may not exist yet
		try { showClose(); } catch(e) { }
		$tw.repl.ws = null; // current WebSocket is no longer valid
		if (quickReconnect) {
			quickReconnect = false;
			setTimeout(() => { wsConnection(); }, 250);
			return;
		}

		// periodically attempt reconnect
		if (hasConnected) {
			setTimeout(() => { wsConnection(); }, RETRY_TIMER);
			return;
		}

		// If got here:
		// Initial attempt to connect to ws(s):// URL has failed
		if (!$tw.wiki.tiddlerExists('$:/tw5-repl-apps/ws/url')) {
			$tw.wiki.addTiddler(new $tw.Tiddler(wsManualUrl));
		}
		story.navigateTiddler('$:/tw5-repl-apps/ws/url');
	}
}

// Data to client from WebSocket 
function wsData(jsonstr) {
	try { 
		var wsReply = JSON.parse(jsonstr); 
		log('wsData length:', jsonstr.length);
	} catch(e) {
		log(`wsData error: ${e}`); return;
	}

	// writeToWiki list - add/update tiddler(s) on client wiki
	if (wsReply.writeToWiki) {
		if (!Array.isArray(wsReply.writeToWiki)) { wsReply.writeToWiki = [wsReply.writeToWiki]; }
		$tw.wiki.addTiddlers(wsReply.writeToWiki);
	}

	// addToWiki list - add tiddler(s) on client wiki if does NOT already exist
	if (wsReply.addToWiki) {
		if (!Array.isArray(wsReply.addToWiki)) { wsReply.addToWiki = [wsReply.addToWiki]; }
		for (var t=0; t<wsReply.addToWiki.length; t++) {
			if (!$tw.wiki.tiddlerExists(wsReply.addToWiki[t].title)) {
				$tw.wiki.addTiddler(wsReply.addToWiki[t]);
			}
		}
	}

	// deleteTitles list - delete tiddler title(s) from client wiki
	if (wsReply.deleteTitles) {
		if (!Array.isArray(wsReply.deleteTitles)) { wsReply.deleteTitles = [wsReply.deleteTitles]; }
		for (var t=0; t<wsReply.deleteTitles.length; t++) {
			$tw.wiki.deleteTiddler(wsReply.deleteTitles[t]);
		}
	}

	// Story navigate - open, close, and goto tiddler title on story river
	// Is single tiddler title - not an array - server sends multiple messages if more than one tiddler
	// Note: navToTitle honors ControlPanel->settings->'Navigation from within the story river' setting
	if (wsReply.openStory)   { story.addToStory(wsReply.openStory); }
	if (wsReply.closeStory)  { closeStoryTiddler(wsReply.closeStory); }
	if (wsReply.navToTitle)  { story.navigateTiddler(wsReply.navToTitle, localStorage.getItem("sender")); }

	if (wsReply.getFromWiki) {
		wsReply.getFromWiki.tiddlers = JSON.parse($tw.wiki.getTiddlersAsJson(wsReply.getFromWiki.filter));
		// Send request to REPL over WebSocket
		var encrypted = $tw.crypto.encrypt(
			JSON.stringify(wsReply.getFromWiki), localStorage.getItem("wskey")
		);
		$tw.repl.ws.send(encrypted);
	}

}

// Returns WebSocket URL
function getWsUrl() {
	// localStorage takes precedence
	//  user clicks sidebar link to change
	if (localStorage.getItem('wsurl')) {
		$tw.wiki.setText('$:/tw5-repl-apps/ws/url', 'currentWsUrl', null, localStorage.getItem('wsurl').replace('//', '&#47;&#47;'));
		return localStorage.getItem('wsurl');
	}

	// Get URL from '$:/tw5-repl-apps/ws/url' tiddler
	// Place url into local storage
	if (!$tw.wiki.tiddlerExists('$:/tw5-repl-apps/ws/url')) {
		$tw.wiki.addTiddler(new $tw.Tiddler(wsManualUrl));
	}
	var wsUrlTiddler = JSON.parse($tw.wiki.getTiddlerAsJson('$:/tw5-repl-apps/ws/url'));
	if (wsUrlTiddler.wsUrl) {
		localStorage.setItem('wsurl', wsUrlTiddler.wsUrl)
		$tw.wiki.setText('$:/tw5-repl-apps/ws/url', 'currentWsUrl', null, localStorage.getItem('wsurl').replace('//', '&#47;&#47;'));
		return localStorage.getItem('wsurl');
	}

	// No URL in localStorage or tiddler '$:/tw5-repl-apps/ws/url'
	//  so throw - will be caught to ask user to enter a URL
	throw new Error('Unable to determine WebSocket URL')
}

// Display WebSocket is disconnected in sidebar
function showClose() {
	return $tw.wiki.setText('$:/temp/websocket/sidebar/SideBarSegment', null, null, 
		$tw.wiki.getTiddlerText('$:/temp/websocket/sidebar/SideBarSegment')
			.replace('!!check', '!!circlecross'));
}

// Needed as no standard 'story' TW function to close a tiddler from river
//  - at least that I can find ;(
function closeStoryTiddler(title) {
	let storyList = story.getStoryList();
	var t = storyList.indexOf(title);
	while (t !== -1) { storyList.splice(t,1); t = storyList.indexOf(title); }
	story.saveStoryList(storyList);
}

exports.wsConnection = wsConnection;
