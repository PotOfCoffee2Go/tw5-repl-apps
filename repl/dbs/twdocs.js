/*\
title: ./repl/dbs/twdocs.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

A TiddlyWiki database for tw5-repl-apps code tiddlers

\*/
"use strict";
var $twdocs; // Apps tiddler database

// Hack to prevent TW WebServer to display startup text
var prevLog;

function listening(server, nodeServer, servername) {
  $twdocs.utils.log(`TiddlyWiki $twdocs WebServer listening on port ${server.get('port')}`,'brown/orange');
  $twdocs.utils.log = () => {};
  setTimeout(() => $twdocs.utils.log = prevLog, 250);
}

//<h2> Boot TW Code Database </h2>
(function() {
  "use strict";
  if ($twdocs) { return $twdocs }

  // Boot the database so apps can use TW functions
  $twdocs = require('tiddlywiki').TiddlyWiki();
  $twdocs.boot.argv = [require('node:path').resolve(__dirname, 'twdocs')];
  $twdocs.boot.boot(() => {
    prevLog = $twdocs.utils.log; 
    $twdocs.syncer.logger.enable = false; // Stop dispatch msgs
    $twdocs.hooks.addHook('th-server-command-post-start', listening);
  })
})();

exports.$twdocs = $twdocs;
