/*\
title: ./repl/apps/example1.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

To start example - at REPL prompt (curently automated):
const { Example } = require($tw.repl.folder + '/repl/apps/example.js');
var example = new Example($rt, $tw)
* 
* 
* // Network status
const netStatus = {
	title: '$:/temp/repl/SideBarSegment',
	'list-before': '$:/core/ui/SideBarSegments/page-controls',
	tags: '$:/tags/SideBarSegment',
	text: `{{$:/temp/lights}}`
}

* 
\*/
"use strict";

// Global
var $rt, $tw;

// --------------------------------------
// Example module - $rt is REPL runtime, $tw is server-side wiki
function Example1(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw;

  // Initial state of the light switch
  this.topic = 'lightswitch'; this.name  = 'Example REPL App';
  this.light = 'on';

  const { Room } = require($tw.repl.twFolder + '/repl/utils/room.js');
  this.room = new Room('lights');
  
  // Register this module as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
};

// --------------------------------------
// Optional - called when a WebSocket connects
// Update this source code tiddler - for docs and examples
Example1.prototype.connection = function (request) {
  const { srcCodeTiddler } = require($tw.repl.twFolder + '/repl/utils/srcCodeTiddler.js');
  const { ws, writeToWiki } = request;
  this.room.add(request);
  // Send source code tiddler
  writeToWiki(srcCodeTiddler(this, __filename));
}

// Optional - called when a WebSocket has closed
//   can not reply as all gone ;(
Example1.prototype.close = function (request) {
    const { ws } = request;
}

// --------------------------------------
// Entry point - receive WebSocket request
// 'run(request)' - return true == processed, false == not processed 
Example1.prototype.run = function (request) {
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

  // No options - turn lights on
  if (!options || options === '(none)') {
    this.lightOn(request); 
    return true;
  }

  // Update 'this' state with fields from tiddler sending request
  // There may be multiple connections, some with light on while
  //  others have light off. Get light setting from sender tiddler
  this.light = sender.light ? sender.light : 'on'

  // Route the request for processing
  const option = options;
  switch (option) {
    case 'on':     this.lightOn(request);     return true;
    case 'off':    this.lightOff(request);    return true;
    case 'toggle': this.lightToggle(request); return true;
    default: return false;
  }
}

// --------------------------------------
// Functions that update light states and
//  update the tiddler on client wiki

// Reset
Example1.prototype.lightOn = function (request) {
  const { writeToWiki } = request;
  this.light = 'on';
  writeToWiki(this.lightsTiddler(request));
  this.room.broadcast(this.otherTiddler(request));
}

Example1.prototype.lightOff = function (request) {
  const { writeToWiki } = request;
  this.light = 'off';
  writeToWiki(this.lightsTiddler(request));
  this.room.broadcast(this.otherTiddler(request));
}

Example1.prototype.lightToggle = function (request) {
  const { writeToWiki } = request;
  this.light = this.light === 'on' ? 'off' : 'on';
  writeToWiki(this.lightsTiddler(request));
  this.room.broadcast(this.otherTiddler(request));
}


// --------------------------------------
// Lights on/off tiddlers

// Generate main tiddler
// The title may change if client clones 'Example 1 - Lights out!'
Example1.prototype.lightsTiddler = function (request) {
  return {
    title: request.sender.title || 'Example 1 - Lights out!',
    myname: request.sender.myname,
    light: this.light,
    created:  $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    text: `
Click the switch to turn the lights on and off.

<div style="display:flex;">

${lightSwitch(this.light)}
{{$:/temp/lights}}

</div>


[[Example1 code]]

` };
}

