/*\
title: ./repl/apps/example5.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

To start example5 - at REPL prompt
const { Example5 } = require($tw.repl.twFolder + '/repl/apps/example5.js');
var example5 = new Example5($rt, $tw)
*  (curently automated) see ./repl/apps/startup.js

<hr>

When in code only mode - copy/paste into a new tiddler:

<$button actions=<<websocket example5 run>> > Run </$button> Example5 <span>&nbsp;</span>
Get <$button to="Example5 code" actions=<<websocket example5 codeDocs>> > full </$button> code docs <span>&nbsp;</span>
Get <$button to="Example5 code" actions=<<websocket example5 codeOnly>> > code </$button> only <br/>

\*/
"use strict";

/*
<h3> Example5 - Broadcasting tiddlers </h3>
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
function Example5(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw; self = this;

  this.topic = 'example5';
  this.title = 'Example5 Tiddler'
  this.roomsPrefix = `$:/temp/${this.topic}/room/`;

  // Setup room title prefix
  //  (request.sender.room name will be added as a suffix)
  var { Rooms } = require($tw.repl.twFolder + '/repl/utils/rooms.js')
  this.rooms = new Rooms($rt, $tw, '$:/temp/example5/');

  // Register this module as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
  
  // Keeping a count of the number of times room has been broadcast
  this.broadcastCount = 0;
};

/*
Functions called by WebSocket server
*/
//<h2> connection(connected) </h2>
// Called when a WebSocket connects
//  send placeholder/default tiddler that calls this app
//  send tiddler 'Example5 code' of this JS code
Example5.prototype.connection = function (connected) {
  const { addToWiki, writeToWiki } = connected;

  // Add a placeholder tiddler that calls this app
  //  (unless the tiddler already exists)
  addToWiki({ title: this.title, text: `<<websocket ${this.topic}>>` });
  
  // Create tiddler of this source code
  const { srcCodeTiddler } = require($tw.repl.twFolder + '/repl/utils/srcCodeTiddler.js');
  writeToWiki(srcCodeTiddler(this, __filename, false)); // true = returns only code blocks
}

//<h2> close(disconnected) </h2>
// Called when a WebSocket has closed
Example5.prototype.close = function (disconnected) {
  const { ws } = disconnected;
}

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
Example5.prototype.message = function (request) {
  const { topic, writeToWiki }   = request;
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
    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.twFolder + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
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
    title: 'Example5 Tiddler',
    created:  $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    ex5scrollTo: 'no',
    text: '' +
`This main tiddler is from the server - it transcludes the broadcasted room (tiddler):

<div style="border:1px solid;border-radius:8px;padding:0 .5em 0 .5em;"> 

{{||${self.rooms.broadcastTitle(request)}}}

</div>

See [[Example5 code]]
` };
}

//<h2> broadcastText(request) </h2>
// Broadcast WikiText displaying the broadcast tiddler title and count of requests
function broadcastText(request) {
  return '' +
`This broadcasted room (tiddler) is: @@font-family:monospace; [[${self.rooms.broadcastTitle(request)}]]@@

Send another <$button actions=<<websocket example5 run>> > request </$button>

Room broadcasted @@background:aliceblue;color:black;font-size:1.2em;border:1px solid;padding:0 .3em 0 .3em;
 ${++self.broadcastCount}@@ times!!!
`;
}

exports.Example5 = Example5;
