/*\
title: ./repl/utils/commander.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT
\*/ 
"use strict";

//const path = require('node:path');
//const cmdr = require(path.resolve( __dirname, './utils/commander.js')).commander;

/*
 * 
*/
// Call TW Commander with array of cmdz
// return text of result
function commander($rt, $tw, cmdz) {
	var outText = '';
	var commander = new $tw.Commander(
		cmdz,
		function(err) {
			if(err) {
				return 'Error: ' + err;
			}
			setTimeout(()=>$rt.prompt(), 200);
		},
		$tw.wiki,
		{ output: process.stdout, error: process.stderr }
	);
	commander.execute();
};

exports.commander = commander;
