/*\
title: ./repl/apps/example2.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

To start room lights out! example - at REPL prompt
*  (curently automated) see ./repl/apps/startup.js
const { Example2 } = require($tw.repl.folder + '/repl/apps/example2.js');
var roomswitch = new Example2($rt, $tw)

<$button actions=<<websocket roomswitch on>> > flip on </$button>

\*/
"use strict";

// Global
var $rt, $tw;
function Example2(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw;
  this.topic = 'roomswitch';

  var { Rooms } = require($tw.repl.twFolder + '/repl/utils/rooms.js')
  this.rooms = new Rooms('$:/app/roomswitch/broadcast');
  
  // Register this module as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);

  this.name = 'Room example REPL App';
};

// --------------------------------------
// Functions called by WebSocket server

// Called when a WebSocket connects - send tiddler 'Example2 code' of this code
Example2.prototype.connection = function (connected) {
  const { ws, writeToWiki } = connected;
  const { srcCodeTiddler } = require($tw.repl.twFolder + '/repl/utils/srcCodeTiddler.js');
  writeToWiki(srcCodeTiddler(this, __filename));
}

// Called when a WebSocket has closed
Example2.prototype.close = function (disconnected) {
  const { ws } = disconnected;
}

// Entry point to receive WebSocket requests
// return true == processed, false == not processed 
// For example of ALL values and reply functions in 'request'
//  See './repl/apps/netstat.js'
Example2.prototype.message = function (request) {
  const { topic, options } = request;

  // Request is not for us
  if (topic !== this.topic) { return false; }

  // No options - turn lights on
  if (!options || options === '(none)') {
    request.switchstate = 'on';
    this.lightOn(request); 
    return true;
  }

  // Add/update this request to room 
  //  specified in request.sender.room
  this.rooms.join(request);

  // Flip the switch or create copy of tiddler
  request.switchstate = options;
  switch (request.switchstate) {
    case 'on':
    case 'off':
      this.flipSwitch(request);
      return true;
    case 'new':
      this.newSwitch(request);
      return true;
    default: return false;
  }
}

// --------------------------------------

// --------------------------------------
// Functions update the tiddler on client wiki

// Turn room light on/off based on request.switchstate
Example2.prototype.flipSwitch = function (request) {
  const { ws, writeToWiki, navToTitle } = request;
  this.rooms.broadcast(request, broadcastWikiText(request));
  var tiddler = this.roomSwitchTiddler(request);
  writeToWiki(tiddler);
  if (tiddler.scrollTo === 'yes') {
    navToTitle(tiddler.title);
  }
}

// Create a new light switch tiddler for this room
//  The macro call will be replaced by response from server
Example2.prototype.newSwitch = function (request) {
  const { writeToWiki, navToTitle, sender } = request;
  var newTiddler = {
    title: $tw.wiki.generateNewTitle(sender.title.replace(/ +\d$/, '')),
    room: sender.room,
    text: '<<websocket roomswitch off>>'
  };
  writeToWiki(newTiddler);
  navToTitle(newTiddler.title);
}

// --------------------------------------
// Room light on/off tiddler

// Generate main tiddler
Example2.prototype.roomSwitchTiddler = function (request) {
  return {
    title: roomSwitchTitle(request),
    room:  request.sender.room,
    light: request.switchstate, // light info - 'on' or 'off'
    scrollTo: request.sender.scrollTo ? 'no' : 'yes', // scroll first time
    created:  $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    text: '' +
`{{$:/poc2go/repl/ws/key}}

${aboutText(request)}

<span style="font-size:1.3em;">
Room: <$edit-text tiddler="Example 2 - Light up a room! 2" field="room" default={{!!room}} size="15"/>
</span>

<!--
the two vertical-bars are important! so the fields referenced by TW are
the ones in this tiddler - not the fields in the broadcast(ed) tiddler
-->
{{||${this.rooms.broadcastTitle(request)}}}

Open another tiddler in this <$button actions=<<websocket roomswitch new>> > room </$button>.

See [[Example2 code]]

` };
}

// --------------------------------------
// Room light on/off icons

function roomSwitchTitle(request) {
  return request.sender && request.sender.title
    ? request.sender.title
    : 'Example 2 - Light up a room!';
} 

function aboutText(request) {
  // Is a copy? do not display descriptive text
  if (/ +\d$/.test(request.sender.title)) {
    return '';
  } else {
    return `
!!! Simple example Of REPL Application broadcasting to other users/tiddlers.

Is based on broadcasting to tiddlers joining a room using the tiddler's 'room' field.

Click the switch to turn a room's lights on and off.

Any other client connected to same room will see their light switch on/off too!

`;
  }
}
function broadcastWikiText(request) {
  return `
<div style="display:flex;">
${request.switchstate === 'on' ? lightSwitchOn : lightSwitchOff}
${request.switchstate === 'on' ? lightBulbOn   : lightBulbOff}
</div>
`;
}

// Modified originals from:
// ICONS - https://www.svgrepo.com/collection/generica-tiny-interface-icons/
// COLLECTION: Generica Tiny Interface Icons
// LICENSE: CC Attribution License 
// AUTHOR: Vlad Cristea

