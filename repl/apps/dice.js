/*\
title: dice.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

Die images are server-side in ./files/dice/{color}/{number}.png
They are also in the '$:/plugins/poc2go/repl/dieimages' TW plugin
* Is recommended to install the 'dieimages' plugin
* Depending on browser cache - the network latency can be noticable to get images
* 'dieimages' plugin is required for single-file wikis (since no server ;)

To start Dice roller - at REPL prompt (curently automated):
const { Dice } = require($tw.repl.folder + '/repl/apps/dice.js');
var dice = new Dice($rt, $tw)
* 
* 
ICON https://www.svgrepo.com/svg/532269/dice-six
COLLECTION: Dazzle Line Icons
LICENSE: CC Attribution License
AUTHOR: Dazzle UI

\*/
"use strict";
// Global
var $rt, $tw;

// Dice roll library
var droll = require('droll'); // https://github.com/thebinarypenguin/droll
const dieColors = ['ivory', 'ebony', 'blue', 'green', 'redpip', 'red', 'yellow'];

// Dice notation - six sided die
const notation = (nbrDice) => `${nbrDice}d6`;

// --------------------------------------
// Dice module - $rt is REPL runtime, $tw is server-side wiki
function Dice(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw;

  const { Room } = require($tw.repl.twFolder + '/repl/utils/room.js');
  this.rooms = {};
  this.rooms.diceclients = new Room('diceclients');

  this.othersRollHistory = [];
  
  // Initialize
  this.reset();

  // Register this module as a WebSocket message receiver
  //  REPL framework calls 'connection, close, message'
  //  funcions defined below
  $tw.repl.wss.addReceiver(this);
};

// --------------------------------------
// Optional - called when a WebSocket connects
// Add this connection to 'diceclients' room
Dice.prototype.connection = function (request) {
  this.rooms.diceclients.add(request);
}
// Optional - called when a WebSocket has closed
// Remove this closed connection from 'diceclients' room
Dice.prototype.close  = function (request) {
  const { ws } = request;
  this.rooms.diceclients.close(ws);
}

// Entry point - receive WebSocket request
// 'message(request)' - return true == processed, false == not processed 
Dice.prototype.message = function (request) {
  // For example of ALL values and reply functions in 'request'
  //  See './repl/apps/netstat.js'
  const { topic, options, sender, navToTitle } = request;

  // -------------------
  // Process request

  // Request is not for us
  if (topic !== this.topic) { return false; }

  // No options
  if (!options || options === '(none)') {
    this.clear(request);      // Init dice and send to client wiki
    navToTitle(sender.title); // Navigate to tiddler just sent
    return true;
  }

  // Update 'this' state with fields from tiddler sending request
  this.dieColorIdx = sender.dieColorIdx ? parseInt(sender.dieColorIdx, 10) : this.dieColorIdx
  this.nbrDice = sender.nbrDice ? parseInt(sender.nbrDice, 10) : this.nbrDice;
  this.minDice = sender.minDice ? parseInt(sender.minDice, 10) : this.minDice;
  this.maxDice = sender.maxDice ? parseInt(sender.maxDice, 10) : this.maxDice;
  try { this.lastDrollResult = JSON.parse(sender.lastResult); }
    catch (e) { this.clearDiceRoll(); }

  // Route the request for processing
  const option = options.split('-')[0];
  switch (option) {
    case 'reset': this.reset(request);      return true;
    case 'clear': this.clear(request);      return true;
    case 'roll':  this.roll(request);       return true;
    case 'inc':   this.incNbrDice(request); return true;
    case 'dec':   this.decNbrDice(request); return true;
    case 'color': this.color(request);      return true;
    default: return false;
  }
}

// --------------------------------------
// Functions that update dice states

// Initialize the dice to zero (blank) and total === 0
Dice.prototype.clearDiceRoll = function () {
  this.lastDrollResult = {
    rolls    : Array(this.nbrDice).fill(0),
    modifier : 0,
    total    : 0,
  }
}

