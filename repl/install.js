//.editor
function $install(package) {
  var lines = '';
  var params = ['install', '--prefix', `./`]
  if (package) { params.push(package); }
  const npmInstall = require('node:child_process').spawn('npm', params);

  npmInstall.stderr.on('data', (output) => { lines += output; });
  npmInstall.stdout.on('data', (output) => { lines += output; });
  npmInstall.on('close', (code) => {
    process.stdout.write(lines);
    $rt.prompt();
  })
}


// $rt.write(`.editor`);
// $rt.write(null, { ctrl: true, name: 'd' });
