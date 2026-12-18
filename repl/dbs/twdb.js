/*\
title: ./repl/dbs/twdb.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

A TiddlyWiki database for tw5-repl-apps code tiddlers

\*/
"use strict";
var $twdb; // Apps tiddler database

// Hack to prevent TW WebServer to display startup text
var prevLog;

function listening(server, nodeServer, servername) {
  $twdb.utils.log(`TiddlyWiki $twdb WebServer listening on port ${server.get('port')}`,'brown/orange');
  $twdb.utils.log = () => {};
  setTimeout(() => $twdb.utils.log = prevLog, 250);
}

//<h2> Boot TW Code Database </h2>
(function() {
  "use strict";
  if ($twdb) { return $twdb }

  // Boot the database so apps can use TW functions
  $twdb = require('tiddlywiki').TiddlyWiki();
  $twdb.boot.argv = [require('node:path').resolve(__dirname, 'twdb')];
  $twdb.boot.boot(() => {
    prevLog = $twdb.utils.log; 
    $twdb.syncer.logger.enable = false; // Stop dispatch msgs
    $twdb.hooks.addHook('th-server-command-post-start', listening);
  })
})();

exports.$twdb = $twdb;
