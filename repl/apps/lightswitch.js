/*\
title: ./repl/apps/lightswitch.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

Press [[Lightswitch - Lights out!⇑|Lightswitch - Lights out!]] to try it out!

Click a switch to turn a light on or off
* barebones interface to wikis connected via WebSocket server
* ''heavily'' commented to assist developers new to TW5 REPL Apps

To start 'lightswitch' app - at REPL prompt:
`const { Lightswitch } = require($tw.repl.folder + '/repl/apps/lightswitch.js')`
`var lightswitch = new Lightswitch($rt, $tw)`
 * curently automated - see ./repl/apps/startup.js

WikiText macro to call app:
`<$button actions=<<websocket lightswitch on>> > Flip switch on </$button>`

<hr class="ptg-hr">

<details><summary><span style="font-size:1.1em;"> About TW5-REPL Apps... </span></summary>

The server-side system is running in a REPL context. Minimal knowledge (if any) about
the Node.js REPL is required to write a TW5-REPL App. All components of the system
can be referenced from the REPL context, making the exchange of information
between components much easier. The context also has it's own error handling system
(called 'domain') which catches unexpected 'uncaught' errors. The context is accessed
from the console command prompt which is a handy tool for debugging.

Apps are regular Node.js modules. A fundimental data type is the tiddler. To assist
in tiddler managment a reference to a TiddlyWiki instance ($tw) provides tiddler 
managment functions - the '$tw.utils' functions are especially helpful.

Writing to the local (server's) wiki '$tw.wiki.addTiddler(new $tw.Tiddler(...))' will
not update client wikis. The clients connected to the server are single-file wikis.
Tiddlers are exchanged between server and clients via the '''WebSocket Server''' instead.
<<.note "Although designed to use single-file wikis as clients<br/>
'TiddlyWiki on Node.js' wikis with the ''WebSocketClient'' plugin will work as well.">>
Tiddlers are sent to the clients via WebSocket __reply__ functions pre-configured
to encrypt and route the tiddler(s) to the requesting client wiki. Tiddlers can
be broadcast between clients by joining 'room's. The app need not concern itself
with WebSocket routing or encryption details.

The server is a standard TiddlyWiki 'server' edition (WebServer) wiki with a WebSocket
Server added. The server-side wiki is used during development and can be used as a
tiddler database if so desired.

See [[$:/plugins/poc2go/websocket/client⇑|$:/plugins/poc2go/websocket/client]] for more info.

</details>

*/
"use strict";

/*
<details><summary><span style="font-size:1.1em;"> ''Lightswitch'' TW5 REPL App Summary </span></summary>
This app demonstrates getting WebSocket messages and sending tiddlers back to client
wikis. It is overly documented ;} to assist developers in learning the basics of
making a TW5-REPL App.
</details>
*/
//<details><summary><span style="font-size:1.2em;"> Global </span></summary>
// $rt is REPL runtime. Can be used to set the prompt, access REPL context, etc.
// $tw is the server-side TiddlyWiki wiki - has a whole bunch of tiddler functions.
// self is 'this' - allows access to functions/variables from stand-alone functions
//</details>
var $rt, $tw, self;
//<details><summary><span style="font-size:1.2em;"> Constructor </span></summary>
// All apps are given the current REPL and TiddlyWiki instances.
//
// The app constructor should assign the handy global variables.
//
// From client's macro call:
//  `<$button actions=<<websocket lightswitch on>> > Flip on </$button>`
// 'this.topic' is the second parameter of TiddlyWiki websocket macro
// It identifies this TW5 REPL Application 
//
// 'this.title' is a handy way to get this app's main tiddler title
//
// Must register with the WebSocket server to receive WebSocket messages
// It informs the WebSocket server to send WebSocket events and messages
// There is a rarely used '$tw.repl.wss.removeReceiver(this)' which will
//  remove this app from receiving further WebSocket events and messages.
//</details>
function Lightswitch(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw; self = this;

  // Two common variables - topic and tiddler title
  this.topic = 'lightswitch';
  this.title = 'Lightswitch - Lights out!';

  // Register this app as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
  
  // Any other app specific setup and variables
};

