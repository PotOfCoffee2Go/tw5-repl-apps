/*\
title: ./repl/apps/docsmgr.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

To start docsmgr - at REPL prompt
const { Docsmgr } = require($tw.repl.twFolder + '/repl/apps/docsmgr.js');
var docsmgr = new Docsmgr($rt, $tw)
*  (curently automated) see ./repl/apps/startup.js

<hr>

When in code only mode - copy/paste into a new tiddler:

Get <$button to="Docsmgr code" actions=<<websocket docsmgr codeDocs>> > full </$button> code docs <span>&nbsp;</span>
Get <$button to="Docsmgr code" actions=<<websocket docsmgr codeOnly>> > code </$button> only <br/>

\*/
"use strict";

/*
<h3> Docsmgr - Documentation Manager </h3>
*/
var $rt, $tw, self;
var $twdocs; // TiddlyWiki TW5-REPL-Apps documentation database

const path = require('node:path');

//<h2> Constructor </h2>
// Assign references to global values
// Assign the topic name of this app
// TW5-REPL-Apps docs are in TiddlyWiki on Node.js wiki used as database
//  tiddlywiki ./repl/docs &#45;&#45;listen port=8081 host=0.0.0.0
// Boot the wiki given TiddlyWikiFolder directory - one with 'tiddlywiki.info'
// Register this app to get connection, close, and message
//  calls from the WebSocket server
function Docsmgr(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw; self = this;

  this.topic = 'docsmgr';
  this.title = 'Docsmgr Tiddler'

  // Boot the docs database so can use TW functions and filters to access tiddlers
  $twdocs = require('tiddlywiki').TiddlyWiki();
  $twdocs.boot.argv = [path.resolve(__dirname, '../docs')];
  $twdocs.boot.boot(() => { }) // after boot finished

  // Register this module as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
};

/*
Functions called by WebSocket server when client socket connection state changes
*/
//<h2> connection(connected) </h2>
// Called when a WebSocket connects
//  send placeholder/default tiddler transcluded by plugin 'readme'
//   ie: readme text is `{{$:/poc2go/tw5-repl-apps/docs/list}}`
//  send tiddler 'Docsmgr code' of this JS code
Docsmgr.prototype.connection = function (connected) {
  const { writeToWiki } = connected;

  // Placeholder tiddler that calls this app for user/dev docs
  writeToWiki({
    title: '$:/poc2go/tw5-repl-apps/docs/list',
    tags: 'tra-docs',
    text: `Docs for <$button actions=<<websocket docsmgr user>> > Users </$button>&nbsp; or&nbsp; ` +
    `<$button actions=<<websocket docsmgr dev>> > Developers </$button>` +
    ``
  });
  
  // Create tiddler of this source code
  const { srcCodeTiddler } = require($tw.repl.twFolder + '/repl/utils/srcCodeTiddler.js');
  writeToWiki(srcCodeTiddler(this, __filename, false)); // true = returns only code blocks
}

//<h2> close(disconnected) </h2>
// Called when a WebSocket has closed
// Can do app specific resource cleanup >
// <<.note "Unable to reply as the WebSocket has already shutdown">>
Docsmgr.prototype.close = function (disconnected) {
  const { ws } = disconnected;
}

/*
Entry point to receive WebSocket requests
*/
//<h2> message(request) </h2>
// Check message is for this app
// Set default options if options not provided
// Based on the options - process the request
Docsmgr.prototype.message = function (request) {
  const { topic, writeToWiki, navToTitle }   = request;
  var   { options } = request;

  // Request is not for us - no options default to 'user'
  if (topic !== this.topic) { return false; }
  if (!options || options === '(none)') { options = 'user'; }

  // Run the request
  switch (options) {
    case 'user':    user(request);   return true;
    case 'dev':     dev(request);    return true;
    case 'remove':  remove(request); return true;
    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.twFolder + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
      navToTitle('Docsmgr code');
      return true;
    default:
      return false;
  }
}