/*
Modified ICON - https://www.svgrepo.com/svg/522474/bulb
COLLECTION: Generica Tiny Interface Icons LICENSE: CC Attribution License AUTHOR: Vlad Cristea
*/
function lightSwitch(flipped) {
  if (flipped === 'on') {
    return `
<div style="flex:25%;background:black;height:90px;width:80px;margin:0 1em 0 1em;padding:1.5em 1em 1em 1em;border:1px solid #808080;border-radius:8px;">
<$button class="tc-btn-invisible tc-tiddlylink"
actions=<<websocket lightswitch off>> >
<svg fill="#ffffff" width="48px" height="48px" viewBox="-2 0 19 19" xmlns="http://www.w3.org/2000/svg" class="cf-icon-svg"><path d="M7.498 17.1a7.128 7.128 0 0 1-.98-.068 7.455 7.455 0 0 1-1.795-.483 7.26 7.26 0 0 1-3.028-2.332A7.188 7.188 0 0 1 .73 12.52a7.304 7.304 0 0 1 .972-7.128 7.221 7.221 0 0 1 1.387-1.385 1.03 1.03 0 0 1 1.247 1.638 5.176 5.176 0 0 0-.993.989 5.313 5.313 0 0 0-.678 1.181 5.23 5.23 0 0 0-.348 1.292 5.22 5.22 0 0 0 .326 2.653 5.139 5.139 0 0 0 .69 1.212 5.205 5.205 0 0 0 .992.996 5.257 5.257 0 0 0 1.178.677 5.37 5.37 0 0 0 1.297.35 5.075 5.075 0 0 0 1.332.008 5.406 5.406 0 0 0 1.32-.343 5.289 5.289 0 0 0 2.211-1.682 5.18 5.18 0 0 0 1.02-2.465 5.2 5.2 0 0 0 .01-1.336 5.315 5.315 0 0 0-.343-1.318 5.195 5.195 0 0 0-.695-1.222 5.134 5.134 0 0 0-.987-.989 1.03 1.03 0 1 1 1.24-1.643 7.186 7.186 0 0 1 1.384 1.386 7.259 7.259 0 0 1 .97 1.706 7.413 7.413 0 0 1 .473 1.827 7.296 7.296 0 0 1-4.522 7.65 7.476 7.476 0 0 1-1.825.471 7.203 7.203 0 0 1-.89.056zM7.5 9.613a1.03 1.03 0 0 1-1.03-1.029V2.522a1.03 1.03 0 0 1 2.06 0v6.062a1.03 1.03 0 0 1-1.03 1.03z"/></svg>
</$button>
</div>
`;
  } else {
    return `
<div style="flex:25%;background:black;height:90px;width:80px;margin:0 1em 0 1em;padding:1.5em 1em 1em 1em;border:1px solid #808080;border-radius:8px;">
<$button class="tc-btn-invisible tc-tiddlylink"
actions=<<websocket lightswitch on>> >
<svg style="-webkit-transform: scaleY(-1);transform: scaleY(-1);" fill="#ffffff" width="48px" height="48px" viewBox="-2 0 19 19" xmlns="http://www.w3.org/2000/svg" class="cf-icon-svg"><path d="M7.498 17.1a7.128 7.128 0 0 1-.98-.068 7.455 7.455 0 0 1-1.795-.483 7.26 7.26 0 0 1-3.028-2.332A7.188 7.188 0 0 1 .73 12.52a7.304 7.304 0 0 1 .972-7.128 7.221 7.221 0 0 1 1.387-1.385 1.03 1.03 0 0 1 1.247 1.638 5.176 5.176 0 0 0-.993.989 5.313 5.313 0 0 0-.678 1.181 5.23 5.23 0 0 0-.348 1.292 5.22 5.22 0 0 0 .326 2.653 5.139 5.139 0 0 0 .69 1.212 5.205 5.205 0 0 0 .992.996 5.257 5.257 0 0 0 1.178.677 5.37 5.37 0 0 0 1.297.35 5.075 5.075 0 0 0 1.332.008 5.406 5.406 0 0 0 1.32-.343 5.289 5.289 0 0 0 2.211-1.682 5.18 5.18 0 0 0 1.02-2.465 5.2 5.2 0 0 0 .01-1.336 5.315 5.315 0 0 0-.343-1.318 5.195 5.195 0 0 0-.695-1.222 5.134 5.134 0 0 0-.987-.989 1.03 1.03 0 1 1 1.24-1.643 7.186 7.186 0 0 1 1.384 1.386 7.259 7.259 0 0 1 .97 1.706 7.413 7.413 0 0 1 .473 1.827 7.296 7.296 0 0 1-4.522 7.65 7.476 7.476 0 0 1-1.825.471 7.203 7.203 0 0 1-.89.056zM7.5 9.613a1.03 1.03 0 0 1-1.03-1.029V2.522a1.03 1.03 0 0 1 2.06 0v6.062a1.03 1.03 0 0 1-1.03 1.03z"/></svg>
</$button>
</div>
`;
  }
}


