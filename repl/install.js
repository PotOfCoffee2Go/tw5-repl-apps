function install(package) {
  var lines = '';
  var params = ['install', '--prefix', `./`]
  if (package) { params.push(package); }
  log(hue($twfolder,9));
  return params;
  const npmInstall = require('node:child_process').spawn('npm', params);

  npmInstall.stderr.on('data', (output) => { lines += output; });
  npmInstall.stdout.on('data', (output) => { lines += output; });
  npmInstall.on('close', (code) => {
    process.stdout.write(lines);
    $rt.prompt();
  })
}

//exports.install = install;

// $rt.write(`.editor`);
// $rt.write(null, { ctrl: true, name: 'd' });
