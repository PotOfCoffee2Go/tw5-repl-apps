/*\
title: ./repl/dbs/twcode.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

A TiddlyWiki database for tw5-repl-apps code tiddlers

\*/
"use strict";
var $twcode; // Apps tiddler database

// Hack to prevent TW WebServer to display startup text
var prevLog;

function listening(server, nodeServer, servername) {
  $twcode.utils.log(`TiddlyWiki $twcode WebServer listening on port ${server.get('port')}`,'brown/orange');
  $twcode.utils.log = () => {};
  setTimeout(() => $twcode.utils.log = prevLog, 250);
}

//<h2> Boot TW Code Database </h2>
(function() {
  "use strict";
  if ($twcode) { return $twcode }

  // Boot the database so apps can use TW functions
  $twcode = require('tiddlywiki').TiddlyWiki();
  $twcode.boot.argv = [require('node:path').resolve(__dirname, 'twcode')];
  $twcode.boot.boot(() => {
    prevLog = $twcode.utils.log; 
    $twcode.syncer.logger.enable = false; // Stop dispatch msgs
    $twcode.hooks.addHook('th-server-command-post-start', listening);
  })
})();

exports.$twcode = $twcode;