/*
A WebSocket message receiver provides functions called by the WebSocket server.
'connection(connected)' and 'close(disconnected)' inform the app of
changes to the state of the WebSocket connection between server and client.

Both functions are optional, 'close(disconnected)' is rarely needed as the
server does normal network resource cleanup upon disconnect.
*/
//<details><summary><span style="font-size:1.2em;"> connection(connected) </span></summary>
// Called when a client connects to the server
// Happens when web page (re)loaded or during reconnect after comms failure
// Has the client's __reply__ functions.
//
// The connection function is optional but is normal to send to the client the app's
//  main tiddler and any supporting tiddlers required client-side
//</details>
Lightswitch.prototype.connection = function (connected) {
  // console.log('--- connection ---'); console.dir(connected, { depth:0}); $rt.prompt();

  // Using two of the __reply__ functions: 
  //  writeToWiki() adds or overwrites a tiddler on the client
  //  addToWiki() writes a tiddler on the client only if the tiddler does
  //   not already exist
  const { writeToWiki, addToWiki } = connected;

  // Add a placeholder tiddler that calls this app unless the tiddler already exists
  addToWiki({ title: this.title, text: `<<websocket ${this.topic}>>` });
}
//> See [[TiddlyWikiFolders|https://tiddlywiki.com/static/TiddlyWikiFolders.html]] for '$tw.repl.twFolder' info
//<h2> close(disconnected) </h2>
// Called when a client has disconnected from the server
// Can be used to cleanup any app specific socket connection resources
// Function is rarely needed and doesn't need to be defined if not in use.
Lightswitch.prototype.close = function (disconnected) {
  // console.log('--- disconnected ---'); console.dir(disconnected, { depth:0}); $rt.prompt();
  const { ws } = disconnected;
} 
//> '''close(disconnect)''' can not reply to client wiki<br/> as websocket comms are all gone ;(
// <hr class="ptg-hr">
/*
A WebSocket message receiver also provides a '''message(request)''' function
This function is the work-horse for the application to process client wiki requests

The 'request' object contains the client's websocket (ws) and values of the request:
 route, topic, options, and sender (fields of requesting tiddler)

'request' also has a set of __reply__ functions that are already set up
 to handle the encryption and route back to the requesting client
Reply functions perform actions on the client's wiki:
 openStory, closeStory, navToTitle, deleteTitles, addToWiki, writeToWiki
<<.tip "See './repl/utils/template.js' for list of all variables, objects,<br> and functions in the 'request' object">>
The reply function 'writeToWiki(tiddler)' is by far the most commonly used
 which as the name implies writes a tiddler (or array of tiddlers) to the client wiki.
*/
//<details><summary><span style="font-size:1.2em;"> message(request) </span></summary>
// Entry point that receives requests from client wikis
// return true == processed, false == not processed 
//
// `<$button actions=<<websocket lightswitch on>> > Flip switch on </$button>`
//   request.route   == 'websocket'
//   request.topic   == 'lightswitch'
//   request.options == 'on'
//   request.sender is JS object of fields from tiddler sending request- [[currentTiddler|https://tiddlywiki.com/static/currentTiddler%2520Variable.html]]
//
// Check request.topic to see if for this app
// Default options - if options not given
// Based on options - route to function that processes the request
//
// We added an option to display the app's code to client's wiki
//  Is this JavaScript file - you are reading right now!
// 'srcCodeTiddler()' returns marked-up tiddler of this current JavaScript file
//</details>
Lightswitch.prototype.message = function (request) {
  // console.log('--- message ---'); console.dir(request, { depth:0}); $rt.prompt();
  var { topic, options, writeToWiki } = request;

  // Request is not for us
  if (topic !== this.topic) { return false; }

  // No options - turn light off
  if (!options || options === '(none)') { options = 'off'; }

  // Add a field 'request.switchstate' to indicate going 'on' or 'off'
  // Flip the switch
  request.switchstate = options;
  switch (request.switchstate) {
    case 'on':
    case 'off':
      return flipSwitch(request);
    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.twFolder + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
      return true;
    default: return false;
  }
}

