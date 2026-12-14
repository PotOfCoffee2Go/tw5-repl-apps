/*\
title: ./repl/dbs/twcode.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

A TiddlyWiki database for tw5-repl-apps code tiddlers

\*/
"use strict";
var $twcode; // Apps tiddler database

//<h2> Boot TW Code Database </h2>
(function() {
  "use strict";
  if ($twcode) { return $twcode }

  // Boot the database so apps can use TW functions
  $twcode = require('tiddlywiki').TiddlyWiki();
  $twcode.boot.argv = [require('node:path').resolve(__dirname, 'twcode')];
  $twcode.boot.boot(() => {
    $twcode.syncer.logger.enable = false; // Stop dispatch msgs
  })
})();

exports.$twcode = $twcode;
