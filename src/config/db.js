'use strict';

const path = require('path');
const { Pool } = require('pg');
const env = require('./env');

const isPgliteMode = env.databaseUrl.trim().toLowerCase() === 'pglite';

let pool = null;
let pglitePromise = null;

function getPglite() {
  if (!pglitePromise) {
    const { PGlite } = require('@electric-sql/pglite');
    const dataDir = path.join(__dirname, '..', '..', '.pglite-data');
    const db = new PGlite(dataDir);
    pglitePromise = db.waitReady.then(() => {
      console.log(`[DB] PostgreSQL embebido (PGlite) activo en ${dataDir}`);
      return db;
    });
  }
  return pglitePromise;
}

if (!isPgliteMode) {
  if (!env.databaseUrl) {
    console.warn('[DB] ADVERTENCIA: DATABASE_URL no está definida en el entorno.');
  }

  const poolConfig = {
    connectionString: env.databaseUrl,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  };

  if (env.databaseSsl) {
    poolConfig.ssl = { rejectUnauthorized: false };
  }

  pool = new Pool(poolConfig);

  pool.on('error', (err) => {
    console.error('[DB] Error inesperado en el pool de PostgreSQL:', err.message);
  });
}

function createPgliteClientAdapter(db) {
  return {
    async query(text, params) {
      if (!params || params.length === 0) {
        // Multi-statement SQL (like schema.sql) requires exec() in PGlite
        if (text.includes(';') && /^\s*(--|CREATE|ALTER|DROP|BEGIN|COMMIT|ROLLBACK|TRUNCATE)/i.test(text)) {
          const trimmed = text.trim();
          if (trimmed.split(';').filter((s) => s.trim() && !s.trim().startsWith('--')).length > 1) {
            await db.exec(text);
            return { rows: [], rowCount: 0 };
          }
        }
        return db.query(text);
      }
      return db.query(text, params);
    },
    release() {},
  };
}

const exportedPool = isPgliteMode
  ? {
      async query(text, params) {
        const db = await getPglite();
        return createPgliteClientAdapter(db).query(text, params);
      },
      async connect() {
        const db = await getPglite();
        return createPgliteClientAdapter(db);
      },
      async end() {
        if (pglitePromise) {
          const db = await pglitePromise;
          await db.close();
        }
      },
    }
  : pool;

async function query(text, params) {
  return exportedPool.query(text, params);
}

async function getClient() {
  return exportedPool.connect();
}

async function withTransaction(fn) {
  const client = await exportedPool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  pool: exportedPool,
  isPgliteMode,
  query,
  getClient,
  withTransaction,
};
