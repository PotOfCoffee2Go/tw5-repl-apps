/*\
title: $:/poc2go/library/ws/client.js
type: application/javascript
module-type: library
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT
\*/

"use strict";

// --------------------------------------
// WebSocket Client
const RETRY_TIMER = 5000; // Millisec retry after failed connection
var hasConnected = false;
var quickReconnect = false;
const story = new $tw.Story();

// Created when encryption key invalid
$tw.wiki.deleteTiddler('$:/poc2go/repl/ws/key'); // remove if exists

function wskeyUpdate() {
	const wscurrentkey = localStorage.getItem('wskey');
	$tw.wiki.addTiddler({
		title: '$:/poc2go/repl/ws/key',
		icon: '$:/core/images/locked-padlock',
		wskey: ``,
		wscurrentkey: `${wscurrentkey}`,
		created: $tw.utils.stringifyDate(new Date()),
		modified: $tw.utils.stringifyDate(new Date()),
		text: '!! Invalid WebSocket Key\n' +
			'Current key: @@font-family:monospace; &nbsp;{{$:/poc2go/repl/ws/key!!wscurrentkey}}@@\n' +
			'\nEnter correct key: @@font-family:monospace; <$edit-text tiddler="$:/poc2go/repl/ws/key" \n' +
			'field="wskey" size="20"/>@@\n' +
			'\nWeb page will automatically reload to activate correct key\n' +
			'\n<$button actions=<<websocket wskey>> > Submit valid key </$button>\n'
	});
	story.navigateTiddler('$:/poc2go/repl/ws/key');
}

// Used to set WebSocket URL in localStorage
// if fails - attempts to use Node.js TW WebServer's connection (default)
const wsManualUrl = {
	title: '$:/poc2go/repl/ws/url',
	type: 'text/vnd.tiddlywiki',
	wsUrl: localStorage.getItem('wsurl') ? localStorage.getItem('wsurl') : '',
	currentWsUrl: localStorage.getItem('wsurl') ? localStorage.getItem('wsurl') : '',
	text: 'WebSocket server URL - currently is: ' +
		'@@font-family:monospace; &nbsp;{{$:/poc2go/repl/ws/url!!currentWsUrl}}@@\n\n' +
		'New WebSocket URL: @@font-family:monospace; <$edit-text tiddler="$:/poc2go/repl/ws/url" \n' +
		'field="wsUrl" size="30"/>@@\n\n' +
		'<$button actions=<<websocket wsurl>> > Submit URL </$button>\n' +
		'\nExamples:\n\n' +
		'|local system |ws:&#47;&#47;localhost:8080|\n' +
		'|local network IP|ws:&#47;&#47;192.168.1.100:8080|\n' +
		'|local hostname|ws:&#47;&#47;upstairs:8080|\n' +
		'|internet domain|wss:&#47;&#47;poc2go.a.pinggy.link|\n'
}
$tw.wiki.addTiddler(new $tw.Tiddler(wsManualUrl));

function showClose() {
	return $tw.wiki.setText('$:/temp/repl/netstat/SideBarSegment', null, null, 
		$tw.wiki.getTiddlerText('$:/temp/repl/netstat/SideBarSegment')
			.replace('!!check', '!!circlecross'));
}
// Establish client WebSocket connection
function wsConnection() {
// Already connected? close it
	if ($tw.repl && $tw.repl.ws) {
		quickReconnect = true;
		$tw.repl.ws.close(); // triggers a reconnect at ws.onclose() below
		return;
	}

	if (hasConnected) { console.log('ws.reconnecting') };
	var ws = null;

	// Attempt connect to the WebServer's WebSocket
	try {
		ws = new WebSocket(getWsUrl());
	} catch (err) {
		console.error(err);
		$tw.wiki.addTiddler(new $tw.Tiddler(wsManualUrl));
		story.navigateTiddler('$:/poc2go/repl/ws/url');
		return;
	}

	$tw.repl = { ws };

	// Reason for socket is to exchange info with REPL
	ws.onmessage = (event) => {
		hasConnected = true;

		if (/^Welcome/.test(event.data)) { // Welcome from server
			console.log('ws.message:', event.data);
			closeStoryTiddler('$:/poc2go/repl/ws/url');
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
			if (!decrypted) {
				wskeyUpdate();
				return;
			}
			wsData(decrypted);
		}
	}

	// Socket housekeeping
	ws.onopen = () => { console.log('ws.open'); }
	ws.onerror = (error) => { console.log('ws.error:', error); }
	ws.onclose = () => {
		console.log('ws.closed');
		try { showClose(); } catch(e) { }
		$tw.repl.ws = null;
		if (quickReconnect) {
			quickReconnect = false;
			setTimeout(() => { wsConnection(); }, 250);
			return;
		}
		if (hasConnected) { // attempt reconnect
			setTimeout(() => { wsConnection(); }, RETRY_TIMER);
			return;
		}
	}
}

