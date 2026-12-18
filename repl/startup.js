/*\
title: ./repl/startup.js
type: application/javascript
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

Update this code to start applications in the REPL context

\*/
"use strict";
// Shortcuts
const TCLR = 2; // default text colour - terminal 256-color code
const path = require('node:path');

// Syntax candy
const { log } = console;
const hue = (txt, code=TCLR) => `\x1b[38;5;${code}m${txt}\x1b[0m`;

// startApps is passed the server-side WebServer tiddlywiki ($tw)
exports.startApps = function ($rt, $tw) {
	const $rtc = $rt.context; // shortened name for the REPL's context

	// Add startup.js's directory path to REPL as '__dirname'
	$rtc.__dirname = __dirname;

	log('Application startup...');

	// --------- TW Databases used by apps ---------
	log(hue(`Boot TiddlyWiki Database wikis:`,214));
	// Create the references to $twdb - TiddlyWiki wiki used by most TW5 REPL Apps
	const $twdb = require(path.resolve(__dirname, './dbs/twdb.js')).$twdb;
	$rtc.$twdb = $twdb; $twdb.repl = $tw.repl; $tw.repl.appTiddler = appTiddler;
	log(hue(` $twdb   dbs startup successful`,214));

	// References to $twdocs - TiddlyWiki wiki used by Docsmgr app
	const $twdocs = require(path.resolve(__dirname, './dbs/twdocs.js')).$twdocs;
	$rtc.$twdocs = $twdocs; $twdocs.repl = $tw.repl; $tw.repl.appTiddler = appTiddler;
	log(hue(` $twdocs dbs startup successful`,214));

	// References to $twcode - TiddlyWiki wiki used by CodeGen app
	const $twcode = require(path.resolve(__dirname, './dbs/twcode.js')).$twcode;
	$rtc.$twcode = $twcode; $twcode.repl = $tw.repl; $tw.repl.appTiddler = appTiddler;
	log(hue(` $twcode dbs startup successful`,214));

	// ---------       Startup Apps        ---------
	log(hue(`Load applications:`));
	launch($rt, './apps/sidebar.js', 'Sidebar', 'sidebar');
	launch($rt, './apps/loopback.js', 'Loopback', 'loopback');
	launch($rt, './apps/light.js', 'Light', 'light');
	launch($rt, './apps/docsmgr.js', 'Docsmgr', 'docsmgr', $twdocs);
	launch($rt, './apps/plugin.js', 'Plugin', 'plugin');
	launch($rt, './apps/dice.js', 'Dice', 'dice');
	launch($rt, './apps/iconic.js', 'Iconic', 'iconic');
	launch($rt, './apps/counter.js', 'Counter', 'counter');
	launch($rt, './apps/puller.js', 'Puller', 'puller');
	launch($rt, './apps/version.js', 'Version', 'version');

	// Lockdown WebServer's tiddlywiki ($tw) - will be using './repl/dbs/twdb' ($twdb) instead
	// FROM THIS POINT - $tw (WebServer's wiki) will no longer accept updates!
	//   $tw.wiki.addTiddler() and $tw.wiki.deleteTiddler() perform no operations
	lockdownWebServer($rtc, $tw);

	log('Applications waiting for WebSocket requests...');

	// REPL's TW commander ex: $commander($rt, $twdb, ['--listen','port=8180'])
	$rtc.$commander = $rtc.require(path.resolve( __dirname, './utils/commander.js')).commander;
	$rt.write("$commander($rt, $twcode, ['--listen','port=8182','host=0.0.0.0'])\n")

	$rt.history.push(`$commander($rt, $twdb,   ['--listen','port=8180','host=0.0.0.0']) // Start WebServer for $twdb`);
	$rt.history.push(`$commander($rt, $twdocs, ['--listen','port=8181','host=0.0.0.0']) // Start WebServer for $twdocs`);
	$rt.history.push(`$commander($rt, $twcode, ['--listen','port=8182','host=0.0.0.0']) // Start WebServer for $twcode`);
	log(hue(`Press up-arrow to see a few handy commands`,104));

	$rt.prompt();
	// ---------      End of startup       ---------
}

