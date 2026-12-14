/*
 * Restart server - then paste at prompt:
const { Version } = require(path.resolve(__dirname, './apps/version.js'))
var version = new Version($rt, $twdb)
*/
"use strict";
var $rt, $tw, self;
const fs = require('fs-extra');
const path = require('node:path');

// Constructor
function Version(_$rt, _$tw) {
  // Set handy global vars
  $rt = _$rt; $tw = _$tw; self = this;

  // Two common variables - topic and tiddler title
  this.topic = 'version';
  this.title = 'TW5-REPL-Apps Version';

  // Register this app as a WebSocket message receiver
  $tw.repl.wss.addReceiver(this);
  
  this.pkgPath = path.resolve(__dirname, '../../package.json');
  this.wssPath = path.resolve(__dirname, '../../server/plugins/websocketserver/plugin.info');
  this.wscPath = path.resolve(__dirname, '../../client/plugins/websocketclient/plugin.info');
  this.cdePath = path.resolve(__dirname, '../dbs/twcode/plugins/codegen/plugin.info');

  this.pkg = fs.readJsonSync(this.pkgPath);
  this.wss = fs.readJsonSync(this.wssPath);
  this.wsc = fs.readJsonSync(this.wscPath);
  this.cde = fs.readJsonSync(this.cdePath);
};

// Called by WebSocket Server with requests from clients
Version.prototype.message = function (request) {
  // Values and functions in request we're going to use
  const { topic, writeToWiki, navToTitle } = request;
  var   { options } = request;
  
  // Request is not for us
  if (topic !== this.topic) { return false; }
  if (!options || options === '(none)') { options = 'init'; }

  switch (options) {
    case 'init':    this.mainTiddler(request);    return true;
    case 'update':  this.updateVersions(request); return true;
    // Send tiddler 'Puller code' of this JavaScript file 
    case 'codeDocs':
    case 'codeOnly':
      const { srcCodeTiddler } = require($tw.repl.path + '/repl/utils/srcCodeTiddler.js');
      writeToWiki(srcCodeTiddler(this, __filename, options === 'codeOnly'));
      navToTitle('Version code');
      return true;
    default:
      return false;
  }
}

// Send main iddler to client
Version.prototype.mainTiddler = function (request) {
  const { writeToWiki, navToTitle } = request;
  // Send main tiddler to client
  var updateBttn = ''
  if ($rt.context.$webserver.get('wsversion')) {
    updateBttn = `<$button actions=<<websocket version update>> > ` +
      `Update </$button> to v${$rt.context.$webserver.get('wsversion')}\n\n`;
  }
  writeToWiki({
    title: this.title,
    created:  $tw.utils.stringifyDate(new Date()),
    modified: $tw.utils.stringifyDate(new Date()),
    text: 'TW5-REPL-Apps Versions:\n\n' +
      updateBttn +
      `|TW5-REPL-Apps   |Package |@@.ptg-mono v${this.pkg.version}@@|\n` +
      `|WebSocketServer |Plugin  |@@.ptg-mono v${this.wss.version}@@|\n` +
      `|WebSocketClient |Plugin  |@@.ptg-mono v${this.wsc.version}@@|\n` +
      `|CodeGen         |Plugin  |@@.ptg-mono v${this.cde.version}@@|\n`
  })

  // Have client open and navigate to app's main tiddler
  navToTitle(this.title);
}

// Update release versions of package and plugins
Version.prototype.updateVersions = function (request) {
  const { writeToWiki, navToTitle } = request;
  // Only allow if server started with 'wsversion=x.y.z'
  if (!$rt.context.$webserver.get('wsversion')) {
    writeToWiki({
      title: this.title,
      created:  $tw.utils.stringifyDate(new Date()),
      modified: $tw.utils.stringifyDate(new Date()),
      text: 'TW5-REPL-Apps Server Version Update\n\n' +
        `Update Permissions Denied!!\n\n`
      })
    navToTitle(this.title);
    return true;
  }

  const version = $rt.context.$webserver.get('wsversion');
  this.pkg.version = version;
  this.wss.version = version;
  this.wsc.version = version;
  this.cde.version = version;

  fs.writeJsonSync(this.pkgPath, this.pkg, { spaces: 2 });
  fs.writeJsonSync(this.wssPath, this.wss, { spaces: 2 });
  fs.writeJsonSync(this.wscPath, this.wsc, { spaces: 2 });
  fs.writeJsonSync(this.cdePath, this.cde, { spaces: 2 });

  this.mainTiddler(request);
}

// Export module constructor
exports.Version = Version;
