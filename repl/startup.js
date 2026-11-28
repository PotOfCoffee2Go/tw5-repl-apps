/*\
title: ./repl/startup.js
type: application/javascript
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

Add REPL applications here!
Update this function to start applications in REPL context
Use $rt.write() to show on the console - preferred
or $rt.context to not show (see Netstat for example)
\*/
"use strict";
// Shortcuts
const TCLR = 2; // default text color

const { log } = console;
const { stdout } = process;
const hue = (txt, code=214) => `\x1b[38;5;${code}m${txt}\x1b[0m`;
const wrt = ($rt, txt, code=TCLR) => { stdout.write(`\x1b[38;5;${code}m`);$rt.write(txt);stdout.write(`\x1b[0m`); }

exports.startApps = function ($rt, $tw) {
	
	// Prevent changes to Webserver wiki unless --listen param 'unlock=yes'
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

  // Create the reference to TiddlyWiki used by TW5 REPL Apps
  const $twdb = require($tw.repl.path + '/repl/twdb/twdb.js').$twdb;
  $twdb.repl = $tw.repl;
  $rt.context.$twdb = $twdb;

	// Sidebar network status, WebSocket URL and link to to $tw.repl.appTiddler (below)
	const { Netstat } = require($tw.repl.path + '/repl/apps/netstat.js');
	$rt.context.Netstat = Netstat;
	$rt.context.netstat = new $rt.context.Netstat($rt, $twdb);

	// Temporarily set REPL prompt to a space
	const promptText = $rt.getPrompt();
	$rt.setPrompt(' ');
	wrt($rt,'\n');

	// REPL Apps

	const { Docsmgr } = require($tw.repl.path + '/repl/apps/docsmgr.js');
	$rt.context.Docsmgr = Docsmgr;
	wrt($rt, `const docsmgr = new Docsmgr($rt, $twdb)\n`); $rt.prompt();

	const { PluginMaker } = require($tw.repl.path + '/repl/apps/pluginmaker.js');
	$rt.context.PluginMaker = PluginMaker;
	wrt($rt, `const pluginMaker = new PluginMaker($rt, $twdb)\n`); $rt.prompt();

	const { Dice } = require($tw.repl.path + '/repl/apps/dice.js');
	$rt.context.Dice = Dice;
	wrt($rt, `const dice = new Dice($rt, $twdb)\n`); $rt.prompt();

	const { Lightswitch } = require($tw.repl.path + '/repl/apps/lightswitch.js');
	$rt.context.Lightswitch = Lightswitch;
	wrt($rt, `const lightswitch = new Lightswitch($rt, $twdb)\n`); $rt.prompt();

	const { Iconic } = require($tw.repl.path + '/repl/apps/iconic.js');
	$rt.context.Iconic = Iconic;
	wrt($rt, `const iconic = new Iconic($rt, $twdb)\n`); $rt.prompt();

	const { Example5 } = require($tw.repl.path + '/repl/apps/example5.js');
	$rt.context.Example5 = Example5;
	wrt($rt, `const requestcounter = new Example5($rt, $twdb)\n`); $rt.prompt();

	// Restore original REPL prompt
	$rt.setPrompt(promptText); $rt.prompt();

	// Tiddler displayed when sidebar 'Server Applications' clicked
	$tw.repl.appTiddler = {
		title: 'REPL Applications',
		text: '' +
`<$button actions=<<websocket lightswitch>> > Light Switch </$button>

<$button actions=<<websocket iconic>> > Iconic! </$button>

<$button actions=<<websocket roomswitch>> > Light up a room! </$button>

<$button actions=<<websocket requestcounter>> > Example5 Tiddler </$button>

<$button actions=<<websocket dice>> > Dice </$button>


To install into any TiddlyWiki (single file or edition)<br/>
Drag/drop, import, save, restart - plugin:

 * [[WebSocketClient|$:/plugins/poc2go/websocket/client]] ~$:/plugins/poc2go/websocket

`,
	}
}