/*
Above is the basic framework of a TW5-REPL app.

There are no changes needed client side other than calling the macro:
 `<<websocket lightswitch on>>`

The following functions implement the light switch tiddler
*/
//<details><summary><span style="font-size:1.2em;"> flipSwitch(request) </span></summary>
// Generate tiddler with the new on or off switch state
// (Over)write the tiddler on the client's wiki with updated tiddler
// Have client's wiki navigate to the tiddler
//</details>
function flipSwitch(request) {
  const { writeToWiki, navToTitle } = request;
  writeToWiki(lightSwitchTiddler(request));
  navToTitle(self.title);
  return true;
}

//<details><summary><span style="font-size:1.2em;"> lightSwitchTiddler(request) </span></summary>
// Generate a tiddler with requested switch state
// &nbsp; the 'light' field gives 'on' or 'off' in case writing client side \procedure()
// &nbsp; to do something special when the switch is flipped - light up the sidebar? :)
// Using '$tw.utils' to present the date/time in TiddlyWiki format
// The text field content depends if flipping switch on or off
//</details>
function lightSwitchTiddler(request) {
  return {
    title: self.title,
    light: request.switchstate, // light info - 'on' or 'off'
    created:  $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    text: '' +
`!!! Simple example Of a TW5 REPL Application

Click the switch to turn the light on or off.

<div style="display:flex;">
${request.switchstate === 'on' ? lightSwitchOn : lightSwitchOff}
${request.switchstate === 'on' ? lightBulbOn   : lightBulbOff}
</div>

Get <$button to="${self.constructor.name} code" actions=<<websocket '${self.topic}' codeDocs>> > full </$button> code docs <span>&nbsp;</span>
Get <$button to="${self.constructor.name} code" actions=<<websocket '${self.topic}' codeOnly>> > code </$button> only <br/>
Is heavily, overly! commented to help developers new to TW5 REPL Apps.

` };
}

//<details><summary><span style="font-size:1.2em;"> Light switch and light blub icons </span></summary>
// ICONS - https://www.svgrepo.com/collection/generica-tiny-interface-icons/
// Modified originals from:
// COLLECTION: Generica Tiny Interface Icons
// LICENSE: CC Attribution License 
// AUTHOR: Vlad Cristea
//
// The light switch icons are wrapped as buttons to flip the switch
// * when 'on'&nbsp; calls `<<websocket lightswitch off>>`
// * when 'off' calls `<<websocket lightswitch on>>`
//</details>
const lightSwitchOn = '' +
`<div style="flex:25%;background:black;height:90px;max-width:80px;margin:0 1em 0 1em;padding:1.5em 1em 1em 1em;border:1px solid #808080;border-radius:8px;">
<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket lightswitch off>> >
<svg fill="#ffffff" width="48px" height="48px" viewBox="-2 0 19 19" xmlns="http://www.w3.org/2000/svg" class="cf-icon-svg"><path d="M7.498 17.1a7.128 7.128 0 0 1-.98-.068 7.455 7.455 0 0 1-1.795-.483 7.26 7.26 0 0 1-3.028-2.332A7.188 7.188 0 0 1 .73 12.52a7.304 7.304 0 0 1 .972-7.128 7.221 7.221 0 0 1 1.387-1.385 1.03 1.03 0 0 1 1.247 1.638 5.176 5.176 0 0 0-.993.989 5.313 5.313 0 0 0-.678 1.181 5.23 5.23 0 0 0-.348 1.292 5.22 5.22 0 0 0 .326 2.653 5.139 5.139 0 0 0 .69 1.212 5.205 5.205 0 0 0 .992.996 5.257 5.257 0 0 0 1.178.677 5.37 5.37 0 0 0 1.297.35 5.075 5.075 0 0 0 1.332.008 5.406 5.406 0 0 0 1.32-.343 5.289 5.289 0 0 0 2.211-1.682 5.18 5.18 0 0 0 1.02-2.465 5.2 5.2 0 0 0 .01-1.336 5.315 5.315 0 0 0-.343-1.318 5.195 5.195 0 0 0-.695-1.222 5.134 5.134 0 0 0-.987-.989 1.03 1.03 0 1 1 1.24-1.643 7.186 7.186 0 0 1 1.384 1.386 7.259 7.259 0 0 1 .97 1.706 7.413 7.413 0 0 1 .473 1.827 7.296 7.296 0 0 1-4.522 7.65 7.476 7.476 0 0 1-1.825.471 7.203 7.203 0 0 1-.89.056zM7.5 9.613a1.03 1.03 0 0 1-1.03-1.029V2.522a1.03 1.03 0 0 1 2.06 0v6.062a1.03 1.03 0 0 1-1.03 1.03z"/></svg>
</$button>
</div>
`;