/*
Functions called based on request options field
*/
//<h2> user(request) </h2>
// Get user documentation tiddlers from docs TW database 
function user(request) {
  const { writeToWiki } = request;

  // Send user docs tiddlers to client
  var docsTiddlers = JSON.parse($twdocs.wiki.getTiddlersAsJson('[tag[tra-docs-user]]'));
  writeToWiki(docsTiddlers);

  // Update readme transcluded tiddler {{$:/poc2go/tw5-repl-apps/docs/list}}
  writeToWiki({
    title: '$:/poc2go/tw5-repl-apps/docs/list',
    list: '$:/poc2go/tra/user/intro $:/poc2go/tra/user/install $:/poc2go/tra/user/usage',
    tags: 'tra-docs',
    text: `Docs for <$button actions=<<websocket docsmgr user>> > Users </$button>&nbsp; or&nbsp; ` +
    `<$button actions=<<websocket docsmgr dev>> > Developers </$button>&nbsp;` +
    `&nbsp; Can <$button actions=<<websocket docsmgr remove>> > remove </$button> documentaion tiddlers` +
      `\n\n!!! Received User Documentation - (${docsTiddlers.length}) tiddlers\n` +
      '<<tabs "[list[$:/poc2go/tw5-repl-apps/docs/list!!list]]" "$:/poc2go/tra/user/intro" "$:/state/tw5-repl-apps/docs/user-tabs" >>\n'
  });
}

//<h2> dev(request) </h2>
// Get developer documentation tiddlers from docs TW database 
function dev(request) {
  const { writeToWiki } = request;

  // Send user docs tiddlers to client
  var docsTiddlers = JSON.parse($twdocs.wiki.getTiddlersAsJson('[tag[tra-docs-dev]]'));
  writeToWiki(docsTiddlers);

  // Update readme transcluded tiddler {{$:/poc2go/tw5-repl-apps/docs/list}}
  writeToWiki({
    title: '$:/poc2go/tw5-repl-apps/docs/list',
    list: '$:/poc2go/tra/dev/intro $:/poc2go/tra/dev/install $:/poc2go/tra/dev/usage',
    tags: 'tra-docs',
    text: `Docs for <$button actions=<<websocket docsmgr user>> > Users </$button>&nbsp; or&nbsp; ` +
    `<$button actions=<<websocket docsmgr dev>> > Developers </$button>&nbsp;` +
    `&nbsp; Can <$button actions=<<websocket docsmgr remove>> > remove </$button> documentaion tiddlers` +
    `\n\n!!! Received Developer Documentation (${docsTiddlers.length}) tiddlers\n` +
    `\nSee Documentation Manager - Docsmgr code - ` +
    `<$button actions=<<websocket docsmgr codeDocs>> > full </$button> or <$button actions=<<websocket docsmgr codeOnly>> > code </$button> only` +
    '<<tabs "[list[$:/poc2go/tw5-repl-apps/docs/list!!list]]" "$:/poc2go/tra/dev/intro" "$:/state/tw5-repl-apps/docs/dev-tabs" >>\n'
  });
}

//<h2> remove(request) </h2>
function remove(request) {
  const { deleteTitles, writeToWiki } = request;

  // Send list of docs tiddlers to be deleted from client wiki
  var docsTitles = $twdocs.wiki.filterTiddlers('[tag[tra-docs]]');
  deleteTitles(docsTitles);

  // Update readme transcluded tiddler {{$:/poc2go/tw5-repl-apps/docs/list}}
  writeToWiki({
    title: '$:/poc2go/tw5-repl-apps/docs/list',
    list: '$:/poc2go/tra/dev/intro $:/poc2go/tra/dev/install $:/poc2go/tra/dev/usage',
    tags: 'tra-docs',
    text: `Docs for <$button actions=<<websocket docsmgr user>> > Users </$button>&nbsp; or&nbsp; ` +
    `<$button actions=<<websocket docsmgr dev>> > Developers </$button>` +
    `\n\n!!! Removed Documentation tiddlers from client wiki\n` +
    ``
  });
}

exports.Docsmgr = Docsmgr;
