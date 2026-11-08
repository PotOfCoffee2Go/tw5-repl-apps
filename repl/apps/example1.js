/*\
title: example1.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

To start example - at REPL prompt (curently automated):
const { Example } = require($tw.repl.folder + '/repl/apps/example.js');
var example = new Example($rt, $tw)
\*/
"use strict";

// --------------------------------------
// Example module - $rt is REPL runtime, $tw is server-side wiki
function Example1($rt, $tw) {
  this.$rt = $rt; this.$tw = $tw;

  // Initial state of the light switch
  this.topic = 'example1'; this.name  = 'Example REPL App';
  this.light = 'on';

  // Register this module as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
};

// --------------------------------------
// Entry point - receive WebSocket request
// 'run(request)' - return true == processed, false == not processed 
Example1.prototype.run = function (request) {
  // Example of ALL request values and reply functions
  // Request values - strings
  const { route, topic, options } = request;

  // Request value - JS object of requesting tiddler's fields
  const { sender } = request;

  // Functions to reply to client's request (can call multiple times)
  // Reply functions taking a tiddler title
  const { openStory, closeStory, navToTitle, deleteTitle } = request;

  // Write to client's wiki given a JS object of tiddler fields
  const { writeToWiki } = request;
  
  // Rarely used - low-level client WebSocket instance
  // Socket connection to the client
  //  (Note: the WebSocket Server is at $tw.repl.wss)
  const { ws } = request;

  // -------------------
  // Process request

  // Request is not for us
  if (topic !== this.topic) { return false; }

  // No options - lights on
  if (!options || options === '(none)') {
    this.lightOn(request); 
    return true;
  }

  // Update 'this' state with fields from tiddler sending request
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
// Functions that update light states

// Reset
Example1.prototype.lightOn = function (request) {
  const { writeToWiki } = request;
  this.light = 'on';
  writeToWiki(this.lightsTiddler(request));
}

Example1.prototype.lightOff = function (request) {
  const { writeToWiki } = request;
  this.light = 'off';
  writeToWiki(this.lightsTiddler(request));
}

Example1.prototype.lightToggle = function (request) {
  const { writeToWiki } = request;
  this.light = this.light === 'on' ? 'off' : 'on';
  writeToWiki(this.lightsTiddler(request));
}


// --------------------------------------
// Lights on/off tiddlers

// Generate main tiddler
Example1.prototype.lightsTiddler = function (request) {
  return {
    title: 'Example 1 - Lights out!',
    light:    this.light,
    created:  this.$tw.utils.stringifyDate(new Date()),
    modified: this.$tw.utils.stringifyDate(new Date()),
    text: `

Click the switch to turn the lights on and off.

${lightSwitch(this.light)}
 
` };
}
// --------------------------------------

function lightSwitch(flipped) {
  if (flipped === 'on') {
    return `
<div style="background:white;height:90px;width:80px;margin:0 1em 0 1em;padding:1em 1em 1em 1em;border-radius:8px;">
<span style="color:black;height:auto;width:auto;">&nbsp;Open</span>
<$button class="tc-btn-invisible tc-tiddlylink"
actions=<<websocket example1 off>> >
<svg fill="#000000" width="48px" height="48px" viewBox="-2 0 19 19" xmlns="http://www.w3.org/2000/svg" class="cf-icon-svg"><path d="M7.498 17.1a7.128 7.128 0 0 1-.98-.068 7.455 7.455 0 0 1-1.795-.483 7.26 7.26 0 0 1-3.028-2.332A7.188 7.188 0 0 1 .73 12.52a7.304 7.304 0 0 1 .972-7.128 7.221 7.221 0 0 1 1.387-1.385 1.03 1.03 0 0 1 1.247 1.638 5.176 5.176 0 0 0-.993.989 5.313 5.313 0 0 0-.678 1.181 5.23 5.23 0 0 0-.348 1.292 5.22 5.22 0 0 0 .326 2.653 5.139 5.139 0 0 0 .69 1.212 5.205 5.205 0 0 0 .992.996 5.257 5.257 0 0 0 1.178.677 5.37 5.37 0 0 0 1.297.35 5.075 5.075 0 0 0 1.332.008 5.406 5.406 0 0 0 1.32-.343 5.289 5.289 0 0 0 2.211-1.682 5.18 5.18 0 0 0 1.02-2.465 5.2 5.2 0 0 0 .01-1.336 5.315 5.315 0 0 0-.343-1.318 5.195 5.195 0 0 0-.695-1.222 5.134 5.134 0 0 0-.987-.989 1.03 1.03 0 1 1 1.24-1.643 7.186 7.186 0 0 1 1.384 1.386 7.259 7.259 0 0 1 .97 1.706 7.413 7.413 0 0 1 .473 1.827 7.296 7.296 0 0 1-4.522 7.65 7.476 7.476 0 0 1-1.825.471 7.203 7.203 0 0 1-.89.056zM7.5 9.613a1.03 1.03 0 0 1-1.03-1.029V2.522a1.03 1.03 0 0 1 2.06 0v6.062a1.03 1.03 0 0 1-1.03 1.03z"/></svg>
</$button>
</div>
`;
  } else {
    return `
<div style="background:black;height:90px;width:80px;margin:0 1em 0 1em;padding:1em 1em 1em 1em;;border-radius:8px;">
<span style="color:white;height:auto;width:auto;">Closed</span>
<$button class="tc-btn-invisible tc-tiddlylink"
actions=<<websocket example1 on>> >
<svg style="-webkit-transform: scaleY(-1);transform: scaleY(-1);" fill="#ffffff" width="48px" height="48px" viewBox="-2 0 19 19" xmlns="http://www.w3.org/2000/svg" class="cf-icon-svg"><path d="M7.498 17.1a7.128 7.128 0 0 1-.98-.068 7.455 7.455 0 0 1-1.795-.483 7.26 7.26 0 0 1-3.028-2.332A7.188 7.188 0 0 1 .73 12.52a7.304 7.304 0 0 1 .972-7.128 7.221 7.221 0 0 1 1.387-1.385 1.03 1.03 0 0 1 1.247 1.638 5.176 5.176 0 0 0-.993.989 5.313 5.313 0 0 0-.678 1.181 5.23 5.23 0 0 0-.348 1.292 5.22 5.22 0 0 0 .326 2.653 5.139 5.139 0 0 0 .69 1.212 5.205 5.205 0 0 0 .992.996 5.257 5.257 0 0 0 1.178.677 5.37 5.37 0 0 0 1.297.35 5.075 5.075 0 0 0 1.332.008 5.406 5.406 0 0 0 1.32-.343 5.289 5.289 0 0 0 2.211-1.682 5.18 5.18 0 0 0 1.02-2.465 5.2 5.2 0 0 0 .01-1.336 5.315 5.315 0 0 0-.343-1.318 5.195 5.195 0 0 0-.695-1.222 5.134 5.134 0 0 0-.987-.989 1.03 1.03 0 1 1 1.24-1.643 7.186 7.186 0 0 1 1.384 1.386 7.259 7.259 0 0 1 .97 1.706 7.413 7.413 0 0 1 .473 1.827 7.296 7.296 0 0 1-4.522 7.65 7.476 7.476 0 0 1-1.825.471 7.203 7.203 0 0 1-.89.056zM7.5 9.613a1.03 1.03 0 0 1-1.03-1.029V2.522a1.03 1.03 0 0 1 2.06 0v6.062a1.03 1.03 0 0 1-1.03 1.03z"/></svg>
</$button>
</div>
`;
  }
}

exports.Example1 = Example1;