// Add application here - user clicks sidebar 'Server Applications'
const appTiddler = {
	title: 'Server Applications',
	type: 'text/vnd.tiddlywiki',
	text: '' +
`The applications available on server ''{{$:/tw5-repl-apps/ws/url!!currentWsUrl}}'' :

| Application | Description | Code |<|h
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket light>> > Light Switch </$button>|Turn a light on or off|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket light codeDocs>> >Light switch code</$button> |Heavily commented|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket loopback>> > Loopback </$button>|Display message received by server|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket loopback codeDocs>> >Loopback code</$button> |Has a tutorial|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket puller>> > Puller </$button>|Gets tiddlers from client wiki|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket puller codeDocs>> >Puller code</$button> |Is a simple App - great as a template|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket counter>> > Counter </$button> |Broadcast counter|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket counter codeDocs>> > Counter code </$button> |Basic broadcasting example|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket iconic>> > Iconic! </$button> |Broadcast a random TW icon|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket iconic codeDocs>> > Iconic code </$button> |More involved broadcast example|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket docsmgr user>> > User Docs </$button><br/><$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket docsmgr dev>> > Dev Docs </$button>|Documention|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket docsmgr codeDocs>> > Docmgr code </$button> |Custom TW database<br/>Example of dynamic (temporary) plugins|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket dice>> > Dice </$button>|Roll six-sided dice|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket dice codeDocs>> > Dice code </$button> |Intemediate level app also broadcast dice rolls to other clients|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket plugin>> > PluginMaker </$button>|Create a plugin|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket plugin codeDocs>> >Plugin Maker code</$button> |Create plugin contents based on a filter|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket sidebar>> > Sidebar </$button>|Displays connection status|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket sidebar codeDocs>> >Sidebar code</$button> |Uses low-level broadcast functions|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket version>> > Version </$button>|Displays connection version|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket version codeDocs>> >Version code</$button> |Accesses server-side files|
`
};

// Launch application in REPL context
//  $rt == REPL runtime
//  source == JavaScript source filepath - relative to './repl' directory
//  exportsName == Name of application constructor - ie: 'exports.App = App' in source file
//  topic == variable assigned to 'new exportsName'
//  dbs == TiddlyWiki database to be assigned to application's '$tw' (default is $twdb)
function launch($rt, source, construct, topic, dbs) {
	const $rtc = $rt.context;
	dbs = dbs || $rtc.$twdb;
	const dbsName = dbs.wiki.getTiddlerText('$:/SiteTitle');
	var spaces = 29 - (12 + topic.length + construct.length); spaces = spaces < 1 ? 1 : spaces;

	$rtc[construct] = $rtc.require($rtc.path.resolve(__dirname, source))[construct];
	$rtc[topic] = new $rtc[construct]($rt, dbs);
	log(hue(` var ${topic} = new ${construct};${' '.repeat(spaces)}// $tw is ${dbsName}`));
}

// Prevent changes to Webserver wiki unless --listen param 'unlock=yes'
function lockdownWebServer($rtc, $tw) {
	// 'unlock' custom param https://tiddlywiki.com/static/NamedCommandParameters.html
	if ($rtc.$webserver.get('unlock') !== 'yes') {
		// Overload add and delete tiddler functions to do nothing
		$tw.wiki.addTiddler({
			title: '$/poc2go/server/lock/status',
			text: '<strong>Server is locked</strong>'
		});
		$tw.wiki.addTiddler = () => { } 
		$tw.wiki.deleteTiddler = () => { } 
		log(hue('TiddlyWiki WebServer ($tw) is locked',9));
	} else {
		$tw.wiki.addTiddler({
			title: '$/poc2go/server/lock/status',
			text: '<strong>Server is unlocked</strong>'
		});
		log(hue('TiddlyWiki WebServer ($tw) is unlocked!!!',214));
	}
}
