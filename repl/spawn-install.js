// modify and use in REPL via .load
function install(package) {
  var lines = '';
  var params = ['install', '--prefix', `./`]
  if (package) { params.push(package); }
  const npmInstall = require('node:child_process').spawn('npm', params);

  npmInstall.stderr.on('data', (output) => { lines += output; });
  npmInstall.stdout.on('data', (output) => { lines += output; });
  npmInstall.on('close', (code) => {
    process.stdout.write(lines);
  })
}

exports.install = install;

function ls() {
  var lines = '';
  var params = ['-h']
  if (package) { params.push(package); }
  const npmInstall = require('node:child_process').spawn('ls', params);

  npmInstall.stderr.on('data', (output) => { lines += output; });
  npmInstall.stdout.on('data', (output) => { lines += output; });
  npmInstall.on('close', (code) => {
    process.stdout.write(lines);
  })
}

exports.install = ls;
// $rt.write(`.editor`);
// $rt.write(null, { ctrl: true, name: 'd' });
