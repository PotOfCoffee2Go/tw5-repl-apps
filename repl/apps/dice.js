/*\
title: ./repl/apps/dice.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

To start Dice roller - at REPL prompt:
const { Dice } = require($tw.repl.path + '/repl/apps/dice.js');
const dice = new Dice($rt, $twdb)
*  (curently automated) see ./repl/startup.js

\*/
"use strict";
// Globals
var $rt, $tw, self;

// Dice roll library
var droll = require('droll'); // https://github.com/thebinarypenguin/droll

// Dice notation - six sided die
const notation = (nbrDice) => `${nbrDice}d6`;

/*
Dice module constructor
*/
function Dice(_$rt, _$tw) {
  // $rt is REPL runtime, $tw is ./repl/dbs/twdb wiki
  $rt = _$rt; $tw = _$tw; self = this;

  const { Rooms } = require($tw.repl.path + '/repl/utils/rooms.js');
  this.rooms = new Rooms($rt, $tw, '$:/temp/dice/roll');

  // Initialize
  this.rollHistory = [];
  this.reset();

  // Register this module as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
};

/*
Entry point - receive WebSocket requests
*/
// 'message(request)' - return true == processed, false == not processed 
Dice.prototype.message = function (request) {
  const { topic, sender, navToTitle, writeToWiki } = request;
  var   { options } = request;
  
  // Request is not for us
  if (topic !== this.topic) { return false; }

  // if no options given in request
  //  send plugin of dice resources and do a reset
  if (!options || options === '(none)') {
    writeToWiki(dicePlugin(request));
    options = 'reset'
  }

  // Join room to broadcast roll results 
  request.sender.room = 'history';
  this.rooms.join(request);

  // Update 'this' state with fields from tiddler sending request
  this.updateDiceState(sender);

  // Route the request for processing
  const option = options.split('-')[0];
  switch (option) {
    case 'reset': this.reset(request);      return true;
    case 'clear': this.clear(request);      return true;
    case 'roll':  this.roll(request);       return true;
    case 'inc':   this.incNbrDice(request); return true;
    case 'dec':   this.decNbrDice(request); return true;
    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.path + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
      navToTitle('Dice code');
      return true;
    default: return false;
  }
}

// Functions that update dice states

// Update values to match sender's fields
Dice.prototype.updateDiceState = function (sender) {
  this.dieColorIdx = sender.dieColorIdx ? parseInt(sender.dieColorIdx, 10) : this.dieColorIdx
  this.nbrDice = sender.nbrDice ? parseInt(sender.nbrDice, 10) : this.nbrDice;
  this.minDice = sender.minDice ? parseInt(sender.minDice, 10) : this.minDice;
  this.maxDice = sender.maxDice ? parseInt(sender.maxDice, 10) : this.maxDice;
  try { this.lastDrollResult = JSON.parse(sender.lastResult); }
    catch (e) { this.clearDiceRoll(); }
}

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
  this.topic = 'dice'; this.name  = 'Dice Game';

  this.nbrDice = 2; this.dieColorIdx = 0;
  this.minDice = 1; this.maxDice = 15;
  this.clearDiceRoll();
  if (request) {
    const { navToTitle } = request;
    const { writeToWiki } = request;
    writeToWiki(this.diceRollTiddler(request));
    navToTitle('Dice Table');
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
    this.rooms.broadcast(request, this.otherHistoryText(request));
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

/*
Create and send plugin with tiddlers needed by Dice Table
*/
function dicePlugin (request) {
  // Create and send dice plugin from database to client
  var plugin = {
    title: '$:/temp/plugins/dice',
    contentsFilter: '[tag[tra-dice]]',
    name: 'Dice table',
    description: 'Resources for Dice table',
    list: 'readme',
    author: 'poc2go',
    // stability: 'STABILITY_2_STABLE',
    version: '1.0.9',
  }

  return require($tw.repl.path + '/repl/utils/packplugin.js').packPlugin($tw, plugin);
}

/*
The Dice Table tiddlers
*/
// Markup of the dice roll total
const diceTotal = (drollResult) => `@@font-size:1.1em; =&nbsp;${drollResult.total}@@`;

// Markup history dice roll total
const otherDiceTotal = (drollResult) => `@@font-size:1em; =&nbsp;<b>${drollResult.total}</b>@@`;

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

// WikiText to broadcast to Dice players
Dice.prototype.otherHistoryText = function (request) {
  const drollResult = this.lastDrollResult;
  var diceImages = drollResult.rolls.map(pip => `{{||$:/poc2go/die${pip.toString()}}}`);
  const myDiceRoll = { 
    diecolour: request.sender.diecolour,
    pipcolour: request.sender.pipcolour,
    text:'' +
`<div style="width:40%;display:inline-block;"><table style="min-width:98%;max-width:98%;margin:4px 0 4px 0;"><tbody>
<tr><td>@@.ptg-mono Roll: ${request.wsMessage.substring(0,8)}@@ - ${drollResult.rolls.length} Dice ${otherDiceTotal(drollResult)} </td></tr>
<tr><td> <div class="ptg-dice-flex-container" style="min-height:50px;">${diceImages.join('')}</div> </td></tr>
</tbody></table></div>`
  }

  // Add to front of history
  this.rollHistory.unshift(myDiceRoll);

  var sendHistory = [];
  for (var i=0; i<this.rollHistory.length && i<6; i++) {
    sendHistory.push(
      Object.assign({}, this.rollHistory[i], { title: this.rooms.broadcastTitle(request)+(i.toString()) })
    )
  }
  this.rooms.broadcast(request, sendHistory);

  var otherHistoryTiddlers = Array(6).fill(0).map((roll,idx) => `{{$:/temp/dice/roll/history${idx}}}`);
  return { 
    title: this.rooms.broadcastTitle(request),
    created: $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    text: otherHistoryTiddlers.join('') + `\n<!-- ${(new Date()).toString()} -->`
  }
}

/*
Generate main tiddler (dice table) displaying the button bar and dice
*/
Dice.prototype.diceRollTiddler = function (request) {
  const drollResult = this.lastDrollResult;
  var diceImages = drollResult.rolls.map(pip => `{{||$:/poc2go/die${pip.toString()}}}`);
  return {
    title: '$:/poc2go/dice/roll',
    wsMessage: request.wsMessage,
    icon: '/files/dice/redpip/6.png',
    lastResult: JSON.stringify(drollResult),
    total: drollResult.total,
    nbrDice: this.nbrDice,
    minDice: this.minDice,
    maxDice: this.maxDice,
    created: $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    text: '' +
`<style>
.ptg-dice-flex-container {
  display: flex;
  align-items: center;
  gap: 6px;
}
</style>

<div class="ptg-dice-flex-container" style="height:70px;">
${diceImages.join('')}
${drollResult.total === 0 ? '' : diceTotal(drollResult)}
</div>
`  }
}

exports.Dice = Dice;
