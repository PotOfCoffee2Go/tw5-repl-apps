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

function showClose() {
	return $tw.wiki.setText('$:/temp/repl/netstat/SideBarSegment', null, null, 
		$tw.wiki.getTiddlerText('$:/temp/repl/netstat/SideBarSegment')
			.replace('!!check', '!!circlecross'));
}
// Establish client WebSocket connection
function wsConnection() {
	if (hasConnected) { console.log('ws.reconnecting') };

	// Connect to the WebServer's WebSocket (see 'WebSocket Server' below)
	var ws;
	try {
		ws = new WebSocket(getWsUrl());
	} catch (err) {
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
		if (hasConnected) { // attempt reconnect
			setTimeout(() => { wsConnection(); }, RETRY_TIMER);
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
	if (wsRepy.navToTitle)  { story.navigateTiddler(wsRepy.navToTitle); }
	if (wsRepy.openStory)   { story.addToStory(wsRepy.openStory); }
	if (wsRepy.closeStory)  {
		let storyList = story.getStoryList();
		var t = storyList.indexOf(wsRepy.closeStory);
		while (t !== -1) { storyList.splice(t,1); t = storyList.indexOf(wsRepy.closeStory); }
		story.saveStoryList(storyList);
	}
}

// Use WebSocket URL in '$:/poc2go/repl/ws/url'
// if fails - attempts to use Node.js TW WebServer's connection (default)
const wsManualUrl = {
	title: '$:/poc2go/repl/ws/url',
	type: 'text/vnd.tiddlywiki',
	wsUrl: '',
	currentWsUrl: '',
	text: 'Manual override current REPL WebSocket URL: ' +
		'@@font-family:monospace; &nbsp;{{$:/poc2go/repl/ws/url!!currentWsUrl}}@@\n\n' +
		'WebSocket URL: @@font-family:monospace; <$edit-text tiddler="$:/poc2go/repl/ws/url" \n' +
		'field="wsUrl" size="30"/>@@\n\n' +
		"> Normally left blank for 'TiddlyWiki on Node.js'\n\n" +
		'Examples:\n\n' +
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

exports.wsConnection = wsConnection;
