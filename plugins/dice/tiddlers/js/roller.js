/*\
title: $:/poc2go/repl/roller.js
type: application/javascript
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

Die images are in ./files/dice/{color}/{number}.png

At REPL prompt
const { Dice } = require($tw.repl.folder + '/plugins/dice/tiddlers/js/roller.js');
var dice = new Dice($rt, $tw)

\*/
"use strict";
var droll = require('droll'); // https://github.com/thebinarypenguin/droll
const dieColors = ['ivory', 'ebony', 'blue', 'green', 'redpip', 'red', 'yellow'];

// Dice notation - six sided die
const notation = (nbrDice) => `${nbrDice}d6`;

// --------------------------------------
// Dice roll
// Instances - $rt is REPL runtime, $tw is server-side wiki
function Dice($rt, $tw) {
  // Add as a WebSocket message receiver - calls run(request)
  $tw.repl.wss.addReceiver(this);
  
  // Tiddler of this file - for docs and examples
  this.srcCodeTiddler($tw);
  this.topic = 'dice'; this.name  = 'Dice roller';
  this.nbrDice = 2;    this.dieColorIdx = 0;
  this.minDice = 1;    this.maxDice = 20;

  // Initial dice
  this.clearDiceRoll();
};

// --------------------------------------
// Entry point - receive WebSocket request
// 'run' - return true == processed, false == not processed 
Dice.prototype.run = function (request) {
  // ALL! the request values and reply functions
  // Request values
  const { route, topic, options, sender } = request;
  // Reply using these functions (can send multiple times)
  const { openStory, closeStory, navToTitle,
          writeToWiki, writeFilter } = request;
  // Socket to the client (socket server is at $tw.repl.wss)
  const { ws } = request;

  // Request is not for us
  if (topic !== this.topic) { return false; }

  // No options - show docs tiddler
  if (!options || options === '(none)') {
    navToTitle('Dice Table');
    return true
  }

  this.dieColorIdx = sender.dieColorIdx ? parseInt(sender.dieColorIdx,10) : this.dieColorIdx
  this.nbrDice = sender.nbrDice ? parseInt(sender.nbrDice,10) : this.nbrDice;
  this.minDice = sender.minDice ? parseInt(sender.minDice,10) : this.minDice;;
  this.maxDice = sender.maxDice ? parseInt(sender.maxDice,10) : this.maxDice;;
  try { this.lastDrollResult = JSON.parse(sender.lastResult); } catch (e) { }

  const option = options.split('-')[0];
  switch (option) {
    case 'clear': this.clear(request);      return true;
    case 'roll':  this.roll(request);       return true;
    case 'inc':   this.incNbrDice(request); return true;
    case 'dec':   this.decNbrDice(request); return true;
    case 'color': this.color(request);      return true;
    default: return false;
  }
}

// --------------------------------------
// Functions that update to dice states

// Initialize the dice to zero (blank) and total === 0
Dice.prototype.clearDiceRoll = function () {
  this.lastDrollResult = {
    rolls    : Array(this.nbrDice).fill(0),
    modifier : 0,
    total    : 0,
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
  }
}

// Increase number of dice rolled
Dice.prototype.incNbrDice = function (request) {
  if (this.nbrDice === this.maxDice) { return; }
  this.nbrDice++;
  this.clear(request);
}

// Decrease number of dice rolled
Dice.prototype.decNbrDice = function (request) {
  if (this.nbrDice === this.minDice) { return; }
  this.nbrDice--;
  this.clear(request);
}

// Rotate thru die colors
Dice.prototype.color = function (request) {
  const { options, writeToWiki } = request;
  const opts = options.split('-');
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
// Tiddlers that present the Dice Table

// 'Dice button bar' tiddler
const diceButtons = (nbrDice, colorIdx) => `
<$button actions=<<websocket dice 'clear'>> > clear </$button>&nbsp;
<$button actions=<<websocket dice 'dec'>> > - </$button>
<span style="margin: 0 .5em 0 .5em;"> ${nbrDice} </span>
<$button actions=<<websocket dice 'inc'>> > + </$button>&nbsp;
<$button actions=<<websocket dice 'roll'>> > roll </$button>&nbsp;
<$button actions=<<websocket dice 'color'>> > color </$button>&nbsp;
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
`;

// Markup of the dice roll total
const diceTotal = (drollResult) => `@@font-size:1.5em; &nbsp;=&nbsp;${drollResult.total}@@`;

// Markup of die image
const dieImage = (pip, colorIdx) => `  <$button actions=<<websocket dice 'roll'>> class="tc-btn-invisible">
    <$image source="/files/dice/${dieColors[colorIdx]}/${pip}.png" width="64"/>
  </$button>
`;

// Create tiddler of this source code
Dice.prototype.srcCodeTiddler = function ($tw) {
  try {
    $tw.wiki.addTiddler({ title: this.constructor.name + ' code', 
      text:'```js\n' + require('node:fs').readFileSync(__filename) + '\n```\n' 
    });
  } catch (e) {}
}

// Source code displayed under the dice
const sourceCode = (self) => `
<details><summary>Source Code</summary>

[[${self.constructor.name + ' code'}]]

<div style="float:right;">
<$macrocall $name="copy-to-clipboard" src={{${self.constructor.name + ' code'}}}/>
</div>

<div style="clear:both;height:25em; overflow-y:scroll;">

{{${self.constructor.name + ' code'}}}

</div>
</details>
`;

// Main tiddler displaying the button bar and dice
Dice.prototype.diceRollTiddler = function (request) {
  const drollResult = this.lastDrollResult;
  var diceImages = '';
  drollResult.rolls.forEach(pip => { diceImages += dieImage(pip, this.dieColorIdx) });
  return {
    title: request.sender.title ? request.sender.title : 'Dice Table',
    lastResult: JSON.stringify(drollResult),
    total: drollResult.total,
    nbrDice: this.nbrDice,
    minDice: this.minDice,
    maxDice: this.maxDice,
    dieColorIdx: this.dieColorIdx,
    color: dieColors[this.dieColorIdx],
    text: `<style>
.flex-container {
  display: flex;
  align-items: center;
  gap: 6px;
}
.hljs-tag, .hljs-tag .hljs-attr, .hljs-tag .hljs-name {
    color: #87afff;
}
</style>

Press a die for a new roll or use the buttons.

${diceButtons(this.nbrDice, this.dieColorIdx)}

<div class="flex-container" style="height:70px;">
${diceImages}
${drollResult.total === 0 ? '' : diceTotal(drollResult)}
</div>

<details><summary>Button bar wikitext</summary>

<div>

` +
'```html' + diceButtons(this.nbrDice, this.dieColorIdx) + '```\n\n' +
`
</div>
</details>

${sourceCode(this)}

` };  // return {
}

exports.Dice = Dice;
