/*\
title: Loopback Tutorial
source: ./repl/apps/loopback.js
constructor: Loopback
topic: loopback
options: init
type: application/javascript
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

Temporarily place:
 `<$button actions=<<websocket loopback>> > show message </$button>`
 in a tiddler - when pressed will display the values of the message
 received by the server for that tiddler

\*/
"use strict";
var $rt, $tw, self;

// Constructor
function Loopback(_$rt, _$tw) {
  // Set handy global vars
  $rt = _$rt; $tw = _$tw; self = this;

  // Two common variables - topic and tiddler title
  this.topic = 'loopback';
  this.title = 'Loopback Tutorial';

  // Register this app as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
};

// Called by WebSocket Server with requests from clients
Loopback.prototype.message = function (request) {
  // Values and functions in request we're going to use
  const { topic, options, writeToWiki, navToTitle } = request;

  // Request is not for us
  if (topic !== this.topic) { return false; }

  // Display request on server's console - (redisplay the prompt when done)
  // console.log('loopback request:'); console.dir(request); $rt.prompt();

  switch (options) {
    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.path + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
      navToTitle('Loopback code');
      return true;
    default:  // Send main tiddler to client showing request values
      writeToWiki({
        title: this.title,
        text: 'Loopback Message from client:\n\n' +
          '`<$button actions=<<websocket loopback>> > send loopback request </$button>`\n\n' +
          '<$button actions=<<websocket loopback>> > send loopback request </$button>&nbsp;' +
          '<$button actions=<<websocket loopback codeDocs>> > code </$button>\n\n' +
          '\n```json\n' +
          JSON.stringify(request, null, 2) +
          '\n```\n'
       })
      // Have client open and navigate to app's main tiddler
      navToTitle(this.title);
      return true;
  }
}

// Export module constructor
exports.Loopback = Loopback;
