// ./repl/dice/roller.js
// author: poc2go
// license: MIT

// Die images are in ./files/dice/{color}/{number}.png

"use strict";
var droll = require('droll'); // https://github.com/thebinarypenguin/droll
const dieColors = ['ivory', 'ebony', 'blue', 'red'];

// Dice notation
const notation = (nbrDice) => `${nbrDice}d6`;

// -------------------
// Required functions

// Dice roll topic constructor
// Instances - $rt is REPL runtime, $tw is server-side wiki
function Dice($rt, $tw) {
  this.$tw = $tw;
  this.topic = 'dice'
  this.name  = 'Dice roller';
  this.dieColorIdx = 0;
  this.nbrDice = 2;
  this.minDice = 1;
  this.maxDice = 16;

  // Init Dice
  this.lastDrollResult = droll.roll(notation(this.nbrDice));

  // Initial dice tiddler
  this.clearDice();
  $tw.wiki.addTiddler(this.diceRollTiddler({sender:{}}));

  // Tiddler of this file for examples
  this.srcCodeTiddler($tw);

  // Add as a message receiver
  $tw.repl.wss.addReceiver(this);
};

// 'run' - return true == processed, false == not processed 
Dice.prototype.run = function (request) {
  // All the request values and reply functions
  const { route, topic, options, sender } = request;
  const { openStory, closeStory, navToTitle,
          writeToWiki, writeFilter, ws } = request;

  // Request is not for us
  if (topic !== this.topic) { return false; }

  // No options - show docs tiddler
  if (!options || options === '(none)') {
    navToTitle('Dice Table', ws);
    return true
  }

  this.nbrDice = sender.nbrDice ? sender.nbrDice : this.nbrDice;
  this.dieColorIdx = sender.dieColorIdx ? sender.dieColorIdx : this.dieColorIdx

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

Dice.prototype.clearDice = function () {
  this.lastDrollResult.rolls =  Array.from('0'.repeat(this.nbrDice));
  this.lastDrollResult.total = 0;
}

// -------------------
// Options

// Hide the dice and total
Dice.prototype.clear = function (request) {
  const { writeToWiki, ws} = request;
  this.clearDice();
  writeToWiki(this.diceRollTiddler(request));
}

// Roll the dice
Dice.prototype.roll = function (request) {
  const { writeToWiki, ws} = request;
  var drollResult = droll.roll(notation(this.nbrDice));
  if (drollResult) {
    this.lastDrollResult = drollResult;
    writeToWiki(this.diceRollTiddler(request), ws);
  }
}

Dice.prototype.incNbrDice = function (request) {
  if (this.nbrDice === this.maxDice) { return; }
  this.nbrDice++;
  this.clear(request);
}

Dice.prototype.decNbrDice = function (request) {
  if (this.nbrDice === this.minDice) { return; }
  this.nbrDice--;
  this.clear(request);
}

// Rotate thru die colors
Dice.prototype.color = function (request) {
  const { options, writeToWiki, ws } = request;
  const opts = options.split('-');
  if (opts.length === 1) {
    this.dieColorIdx++;
    this.dieColorIdx = this.dieColorIdx >= dieColors.length ? 0 : this.dieColorIdx;
    writeToWiki(this.diceRollTiddler(request), ws);
    return;
  }
  const colorName = opts[1];
  const idx = dieColors.indexOf(colorName);
  if (idx > -1) {
    this.dieColorIdx = idx;
    writeToWiki(this.diceRollTiddler(request), ws);
  }
}

// -------------------
// Construct 'Dice roll' tiddler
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
  <$button actions=<<websocket dice 'color-red'>> class="tc-btn-invisible">
    <$image source="/files/dice/red/${colorIdx === 3 ? '1.png' : '0.png'}" width="24"/>
  </$button>&nbsp;
`;

const diceTotal = (drollResult) => `@@font-size:1.5em; &nbsp;=&nbsp;${drollResult.total}@@`;

const dieImage = (pip, colorIdx) => `  <$button actions=<<websocket dice 'roll'>> class="tc-btn-invisible">
    <$image source="/files/dice/${dieColors[colorIdx]}/${pip}.png" width="64"/>
  </$button>
`;

const sourceCode = (self) => `
<details><summary>Source Code</summary>

<div style="float:right;">
<$macrocall $name="copy-to-clipboard" src={{${self.constructor.name + ' code'}}}/>
</div>

<div style="clear:both;height:25em; overflow-y:scroll;">

{{${self.constructor.name + ' code'}}}

</div>
</details>
`;


Dice.prototype.diceRollTiddler = function (request) {
  const drollResult = this.lastDrollResult;
  var diceImages = '';
  drollResult.rolls.forEach(pip => { diceImages += dieImage(pip, this.dieColorIdx) });
  return {
    title: request.sender.title ? request.sender.title : 'Dice Table',
    rolls: drollResult.toString(),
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

// Tiddler of current source code
Dice.prototype.srcCodeTiddler = function ($tw) {
  try {
    $tw.wiki.addTiddler({ title: this.constructor.name + ' code', 
      text:'```js\n' + require('node:fs').readFileSync(__filename) + '\n```\n' 
    });
  } catch (e) {}
}

exports.Dice = Dice;
