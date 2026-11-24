/*\
title: ./repl/apps/iconic.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

To start app - at REPL prompt
const { Iconic } = require($tw.repl.twFolder + '/repl/apps/iconic.js');
var icons = new Iconic($rt, $tw)
*  (curently automated) see ./repl/apps/startup.js

WikiText to call app:
<$button actions=<<websocket icons>> > single room broadcast </$button>

\*/
"use strict";

// Global
var $rt, $tw, self;

function Iconic(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw; self = this;
  this.topic = 'iconic';
  this.title = `Iconic icons`;
  
  const prefix = '$:/temp/iconic/room/';
  var { Rooms } = require($tw.repl.twFolder + '/repl/utils/rooms.js')
  this.rooms = new Rooms($rt, $tw, prefix);
  
  // Register this module as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
};
/*
Functions called by WebSocket server
*/
//<h2> connection(connected) </h2>
// Called when a WebSocket connects
//  send placeholder/default tiddler that calls this app
//  send tiddler 'Example5 code' of this JS code
Iconic.prototype.connection = function (connected) {
  const { addToWiki, writeToWiki } = connected;

  // Add a placeholder tiddler that calls this app (unless the tiddler already exists)
  addToWiki({ title: this.title, text: `<<websocket ${this.topic}>>` });
  
  // Create source code tiddler for docs and examples
  // 'srcCodeTiddler(...)' returns tiddler of this code file
  const { srcCodeTiddler } = require($tw.repl.twFolder + '/repl/utils/srcCodeTiddler.js');
  writeToWiki(srcCodeTiddler(this, __filename, false));
}

// Entry point to receive WebSocket requests
// return true == processed, false == skip - not for this app 
// For an example of ALL values and reply functions in 'request'
//  See './repl/utils/template.js'
Iconic.prototype.message = function (request) {
  const { topic, sender, navToTitle, writeToWiki } = request;
  var   { options } = request;

  // Request is not for us
  if (topic !== this.topic) { return false; }
  // No options - send an icon
  if (!options || options === '(none)') { options = 'icon'; }

  // Since only have a single room
  //  set/override the room in sender tiddler
  // Insure we are joined to the room
  request.sender.room = 'iconic'
  this.rooms.join(request);

  switch (options) {
    case 'icon':
      this.rooms.broadcast(request, iconImage(request));
      writeToWiki(randomTWIconTiddler(request));
      navToTitle(this.title);
      return true;
    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.twFolder + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
      return true;
    default: return false;
  }

}

function iconImage (request) {
  // WikiText to be broadcast - transcluding random image from TW core icons
  // Text goes to '$:/app/icons/broadcast' - established when room was created above
  var iconName = twIcons[Math.floor(Math.random() * twIcons.length)]
  return `<div style="display:flex;">` + 
    `<p style="margin:0 32px 0 0;border:1px solid;padding:6px 3px 0 3px;">{{$:/core/images/${iconName}}} </p>` +
    `<p style="margin-top:0em;"> ⇐ [[$:/core/images/${iconName}]] </p>` +
    `</div>`;
}

// Main tiddler
//  note: in our case - 'self.room.broadcastTitle()' returns '$:/temp/iconic/room/iconic'
function randomTWIconTiddler (request) { return {
    title: self.title,
    room:  request.sender.room,
    created:  $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    shortText: 'yes',
    text: '' +
`Broadcast next random <$button actions=<<websocket iconic icon>> > icon </$button>. 

{{${self.rooms.broadcastTitle(request)}}}

Bring up this wiki in another web page (anywhere!). Open tiddler 'Iconic icons',
all will see the same icon!

See [[Iconic code]] - Broadcast icons to all connected clients

` };
}

// List of $:/core/images icons
const twIcons = ['add-comment', 'advanced-search-button', 'auto-height', 'bold', 'cancel-button',
 'chevron-down', 'chevron-left', 'chevron-right', 'chevron-up', 'clone-button', 'close-all-button', 'close-button',
 'close-others-button', 'copy-clipboard', 'delete-button', 'discord', 'done-button', 'down-arrow',
 'download-button', 'edit-button', 'erase', 'excise', 'export-button', 'file', 'fixed-height',
 'fold-all-button', 'fold-button', 'fold-others-button', 'folder', 'full-screen-button', 'github',
 'gitter', 'globe', 'heading-1', 'heading-2', 'heading-3', 'heading-4', 'heading-5', 'heading-6',
 'help', 'home-button', 'import-button', 'info-button', 'input-button', 'italic', 'language', 'layout-button',
 'left-arrow', 'line-width', 'link', 'linkify', 'list', 'list-bullet', 'list-number', 'locked-padlock', 'mail',
 'mastodon', 'menu-button', 'minus-button', 'mono-block', 'mono-line', 'network-activity', 'new-button',
 'new-here-button', 'new-image-button', 'new-journal-button', 'opacity', 'open-window', 'options-button',
 'paint', 'palette', 'permalink-button', 'permaview-button', 'picture', 'plugin-generic-language',
 'plugin-generic-plugin', 'plugin-generic-theme', 'plus-button', 'preview-closed', 'preview-open',
 'print-button', 'quote', 'refresh-button', 'right-arrow', 'rotate-left', 'save-button', 'save-button-dynamic',
 'size', 'spiral', 'stamp', 'standard-layout', 'star-filled', 'storyview-classic', 'storyview-pop',
 'storyview-zoomin', 'strikethrough', 'subscript', 'superscript', 'tag-button', 'theme-button', 'timestamp-off',
 'timestamp-on', 'tip', 'transcludify', 'twitter', 'underline', 'unfold-all-button', 'unfold-button',
 'unlocked-padlock', 'up-arrow', 'video', 'warning'];


exports.Iconic = Iconic;
