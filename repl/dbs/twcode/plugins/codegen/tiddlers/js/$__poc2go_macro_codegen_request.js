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
    generateCode(template);
  }
}

/*
  // Add these tiddler titles to the story river
  response.toStory.forEach(title => {
    story.addToStory(title, fromTitle, options);
  })

  // Navigate to tiddler in story river
  if (response.navToTitle) {
    story.navigateTiddler(response.navToTitle, fromTitle);
*/

})(); // (function() {

function generateCode(template) {
  console.log(template);
}


} // if ($tw.browser) {
