/*\
title: ./repl/apps/puller.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

To start puller - at REPL prompt
const { Puller } = require($tw.repl.path + '/repl/apps/puller.js');
const puller = new Puller($rt, $twdb)
*  (curently automated) see ./repl/startup.js

\*/
"use strict";
const path = require('node:path');

/*
<h3> Puller - Getting Tiddlers from client wiki </h3>
*/
var $rt, $tw, self;

//<h2> Constructor </h2>
// Assign references to global values
// Assign the topic name of this app
// Register this app to get messages from clients
function Puller(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw; self = this;

  this.topic = 'puller';

  // Register this module as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
};

//<h2> message(request) </h2>
/*
Entry point to receive WebSocket requests
 return true == processed, false == not processed 
*/
// Check message is for this app
// Set default options if options not provided
// Based on the options - process the request
Puller.prototype.message = function (request) {
  const { topic, writeToWiki, navToTitle } = request;
  var   { options } = request;

  // Request is not for us - no options default to 'run'
  if (topic !== this.topic) { return false; }
  if (!options || options === '(none)') { options = 'init'; }

  // Run the request
  switch (options) {
    case 'init':  initApp(request);       return true;
    case 'clear': clearTiddlers(request); return true;
    case 'get':   getTiddlers(request);   return true;
    case 'got':   gotTiddlers(request);   return true;
    // Send tiddler 'Puller code' of this JavaScript file 
    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.path + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
      navToTitle('Puller code');
      return true;
    default:
      return false;
  }
}

/*
Request tiddlers from the client wiki
*/
// Using the values of request tiddler for routing
// Set filter of the tiddlers to get from client wiki
// Set options to call function to process tiddlers received
// Get tiddlers matching filter from the client wiki
function getTiddlers(request) {
  const { getFromWiki } = request;
  request.filter = '[prefix[New ]]';
  request.options = 'got';
  getFromWiki(request);
}

/*
Process tiddlers received from the client wiki
*/
// Remove socket from request - looks ugly
// Create tiddler that is transcluded in the main tidder
//  witch displays the result of the request for 'New ' tiddlers
// Send the result tiddler to the client
function gotTiddlers(request) {
  const { writeToWiki } = request;
  delete request.ws; // keeps display cleaner
  const gotTiddler = {
    title: 'Got puller tiddler',
    created:  $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    type: 'text/vnd.tiddlywiki',
    text: '<$button actions=<<websocket puller clear>> > Clear </$button><br/>\n' + 
      '\n```json\n' +
      JSON.stringify(request, null, 2) +
      '\n```\n'
  }
  writeToWiki(gotTiddler);
}

/*
Clear previous results received from the client wiki
*/
// Remove the tiddler that is transcluded by the main tiddler
function clearTiddlers(request) {
  const { deleteTitles } = request;
  deleteTitles('Got puller tiddler');
}

/*
Create, send, and navigate to the app's main tiddler
*/
// Note that 'Got puller tiddler' is transcluded which 
//  has the result of the tiddler(s) received
function initApp(request) {
  const { writeToWiki, navToTitle } = request;
  const mainTiddler = {
    title: 'Get tiddlers from client',
    created:  $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    type: 'text/vnd.tiddlywiki',
    text: '' +
`<$button actions=<<websocket puller get>> > Get tiddlers with prefix of 'New ' </$button>&nbsp;
<$button actions=<<websocket puller codeDocs>> > Puller code </$button>

{{Got puller tiddler}}
`,
  }
  writeToWiki(mainTiddler);
  navToTitle(mainTiddler.title);
}

// Export app module
exports.Puller = Puller;