// Reset dice 
Dice.prototype.reset = function (request) {
  // Initial state of the dice 'table'
  this.topic = 'dice'; this.name  = 'Dice Table';

  this.nbrDice = 2; this.dieColorIdx = 0;
  this.minDice = 1; this.maxDice = 15;
  this.clearDiceRoll();
  if (request) {
    const { writeToWiki, deleteTitles } = request;
    writeToWiki(this.diceRollTiddler(request));
  }
}

// Send initialized dice to client
Dice.prototype.clear = function (request) {
  const { writeToWiki } = request;
  this.clearDiceRoll();
  writeToWiki(this.diceRollTiddler(request));
}

// Roll the dice
Dice.prototype.roll = function (request) {
  const { writeToWiki } = request;
  var drollResult = droll.roll(notation(this.nbrDice));
  if (drollResult) {
    this.lastDrollResult = drollResult;
    writeToWiki(this.diceRollTiddler(request));
    this.rooms.diceclients.broadcast(this.otherHistoryTiddler(request));
  }
}

// Increase number of dice to roll
Dice.prototype.incNbrDice = function (request) {
  if (this.nbrDice === this.maxDice) { return; }
  this.nbrDice++;
  this.clear(request);
}

// Decrease number of dice to roll
Dice.prototype.decNbrDice = function (request) {
  if (this.nbrDice === this.minDice) { return; }
  this.nbrDice--;
  this.clear(request);
}

// Rotate thru die colors or select by color name
Dice.prototype.color = function (request) {
  const { options, writeToWiki } = request;
  const opts = options.split('-');
  // Select next color in list of colors
  if (opts.length === 1) {
    this.dieColorIdx++;
    this.dieColorIdx = this.dieColorIdx >= dieColors.length ? 0 : this.dieColorIdx;
    writeToWiki(this.diceRollTiddler(request));
    return;
  }
  // Select by color name
  const colorName = opts[1];
  const idx = dieColors.indexOf(colorName);
  if (idx > -1) {
    this.dieColorIdx = idx;
    writeToWiki(this.diceRollTiddler(request));
  }
}

// --------------------------------------
// The Dice Table tiddlers

// 'Dice button bar' tiddler
const diceButtons = (nbrDice, colorIdx) => `
<$button actions=<<websocket dice 'roll'>> > roll </$button>&nbsp;
<$button actions=<<websocket dice 'clear'>> > clear </$button>&nbsp;
<$button actions=<<websocket dice 'dec'>> > - </$button>
<span style="margin: 0 .5em 0 .5em;"> ${nbrDice} </span>
<$button actions=<<websocket dice 'inc'>> > + </$button>&nbsp;
<$button actions=<<websocket dice 'color'>> > color </$button>&nbsp;

<div  style="margin: 0 0 0 .5em;">
  <$button actions=<<websocket dice 'color-ivory'>> class="tc-btn-invisible">
    <$image source="/files/dice/ivory/${colorIdx === 0 ? '1.png' : '0.png'}" width="24"/>
  </$button>&nbsp;
  <$button actions=<<websocket dice 'color-ebony'>> class="tc-btn-invisible">
    <$image source="/files/dice/ebony/${colorIdx === 1 ? '1.png' : '0.png'}" width="24"/>
  </$button>&nbsp;
  <$button actions=<<websocket dice 'color-blue'>> class="tc-btn-invisible">
    <$image source="/files/dice/blue/${colorIdx === 2 ? '1.png' : '0.png'}" width="24"/>
  </$button>&nbsp;
  <$button actions=<<websocket dice 'color-green'>> class="tc-btn-invisible">
    <$image source="/files/dice/green/${colorIdx === 3 ? '1.png' : '0.png'}" width="24"/>
  </$button>&nbsp;
  <$button actions=<<websocket dice 'color-redpip'>> class="tc-btn-invisible">
    <$image source="/files/dice/redpip/${colorIdx === 4 ? '1.png' : '0.png'}" width="24"/>
  </$button>&nbsp;
  <$button actions=<<websocket dice 'color-red'>> class="tc-btn-invisible">
    <$image source="/files/dice/red/${colorIdx === 5 ? '1.png' : '0.png'}" width="24"/>
  </$button>&nbsp;
  <$button actions=<<websocket dice 'color-yellow'>> class="tc-btn-invisible">
    <$image source="/files/dice/yellow/${colorIdx === 6 ? '1.png' : '0.png'}" width="24"/>
  </$button>&nbsp;
</div>
`;

