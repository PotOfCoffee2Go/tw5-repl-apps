/*\
title: ./repl/startup.js
type: application/javascript
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

Add REPL applications here!
Update this function to start applications in the REPL context

Add the app to './repl/dbs/twdb/tiddlers/REPL Applications' 
to display the app as being available to users.
\*/
"use strict";
// Shortcuts
const TCLR = 2; // default text color
const path = require('node:path');

const { log } = console; const { stdout } = process;
const hue = (txt, code=214) => `\x1b[38;5;${code}m${txt}\x1b[0m`;
const wrt = ($rt, txt, code=TCLR) => { 
	stdout.write(`\x1b[38;5;${code}m`);
	$rt.write(txt);
	stdout.write(`\x1b[0m`);
}

// note: $tw is the server-side WebServer tiddlywiki
exports.startApps = function ($rt, $tw) {
	// lockdown WebServer's tiddlywiki ($tw) - will be using $twdb instead
	lockdownWebServer($rt, $tw);

	// --------- TW Databases ---------
	// Create the references to $twdb - TiddlyWiki wiki used by TW5 REPL Apps
	const $twdb = require(path.resolve(__dirname, './dbs/twdb.js')).$twdb;
	$twdb.repl = $tw.repl; $rt.context.$twdb = $twdb;

	// References to $twdocs - TiddlyWiki wiki used by Docsmgr
	const $twdocs = require(path.resolve(__dirname, './dbs/twdocs.js')).$twdocs;
	$twdocs.repl = $tw.repl; $rt.context.$twdocs = $twdocs;

	// --------- Startup Apps ---------
	// Sidebar network status
	const { Sidebar } = require(path.resolve(__dirname, './apps/sidebar.js'));
	$rt.context.Sidebar = Sidebar;
	$rt.context.sidebar = new $rt.context.Sidebar($rt, $twdb);

	// Temporarily set REPL prompt to a space
	const promptText = $rt.getPrompt(); $rt.setPrompt(' '); wrt($rt,'\n');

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

	// Restore original REPL prompt
	$rt.setPrompt(promptText); $rt.prompt();
	// --------------------------------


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
}
