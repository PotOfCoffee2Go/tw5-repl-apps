/*\
title: ,/repl/utils/room.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT
\*/
"use strict";

// Create tiddler of source code. Usage: srcCodeTiddler(this, __filename)
function Room(name) {
  this.name = name || 'room';
  this.clients = [];
  this.tiddler = { title: `$:/temp/room/${this.name}` };
}

Room.prototype.add = function (request) {
  const idx = this.clients.findIndex(client => client.ws === request.ws);
  if (idx === -1) {
    var len = this.clients.push(request);
    return len-1;
  }
  this.clients[idx] = request;
  return idx;
}
Room.prototype.close = function (ws) {
  const idx = this.clients.findIndex(client => client.ws === ws);
  if (idx === -1) { return false; }
  this.clients.splice(idx, 1);
  return true;
}

Room.prototype.broadcast = function (tiddler, ws) {
  this.clients.forEach(client => {
    if (client.ws.readyState !== 1) { return };  // next client
    if ( ws && ws === client.ws )   { return };  // do not send to self
    client.writeToWiki(tiddler);
  });
}

// new ----
Room.prototype.setTiddler = function (tiddler) {
  this.tiddler = tiddler;
}

Room.prototype.setText = function (wikitext, ws) {
  if (!ws) {
    log(hue(`room.setText(wikitext,ws) requires 'ws' parameter`,9));$rt.prompt();
    return -1;
  }
  const idx = this.clients.findIndex(client => client.ws === request.ws);
  if (idx === -1) { return -1; }
  this.clients[idx].wikitext = wikitext;
  return idx;
}

Room.prototype.sendCombinedText = function (tiddler, ws) {
  if (!ws) {
    log(hue(`room.sendText(wikitext,ws) requires 'ws' parameter`,9));$rt.prompt();
    return -1;
  }
  var wikitext = ''
  this.clients.forEach(client => {
    if (client.ws.readyState !== 1) { return; };  // next client
    if ( ws && ws === client.ws )   { return; };  // do not include self
    wikitext += client.wikitext;
  });
  this.tiddler.text = wikitext;
  this.broadcast(this.tiddler);
}

exports.Room = Room;
