/*\
title: ./repl/apps/sidebar.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

Sidebar segment above the page controls display connection
 status and number of users connected to the system

\*/
"use strict";

// Global
var $rt, $tw;

/*
Constructor
$rt is REPL runtime, $tw is $twdb wiki
*/
function Sidebar(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw;

  this.topic = 'sidebar';
  this.name  = 'System Network status';
  
  // Copy of all connected clients 'request' object
  this.clients = [];

  // Register this module as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
};

/*
Called when a WebSocket connects
Update sidebar with connect time and number of users
*/
Sidebar.prototype.connection = function (connected) {
  const { writeToWiki, addToWiki } = connected;
  $tw.repl.appTiddler = JSON.parse($tw.wiki.getTiddlerAsJson('REPL Applications'));
  writeToWiki([ $tw.repl.appTiddler, sidebarSideBar(), connectDateTime() ]);

  this.join(connected);
  this.broadcast({title:'$:/temp/allclients/users', text: $tw.repl.wss.clients.size.toString()});
}

/*
Called when a WebSocket has closed
  can not reply as connect gone
  update number of connected users for all other clients
*/
Sidebar.prototype.close = function (disconnected) {
  const { ws } = disconnected;
  this.leave(ws);
  this.broadcast({title:'$:/temp/allclients/users', text: $tw.repl.wss.clients.size.toString()});
}

/*
Message used to send Sidebar's code file 
*/
Sidebar.prototype.message = function (request) {
  const { topic, writeToWiki, navToTitle } = request;
  var   { options } = request;

  // Request is not for us - no options default to display code
  if (topic !== this.topic) { return false; }
  if (!options || options === '(none)') { options = 'codeDocs'; }

  // Run the request
  switch (options) {
    // Send tiddler 'Sidebar code' of this JavaScript file 
    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.path + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
      navToTitle('Sidebar code');
      return true;
    default:
      return false;
  }
}

/*
Join list of connected clients
*/
Sidebar.prototype.join = function (request) {
  const idx = this.clients.findIndex(client => client.ws === request.ws);
  if (idx === -1) {
    this.clients.push(request);
    return;
  }
  this.clients[idx] = request;
}

/*
Leave list of connected clients
*/
Sidebar.prototype.leave = function (ws) {
  const idx = this.clients.findIndex(client => client.ws === ws);
  if (idx === -1) { return; }
  this.clients.splice(idx, 1);
  return;
}

/*
Broadcast to list of conneced clients
*/
Sidebar.prototype.broadcast = function (tiddler) {
  this.clients.forEach(client => {
    if (client.ws.readyState !== 1) { return };  // next client
    client.writeToWiki(tiddler);
  });
}

/*
For display in sidebar when client connects 
*/
function connectDateTime() { return {
  title: '$:/temp/repl/sidebar/connected',
  text: `${$tw.utils.stringifyDate(new Date())}`
}}

