/*\
title: ./repl/apps/pluginmaker.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT

To start app - at REPL prompt
const { PluginMaker } = require($tw.repl.path + '/repl/apps/pluginmaker.js');
const pluginMaker = new PluginMaker($rt, $twdb)
*  (curently automated) see ./repl/startup.js

WikiText to call app:
 `<$button actions=<<websocket pluginmaker>> > share an icon </$button>`

\*/
"use strict";

// Global
var $rt, $tw, self;
const path = require('node:path');
const packPlugin = require(path.resolve( __dirname, '../utils/plugin.js')).packPlugin;

/*
Create plugin based on sender fields
*/
//<h3> Constructor </h3>
function PluginMaker(_$rt, _$tw) {
  $rt = _$rt; $tw = _$tw; self = this;

  // Macro topic and title of main tiddler
  this.topic = 'pluginmaker';
  this.title = ''; // set in message(request)
  
  // Register this app as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
};
/*
Entry point to receive WebSocket requests
 return true == processed, false == skipped - not for this app 
*/
//<h3> Receive WebSocket Messages </h3>
PluginMaker.prototype.message = function (request) {
  const { topic, sender, navToTitle, writeToWiki } = request;
  var   { options } = request;

  // Request is not for us
  if (topic !== this.topic) { return false; }
  // No options - send an icon
  if (!options || options === '(none)') { options = 'init'; }

  // Process the requested option
  switch (options) {
    // Send app main tiddler
    case 'init':
      var mainTiddler = init(request);
      writeToWiki(mainTiddler);
      navToTitle(mainTiddler);
      return true;

    // Make and navigate to the generated plugin tiddler
    case 'make':
      var pluginTiddler = prepareAndPackPlugin(request);
      writeToWiki(pluginTiddler);
      navToTitle(pluginTiddler);
      return true;

    // Send tiddler 'PluginMaker code' of this JavaScript file 
    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.path + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
      navToTitle('PluginMaker code');
      return true;

    default: return false;
  }
}

// Pack a plugin from apps database (it's $tw is $twdb)
function prepareAndPackPlugin(request) {
  const { sender } = request;

  // Set plugin tiddler fields from the sender
  var pluginTiddler = {
    title: sender.pluginTitle,
    contentsFilter: sender.contentsFilter,
    name: sender.name,
    description: sender.description,
    author: sender.author,
    version: sender.version,
    stability: sender.stability,
    source: sender.source,
    list: sender.list,
  }

  return packPlugin($tw, pluginTiddler)
}

// Send the 'Plugin Maker' tiddler ($tw is $twdb)
function init(request) {
  var tiddler = JSON.parse($tw.wiki.getTiddlerAsJson('Plugin Maker'));
  return tiddler;
}

exports.PluginMaker = PluginMaker;
