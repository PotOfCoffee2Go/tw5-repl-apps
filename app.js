#!/usr/bin/env node

// -------------------
// Boot TiddlyWiki
function tiddlywiki() {
  const $tw = require('tiddlywiki').TiddlyWiki();
  $tw.boot.argv = [__dirname, // directory with 'tiddlers' sub-directory
    '--listen', 'port=8080', 'host=0.0.0.0',
    'username=kim','password=saywhat?'
  ];
  $tw.boot.boot(() => {
    $tw.syncer.logger.enable = false; // Stop dispatch msgs
    console.log(`Tiddlers ($tw) at ${$tw.boot.wikiTiddlersPath}`);
  })
  return $tw;
}
const $tw = tiddlywiki();
