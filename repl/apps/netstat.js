/*\
title: ./repl/apps/netstat.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

\*/
"use strict";

// Global
var $rt, $tw;

// --------------------------------------
// Example module - $rt is REPL runtime, $tw is server-side wiki
function Netstat(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw;

  this.topic = 'netstat'; this.name  = 'System Network status';

  const { Room } = require($tw.repl.twFolder + '/repl/utils/room.js');
  this.rooms = {};
  this.rooms.allclients = new Room('allclients');
  
  // Register this module as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
};

// --------------------------------------
// Optional - called when a WebSocket connects
// Update sidebar with connect time and number of users
Netstat.prototype.connection = function (request) {
  const { writeToWiki, addToWiki } = request;
  this.rooms.allclients.add(request);
  // Running Applications
  writeToWiki([
    $tw.repl.appTiddler,
    {
      title: '$:/temp/repl/netstat/connected',
      text: `${$tw.utils.stringifyDate(new Date())}`
    },
    {
      title: '$:/temp/repl/netstat/SideBarSegment',
      'list-before': '$:/core/ui/SideBarSegments/page-controls',
      tags: '$:/tags/SideBarSegment',
      text: 'Connected at ' +
      '<$view tiddler="$:/temp/repl/netstat/connected" format="date" template="hh12:0mmam"/> ' +
      `- Users: {{$:/temp/repl/netstat/users}}` +
      '<br/>[[Applications|REPL Applications]]'
  }
  ]);

  addToWiki([
    {
      title: 'Dice Table',
      text: `<$button actions=<<websocket dice>> > Play Dice </$button>&nbsp;`
    },
    {
      title: 'Example 1 - Lights out!',
      text: `<$button actions=<<websocket lightswitch>> > Light Switch Example </$button>&nbsp;`
    }
  ]);

  this.rooms.allclients.broadcast({
    title: '$:/temp/repl/netstat/users',
    text: `${$tw.repl.wss.clients.size}`
  })
}

// Optional - called when a WebSocket has closed
//   can not reply as connect gone
// Update number of connected users for all other clients
Netstat.prototype.close = function (request) {
  const { ws } = request;
  this.rooms.allclients.close(ws);
  this.rooms.allclients.broadcast({
    title: '$:/temp/repl/netstat/users',
    text: `${$tw.repl.wss.clients.size}`
  })
}

// --------------------------------------
// Entry point - receive WebSocket request
// 'run(request)' - return true == processed, false == not processed 
Netstat.prototype.run = function (request) {
  // Example of ALL request values and reply functions
  // actions=<<websocket 'example1' 'on'>>
  //     route, topic, options
  // Request values - strings
  const { route, topic, options } = request;

  // Request sender - JS object of requesting tiddler's fields
  //  (except 'text' - ie: skinny)
  const { sender } = request;

  // Functions to reply to client's request (can call multiple times)
  // Reply functions taking a tiddler title
  const { openStory, closeStory, navToTitle, deleteTitle } = request;

  // Write to client's wiki given a JS object of tiddler fields
  const { writeToWiki } = request;
  
  // Rarely used - low-level client WebSocket instance
  // Socket connection to the client
  //  (Note: the WebSocket Server is at $tw.repl.wss)
  // See https://github.com/websockets/ws
  const { ws } = request;

  // -------------------
  // Process request

  // Request is not for us
  if (topic !== this.topic) { return false; }

  // No options - display applications
  if (!options || options === '(none)') {

    return true;
  }

  // Update 'this' state with fields from tiddler sending request
  // There may be multiple connections, some with light on while
  //  others have light off. Get light setting from sender tiddler

// this.light = sender.light ? sender.light : 'on'

/*
  // Route the request for processing
  const option = options;
  switch (option) {
    case 'on':     this.lightOn(request);     return true;
    case 'off':    this.lightOff(request);    return true;
    case 'toggle': this.lightToggle(request); return true;
    default: return false;
  }
*/
}

exports.Netstat = Netstat;

