/*\
title: ./repl/utils/plugin.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT
\*/ 
"use strict";
/*
Usage:

```js
  var plugin = {
    title: 'Dice resources',
    title: '$:/temp/plugins/dice',
    tiddlersFilter: '[tag[tra-dice]]',
    name: 'Dice table',
    description: 'Resources for Dice table',
    list: 'readme',
    author: 'poc2go',
    version: '1.0.7',
    stability: 'STABILITY_2_STABLE',
    source: 'https://TBD'
  };

  const pluginTiddler = require($tw.repl.path + '/repl/utils/plugin.js').packPlugin($tw, plugin);
  writeToWiki(pluginTiddler);
```

*/

// Pack a plugin from given TW database
function packPlugin($tw, sender) {
  // Set plugin tiddler fields from the sender
  var pluginTiddler = Object.assign({}, sender,
    { 'plugin-type': 'plugin', 'core-version': '>=5.0.0', type: 'application/json'});

  // Get the list of tiddlers - including the icon used for temp plugins
  var tiddlers = $tw.wiki.filterTiddlers(sender.tiddlersFilter);
  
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
