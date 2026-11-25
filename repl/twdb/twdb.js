/*\
title: ./repl/twdb/twdb.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

A TiddlyWiki databae for tw5-repl-apps

\*/
"use strict";
var $twdb; // Apps tiddler database

//<h2> Boot App TW Database </h2>
(function() {
  "use strict";
  if ($twdb) { return $twdb }

  const path = require('node:path');
  // Boot the docs database so can use TW functions and filters to access tiddlers
  $twdb = require('tiddlywiki').TiddlyWiki();
  $twdb.boot.argv = [path.resolve(__dirname)];
  $twdb.boot.boot(() => { }) // after boot finished
})();

exports.$twdb = $twdb;
