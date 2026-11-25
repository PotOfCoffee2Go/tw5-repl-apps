/*\
title: /repl/apps/startup.js
type: application/javascript
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

Add REPL applications here!
Update this function to start applications in REPL context
Use $rt.write() to show on the console - preferred
or $rt.context.variable = ... to not show
\*/
"use strict";
// Shortcuts
const TCLR = 2;

const { log } = console;
const { stdout } = process;
const hue = (txt, code=214) => `\x1b[38;5;${code}m${txt}\x1b[0m`;
const wrt = ($rt, txt, code=TCLR) => { stdout.write(`\x1b[38;5;${code}m`);$rt.write(txt);stdout.write(`\x1b[0m`); }

exports.startApps = function ($rt, $tw) {
	
	// Prevent any more changes to Webserver wiki
	$tw.wiki.addTiddler = () => {} 
	$tw.wiki.deleteTiddler = () => {} 

  // Create the reference to TW database in REPL
  $rt.context.$twdb = require($tw.repl.twFolder + '/repl/twdb/twdb.js').$twdb;

	// Sidebar network status to REPL
	const { Netstat } = require($tw.repl.twFolder + '/repl/apps/netstat.js');
	$rt.context.Netstat = Netstat;
	$rt.context.netstat = new $rt.context.Netstat($rt, $tw);

	const promptText = $rt.getPrompt();
	$rt.setPrompt(' ');
	wrt($rt,'\n');

	const { Docsmgr } = require($tw.repl.twFolder + '/repl/apps/docsmgr.js');
	$rt.context.Docsmgr = Docsmgr;
	wrt($rt, `var docsmgr = new Docsmgr($rt, $tw)\n`); $rt.prompt();

	const { Dice } = require($tw.repl.twFolder + '/repl/apps/dice.js');
	$rt.context.Dice = Dice;
	wrt($rt, `var dice = new Dice($rt, $tw)\n`); $rt.prompt();

	const { Lightswitch } = require($tw.repl.twFolder + '/repl/apps/lightswitch.js');
	$rt.context.Lightswitch = Lightswitch;
	wrt($rt, `var lightswitch = new Lightswitch($rt, $tw)\n`); $rt.prompt();

	const { Iconic } = require($tw.repl.twFolder + '/repl/apps/iconic.js');
	$rt.context.Iconic = Iconic;
	wrt($rt, `var iconic = new Iconic($rt, $tw)\n`); $rt.prompt();

	const { Example5 } = require($tw.repl.twFolder + '/repl/apps/example5.js');
	$rt.context.Example5 = Example5;
	wrt($rt, `var requestcounter = new Example5($rt, $tw)\n`); $rt.prompt();

	$rt.setPrompt(promptText); $rt.prompt();


	$tw.repl.appTiddler = {
		title: 'REPL Applications',
		text: '' +
`<$button actions=<<websocket lightswitch>> > Light Switch </$button>

<$button actions=<<websocket iconic>> > Iconic! </$button>

<$button actions=<<websocket roomswitch>> > Light up a room! </$button>

<$button actions=<<websocket requestcounter>> > Example5 Tiddler </$button>

<$button actions=<<websocket dice>> > Dice </$button>


To install into any TiddlyWiki (single file or edition)<br/>
Drag/drop, import, save, restart - these two plugins:

 * [[WebSocket|$:/plugins/poc2go/websocket]] ~$:/plugins/poc2go/websocket<br/>
 * [[Die Images|$:/plugins/poc2go/dieimages]] ~$:/plugins/poc2go/dieimages

`,
	}
}
