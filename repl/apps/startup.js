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

exports.startApps = function ($rt) {
	const diceModule = '/repl/apps/dice.js';
	$rt.write(`const { Dice } = require($tw.repl.folder + '${diceModule}');\n`); $rt.prompt();
	$rt.write(`var dice = new Dice($rt, $tw)\n`); $rt.prompt();

	const exampleModule = '/repl/apps/example1.js';
	$rt.write(`const { Example1 } = require($tw.repl.folder + '${exampleModule}');\n`); $rt.prompt();
	$rt.write(`var example1 = new Example1($rt, $tw)\n`); $rt.prompt();
}
