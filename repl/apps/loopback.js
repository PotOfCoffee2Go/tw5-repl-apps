/*
 * Restart server - then paste at prompt:
const { Loopback } = require(path.resolve(__dirname, './apps/loopback.js'))
var loopback = new Loopback($rt, $twdb)
*/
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
  var { topic, options, writeToWiki, navToTitle } = request;

  // Request is not for us
  if (topic !== this.topic) { return false; }

  // Display request on server's console - (redisplay the prompt when done)
//  console.log('loopback request:'); console.dir(request); $rt.prompt();

  // Send main tiddler to client
  writeToWiki({
    title: this.title,
    text: 'Loopback Message from client:\n\n' +
      '`<$button actions=<<websocket loopback>> > send loopback request </$button>`\n\n' +
      '<$button actions=<<websocket loopback>> > send loopback request </$button>\n\n' +
      '\n```json\n' +
      JSON.stringify(request, null, 2) +
      '\n```\n'
   })

   // Have client open and navigate to app's main tiddler
   navToTitle(this.title);
}

// Export module constructor
exports.Loopback = Loopback;
