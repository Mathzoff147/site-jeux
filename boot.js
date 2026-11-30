// =====================================================================
//  Démarrage : restaure la sauvegarde GitHub (si configurée) PUIS
//  lance le serveur. C'est ce que fait « npm start ».
// =====================================================================
process.removeAllListeners('warning');
const path = require('path');
const backup = require('./server/backup');
const dir = process.env.DATA_DIR || path.join(__dirname, 'data');
(async () => {
  try { await backup.restore(dir); }
  catch (e) {
    console.error('💾 ERREUR : impossible de restaurer la sauvegarde :', e.message);
    // on n'écrase pas une sauvegarde existante avec une base vide : arrêt
    if (backup.enabled) { console.error('💾 Le site ne démarre pas pour protéger vos données. Corrigez la configuration puis redémarrez.'); process.exit(1); }
  }
  process.env.BOOTED = '1';
  delete require.cache[require.resolve('./server.js')];
  require('./server.js');
})();
