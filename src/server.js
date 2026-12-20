'use strict';

const env = require('./config/env');
const createApp = require('./app');
const { initDatabase } = require('./db/init');

async function start() {
  try {
    if (env.databaseUrl) {
      await initDatabase();
    } else {
      console.warn('[SERVER] DATABASE_URL no configurada. Inicia PostgreSQL y define .env.');
    }

    const app = createApp();
    app.listen(env.port, () => {
      console.log(
        `[SERVER] Posada Eco Turística Virgen del Valle activa en ${env.siteUrl} (puerto ${env.port})`
      );
      console.log(`[SERVER] Panel de administración: ${env.siteUrl}/admin`);
    });
  } catch (err) {
    console.error('[SERVER] No se pudo iniciar la aplicación:', err);
    process.exit(1);
  }
}

start();