const lightSwitchOn = '' +
`<div style="flex:25%;background:black;height:90px;max-width:80px;margin:0 1em 0 1em;padding:1.5em 1em 1em 1em;border:1px solid #808080;border-radius:8px;">
<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket roomswitch off>> >
<svg fill="#ffffff" width="48px" height="48px" viewBox="-2 0 19 19" xmlns="http://www.w3.org/2000/svg" class="cf-icon-svg"><path d="M7.498 17.1a7.128 7.128 0 0 1-.98-.068 7.455 7.455 0 0 1-1.795-.483 7.26 7.26 0 0 1-3.028-2.332A7.188 7.188 0 0 1 .73 12.52a7.304 7.304 0 0 1 .972-7.128 7.221 7.221 0 0 1 1.387-1.385 1.03 1.03 0 0 1 1.247 1.638 5.176 5.176 0 0 0-.993.989 5.313 5.313 0 0 0-.678 1.181 5.23 5.23 0 0 0-.348 1.292 5.22 5.22 0 0 0 .326 2.653 5.139 5.139 0 0 0 .69 1.212 5.205 5.205 0 0 0 .992.996 5.257 5.257 0 0 0 1.178.677 5.37 5.37 0 0 0 1.297.35 5.075 5.075 0 0 0 1.332.008 5.406 5.406 0 0 0 1.32-.343 5.289 5.289 0 0 0 2.211-1.682 5.18 5.18 0 0 0 1.02-2.465 5.2 5.2 0 0 0 .01-1.336 5.315 5.315 0 0 0-.343-1.318 5.195 5.195 0 0 0-.695-1.222 5.134 5.134 0 0 0-.987-.989 1.03 1.03 0 1 1 1.24-1.643 7.186 7.186 0 0 1 1.384 1.386 7.259 7.259 0 0 1 .97 1.706 7.413 7.413 0 0 1 .473 1.827 7.296 7.296 0 0 1-4.522 7.65 7.476 7.476 0 0 1-1.825.471 7.203 7.203 0 0 1-.89.056zM7.5 9.613a1.03 1.03 0 0 1-1.03-1.029V2.522a1.03 1.03 0 0 1 2.06 0v6.062a1.03 1.03 0 0 1-1.03 1.03z"/></svg>
</$button>
</div>
`;

const lightSwitchOff = '' +
`<div style="flex:25%;background:black;height:90px;max-width:80px;margin:0 1em 0 1em;padding:1.5em 1em 1em 1em;border:1px solid #808080;border-radius:8px;">
<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket roomswitch on>> >
<svg style="-webkit-transform: scaleY(-1);transform: scaleY(-1);" fill="#ffffff" width="48px" height="48px" viewBox="-2 0 19 19" xmlns="http://www.w3.org/2000/svg" class="cf-icon-svg"><path d="M7.498 17.1a7.128 7.128 0 0 1-.98-.068 7.455 7.455 0 0 1-1.795-.483 7.26 7.26 0 0 1-3.028-2.332A7.188 7.188 0 0 1 .73 12.52a7.304 7.304 0 0 1 .972-7.128 7.221 7.221 0 0 1 1.387-1.385 1.03 1.03 0 0 1 1.247 1.638 5.176 5.176 0 0 0-.993.989 5.313 5.313 0 0 0-.678 1.181 5.23 5.23 0 0 0-.348 1.292 5.22 5.22 0 0 0 .326 2.653 5.139 5.139 0 0 0 .69 1.212 5.205 5.205 0 0 0 .992.996 5.257 5.257 0 0 0 1.178.677 5.37 5.37 0 0 0 1.297.35 5.075 5.075 0 0 0 1.332.008 5.406 5.406 0 0 0 1.32-.343 5.289 5.289 0 0 0 2.211-1.682 5.18 5.18 0 0 0 1.02-2.465 5.2 5.2 0 0 0 .01-1.336 5.315 5.315 0 0 0-.343-1.318 5.195 5.195 0 0 0-.695-1.222 5.134 5.134 0 0 0-.987-.989 1.03 1.03 0 1 1 1.24-1.643 7.186 7.186 0 0 1 1.384 1.386 7.259 7.259 0 0 1 .97 1.706 7.413 7.413 0 0 1 .473 1.827 7.296 7.296 0 0 1-4.522 7.65 7.476 7.476 0 0 1-1.825.471 7.203 7.203 0 0 1-.89.056zM7.5 9.613a1.03 1.03 0 0 1-1.03-1.029V2.522a1.03 1.03 0 0 1 2.06 0v6.062a1.03 1.03 0 0 1-1.03 1.03z"/></svg>
</$button>
</div>`;

