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
	const promptText = $rt.getPrompt();
	$rt.setPrompt(' ');
	wrt($rt,'\n');
	const netstatApp = '/repl/apps/netstat.js';
	wrt($rt, `const { Netstat } = require($tw.repl.twFolder + '${netstatApp}')\n`); $rt.prompt();
	wrt($rt, `var netstat = new Netstat($rt, $tw)\n`); $rt.prompt();

	const diceApp = '/repl/apps/dice.js';
	wrt($rt, `const { Dice } = require($tw.repl.twFolder + '${diceApp}')\n`); $rt.prompt();
	wrt($rt, `var dice = new Dice($rt, $tw)\n`); $rt.prompt();

	const example1App = '/repl/apps/example1.js';
	wrt($rt, `const { Example1 } = require($tw.repl.twFolder + '${example1App}')\n`); $rt.prompt();
	wrt($rt, `var lightswitch = new Example1($rt, $tw)\n`); $rt.prompt();

	const example2App = '/repl/apps/example2.js';
	wrt($rt, `const { Example2 } = require($tw.repl.twFolder + '${example2App}')\n`); $rt.prompt();
	wrt($rt, `var icons = new Example2($rt, $tw)\n`); $rt.prompt();

	const example4App = '/repl/apps/example4.js';
	wrt($rt, `const { Example4 } = require($tw.repl.twFolder + '${example4App}')\n`); $rt.prompt();
	wrt($rt, `var roomswitch = new Example4($rt, $tw)\n`);

	const example5App = '/repl/apps/example5.js';
	wrt($rt, `const { Example5 } = require($tw.repl.twFolder + '${example5App}')\n`); $rt.prompt();
	wrt($rt, `var requestcounter = new Example5($rt, $tw)\n`); $rt.prompt();

	$rt.setPrompt(promptText); $rt.prompt();


	$tw.repl.appTiddler = {
		title: 'REPL Applications',
		text: `
[[Lights out!|Example 1 - Lights out!]]

[[You talkin' to me!?|Example2 - You talkin' to me!?]]

[[Light up a room!|Example 4 - Light up a room!]]

<$button actions=<<websocket example5 show>> > Example5 </$button>

[[Dice Table]]

To install into any TiddlyWiki (single file or edition)<br/>
Drag/drop, import, save, restart - these two plugins:

 * [[WebSocket|$:/plugins/poc2go/websocket]] ~$:/plugins/poc2go/websocket<br/>
 * [[Die Images|$:/plugins/poc2go/dieimages]] ~$:/plugins/poc2go/dieimages

`,
	}
}
