/*\
title: ./repl/apps/example3.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

To start TBD example - at REPL prompt
const { Example3 } = require($tw.repl.folder + '/repl/apps/example3.js');
var a_var_name = new Example3($rt, $tw)
*  (curently automated) see ./repl/apps/startup.js

<$button actions=<<websocket Example3 TBD>> > get example3 tiddler </$button>

\*/
// Global
var $rt, $tw;
// Constructor
function Example3(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw;
  this.topic = 'roomswitch';

  // Setup room to tiddler '$:/temp/example3/'
  //  (request.sender.room name will be added as a suffix)
  var { Rooms } = require($tw.repl.twFolder + '/repl/utils/rooms.js')
  this.rooms = new Rooms($rt, $tw, '$:/temp/example3/');

  // Register this module as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
};

