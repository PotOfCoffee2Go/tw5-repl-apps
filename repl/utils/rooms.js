/*\
title: ,/repl/utils/room.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT
\*/
"use strict";

// --------------------------------------
function Rooms(prefix) {
    this.disperse = [];
    this.prefix = prefix;
}

Rooms.prototype.join = function (request) {
  if (request.sender.room) {
    this.leaveAll(request);
    var idx = this.disperse.findIndex(room => room.name === request.sender.room);
    if (idx === -1) {
      this.disperse.push(new Room(request.sender.room, this.prefix));
      idx = 0;
    } 
    this.disperse[idx].join(request);
  }
}

Rooms.prototype.leaveAll = function (request) {
  this.disperse.forEach(room => room.leave(request));
}

Rooms.prototype.broadcastTitle = function (request) {
  if (request.sender.room) {
    var idx = this.disperse.findIndex(room => room.name === request.sender.room);
    if (idx !== -1) {
      return this.disperse[idx].broadcastTitle(request);
    } 
  }
  return undefined;
}

Rooms.prototype.broadcast = function (request, wikitext, ws) {
  if (request.sender.room) {
    var idx = this.disperse.findIndex(room => room.name === request.sender.room);
    if (idx !== -1) {
      this.disperse[idx].broadcast(wikitext);
    } 
  }
}

// --------------------------------------
function Room(name, prefix) {
  this.name = name;
  this.prefix = prefix || `$:/temp/room/${this.name}`;
  this.prefix = (this.prefix + '/').replace(/\/\//g, '/');
  this.replies = [];
}

Room.prototype.join = function (request) {
  const idx = this.replies.findIndex(
    reply => reply.ws === request.ws &&
    reply.title === request.sender.title);
  if (idx === -1) {
    this.replies.push(request);
  } else {
    this.replies[idx] = request;
  }
  return this;
}

Room.prototype.leave = function (request) {
  const idx = this.replies.findIndex(
    reply => reply.ws === request.ws &&
    reply.sender.title === request.sender.title);
  if (idx !== -1) {
    this.replies.splice(idx, 1);
  }
  return this;
}

Room.prototype.broadcast = function (wikitext, ws) {
  this.replies.forEach(reply => {
    if (reply.ws.readyState !== 1) { return };  // next client
    if ( ws && ws === reply.ws )   { return };  // do not send to self
    reply.writeToWiki({ title: this.prefix + reply.sender.title, text: wikitext });
  });
  return this;
}

Room.prototype.broadcastTitle = function (request) {
  return this.prefix + request.sender.title;
}

exports.Room = Room;
exports.Rooms = Rooms;
