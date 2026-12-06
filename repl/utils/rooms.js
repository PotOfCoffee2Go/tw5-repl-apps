/*\
title: ,/repl/utils/room.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT
\*/
"use strict";

// Candy & Helpers loaded into REPL context
const { log, dir } = console;
const hue = (txt, code=214) => `\x1b[38;5;${code}m${txt}\x1b[0m`;

// --------------------------------------
// Global
var $rt, $tw;
function Rooms(_$rt, _$tw, prefix) {
  $rt = _$rt; $tw = _$tw;
  this.prefix = prefix;
  this.prefix = (this.prefix + '/').replace(/\/\//g, '/');
  this.dispatch = [];
}

Rooms.prototype.join = function (request) {
  if (request.sender.room) {
    this.leaveAll(request);
    var idx = this.dispatch.findIndex(room => room.name === request.sender.room);
    if (idx === -1) {
      this.dispatch.push(new Room(request.sender.room, this.prefix));
      idx = 0;
    } 
    this.dispatch[idx].join(request);
  } else {
    log(hue(`Sender request to join room does not have field 'request.sender.room'`,9));
    log('request.sender');
    dir(request.sender,{depth:0}); $rt.prompt();
  }
}

Rooms.prototype.leaveAll = function (request) {
  this.dispatch.forEach(room => room.leave(request));
}

Rooms.prototype.broadcastTitle = function (request) {
  if (request.sender.room) {
    var idx = this.dispatch.findIndex(room => room.name === request.sender.room);
    if (idx !== -1) {
      return this.dispatch[idx].broadcastTitle();
    }
  }
  return undefined;
}

Rooms.prototype.broadcast = function (request, wikitext, ws) {
  if (request.sender.room) {
    var idx = this.dispatch.findIndex(room => room.name === request.sender.room);
    if (idx !== -1) {
      this.dispatch[idx].broadcast(wikitext);
    } 
  }
}

// --------------------------------------
function Room(name, prefix) {
  this.name = name;
  this.prefix = prefix;
  this.prefix = (this.prefix + '/').replace(/\/\//g, '/');
  this.replies = [];
}

Room.prototype.broadcastTitle = function () {
  return this.prefix + this.name;
}

Room.prototype.join = function (request) {
  const idx = this.replies.findIndex(reply => reply.ws === request.getWebSocket());
  if (idx === -1) {
    this.replies.push({ ws: request.getWebSocket(), writeToWiki: request.writeToWiki });
  } else {
    this.replies[idx] = { ws: request.getWebSocket(), writeToWiki: request.writeToWiki };
  }
  return this;
}

Room.prototype.leave = function (request) {
  const idx = this.replies.findIndex(reply => reply.ws === request.getWebSocket());
  if (idx !== -1) {
    this.replies.splice(idx, 1);
  }
  return this;
}

Room.prototype.broadcast = function (wikitext, ws) {
  var unopenedWebSockets = [];
  var tiddler = { title: this.broadcastTitle(), text: wikitext };
  if (typeof wikitext !== 'string') {
    tiddler = wikitext;
  }
  this.replies.forEach((reply, idx) => {
    if (reply.ws.readyState > 1) { unopenedWebSockets.push(idx); return };  // next client
    if ( ws && ws === reply.ws )   { return };  // do not send to self
    reply.writeToWiki(tiddler);
  });
  unopenedWebSockets.forEach(idx => this.replies.splice(idx, 1));
  return this;
}

exports.Rooms = Rooms;
