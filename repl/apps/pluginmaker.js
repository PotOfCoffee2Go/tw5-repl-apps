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
  if (!options || options === '(none)') { options = 'make'; }

  // Join the 'icon' room - already joined? - is no problem
  this.title = sender.pluginTitle || '$:/plugins/pluginmaker/default';

  // Process the requested option
  switch (options) {
    // Make and navigate to the main generated plugin tiddler
    case 'make':
      writeToWiki(packPlugin(this.title, request));
      return true;

    // Send tiddler 'PluginMaker code' of this JavaScript file 
    // Markup the comments in WikiText
    // Navigate to the tiddler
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
function packPlugin(title, request) {
  const { sender } = request;

  // Set plugin tiddler fields from the sender
  var pluginTiddler = {
    title: title,
    name: sender.name,
    description: sender.description,
    author: sender.author,
    version: sender.version,
    stability: sender.stability,
    source: sender.source,
    list: sender.list,
    "plugin-type": "plugin",
    "core-version": ">=5.0.0",
    type: "application/json"
  }

  // Get the list of tiddlers
  var tiddlers = $tw.wiki.filterTiddlers(sender.tiddlersFilter);
  tiddlers.push('Temp plugin icon');
  
  // Pack up the tiddlers into a block of JSON
  var plugins = {};
  $tw.utils.each(tiddlers,function(title) {
    var tiddler = $tw.wiki.getTiddler(title), fields = {};
    $tw.utils.each(tiddler.fields,function (value,name) {
      fields[name] = tiddler.getFieldString(name);
    });
    plugins[title] = fields;
  });

  // rename the icon
  var jsonstr = JSON.stringify(plugins);
  plugins = JSON.parse(jsonstr.replace(/Temp plugin icon/g, title + '/icon'));
  
  // Return the plugin tiddler
  return Object.assign({},
    pluginTiddler,
    {text: JSON.stringify({tiddlers: plugins},null,4), version: sender.version},
    $tw.wiki.getModificationFields()
  );
}

exports.PluginMaker = PluginMaker;