// Data to client from WebSocket 
function wsData(jsonstr) {
	try { 
		var wsRepy = JSON.parse(jsonstr); 
		console.log('wsData length:', jsonstr.length);
	} catch(e) {
		console.log(`wsData error: ${e}`); return;
	}

	// Add/Update tiddler on client wiki
	if (wsRepy.writeToWiki) {
		if (!Array.isArray(wsRepy.writeToWiki)) { wsRepy.writeToWiki = [wsRepy.writeToWiki]; }
		$tw.wiki.addTiddlers(wsRepy.writeToWiki);
	}

	// Only add tiddler to client wiki if it doesn't already exist
	if (wsRepy.addToWiki) {
		if (!Array.isArray(wsRepy.addToWiki)) { wsRepy.addToWiki = [wsRepy.addToWiki]; }
		for (var t=0; t<wsRepy.addToWiki.length; t++) {
			if (!$tw.wiki.tiddlerExists(wsRepy.addToWiki[t].title)) {
				$tw.wiki.addTiddler(wsRepy.addToWiki[t]);
			}
		}
	}

	// Delete tiddler title(s) from client wiki
	if (wsRepy.deleteTitles) {
		if (!Array.isArray(wsRepy.deleteTitles)) { wsRepy.deleteTitles = [wsRepy.deleteTitles]; }
		for (var t=0; t<wsRepy.deleteTitles.length; t++) {
			$tw.wiki.deleteTiddler(wsRepy.deleteTitles[t]);
		}
	}

// Navigate, open, close tiddler title on story river
	if (wsRepy.navToTitle)  { story.navigateTiddler(wsRepy.navToTitle, localStorage.getItem("sender")); }
	if (wsRepy.openStory)   { story.addToStory(wsRepy.openStory); }
	if (wsRepy.closeStory)  { closeStoryTiddler(wsReply.closeStory); }
}

function getWsUrl() {
	// localStorage takes precedence
	if (localStorage.getItem('wsurl')) {
		$tw.wiki.setText('$:/poc2go/repl/ws/url', 'currentWsUrl', null, localStorage.getItem('wsurl').replace('//', '&#47;&#47;'));
		return localStorage.getItem('wsurl');
	}
	// Gets just a title - {title: '$:/poc2go/repl/ws/url'} - if not found
	var wsUrlTiddler = JSON.parse($tw.wiki.getTiddlerAsJson('$:/poc2go/repl/ws/url'));
	// Use wsUrl from the tiddler shipped with wiki
	//  by server admin/developer - set into localStorage for future use 
	if (wsUrlTiddler.wsUrl) {
		localStorage.setItem('wsurl', wsUrlTiddler.wsUrl)
		$tw.wiki.setText('$:/poc2go/repl/ws/url', 'currentWsUrl', null, localStorage.getItem('wsurl').replace('//', '&#47;&#47;'));
		return wsUrlTiddler.wsUrl
	}
	// throw to be caught to enter a URL
	throw new Error('Unable to determine WebSocket URL')
}

function closeStoryTiddler(title) {
	let storyList = story.getStoryList();
	var t = storyList.indexOf(title);
	while (t !== -1) { storyList.splice(t,1); t = storyList.indexOf(title); }
	story.saveStoryList(storyList);
}

exports.wsConnection = wsConnection;
