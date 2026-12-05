// La restauration GitHub ne doit jamais écraser une base locale existante (VPS, disque persistant).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');

test('restore garde la base locale si elle existe', async () => {
  process.env.BACKUP_GITHUB_REPO = 'x/y'; process.env.BACKUP_GITHUB_TOKEN = 't';
  process.env.BACKUP_GITHUB_API = 'http://127.0.0.1:9'; // injoignable : un appel réseau ferait échouer le test
  const backup = require('../server/backup');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdj-'));
  fs.writeFileSync(path.join(dir, 'salle.db'), 'locale');
  assert.strictEqual(await backup.restore(dir), false);
  assert.strictEqual(fs.readFileSync(path.join(dir, 'salle.db'), 'utf8'), 'locale');
});