const lightSwitchOff = '' +
`<div style="flex:25%;background:black;height:90px;max-width:80px;margin:0 1em 0 1em;padding:1.5em 1em 1em 1em;border:1px solid #808080;border-radius:8px;">
<$button class="tc-btn-invisible tc-tiddlylink" actions=<<websocket lightswitch on>> >
<svg style="-webkit-transform: scaleY(-1);transform: scaleY(-1);" fill="#ffffff" width="48px" height="48px" viewBox="-2 0 19 19" xmlns="http://www.w3.org/2000/svg" class="cf-icon-svg"><path d="M7.498 17.1a7.128 7.128 0 0 1-.98-.068 7.455 7.455 0 0 1-1.795-.483 7.26 7.26 0 0 1-3.028-2.332A7.188 7.188 0 0 1 .73 12.52a7.304 7.304 0 0 1 .972-7.128 7.221 7.221 0 0 1 1.387-1.385 1.03 1.03 0 0 1 1.247 1.638 5.176 5.176 0 0 0-.993.989 5.313 5.313 0 0 0-.678 1.181 5.23 5.23 0 0 0-.348 1.292 5.22 5.22 0 0 0 .326 2.653 5.139 5.139 0 0 0 .69 1.212 5.205 5.205 0 0 0 .992.996 5.257 5.257 0 0 0 1.178.677 5.37 5.37 0 0 0 1.297.35 5.075 5.075 0 0 0 1.332.008 5.406 5.406 0 0 0 1.32-.343 5.289 5.289 0 0 0 2.211-1.682 5.18 5.18 0 0 0 1.02-2.465 5.2 5.2 0 0 0 .01-1.336 5.315 5.315 0 0 0-.343-1.318 5.195 5.195 0 0 0-.695-1.222 5.134 5.134 0 0 0-.987-.989 1.03 1.03 0 1 1 1.24-1.643 7.186 7.186 0 0 1 1.384 1.386 7.259 7.259 0 0 1 .97 1.706 7.413 7.413 0 0 1 .473 1.827 7.296 7.296 0 0 1-4.522 7.65 7.476 7.476 0 0 1-1.825.471 7.203 7.203 0 0 1-.89.056zM7.5 9.613a1.03 1.03 0 0 1-1.03-1.029V2.522a1.03 1.03 0 0 1 2.06 0v6.062a1.03 1.03 0 0 1-1.03 1.03z"/></svg>
</$button>
</div>`;

