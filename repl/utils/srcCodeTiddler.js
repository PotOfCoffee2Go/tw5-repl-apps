/*\
title: ,/repl/utils/srcCodeTiddler.js
author: poc2go @ https://talk.tiddlywiki.org/
license: MIT
\*/
"use strict";

const docs = require('./docCodeTiddler.js')

// Create tiddler of source code. Usage: srcCodeTiddler(this, __filename, codeOnly)
exports.srcCodeTiddler = function (mdl, filename, codeOnly = false) {
  try {
    if (codeOnly) {
      return { title: mdl.constructor.name + ' code',
        type: 'application/javascript',
        text: docs.docCodeTiddler(filename, codeOnly), 
      };
    } else {
      return { title: mdl.constructor.name + ' code',
        text: docs.docCodeTiddler(filename, codeOnly), 
      };
    }
  } catch (e) {}
}

// Source code displayed in a scroll box
exports.sourceCode = (mdl) => `
<details><summary>Source Code</summary>

[[${mdl.constructor.name + ' code'}]]

<div style="float:right;">
<$macrocall $name="copy-to-clipboard" src={{${self.constructor.name + ' code'}}}/>
</div>

<div style="clear:both;height:25em; overflow-y:scroll;">

{{${mdl.constructor.name + ' code'}}}

</div>
</details>
`;
// --------------------------------------