const lightBulbOn = '' +
`<div style="flex:25%;background:white;height:90px;max-width:80px;margin:0 1em 0 1em;padding:1em 1em 1em 1em;border:1px solid #808080;border-radius:8px;">
<span>
<svg width="64px" height="64px" viewBox="0 -0.5 25 25" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path fill-rule="evenodd" clip-rule="evenodd" d="M13.667 18.086C13.6891 18.5672 13.3181 18.9757 12.837 19H11.164C10.6829 18.9757 10.3119 18.5672 10.334 18.086V16.311C7.97523 15.4454 6.63685 12.9522 7.21885 10.508C7.80086 8.06376 10.1192 6.44131 12.615 6.73167C15.1107 7.02203 16.9947 9.13341 17 11.646C16.9934 13.7513 15.6565 15.6224 13.667 16.311V18.086Z" stroke="#000000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M13.667 17.061C14.0812 17.061 14.417 16.7252 14.417 16.311C14.417 15.8968 14.0812 15.561 13.667 15.561V17.061ZM10.333 15.561C9.91879 15.561 9.583 15.8968 9.583 16.311C9.583 16.7252 9.91879 17.061 10.333 17.061V15.561ZM21.5 12.396C21.9142 12.396 22.25 12.0602 22.25 11.646C22.25 11.2318 21.9142 10.896 21.5 10.896V12.396ZM19.5 10.896C19.0858 10.896 18.75 11.2318 18.75 11.646C18.75 12.0602 19.0858 12.396 19.5 12.396V10.896ZM4.5 12.396C4.91421 12.396 5.25 12.0602 5.25 11.646C5.25 11.2318 4.91421 10.896 4.5 10.896V12.396ZM2.5 10.896C2.08579 10.896 1.75 11.2318 1.75 11.646C1.75 12.0602 2.08579 12.396 2.5 12.396V10.896ZM19.2449 5.53371C19.5397 5.24269 19.5427 4.76783 19.2517 4.47307C18.9607 4.17831 18.4858 4.17528 18.1911 4.46629L19.2449 5.53371ZM16.7731 5.86629C16.4783 6.15731 16.4753 6.63217 16.7663 6.92693C17.0573 7.22169 17.5322 7.22472 17.8269 6.93371L16.7731 5.86629ZM7.22768 17.426C7.52203 17.1345 7.52439 16.6597 7.23296 16.3653C6.94153 16.071 6.46666 16.0686 6.17231 16.36L7.22768 17.426ZM4.75831 17.76C4.46397 18.0515 4.46161 18.5263 4.75304 18.8207C5.04447 19.115 5.51934 19.1174 5.81369 18.826L4.75831 17.76ZM18.1933 18.826C18.4877 19.1174 18.9625 19.115 19.254 18.8207C19.5454 18.5263 19.543 18.0515 19.2487 17.76L18.1933 18.826ZM17.8347 16.36C17.5403 16.0686 17.0655 16.071 16.774 16.3653C16.4826 16.6597 16.485 17.1345 16.7793 17.426L17.8347 16.36ZM6.17307 6.93371C6.46783 7.22472 6.94269 7.22169 7.23371 6.92693C7.52472 6.63217 7.52169 6.15731 7.22693 5.86629L6.17307 6.93371ZM5.80893 4.46629C5.51417 4.17528 5.03931 4.17831 4.74829 4.47307C4.45728 4.76783 4.46031 5.24269 4.75507 5.53371L5.80893 4.46629ZM13.667 15.561H10.333V17.061H13.667V15.561ZM21.5 10.896H19.5V12.396H21.5V10.896ZM4.5 10.896H2.5V12.396H4.5V10.896ZM18.1911 4.46629L16.7731 5.86629L17.8269 6.93371L19.2449 5.53371L18.1911 4.46629ZM6.17231 16.36L4.75831 17.76L5.81369 18.826L7.22768 17.426L6.17231 16.36ZM19.2487 17.76L17.8347 16.36L16.7793 17.426L18.1933 18.826L19.2487 17.76ZM7.22693 5.86629L5.80893 4.46629L4.75507 5.53371L6.17307 6.93371L7.22693 5.86629Z" fill="#000000"></path> </g></svg>
</span>
</div>
<div style="flex:25%;padding-top:30px;">
<span>  ↤ these are broadcast</span>
</div>
`;

const lightBulbOff = '' +
`<div style="flex:25%;background:black;height:90px;max-width:80px;margin:0 1em 0 1em;padding:1em 1em 1em 1em;border:1px solid #808080;border-radius:8px;">
<span>
<svg style="margin-top: 10px;" width="48px" height="48px" viewBox="0 -0.5 25 25" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path fill-rule="evenodd" clip-rule="evenodd" d="M13.8334 17.96C13.866 18.4985 13.4585 18.9626 12.9204 19H11.0804C10.5422 18.9626 10.1348 18.4985 10.1674 17.96V15.94C7.95034 15.1168 6.48494 12.9949 6.50038 10.63C6.46483 7.55667 8.92706 5.03624 12.0004 5C15.0737 5.03624 17.5359 7.55667 17.5004 10.63C17.5158 12.9949 16.0504 15.1168 13.8334 15.94V17.96Z" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M13.8334 15.9399H10.1674" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"></path> </g></svg>
</span>
</div>
<div style="flex:25%;padding-top:30px;">
<span>  ↤ these are broadcast</span>
</div>
`;

exports.Example2 = Example2;
