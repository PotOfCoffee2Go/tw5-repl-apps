/*\
title: ./repl/startup.js
type: application/javascript
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

Add REPL applications here
Update this code to start applications in the REPL context

Note!! Also add the app to './repl/dbs/twdb/tiddlers/REPL Applications' 
to display the app as being available to users.
\*/
"use strict";
// Shortcuts
const TCLR = 2; // default text color
const path = require('node:path');

const { log } = console; const { stdout } = process;
const hue = (txt, code=214) => `\x1b[38;5;${code}m${txt}\x1b[0m`;
const wrt = ($rt, txt, code=TCLR) => { 
	stdout.write(`\x1b[38;5;${code}m`); $rt.write(txt); stdout.write(`\x1b[0m`);
}

// Note: $tw is the server-side WebServer tiddlywiki
exports.startApps = function ($rt, $tw) {
	// Add startup.js directory as the __dirname
	$rt.context.__dirname = __dirname;

	// Lockdown WebServer's tiddlywiki ($tw) - will be using $twdb instead
	// FROM THIS POINT - $tw (WebServer's wiki) will no longer accept updates!
	lockdownWebServer($rt, $tw);

	// --------- TW Databases ---------
	// Create the references to $twdb - TiddlyWiki wiki used by TW5 REPL Apps
	const $twdb = require(path.resolve(__dirname, './dbs/twdb.js')).$twdb;
	 $rt.context.$twdb = $twdb; $twdb.repl = $tw.repl; $tw.repl.appTiddler = appTiddler;

	// References to $twdocs - TiddlyWiki wiki used by Docsmgr
	const $twdocs = require(path.resolve(__dirname, './dbs/twdocs.js')).$twdocs;
	$rt.context.$twdocs = $twdocs; $twdocs.repl = $tw.repl; $tw.repl.appTiddler = appTiddler;

	// --------- Startup Apps ---------
	// Temporarily set REPL prompt to a space
	const promptText = $rt.getPrompt(); $rt.setPrompt(' '); wrt($rt,'\n');

	// Sidebar network status
	const { Sidebar } = require(path.resolve(__dirname, './apps/sidebar.js'));
	$rt.context.Sidebar = Sidebar;
	wrt($rt, `const sidebar = new Sidebar($rt, $twdb)\n`); $rt.prompt();

	const { Hello } = require(path.resolve(__dirname, './apps/hello.js'));
	$rt.context.Hello = Hello;
	wrt($rt, `const hello = new Hello($rt, $twdb)\n`); $rt.prompt();

	const { Lightswitch } = require(path.resolve(__dirname, './apps/lightswitch.js'));
	$rt.context.Lightswitch = Lightswitch;
	wrt($rt, `const lightswitch = new Lightswitch($rt, $twdb)\n`); $rt.prompt();

	// Note: Docmgr $tw is $twdocs (not $twdb) 
	const { Docsmgr } = require(path.resolve(__dirname, './apps/docsmgr.js'));
	$rt.context.Docsmgr = Docsmgr; 
	wrt($rt, `const docsmgr = new Docsmgr($rt, $twdocs)\n`); $rt.prompt();

	const { PluginMaker } = require(path.resolve(__dirname, './apps/pluginmaker.js'));
	$rt.context.PluginMaker = PluginMaker;
	wrt($rt, `const pluginMaker = new PluginMaker($rt, $twdb)\n`); $rt.prompt();

	const { Dice } = require(path.resolve(__dirname, './apps/dice.js'));
	$rt.context.Dice = Dice;
	wrt($rt, `const dice = new Dice($rt, $twdb)\n`); $rt.prompt();

	const { Iconic } = require(path.resolve(__dirname, './apps/iconic.js'));
	$rt.context.Iconic = Iconic;
	wrt($rt, `const iconic = new Iconic($rt, $twdb)\n`); $rt.prompt();

	const { Counter } = require(path.resolve(__dirname, './apps/counter.js'));
	$rt.context.Counter = Counter;
	wrt($rt, `const counter = new Counter($rt, $twdb)\n`); $rt.prompt();

	const { Puller } = require(path.resolve(__dirname, './apps/puller.js'));
	$rt.context.Puller = Puller;
	wrt($rt, `const puller = new Puller($rt, $twdb)\n`); $rt.prompt();

	// Restore original REPL prompt
	$rt.setPrompt(promptText); $rt.prompt();
	// --------------------------------
}

const appTiddler = {
	title: 'REPL Applications',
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
function lockdownWebServer($rt, $tw) {
	// 'unlock' custom param https://tiddlywiki.com/static/NamedCommandParameters.html
	if ($rt.context.$webserver.get('unlock') !== 'yes') {
		// Overload add and delete tiddler functions to do nothing
		$tw.wiki.addTiddler({
			title: '$/poc2go/server/lock/status',
			text: '<strong>Server is locked</strong>'
		});
		$tw.wiki.addTiddler = () => { } 
		$tw.wiki.deleteTiddler = () => { } 
	} else {
		$tw.wiki.addTiddler({
			title: '$/poc2go/server/lock/status',
			text: '<strong>Server is unlocked</strong>'
		});
	}
}

