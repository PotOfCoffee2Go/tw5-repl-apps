/*\
title: ./repl/apps/counter.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

To start counter - at REPL prompt
const { Counter } = require($tw.repl.path + '/repl/apps/counter.js');
const counter = new Counter($rt, $twdb)
*  (curently automated) see ./repl/startup.js

<hr>

When in code only mode - copy/paste into a new tiddler:

<$button actions=<<websocket counter run>> > Run </$button> Counter <span>&nbsp;</span>
Get <$button to="Counter code" actions=<<websocket counter codeDocs>> > full </$button> code docs <span>&nbsp;</span>
Get <$button to="Counter code" actions=<<websocket counter codeOnly>> > code </$button> only <br/>

\*/
"use strict";
const path = require('node:path');

/*
<h3> Counter - Broadcasting tiddlers </h3>
*/
var $rt, $tw, self;

//<h2> Constructor </h2>
// Assign references to global values
// Assign the topic name of this app
// Specify the prefix tiddler title for rooms
//  the room name is appended to this title prefix
// Register this app to get connection, close, and message
//  calls from the WebSocket server
// Variable that increments every time a request is received
function Counter(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw; self = this;

  this.topic = 'counter';
  this.title = 'Counter Tiddler'
  this.roomsPrefix = `$:/temp/${this.topic}/room/`;

  // Setup room title prefix
  //  (request.sender.room name will be added as a suffix)
  const { Rooms } = require(path.resolve(__dirname, '../utils/rooms.js'));
  this.rooms = new Rooms($rt, $tw, '$:/temp/counter/');

  // Register this module as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
  
  // Keeping a count of the number of times room has been broadcast
  this.broadcastCount = 0;
};

//<h2> message(request) </h2>
/*
Entry point to receive WebSocket requests
 return true == processed, false == not processed 
 For example of ALL values and reply functions in 'request'
 See './repl/apps/template.js'
 This app only uses a single room
  - so forcing room name to be 'request-count'
*/
// Check message is for this app
// Set default options if options not provided
// Place room name in the requesting sender tiddler 'room' field
// Join the room in case not already joined
// Based on the options - process the request
Counter.prototype.message = function (request) {
  const { topic, writeToWiki, navToTitle } = request;
  var   { options } = request;

  // Request is not for us - no options default to 'run'
  if (topic !== this.topic) { return false; }
  if (!options || options === '(none)') { options = 'run'; }

  // Join room - room name specified in request.sender.room
  // This app has only a single room - so override sender's room
  // Insure we are joined to the room
  request.sender.room = 'request-count'
  this.rooms.join(request);

  // Run the request
  switch (options) {
    case 'run':
      run(request);
      return true;
    // Send tiddler 'Counter code' of this JavaScript file 
    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.path + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
      navToTitle('Counter code');
      return true;
    default:
      return false;
  }
}

//<h2> run(request) </h2>
// Process the request
// Notice function is not a 'prototype' - like others above
// So only available to this app
// <<.tip "'self' can be used if need access to the app's instance<br/>
// 'self' __is__ equivelent to '''this'''">>
function run (request) {
  const { writeToWiki, navToTitle } = request;

  // Create main tiddler that transcludes the broadcast tiddler
  //  is common to have the main tiddler content vary
  //  based on 'request.sender' fields
  var tiddler = mainTiddler(request);

  // Write the main tiddler to wiki
  writeToWiki(tiddler);

  // If request came from another tiddler - scroll to main tiddler
  if (!request.sender.ex5scrollTo || request.sender.ex5scrollTo === 'yes') {
    navToTitle(tiddler.title);
  }

  // Broadcast room (tiddler) with the request counter
  self.rooms.broadcast(request, broadcastText(request));
}

//<h2> mainTiddler(request) </h2>
function mainTiddler (request) {
  return {
    title: 'Counter Tiddler',
    created:  $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    ex5scrollTo: 'no',
    text: '' +
`This main tiddler is from the server - it transcludes the broadcasted room (tiddler):

<div style="border:1px solid;border-radius:8px;padding:0 .5em 0 .5em;"> 

{{||${self.rooms.broadcastTitle(request)}}}

</div>
` };
}

//<h2> broadcastText(request) </h2>
// Broadcast WikiText displaying the broadcast tiddler title and count of requests
function broadcastText(request) {
  return '' +
`This broadcasted room (tiddler) is: @@font-family:monospace; [[${self.rooms.broadcastTitle(request)}]]@@

Send another <$button actions=<<websocket counter run>> > request </$button>

Room broadcasted @@background:aliceblue;color:black;font-size:1.2em;border:1px solid;padding:0 .3em 0 .3em;
 ${++self.broadcastCount}@@ times!!!
`;
}

exports.Counter = Counter;