Example1.prototype.otherTiddler = function (request) {
  return {
    title: '$:/temp/lights',
    myname: request.sender.myname,
    light: this.light,
    created:  $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    text: `

${this.otherSwitch(request)}


` };
}

Example1.prototype.otherSwitch = function (request) {
  var flipped = this.light;
  if (flipped === 'on') {
    return `
<div style="flex:25%;background:white;height:90px;width:80px;margin:0 1em 0 1em;padding:1em 1em 1em 1em;border-radius:8px;">
<span>
<svg width="64px" height="64px" viewBox="-2.75 -2.75 30.50 30.50" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path d="M19.0006 9.03002C19.0007 8.10058 18.8158 7.18037 18.4565 6.32317C18.0972 5.46598 17.5709 4.68895 16.9081 4.03734C16.2453 3.38574 15.4594 2.87265 14.5962 2.52801C13.7331 2.18336 12.8099 2.01409 11.8806 2.03002C10.0966 2.08307 8.39798 2.80604 7.12302 4.05504C5.84807 5.30405 5.0903 6.98746 5.00059 8.77001C4.95795 9.9595 5.21931 11.1402 5.75999 12.2006C6.30067 13.2609 7.10281 14.1659 8.09058 14.83C8.36897 15.011 8.59791 15.2584 8.75678 15.5499C8.91565 15.8415 8.99945 16.168 9.00059 16.5V18.03H15.0006V16.5C15.0006 16.1689 15.0829 15.843 15.24 15.5515C15.3971 15.26 15.6241 15.0121 15.9006 14.83C16.8528 14.1911 17.6336 13.328 18.1741 12.3167C18.7147 11.3054 18.9985 10.1767 19.0006 9.03002V9.03002Z" stroke="#000000" stroke-width="0.625" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M15 21.04C14.1345 21.6891 13.0819 22.04 12 22.04C10.9181 22.04 9.86548 21.6891 9 21.04" stroke="#000000" stroke-width="0.625" stroke-linecap="round" stroke-linejoin="round"></path> </g></svg>
</span>
</div>
`;
  } else {
    return `
<div style="flex:25%;background:black;height:90px;width:80px;margin:0 1em 0 1em;padding:1em 1em 1em 1em;;border-radius:8px;">
<span>
<svg width="64px" height="64px" viewBox="-2.75 -2.75 30.50 30.50" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path d="M19.0006 9.03002C19.0007 8.10058 18.8158 7.18037 18.4565 6.32317C18.0972 5.46598 17.5709 4.68895 16.9081 4.03734C16.2453 3.38574 15.4594 2.87265 14.5962 2.52801C13.7331 2.18336 12.8099 2.01409 11.8806 2.03002C10.0966 2.08307 8.39798 2.80604 7.12302 4.05504C5.84807 5.30405 5.0903 6.98746 5.00059 8.77001C4.95795 9.9595 5.21931 11.1402 5.75999 12.2006C6.30067 13.2609 7.10281 14.1659 8.09058 14.83C8.36897 15.011 8.59791 15.2584 8.75678 15.5499C8.91565 15.8415 8.99945 16.168 9.00059 16.5V18.03H15.0006V16.5C15.0006 16.1689 15.0829 15.843 15.24 15.5515C15.3971 15.26 15.6241 15.0121 15.9006 14.83C16.8528 14.1911 17.6336 13.328 18.1741 12.3167C18.7147 11.3054 18.9985 10.1767 19.0006 9.03002V9.03002Z" stroke="#ffffff" stroke-width="0.625" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M15 21.04C14.1345 21.6891 13.0819 22.04 12 22.04C10.9181 22.04 9.86548 21.6891 9 21.04" stroke="#ffffff" stroke-width="0.625" stroke-linecap="round" stroke-linejoin="round"></path> </g></svg>
</span>
</div>
`;
  }
}
// --------------------------------------

exports.Example1 = Example1;
