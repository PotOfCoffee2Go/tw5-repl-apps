/*\
title:./repl/utils/docCodeTiddler.js
type:application/javascript
author:poc2go @ https://talk.tiddlywiki.org/
license:MIT

Marks up code with comments as text and code in code blocks

WikiText can be used in code comments

\*/
function docCodeTiddler (codePath, codeOnly = false) {

  const { log } = console;
  const { stdout } = process;
  const hue = (txt, code=214) => `\x1b[38;5;${code}m${txt}\x1b[0m`;
  const wrt = ($rt, txt, code=TCLR) => { stdout.write(`\x1b[38;5;${code}m`);$rt.write(txt);stdout.write(`\x1b[0m`); }

  const fs = require('node:fs');
  
  var codeFile = fs.readFileSync(codePath, 'utf-8');

  var expComment = /^\/\//;

  var codeLines = codeFile.split(/\n|\r\n|\r/);
  var workLines = codeFile.split(/\n|\r\n|\r/);
  var typeLines = codeFile.split(/\n|\r\n|\r/);

  var prevType = ':bomment:';

  // Coment block
  var inBlock = false;
  codeLines.forEach((line,idx) => {
    if (line.trim().length === 0) {
      typeLines[idx] = `${prevType}${codeLines[idx]}`;
      return;
    }
    if (/^\/\*/.test(line)) {
      inBlock = true;
      typeLines[idx] = `:bomment:${codeLines[idx]}`;
      prevType = ':bomment:';
      return;
    }
    if (/\*\/$/.test(line)) {
      inBlock = false;
      typeLines[idx] = `:bomment:${codeLines[idx]}`;
      prevType = ':bomment:';
      return;
    }
    if (inBlock) {
      typeLines[idx] = `:bomment:${codeLines[idx]}`;
      prevType = ':bomment:';
      return;
    }
    if (expComment.test(line)) {
      typeLines[idx] = `:comment:${codeLines[idx]}`;
      prevType = ':comment:';
      return;
    }
    typeLines[idx] = `:code   :${codeLines[idx]}`;
    prevType = ':code   :';
  });

  var flipLines = [];
  prevType = ':bomment:';
  typeLines.forEach((line,idx) => {
    var type = line.substring(0,9);
    if (prevType === type) {
      flipLines.push(line);
      return;
    }
// ---------------------
    if (prevType === ':bomment:' && type === ':bomment:') {
      flipLines.push('?bomm->bomm?');
      flipLines.push(line);
      prevType = type;
      return;
    }
    if (prevType === ':bomment:' && type === ':comment:') {
      flipLines.push('*bomm->comm');
      flipLines.push(line);
      prevType = type;
      return;
    }
    if (prevType === ':bomment:' && type === ':code   :') {
      flipLines.push('*bomm->code');
      flipLines.push(line);
      prevType = type;
      return;
    }
// ---------------------
    if (prevType === ':comment:' && type === ':bomment:') {
      flipLines.push('*comm->bomm');
      flipLines.push(line);
      prevType = type;
      return;
    }
    if (prevType === ':comment:' && type === ':comment:') {
      flipLines.push('?comm->comm?');
      flipLines.push(line);
      prevType = type;
      return;
    }
    if (prevType === ':comment:' && type === ':code   :') {
      flipLines.push('*comm->code');
      flipLines.push(line);
      prevType = type;
      return;
    }
// ---------------------
    if (prevType === ':code   :' && type === ':bomment:') {
      flipLines.push('*code->bomm');
      flipLines.push(line);
      prevType = type;
      return;
    }
    if (prevType === ':code   :' && type === ':comment:') {
      flipLines.push('*code->comm');
      flipLines.push(line);
      prevType = type;
      return;
    }
    if (prevType === ':code   :' && type === ':code   :') {
      flipLines.push('?code->code?');
      flipLines.push(line);
      prevType = type;
      return;
    }
  })


  var markedLines = [`<div class="combom" style="font-family:monospace;padding:.5em .5em 0 .4em;border:1px solid;border-radius:8px">`];

  if (codeOnly) {
    markedLines = [];
    var getHeaderComment = true;
    var codeOnlyLines = [];
    flipLines.forEach((line,idx) => {
      var type = line.substring(0,9);
      if (getHeaderComment && type === ':bomment:') {
        codeOnlyLines.push(':code   :' + line.substring(9));
      } else {
        getHeaderComment = false;
      }
    })
    flipLines.forEach((line,idx) => {
      var type = line.substring(0,9);
      
      if (type === ':code   :') {
        codeOnlyLines.push(line);
      }
    })
    flipLines = codeOnlyLines;
  }


  var bomm_comm = `\n</div>\n<div class="bomcom" style="font-family:monospace;">\n`;
  var bomm_code = '\n</div>\n\n\`\`\`js';
  var comm_bomm = `\n</div>\n<div class="combom" style="font-family:monospace;padding:0 .5em 0 .4em;border:1px solid;border-radius:8px">\n`;
  var comm_code = '\n</div>\n\n\`\`\`js';
  var code_bomm = '\`\`\`\n\n<div class="codebom" style="font-family:monospace;padding:0 .5em 0 .4em;border:1px solid;border-radius:8px">\n';
  var code_comm = '\`\`\`\n\n<div class="codecom" style="font-family:monospace;">\n';

  flipLines.forEach((line,idx) => {
    var fflag = line.charAt(0);
    if (fflag === '?') {
      throw('Error: flip to the same type???')
    return;
    }
    // Line of text
    if (fflag === ':') {
      var type = line.substring(0,9);
      line = line.substring(9);
      if (type === ':comment:') {
        line = line.replace(/^\/\//, '')/*.replace(/\/\//g, '&#47;&#47;')*/;
        line = line.replace(/^ /, '&nbsp;');
        if (!/\>$/.test(line)) {
          line += '<br/>'; // add line break unless line ends with a '>'
        }
      }
      if (type === ':bomment:') {
        if (/^\/\*/.test(line) || /^\*\//.test(line)) { return; } // skip block indicator 
        if (/^\/\*\\/.test(line) || /^\\\*\//.test(line)) { return; } // skip block indicator 

        line = line.replace(/^\/\//, '')/*.replace(/\/\//g, '&#47;&#47;')*/;
        line = line.replace(/^ /, '&nbsp;');
        if (!/\>$/.test(line)) {
          line += '<br/>'; // add line break unless line ends with a '>'
        }
      }
      markedLines.push(line);
      return;
    }
    // Flip to new type
    if (fflag === '*') {
      if (line.includes('*bomm->comm')) {
        line = bomm_comm;
        markedLines.push(line);
      }
      if (line.includes('*bomm->code')) {
        line = bomm_code;
        markedLines.push(line);
      }
      if (line.includes('*comm->bomm')) {
        line = comm_bomm;
        markedLines.push(line);
      }
      if (line.includes('*comm->code')) {
        line = comm_code;
        markedLines.push(line);
      }
      if (line.includes('*code->bomm')) {
        line = code_bomm;
        markedLines.push(line);
      }
      if (line.includes('*code->comm')) {
        line = code_comm;
        markedLines.push(line);
      }
    return;
    }
  })

  return markedLines.join('\n');

//  fs.writeFileSync('xxx.txt', typeLines.join('\n'));
//  fs.writeFileSync('xxx.txt', markedLines.join('\n'));
//  fs.writeFileSync('xxx.txt', flipLines.join('\n'));
//  fs.writeFileSync('xxx.txt', wikitext);
}

// CodeTiddler('./apps/example1.js');

exports.docCodeTiddler = docCodeTiddler;
