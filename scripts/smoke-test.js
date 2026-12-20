'use strict';

/**
 * Smoke test end-to-end: verifica sintaxis, BD (si está accesible),
 * rutas públicas, SEO, API de disponibilidad/mensajes y protección de /admin.
 */

const assert = require('assert');
const http = require('http');
const env = require('../src/config/env');
const { pool } = require('../src/config/db');
const { initDatabase } = require('../src/db/init');
const createApp = require('../src/app');

function request(server, method, path, { headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
      }
    );
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function run() {
  if (!env.databaseUrl) {
    console.error('[SMOKE] Define DATABASE_URL en .env para ejecutar pruebas contra PostgreSQL.');
    process.exit(1);
  }

  await initDatabase();
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    // 1. Health
    const health = await request(server, 'GET', '/health');
    assert.strictEqual(health.status, 200);

    // 2. Public Home + SEO checks
    const home = await request(server, 'GET', '/');
    assert.strictEqual(home.status, 200);
    assert(home.body.includes('Posada Eco Turística Virgen del Valle'), 'Debe incluir nombre de la posada');
    assert(home.body.includes('application/ld+json'), 'Debe incluir bloque JSON-LD');
    assert(home.body.includes('LodgingBusiness'), 'JSON-LD debe ser LodgingBusiness');
    const h1Matches = home.body.match(/<h1\b/gi) || [];
    assert.strictEqual(h1Matches.length, 1, `Debe existir exactamente un <h1>, encontrados: ${h1Matches.length}`);

    // 3. SEO routes
    const sitemap = await request(server, 'GET', '/sitemap.xml');
    assert.strictEqual(sitemap.status, 200);
    assert(sitemap.body.includes('<urlset'));

    const robots = await request(server, 'GET', '/robots.txt');
    assert.strictEqual(robots.status, 200);
    assert(robots.body.includes('Disallow: /admin'));

    // 4. API disponibilidad
    const avail = await request(server, 'GET', '/api/disponibilidad?unidadId=all');
    assert.strictEqual(avail.status, 200);
    const availJson = JSON.parse(avail.body);
    assert.strictEqual(availJson.ok, true);
    assert(Array.isArray(availJson.days) && availJson.days.length >= 28);

    // 5. Admin protection
    const adminUnauth = await request(server, 'GET', '/admin');
    assert.strictEqual(adminUnauth.status, 302);
    assert(adminUnauth.headers.location.includes('/admin/login'));

    // 6. Admin login + dashboard + backup export
    const formBody = `username=${encodeURIComponent(env.adminUser)}&password=${encodeURIComponent(env.adminPass)}`;
    const loginRes = await request(server, 'POST', '/admin/login', {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(formBody),
      },
      body: formBody,
    });
    assert.strictEqual(loginRes.status, 302);
    assert.strictEqual(loginRes.headers.location, '/admin');
    const cookie = (loginRes.headers['set-cookie'] || [])[0]?.split(';')[0];
    assert(cookie, 'Debe generar cookie de sesión');

    for (const adminPath of [
      '/admin',
      '/admin/unidades',
      '/admin/galeria',
      '/admin/promociones',
      '/admin/disponibilidad',
      '/admin/mensajes',
    ]) {
      const r = await request(server, 'GET', adminPath, { headers: { Cookie: cookie } });
      assert.strictEqual(r.status, 200, `${adminPath} debe responder 200`);
    }

    const backupRes = await request(server, 'GET', '/admin/backup/export', { headers: { Cookie: cookie } });
    assert.strictEqual(backupRes.status, 200);
    const backupJson = JSON.parse(backupRes.body);
    assert(backupJson.datos && Array.isArray(backupJson.datos.unidades));

    console.log('[SMOKE] Todas las verificaciones pasaron exitosamente.');
  } finally {
    server.close();
    await pool.end();
  }
}

run().catch((err) => {
  console.error('[SMOKE] Falló la verificación:', err);
  process.exit(1);
});
