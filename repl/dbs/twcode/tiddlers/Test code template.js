/*\
title: Test
description: Test IDE
source: ./repl/apps/test.js
author: poc2go
license: MIT
version: 1.0.0
stability: STABILITY_1_EXPERIMENTAL
\*/
"use strict";
var $rt, $tw, self;

// Constructor
function Test(_$rt, _$tw) {
  // Set handy global vars
  $rt = _$rt; $tw = _$tw; self = this;

  // Topic and tiddler title
  this.topic = 'test';
  this.title = 'Test';

  // Register this app as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
};

// Called by WebSocket Server with requests from clients
Test.prototype.message = function (request) {
  // Values and functions in request we're going to use
  const { topic, writeToWiki, navToTitle } = request;
  var   { options } = request;

  // Request is not for us
  if (topic !== this.topic) { return false; }

  // No options given - set to init app
  if (!options || options === '(none)') { options = 'init'; }

  // Uncomment to display request on console
  // console.log('test request:'); console.dir(request); $rt.prompt();

  switch (options) {
    case 'init': this.init(request); return true;
    case 'help': this.help(request); return true;

    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.path + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
      navToTitle('Test code');
      return true;
    default:  // unknown options
      return false;
  }
}

// Initialize app example
Test.prototype.init = function (request) {
  const { writeToWiki, navToTitle } = request;
  writeToWiki({
    title: this.title,
    tags: 'template-stub',
    creator: 'poc2go',
    modifier: 'poc2go',
    created: $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    text: 'Test app initialized\n'
  })
  navToTitle(this.title);
}

// Test help request 
Test.prototype.help = function (request) {
  const { writeToWiki, navToTitle } = request;
  writeToWiki({
    title: '<<websocket test help>>',
    tags: 'template-stub',
    created: $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    text: 'Stub tiddler for Test topic: test options: undefined' 
  });
  navToTitle('<<websocket test help>>');
}

exports.Test = Test;