/*
Sidebar tiddler

Fields have connected/disconnected icons

COLLECTION: Xnix Circular Interface Icons
LICENSE: CC Attribution License
AUTHOR: Ankush Syal
https://www.svgrepo.com/svg/520627/check
https://www.svgrepo.com/svg/520631/circle-cross
*/
function sidebarSideBar() { return {
  title: '$:/temp/websocket/sidebar/SideBarSegment',
  'list-before': '$:/core/ui/SideBarSegments/page-controls',
  tags: '$:/tags/SideBarSegment',
  text: '<div style="display:flex;">\n' +
    '<div style="gap:10px;margin-top:.4em;">{{$:/temp/repl/sidebar/SideBarSegment!!check}}</div>\n' +
    '<div style="gap:10px;"> ' +
    ' Connected at\n' +
    ' <$view tiddler="$:/temp/repl/sidebar/connected" format="date" template="hh12:0mmam"/>\n' +
    ' | Users: {{$:/temp/allclients/users}}<br/>' + 
    ' @@.ptg-mono <$button to="$:/poc2go/repl/ws/url" class="tc-btn-invisible tc-tiddlylink">{{$:/poc2go/repl/ws/url!!currentWsUrl}}⇑</$button>@@<br/>\n' +
    ' [[Server Applications⇑|REPL Applications]]</div>\n' +
    '</div>\n',
  check: '<svg width="32px" height="32px" viewBox="0 -0.5 25 25" fill="#000000" xmlns="http://www.w3.org/2000/svg" stroke="#ffffff"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path fill-rule="evenodd" clip-rule="evenodd" d="M5.5 12.0002C5.50024 8.66068 7.85944 5.78639 11.1348 5.1351C14.4102 4.48382 17.6895 6.23693 18.9673 9.32231C20.2451 12.4077 19.1655 15.966 16.3887 17.8212C13.6119 19.6764 9.91127 19.3117 7.55 16.9502C6.23728 15.6373 5.49987 13.8568 5.5 12.0002Z" stroke="#69f79f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M9 12.0002L11.333 14.3332L16 9.66724" stroke="#69f79f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path> </g></svg>',
  circlecross: '<svg width="32px" height="32px" viewBox="0 -0.5 25 25" fill="#000000" xmlns="http://www.w3.org/2000/svg" stroke="#f25f5f"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path fill-rule="evenodd" clip-rule="evenodd" d="M5.5 12.0002C5.50024 8.66068 7.85944 5.78639 11.1348 5.1351C14.4102 4.48382 17.6895 6.23693 18.9673 9.32231C20.2451 12.4077 19.1655 15.966 16.3887 17.8212C13.6119 19.6764 9.91127 19.3117 7.55 16.9502C6.23728 15.6373 5.49987 13.8568 5.5 12.0002Z" stroke="#f25f5f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M9.34477 14.0937C9.05182 14.3866 9.05173 14.8614 9.34457 15.1544C9.63741 15.4473 10.1123 15.4474 10.4052 15.1546L9.34477 14.0937ZM13.0302 12.5306C13.3232 12.2377 13.3233 11.7629 13.0304 11.4699C12.7376 11.177 12.2627 11.1769 11.9698 11.4697L13.0302 12.5306ZM11.9695 11.47C11.6767 11.763 11.6769 12.2379 11.9699 12.5307C12.2629 12.8235 12.7378 12.8233 13.0305 12.5303L11.9695 11.47ZM15.6545 9.90427C15.9473 9.61127 15.9471 9.1364 15.6541 8.84361C15.3611 8.55083 14.8862 8.55101 14.5935 8.84402L15.6545 9.90427ZM13.0302 11.4697C12.7373 11.1769 12.2624 11.177 11.9696 11.4699C11.6767 11.7629 11.6768 12.2377 11.9698 12.5306L13.0302 11.4697ZM14.5948 15.1546C14.8877 15.4474 15.3626 15.4473 15.6554 15.1544C15.9483 14.8614 15.9482 14.3866 15.6552 14.0937L14.5948 15.1546ZM11.9696 12.5304C12.2624 12.8233 12.7373 12.8234 13.0302 12.5306C13.3232 12.2377 13.3233 11.7629 13.0304 11.4699L11.9696 12.5304ZM10.4054 8.84392C10.1126 8.55097 9.63772 8.55088 9.34477 8.84371C9.05182 9.13655 9.05173 9.61143 9.34457 9.90437L10.4054 8.84392ZM10.4052 15.1546L13.0302 12.5306L11.9698 11.4697L9.34477 14.0937L10.4052 15.1546ZM13.0305 12.5303L15.6545 9.90427L14.5935 8.84402L11.9695 11.47L13.0305 12.5303ZM11.9698 12.5306L14.5948 15.1546L15.6552 14.0937L13.0302 11.4697L11.9698 12.5306ZM13.0304 11.4699L10.4054 8.84392L9.34457 9.90437L11.9696 12.5304L13.0304 11.4699Z" fill="#f25f5f"></path> </g></svg>',
}}

exports.Sidebar = Sidebar;
