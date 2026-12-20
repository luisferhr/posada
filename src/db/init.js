'use strict';

const { runSchema, seedDatabase } = require('./seed');

async function initDatabase() {
  await runSchema();
  await seedDatabase({ force: false });
}

if (require.main === module) {
  initDatabase()
    .then(() => {
      console.log('[DB] Inicialización finalizada.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[DB] Error al inicializar la base de datos:', err);
      process.exit(1);
    });
}

module.exports = { initDatabase };
