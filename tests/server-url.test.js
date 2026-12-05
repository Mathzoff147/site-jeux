// Une adresse mal formée ou qui sort du dossier public ne doit ni planter le serveur ni lire un fichier
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');

test('adresses piégées : 400/403/404, serveur toujours debout', async () => {
  const PORT = 3000 + Math.floor(Math.random() * 900) + 4000;
  const srv = spawn(process.execPath, [path.join(__dirname, '../server.js')], { env: { ...process.env, PORT, DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'sdj-')) }, stdio: 'pipe' });
  try {
    await new Promise((ok, ko) => { srv.stdout.on('data', d => /prêt/.test(d) && ok()); srv.on('exit', c => ko(new Error('serveur arrêté ' + c))); setTimeout(() => ko(new Error('délai')), 8000); });
    const get = u => fetch(`http://127.0.0.1:${PORT}${u}`).then(r => r.status);
    assert.equal(await get('/%E0%A4%A'), 400);
    assert.notEqual(await get('/..%2fserver.js'), 200);
    assert.notEqual(await get('/vendor/three/..%2f..%2fpackage.json'), 200);
    assert.equal(await get('/'), 200);
  } finally { srv.kill(); }
});
