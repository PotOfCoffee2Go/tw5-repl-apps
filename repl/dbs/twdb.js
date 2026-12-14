/*\
title: ./repl/dbs/twdb.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

A TiddlyWiki database for tw5-repl-apps

\*/
"use strict";
var $twdb; // Apps tiddler database

//<h2> Boot App TW Database </h2>
(function() {
  "use strict";
  if ($twdb) { return $twdb }

  // Boot the database so apps can use TW functions
  $twdb = require('tiddlywiki').TiddlyWiki();
  $twdb.boot.argv = [require('node:path').resolve(__dirname, 'twdb')];
  $twdb.boot.boot(() => {
    $twdb.syncer.logger.enable = false; // Stop dispatch msgs
  })
})();

exports.$twdb = $twdb;
