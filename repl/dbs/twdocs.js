/*\
title: ./repl/dbs/twdocs.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

A TiddlyWiki database for tw5-repl-apps documentation

\*/
"use strict";
var $twdocs; // Apps tiddler database

//<h2> Boot App TW Database </h2>
(function() {
  "use strict";
  if ($twdocs) { return $twdocs }

  // Boot the database so apps can use TW functions
  $twdocs = require('tiddlywiki').TiddlyWiki();
  $twdocs.boot.argv = [require('node:path').resolve(__dirname, 'twdocs')];
  $twdocs.boot.boot(() => {
    $twdocs.syncer.logger.enable = false; // Stop dispatch msgs
  })
})();

exports.$twdocs = $twdocs;
