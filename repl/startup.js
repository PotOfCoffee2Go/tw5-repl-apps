/*\
title: ./repl/startup.js
type: application/javascript
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

Add REPL applications here
Update this code to start applications in the REPL context

Note!! Also add the app to './repl/dbs/twdb/tiddlers/Server Applications' 
to display the app as being available to users.
\*/
"use strict";
// Shortcuts
const TCLR = 2; // default text colour - terminal 256-color code
const path = require('node:path');

// Syntax candy
const { log } = console;
const hue = (txt, code=TCLR) => `\x1b[38;5;${code}m${txt}\x1b[0m`;

// Note: startApps is passed the server-side WebServer tiddlywiki ($tw)
exports.startApps = function ($rt, $tw) {
	const $rtc = $rt.context; // shortened name for the REPL's context

	// Add startup.js's directory path to REPL as '__dirname'
	$rtc.__dirname = __dirname;

	// Lockdown WebServer's tiddlywiki ($tw) - will be using './repl/dbs/twdb' ($twdb) instead
	// FROM THIS POINT - $tw (WebServer's wiki) will no longer accept updates!
	//   $tw.wiki.addTiddler() and $tw.wiki.deleteTiddler() perform no operations
	lockdownWebServer($rtc, $tw);

	log(hue(`Load applications into REPL context:`,2));

	// --------- TW Databases used by apps ---------
	// Create the references to $twdb - TiddlyWiki wiki used by most TW5 REPL Apps
	const $twdb = require(path.resolve(__dirname, './dbs/twdb.js')).$twdb;
	 $rtc.$twdb = $twdb; $twdb.repl = $tw.repl; $tw.repl.appTiddler = appTiddler;
	log(hue(` Boot TW database $twdb`,214));

	// References to $twdocs - TiddlyWiki wiki used by Docsmgr app
	const $twdocs = require(path.resolve(__dirname, './dbs/twdocs.js')).$twdocs;
	$rtc.$twdocs = $twdocs; $twdocs.repl = $tw.repl; $tw.repl.appTiddler = appTiddler;
	log(hue(` Boot TW database $twdocs`,214));

	// ---------       Startup Apps        ---------
	launch('./apps/sidebar.js', 'Sidebar', 'sidebar');
	launch('./apps/loopback.js', 'Loopback', 'loopback');
	launch('./apps/lightswitch.js', 'Lightswitch', 'lightswitch');
	launch('./apps/docsmgr.js', 'Docsmgr', 'docsmgr', $twdocs);
	launch('./apps/pluginmaker.js', 'PluginMaker', 'pluginMaker');
	launch('./apps/dice.js', 'Dice', 'dice');
	launch('./apps/iconic.js', 'Iconic', 'iconic');
	launch('./apps/counter.js', 'Counter', 'counter');
	launch('./apps/puller.js', 'Puller', 'puller');

	$rt.prompt();

	// Launch REPL application in REPL context
	//  source == JavaScript source filepath - relative to './repl' directory
	//  exportsName == Name of application constructor - ie: 'exports.App = App' in source file
	//  instanceName == variable assigned to 'new exportsName'
	//  dbs == TiddlyWiki database to be assigned to application's '$tw'
	function launch(source, exportsName, instanceName, dbs = $twdb) {
		const dbsName = dbs.wiki.getTiddlerText('$:/SiteTitle');
		$rtc[exportsName] = $rtc.require($rtc.path.resolve(__dirname, source))[exportsName];
		$rtc[instanceName] = new $rtc[exportsName]($rt, dbs);
		log(hue(` var ${instanceName} = new ${exportsName} app $tw == ${dbsName}`));
	}

}

// Add application here to display to user
const appTiddler = {
	title: 'Server Applications',
	type: 'text/vnd.tiddlywiki',
	text: '' +
`The applications available on this server:

| Application | Description | Code |<|h
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket lightswitch>> > Light Switch </$button>|Turn a light on or off|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket lightswitch codeDocs>> >Lightswitch code</$button> |Heavily commented|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket puller>> > Puller </$button>|Gets tiddlers from client wiki|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket puller codeDocs>> >Puller code</$button> |Is a simple App - great as a template|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket counter>> > Counter </$button> |Broadcast counter|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket counter codeDocs>> > Counter code </$button> |Basic broadcasting example|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket iconic>> > Iconic! </$button> |Broadcast a random TW icon|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket iconic codeDocs>> > Iconic code </$button> |More involved broadcast example|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket docsmgr user>> > User Docs </$button><br/><$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket docsmgr dev>> > Dev Docs </$button>|Documention|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket docsmgr codeDocs>> > Docmgr code </$button> |Custom TW database<br/>Example of dynamic (temporary) plugins|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket dice>> > Dice </$button>|Roll six-sided dice|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket dice codeDocs>> > Dice code </$button> |Intemediate level app also broadcast dice rolls<br/>to other clients|
|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket sidebar>> > Sidebar </$button>|Displays connection status|<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket sidebar codeDocs>> >Sidebar code</$button> |Uses low-level broadcast functions|

To install into any TiddlyWiki (single file or edition)<br/>
Drag/drop, import, save, restart - plugin:

 * [[WebSocketClient|$:/plugins/poc2go/websocket/client]] ~$:/plugins/poc2go/websocket
`
};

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
