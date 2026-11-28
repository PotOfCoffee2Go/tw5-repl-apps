/*\
title: ./repl/apps/iconic.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

To start app - at REPL prompt
const { Iconic } = require($tw.repl.path + '/repl/apps/iconic.js');
const icons = new Iconic($rt, $twdb)
*  (curently automated) see ./repl/startup.js

WikiText to call app:
 `<$button actions=<<websocket iconic>> > share an icon </$button>`

\*/
"use strict";

// Global
var $rt, $tw, self;

/*
Broadcast a random TiddlyWiki icon to all clients with
 the 'Iconic icons' tiddler
*/
//<h3> Constructor </h3>
function Iconic(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw; self = this;
  const { Rooms } = require($tw.repl.path + '/repl/utils/rooms.js');

  // Macro topic and title of main tiddler
  this.topic = 'iconic';
  this.title = `Iconic icons`;
  
  // Tiddlers broadcast will have this prefix
  //  the 'room' name will be appended
  //  which comes from sender tiddler's 'room' field
  const prefix = '$:/temp/iconic/room/';
  this.rooms = new Rooms($rt, $tw, prefix);
  
  // Register this app as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
};
/*
Entry point to receive WebSocket requests
 return true == processed, false == skipped - not for this app 
*/
//<h3> Receive WebSocket Messages </h3>
Iconic.prototype.message = function (request) {
  const { topic, sender, navToTitle, writeToWiki } = request;
  var   { options } = request;

  // Request is not for us
  if (topic !== this.topic) { return false; }
  // No options - send an icon
  if (!options || options === '(none)') { options = 'icon'; }

/*
In our case the broadcast tiddler title 
 is the prefix (see constructor) '~$:/temp/iconic/room'
 with the room name 'icon' appended
  ie: $:/temp/iconic/room/icon
<<.note "Since only have a single room - 'icon'<br/>
Set/override the room in sender tiddler - just to be sure">>
*/
  // Join the 'icon' room - already joined? - is no problem
  request.sender.room = 'icon';
  this.rooms.join(request);

  // Process the requested option
  switch (options) {
    // Broadcast the icon WikiText
    // Send and navigate to the main 'Iconic icon' tiddler
    case 'icon':
      this.rooms.broadcast(request, randomIconImage());
      writeToWiki(randomTWIconTiddler(request));
      navToTitle(this.title);
      return true;

    // Send tiddler 'Iconic code' of this JavaScript file 
    //  the tiddler you are reading right now!
    // Markup the comments in WikiText - code in code blocks
    // Navigate to the tiddler
    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.path + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
      navToTitle('Iconic code');
      return true;

    default: return false;
  }
}

// Icon WikiText to be broadcast - main tiddler transcludes the broadcast tiddler
function randomIconImage () {
  var iconName = twIcons[Math.floor(Math.random() * twIcons.length)];
  return `<div style="display:flex;">` + 
    `<p style="margin:0 32px 0 0;border:1px solid;padding:6px 3px 0 3px;">{{$:/core/images/${iconName}}} </p>` +
    `<p style="margin-top:0em;"> ⇐ [[$:/core/images/${iconName}]] </p>` +
    `</div>`;
}

// Main tiddler
//  in our case - 'self.rooms.broadcastTitle(request)'
//   returns '$:/temp/iconic/room/icon' which is transcluded to display the icon
function randomTWIconTiddler (request) { return {
    title: self.title,
    room:  request.sender.room,
    created:  $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    text: '' +
`Broadcast next random <$button actions=<<websocket iconic icon>> > icon </$button>. 

{{${self.rooms.broadcastTitle(request)}}}

Bring up this wiki in another web page (anywhere!). Open tiddler 'Iconic icons',
all will see the same icon!

See <$button actions=<<websocket iconic codeDocs>> > Code Docs </$button> - Broadcast icons to all connected clients

` };
}

// Will grab a random $:/core/images icon from this list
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
