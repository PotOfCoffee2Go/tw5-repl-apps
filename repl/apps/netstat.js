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
/*
    'ICONS\n' +
    'COLLECTION: Xnix Circular Interface Icons\n' +
    'LICENSE: CC Attribution License\n' +
    'AUTHOR: Ankush Syal\n' +
    'https://www.svgrepo.com/svg/520627/check\n' +
    'https://www.svgrepo.com/svg/520631/circle-cross\n' +
*/
    {
      title: '$:/temp/repl/netstat/SideBarSegment',
      'list-before': '$:/core/ui/SideBarSegments/page-controls',
      tags: '$:/tags/SideBarSegment',
      text: '<div style="display:flex;">\n' +
        '<div style="gap:10px;margin-top:.4em;">{{$:/temp/repl/netstat/SideBarSegment!!check}}</div>\n' +
        '<div style="gap:10px;"> @@.ptg-mono {{$:/poc2go/repl/ws/url!!currentWsUrl}}@@<br/>\n' +
        ' Connected at\n' +
        ' <$view tiddler="$:/temp/repl/netstat/connected" format="date" template="hh12:0mmam"/>\n' +
        ' | Users: {{$:/temp/repl/netstat/users}}<br/> [[Server Applications|REPL Applications]]</div>\n' +
        '</div>\n',
      check: '<svg width="32px" height="32px" viewBox="0 -0.5 25 25" fill="#000000" xmlns="http://www.w3.org/2000/svg" stroke="#ffffff"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path fill-rule="evenodd" clip-rule="evenodd" d="M5.5 12.0002C5.50024 8.66068 7.85944 5.78639 11.1348 5.1351C14.4102 4.48382 17.6895 6.23693 18.9673 9.32231C20.2451 12.4077 19.1655 15.966 16.3887 17.8212C13.6119 19.6764 9.91127 19.3117 7.55 16.9502C6.23728 15.6373 5.49987 13.8568 5.5 12.0002Z" stroke="#69f79f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M9 12.0002L11.333 14.3332L16 9.66724" stroke="#69f79f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path> </g></svg>',
      circlecross: '<svg width="32px" height="32px" viewBox="0 -0.5 25 25" fill="#000000" xmlns="http://www.w3.org/2000/svg" stroke="#f25f5f"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path fill-rule="evenodd" clip-rule="evenodd" d="M5.5 12.0002C5.50024 8.66068 7.85944 5.78639 11.1348 5.1351C14.4102 4.48382 17.6895 6.23693 18.9673 9.32231C20.2451 12.4077 19.1655 15.966 16.3887 17.8212C13.6119 19.6764 9.91127 19.3117 7.55 16.9502C6.23728 15.6373 5.49987 13.8568 5.5 12.0002Z" stroke="#f25f5f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M9.34477 14.0937C9.05182 14.3866 9.05173 14.8614 9.34457 15.1544C9.63741 15.4473 10.1123 15.4474 10.4052 15.1546L9.34477 14.0937ZM13.0302 12.5306C13.3232 12.2377 13.3233 11.7629 13.0304 11.4699C12.7376 11.177 12.2627 11.1769 11.9698 11.4697L13.0302 12.5306ZM11.9695 11.47C11.6767 11.763 11.6769 12.2379 11.9699 12.5307C12.2629 12.8235 12.7378 12.8233 13.0305 12.5303L11.9695 11.47ZM15.6545 9.90427C15.9473 9.61127 15.9471 9.1364 15.6541 8.84361C15.3611 8.55083 14.8862 8.55101 14.5935 8.84402L15.6545 9.90427ZM13.0302 11.4697C12.7373 11.1769 12.2624 11.177 11.9696 11.4699C11.6767 11.7629 11.6768 12.2377 11.9698 12.5306L13.0302 11.4697ZM14.5948 15.1546C14.8877 15.4474 15.3626 15.4473 15.6554 15.1544C15.9483 14.8614 15.9482 14.3866 15.6552 14.0937L14.5948 15.1546ZM11.9696 12.5304C12.2624 12.8233 12.7373 12.8234 13.0302 12.5306C13.3232 12.2377 13.3233 11.7629 13.0304 11.4699L11.9696 12.5304ZM10.4054 8.84392C10.1126 8.55097 9.63772 8.55088 9.34477 8.84371C9.05182 9.13655 9.05173 9.61143 9.34457 9.90437L10.4054 8.84392ZM10.4052 15.1546L13.0302 12.5306L11.9698 11.4697L9.34477 14.0937L10.4052 15.1546ZM13.0305 12.5303L15.6545 9.90427L14.5935 8.84402L11.9695 11.47L13.0305 12.5303ZM11.9698 12.5306L14.5948 15.1546L15.6552 14.0937L13.0302 11.4697L11.9698 12.5306ZM13.0304 11.4699L10.4054 8.84392L9.34457 9.90437L11.9696 12.5304L13.0304 11.4699Z" fill="#f25f5f"></path> </g></svg>',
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
  const { openStory, closeStory, navToTitle, deleteTitles } = request;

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

