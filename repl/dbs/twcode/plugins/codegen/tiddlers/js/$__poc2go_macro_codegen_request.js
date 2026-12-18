/*\
title: $:/poc2go/macro/codegen/request.js
type: application/javascript
module-type: macro

JavaScript Code Generator for TW5-REPL-Apps

\*/
if ($tw.browser) {
  
// Name of route
const route = 'codegen';

// Macros to send request to server
//  <<${route} topic options>>
$tw.wiki.addTiddler({
  title: `$:/temp/poc2go/codegen/macro`,
  tags: '$:/tags/Macro',
  text: `\\define ${route}(topic:"" options:"") ` +
  `<$macrocall $name=${route}-io ` +
  ` topic='$topic$' options='$options$' sender="$(currentTiddler)$" />`
});

(function() {

/*jslint node: true, browser: true */
/*global $tw: false */
"use strict";

const story = new $tw.Story();

// Exports for the $:/core to load and run this macro
exports.name = `${route}-io`; 
exports.after = ['startup'];
exports.params = [
  {name: 'topic'},   // topic the server is to process
  {name: 'options'}, // options for this topic - if any
  {name: 'sender'},  // Tiddler title sending request - currentTiddler
];
exports.run = (topic, options, sender) => {
  // Check request values
  if (!topic)  { topic = 'default'; }
  if (!options) { options = '(none)'; }
  if (!sender) { sender = 'GettingStarted' }

  if (topic === 'make') {
    const template = JSON.parse($tw.wiki.getTiddlerAsJson(sender));
    const jsCode = generateCode(template);
    const usageInstructions = instructions(template);
    $tw.wiki.addTiddler({
      title: template.name + ' code template',
      creator: template.author,
      modifier: template.author,
      created: $tw.utils.stringifyDate(new Date()),
      modified: $tw.utils.stringifyDate(new Date()),
      type: 'application/javascript',
      text: jsCode
    })
    $tw.wiki.addTiddler({
      title: template.name + ' code generated',
      creator: template.author,
      modifier: template.author,
      created: $tw.utils.stringifyDate(new Date()),
      modified: $tw.utils.stringifyDate(new Date()),
      text: usageInstructions
    })
    story.addToStory(template.name + ' code generated');
    story.navigateTiddler(template.name + ' code generated', sender);
  }
}

})(); // (function() {

function generateSwitch(template) {
  const { options } = template;
  var opts = $tw.utils.parseStringArray(options);
  var cases = [], fns = [];
  opts.forEach(opt => {
    if (opt === 'init') { return; }
    cases.push(`    case '${opt}': this.${opt}(request); return true;\n` );
    fns.push('' +
`// ${template.construct} ${opt} request 
${template.construct}.prototype.${opt} = function (request) {
  const { writeToWiki, navToTitle } = request;
  writeToWiki({
    title: '<<websocket ${template.topic} ${opt}>>',
    tags: 'template-stub',
    created: $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    text: 'Stub tiddler for ${template.construct} topic: ${template.topic} options: ${template.opt}' 
  });
  navToTitle('<<websocket ${template.topic} ${opt}>>');
}\n`   );
  });
  return { cases: cases.join(''), fns: fns.length ? fns.join('\n') + '\n' : '' };
}

function generateCode(template) {
  const { name, description, source, author, license, version, stability,
    construct, topic, options} = template;
  return '' +
`/*\\
title: ${name}
description: ${description}
source: ${source}
author: ${author}
license: ${license}
version: ${version}
stability: ${stability}
\\*/
"use strict";
var $rt, $tw, self;

// Constructor
function ${construct}(_$rt, _$tw) {
  // Set handy global vars
  $rt = _$rt; $tw = _$tw; self = this;

  // Topic and tiddler title
  this.topic = '${topic}';
  this.title = '${name}';

  // Register this app as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
};

// Called by WebSocket Server with requests from clients
${construct}.prototype.message = function (request) {
  // Values and functions in request we're going to use
  const { topic, writeToWiki, navToTitle } = request;
  var   { options } = request;

  // Request is not for us
  if (topic !== this.topic) { return false; }

  // No options given - set to init app
  if (!options || options === '(none)') { options = 'init'; }

  // Uncomment to display request on console
  // console.log('${topic} request:'); console.dir(request); $rt.prompt();

  switch (options) {
    case 'init': this.init(request); return true;
${generateSwitch(template).cases}
    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.path + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
      navToTitle('${construct} code');
      return true;
    default:  // unknown options
      return false;
  }
}

// Initialize app example
${construct}.prototype.init = function (request) {
  const { writeToWiki, navToTitle } = request;
  writeToWiki({
    title: this.title,
    tags: 'template-stub',
    creator: '${author}',
    modifier: '${author}',
    created: $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    text: '${construct} app initialized\\n'
  })
  navToTitle(this.title);
}

${generateSwitch(template).fns}exports.${construct} = ${construct};
`
}

function instructions(template) {
  const { name, description, source, author, license, version, stability,
    construct, topic, options} = template;
  return '' +
`''${name} starter code generated''

See [[${template.name + ' code template'}]] for starter code template.

''To test:''

* (Re)start server
** ''tiddlywiki server --listen port=8080 host=0.0.0.0''
* At prompt:
** ''.editor''
** copy/paste generated code
** ''{ctrl-d}''

''From client (that has WebSocket connection to server):''

* Create tiddler with button to send request to server\n` +
'** `<$button actions=<<websocket ' + topic + '>> > ' + topic + ' </$button>`\n' +
`* Press button
** tiddler sent from server should open in story river

''Deploy:''

Create/copy code into ''${source}'' when ready to deploy.
`
}

} // if ($tw.browser) {
