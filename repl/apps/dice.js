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
// Global
var $rt, $tw, self;

// Dice roll library
var droll = require('droll'); // https://github.com/thebinarypenguin/droll

// Dice notation - six sided die
const notation = (nbrDice) => `${nbrDice}d6`;

// Dice module - $rt is REPL runtime, $tw is server-side wiki
function Dice(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw; self = this;

  const { Rooms } = require($tw.repl.path + '/repl/utils/rooms.js');
  this.rooms = new Rooms($rt, $tw, '$:/temp/dice/roll');

  this.othersRollHistory = [];
  
  // Initialize
  this.reset();

  // Register this module as a WebSocket message receiver
  //  REPL framework calls 'connection, close, message'
  //  funcions defined below
  $tw.repl.wss.addReceiver(this);
};

// Optional - called when a WebSocket connects
Dice.prototype.close  = function (request) {
  const { ws } = request;
  // this.room.leave(ws);
}

// Entry point - receive WebSocket request
// 'message(request)' - return true == processed, false == not processed 
Dice.prototype.message = function (request) {
  // For example of ALL values and reply functions in 'request'
  //  See './repl/apps/netstat.js'
  const { topic, sender, navToTitle, writeToWiki } = request;
  var   { options } = request;
  
  // Request is not for us
  if (topic !== this.topic) { return false; }

  // No options
  if (!options || options === '(none)') {
    this.sendPlugin(request);
    options = 'reset'
  }
  // Join this request to room 
  //  specified in request.sender.room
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
    case 'color': this.color(request);      return true;
    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.path + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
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
    const { writeToWiki, navToTitle } = request;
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

Dice.prototype.sendPlugin = function (request) {
  // Create and send dice plugin from database to client
  var plugin = Object.assign({}, request,
    { topic: 'pluginmaker', options: '',
      sender: {
        title: 'Dice app',
        pluginTitle: '$:/temp/plugins/dice',
        tiddlersFilter: '[tag[tra-dice]]',
        name: 'Dice table',
        description: 'Resources for Dice table',
        author: 'poc2go',
        version: '1.0.7',
        stability: 'STABILITY_2_STABLE',
        source: 'https://TBD'
      }
    }
  );
  const pluginMaker = new $rt.context.PluginMaker($rt, $tw);
  pluginMaker.message(plugin);
}

// The Dice Table tiddlers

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

// WikiText to broadcast
Dice.prototype.otherHistoryText = function (request) {
  const drollResult = this.lastDrollResult;
  var diceImages = drollResult.rolls.map(pip => `{{||$:/poc2go/die${pip.toString()}}}`);
  const myDiceRoll = { 
    diecolour: request.sender.diecolour,
    pipcolour: request.sender.pipcolour,
    text:'' +
`<div style="width:40%;display:inline-block;"><table style="min-width:98%;max-width:98%;margin:4px 0 4px 0;"><tbody>
<tr><td>@@.ptg-mono Player: ${request.sender.tiddlerId}@@ - Rolls ${drollResult.rolls.length} Dice ${otherDiceTotal(drollResult)} </td></tr>
<tr><td> <div class="ptg-dice-flex-container" style="min-height:50px;">${diceImages.join('')}</div> </td></tr>
</tbody></table></div>`
  }

  // Add to front of history
  this.othersRollHistory.unshift(myDiceRoll);

  var sendHistory = [];
  for (var i=0; i<this.othersRollHistory.length && i<6; i++) {
    sendHistory.push(
      Object.assign({}, this.othersRollHistory[i], { title: this.rooms.broadcastTitle(request)+(i.toString()) })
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

// Generate main tiddler (dice table) displaying the button bar and dice
Dice.prototype.diceRollTiddler = function (request) {
  const drollResult = this.lastDrollResult;
  var diceImages = drollResult.rolls.map(pip => `{{||$:/poc2go/die${pip.toString()}}}`);
  return {
    title: '$:/poc2go/dice/roll',
    tiddlerId: request.sender.tiddlerId,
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
