/*\
title: ./repl/utils/packplugin.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT
\*/ 
"use strict";
/*
Usage:

```js
const path = require('node:path');
const packPlugin = require(path.resolve( __dirname, './utils/plugin.js')).packPlugin;

var plugin = {
  title: this.userPluginTitle,
  tiddlersFilter: '[tag[user-plugin]]',
  name: 'User Docs',
  description: 'TW5-REPL-Apps user documentation',
  list: 'readme license credits',
  author: 'poc2go',
  // stability: 'STABILITY_2_STABLE',
  version: '1.0.0',
}

return packPlugin($tw, plugin);
};
```

*/

// Pack a plugin from given TW database
function packPlugin($tw, sender) {
  // Set plugin tiddler fields from the sender
  var pluginTiddler = Object.assign({}, sender,
    { 'plugin-type': 'plugin', 'core-version': '>=5.0.0', type: 'application/json'});

  // Get the list of tiddlers - including the icon used for temp plugins
  var tiddlers = $tw.wiki.filterTiddlers(sender.contentsFilter);
  
  // Pack up the tiddlers into a block of JSON
  var plugins = {};
  $tw.utils.each(tiddlers,function(title) {
    var tiddler = $tw.wiki.getTiddler(title), fields = {};
    $tw.utils.each(tiddler.fields,function (value,name) {
      fields[name] = tiddler.getFieldString(name);
    });
    plugins[title] = fields;
  });

  // Return the plugin tiddler
  return Object.assign({},
    pluginTiddler,
    {
      text: JSON.stringify({tiddlers: plugins},null,4), version: sender.version,
      stability: sender.stability ? sender.stability : 'STABILITY_1_EXPERIMENTAL',
    },
    $tw.wiki.getModificationFields()
  );
}

exports.packPlugin = packPlugin;
