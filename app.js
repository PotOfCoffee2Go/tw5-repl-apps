#!/usr/bin/env node

// -------------------
// Boot TiddlyWiki
function tiddlywiki() {
  const $tw = require('tiddlywiki').TiddlyWiki();
  $tw.boot.argv = [__dirname + '/server', // directory with 'tiddlers' sub-directory
    '--listen', 'port=8080', 'host=0.0.0.0' ];
  $tw.boot.boot(() => {
    $tw.syncer.logger.enable = false; // Stop dispatch msgs
    console.log(`Tiddlers ($tw) at ${$tw.boot.wikiTiddlersPath}`);
  })
  return $tw;
}
tiddlywiki();