// The light bulb icons use different backgrounds to be light or dark
const lightBulbOn = '' +
`<div style="flex:25%;background:white;height:90px;max-width:80px;margin:0 1em 0 1em;padding:1em 1em 1em 1em;border:1px solid #808080;border-radius:8px;">
<span>
<svg width="64px" height="64px" viewBox="0 -0.5 25 25" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path fill-rule="evenodd" clip-rule="evenodd" d="M13.667 18.086C13.6891 18.5672 13.3181 18.9757 12.837 19H11.164C10.6829 18.9757 10.3119 18.5672 10.334 18.086V16.311C7.97523 15.4454 6.63685 12.9522 7.21885 10.508C7.80086 8.06376 10.1192 6.44131 12.615 6.73167C15.1107 7.02203 16.9947 9.13341 17 11.646C16.9934 13.7513 15.6565 15.6224 13.667 16.311V18.086Z" stroke="#000000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M13.667 17.061C14.0812 17.061 14.417 16.7252 14.417 16.311C14.417 15.8968 14.0812 15.561 13.667 15.561V17.061ZM10.333 15.561C9.91879 15.561 9.583 15.8968 9.583 16.311C9.583 16.7252 9.91879 17.061 10.333 17.061V15.561ZM21.5 12.396C21.9142 12.396 22.25 12.0602 22.25 11.646C22.25 11.2318 21.9142 10.896 21.5 10.896V12.396ZM19.5 10.896C19.0858 10.896 18.75 11.2318 18.75 11.646C18.75 12.0602 19.0858 12.396 19.5 12.396V10.896ZM4.5 12.396C4.91421 12.396 5.25 12.0602 5.25 11.646C5.25 11.2318 4.91421 10.896 4.5 10.896V12.396ZM2.5 10.896C2.08579 10.896 1.75 11.2318 1.75 11.646C1.75 12.0602 2.08579 12.396 2.5 12.396V10.896ZM19.2449 5.53371C19.5397 5.24269 19.5427 4.76783 19.2517 4.47307C18.9607 4.17831 18.4858 4.17528 18.1911 4.46629L19.2449 5.53371ZM16.7731 5.86629C16.4783 6.15731 16.4753 6.63217 16.7663 6.92693C17.0573 7.22169 17.5322 7.22472 17.8269 6.93371L16.7731 5.86629ZM7.22768 17.426C7.52203 17.1345 7.52439 16.6597 7.23296 16.3653C6.94153 16.071 6.46666 16.0686 6.17231 16.36L7.22768 17.426ZM4.75831 17.76C4.46397 18.0515 4.46161 18.5263 4.75304 18.8207C5.04447 19.115 5.51934 19.1174 5.81369 18.826L4.75831 17.76ZM18.1933 18.826C18.4877 19.1174 18.9625 19.115 19.254 18.8207C19.5454 18.5263 19.543 18.0515 19.2487 17.76L18.1933 18.826ZM17.8347 16.36C17.5403 16.0686 17.0655 16.071 16.774 16.3653C16.4826 16.6597 16.485 17.1345 16.7793 17.426L17.8347 16.36ZM6.17307 6.93371C6.46783 7.22472 6.94269 7.22169 7.23371 6.92693C7.52472 6.63217 7.52169 6.15731 7.22693 5.86629L6.17307 6.93371ZM5.80893 4.46629C5.51417 4.17528 5.03931 4.17831 4.74829 4.47307C4.45728 4.76783 4.46031 5.24269 4.75507 5.53371L5.80893 4.46629ZM13.667 15.561H10.333V17.061H13.667V15.561ZM21.5 10.896H19.5V12.396H21.5V10.896ZM4.5 10.896H2.5V12.396H4.5V10.896ZM18.1911 4.46629L16.7731 5.86629L17.8269 6.93371L19.2449 5.53371L18.1911 4.46629ZM6.17231 16.36L4.75831 17.76L5.81369 18.826L7.22768 17.426L6.17231 16.36ZM19.2487 17.76L17.8347 16.36L16.7793 17.426L18.1933 18.826L19.2487 17.76ZM7.22693 5.86629L5.80893 4.46629L4.75507 5.53371L6.17307 6.93371L7.22693 5.86629Z" fill="#000000"></path> </g></svg>
</span>
</div>`;

const lightBulbOff = '' +
`<div style="flex:25%;background:black;height:90px;max-width:80px;margin:0 1em 0 1em;padding:1em 1em 1em 1em;border:1px solid #808080;border-radius:8px;">
<span>
<svg style="margin-top: 10px;" width="48px" height="48px" viewBox="0 -0.5 25 25" fill="none" xmlns="http://www.w3.org/2000/svg"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path fill-rule="evenodd" clip-rule="evenodd" d="M13.8334 17.96C13.866 18.4985 13.4585 18.9626 12.9204 19H11.0804C10.5422 18.9626 10.1348 18.4985 10.1674 17.96V15.94C7.95034 15.1168 6.48494 12.9949 6.50038 10.63C6.46483 7.55667 8.92706 5.03624 12.0004 5C15.0737 5.03624 17.5359 7.55667 17.5004 10.63C17.5158 12.9949 16.0504 15.1168 13.8334 15.94V17.96Z" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M13.8334 15.9399H10.1674" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"></path> </g></svg>
</span>
</div>`;

/*
Export the app constructor
That's it!
Press [[Lightswitch - Lights out!⇑|Lightswitch - Lights out!]] to try it out!
*/
exports.Lightswitch = Lightswitch;