// Markup of the dice roll total
const diceTotal = (drollResult) => `@@font-size:1.5em; &nbsp;=&nbsp;${drollResult.total}@@`;

// Markup of die image
const dieImage = (pip, colorIdx) => `  <$button actions=<<websocket dice 'roll'>> class="tc-btn-invisible">
    <$image source="/files/dice/${dieColors[colorIdx]}/${pip}.png" width="64"/>
  </$button>
`;

// Markup history dice roll total
const otherDiceTotal = (drollResult) => `@@font-size:1em; &nbsp;=&nbsp;<b>${drollResult.total}</b>@@`;

// Markup history die image
const otherDieImage = (pip, colorIdx) => '' +
`<span><$image source="/files/dice/${dieColors[colorIdx]}/${pip}.png" width="32"/></span>
`;

const installHelp = (request) => {
  if (request.options === 'reset') {
    return `

'Clone' this tiddler to make another dice table. Alternatively,
launch the wiki in another browser page or start wiki on another
computer. Most recent rolls will be displayed.

`;
  }
  return '';
}

Dice.prototype.otherHistoryTiddler = function (request) {
  const drollResult = this.lastDrollResult;
  var otherImages = '';
  drollResult.rolls.forEach(pip => { otherImages += otherDieImage(pip, this.dieColorIdx) });
  const myDiceRoll = `<div style="width:40%;display:inline-block;"><table style="min-width:98%;max-width:98%;margin:4px 0 4px 0;"><tbody>
<tr><td>@@.ptg-mono Player: ${request.sender.tiddlerId}@@ - Rolls ${drollResult.rolls.length} Dice ${otherDiceTotal(drollResult)} </td></tr>
<tr><td> <div class="ptg-flex-container" style="min-height:50px;">${otherImages}</div> </td></tr>
</tbody></table></div>`;
  this.othersRollHistory.unshift(myDiceRoll);

  var otherHistory = '';
  for (var i=0; i<this.othersRollHistory.length && i<6; i++) {
    otherHistory += this.othersRollHistory[i];
  }
  
  return {
    title: '$:/temp/repl/dice/history',
    text: otherHistory
  }
}

// Generate main tiddler (dice table) displaying the button bar and dice
Dice.prototype.diceRollTiddler = function (request) {
  const drollResult = this.lastDrollResult;
  var diceImages = '';
  drollResult.rolls.forEach(pip => { diceImages += dieImage(pip, this.dieColorIdx) });

  return {
    title: request.sender.title ? request.sender.title : 'Dice Table',
    tiddlerId: request.sender.tiddlerId,
    icon: '/files/dice/redpip/6.png',
    lastResult: JSON.stringify(drollResult),
    total: drollResult.total,
    nbrDice: this.nbrDice,
    minDice: this.minDice,
    maxDice: this.maxDice,
    dieColorIdx: this.dieColorIdx,
    color: dieColors[this.dieColorIdx],
    created: $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    text: `<style>
.ptg-flex-container {
  display: flex;
  align-items: center;
  gap: 6px;
}

</style>

{{$:/poc2go/repl/ws/key}}

Press a die for a new roll or use the 'roll' button.

@@.ptg-mono Player: ${request.sender.tiddlerId}@@

${diceButtons(this.nbrDice, this.dieColorIdx)}

<div class="ptg-flex-container" style="height:70px;">
${diceImages}
${drollResult.total === 0 ? '' : diceTotal(drollResult)}
</div>

<$button actions=<<websocket dice 'reset'>> > reset </$button>&nbsp;

---

<h2 style="width:100%">Recent rolls:</h2>

{{$:/temp/repl/dice/history}}

${installHelp(request)}

` };
}
// --------------------------------------

exports.Dice = Dice;
