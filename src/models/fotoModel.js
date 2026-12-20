'use strict';

const fs = require('fs');
const path = require('path');
const { query, withTransaction } = require('../config/db');

const SECCIONES_GENERALES = [
  { key: 'hero', label: 'Hero Principal' },
  { key: 'historia', label: 'Historia y Entorno' },
  { key: 'piscina', label: 'Piscina 24h' },
  { key: 'cocina', label: 'Cocina Equipada' },
  { key: 'parrilla', label: 'Parrilla / Barbacoa' },
  { key: 'estacionamiento', label: 'Estacionamiento' },
  { key: 'otras', label: 'Otras Áreas y Playas' },
];

const VALID_SECCIONES = new Set(SECCIONES_GENERALES.map((s) => s.key));

async function listGeneralPhotos(seccion = null) {
  if (seccion && VALID_SECCIONES.has(seccion)) {
    const { rows } = await query(
      `SELECT * FROM fotos
       WHERE seccion_general = $1
       ORDER BY es_portada DESC, sort_order ASC, id ASC`,
      [seccion]
    );
    return rows;
  }
  const { rows } = await query(
    `SELECT * FROM fotos
     WHERE seccion_general IS NOT NULL
     ORDER BY seccion_general ASC, es_portada DESC, sort_order ASC, id ASC`
  );
  return rows;
}

async function getHeroAndHistoryPhotos() {
  const { rows } = await query(
    `SELECT * FROM fotos
     WHERE seccion_general IN ('hero', 'historia')
     ORDER BY es_portada DESC, sort_order ASC, id ASC`
  );
  const hero = rows.find((f) => f.seccion_general === 'hero') || null;
  const historia = rows.find((f) => f.seccion_general === 'historia') || null;
  return { hero, historia };
}

/**
 * Construye la galería pública unificada y categorizada en:
 * habitaciones, banos, piscina, cocina, parrilla, estacionamiento, otras
 */
async function listPublicGallery() {
  const { rows: general } = await query(
    `SELECT id, url_o_ruta, titulo, alt_text, seccion_general, es_portada, sort_order
     FROM fotos
     WHERE seccion_general IS NOT NULL AND seccion_general NOT IN ('hero', 'historia')
     ORDER BY sort_order ASC, id ASC`
  );

  const { rows: unitFotos } = await query(
    `SELECT f.id, f.url_o_ruta, f.titulo, f.alt_text, f.es_portada, f.sort_order,
            p.nombre AS parte_nombre, u.nombre AS unidad_nombre, u.tipo AS unidad_tipo
     FROM fotos f
     INNER JOIN unidad_partes p ON p.id = f.parte_id
     INNER JOIN unidades u ON u.id = p.unidad_id
     WHERE u.is_active = TRUE
     ORDER BY u.sort_order ASC, p.sort_order ASC, f.sort_order ASC, f.id ASC`
  );

  const items = [];

  for (const uf of unitFotos) {
    const normalizedPart = (uf.parte_nombre || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const categoria = normalizedPart.includes('bano') ? 'banos' : 'habitaciones';
    items.push({
      id: uf.id,
      url_o_ruta: uf.url_o_ruta,
      titulo: uf.titulo || `${uf.unidad_nombre} · ${uf.parte_nombre}`,
      alt_text: uf.alt_text || `${uf.unidad_nombre} - ${uf.parte_nombre} en Posada Virgen del Valle`,
      categoria,
      etiqueta: categoria === 'banos' ? 'Baños' : 'Habitaciones',
      subtitulo: `${uf.unidad_nombre} — ${uf.parte_nombre}`,
    });
  }

  const labelMap = {
    piscina: 'Piscina',
    cocina: 'Cocina',
    parrilla: 'Parrilla',
    estacionamiento: 'Estacionamiento',
    otras: 'Otras',
  };

  for (const gf of general) {
    items.push({
      id: gf.id,
      url_o_ruta: gf.url_o_ruta,
      titulo: gf.titulo || labelMap[gf.seccion_general] || 'Posada Virgen del Valle',
      alt_text: gf.alt_text || gf.titulo || 'Posada Eco Turística Virgen del Valle en Río Chico',
      categoria: gf.seccion_general,
      etiqueta: labelMap[gf.seccion_general] || 'Otras',
      subtitulo: labelMap[gf.seccion_general] || 'Posada',
    });
  }

  return items;
}

async function getPhotoById(id) {
  const { rows } = await query('SELECT * FROM fotos WHERE id = $1', [id]);
  return rows[0] || null;
}

async function createPhoto(data) {
  return withTransaction(async (client) => {
    const isPortada = Boolean(data.es_portada);

    if (isPortada && data.parte_id) {
      // Unset portada on sibling photos of the same unit
      const partRes = await client.query('SELECT unidad_id FROM unidad_partes WHERE id = $1', [data.parte_id]);
      if (partRes.rows[0]) {
        await client.query(
          `UPDATE fotos SET es_portada = FALSE
           WHERE parte_id IN (SELECT id FROM unidad_partes WHERE unidad_id = $1)`,
          [partRes.rows[0].unidad_id]
        );
      }
    } else if (isPortada && data.seccion_general) {
      await client.query(
        'UPDATE fotos SET es_portada = FALSE WHERE seccion_general = $1',
        [data.seccion_general]
      );
    }

    const { rows } = await client.query(
      `INSERT INTO fotos (parte_id, seccion_general, url_o_ruta, titulo, alt_text, es_portada, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        data.parte_id || null,
        data.seccion_general || null,
        data.url_o_ruta,
        data.titulo || '',
        data.alt_text || '',
        isPortada,
        parseInt(data.sort_order, 10) || 0,
      ]
    );
    return rows[0];
  });
}

async function updatePhoto(id, data) {
  return withTransaction(async (client) => {
    const existingRes = await client.query('SELECT * FROM fotos WHERE id = $1', [id]);
    const existing = existingRes.rows[0];
    if (!existing) return null;

    const isPortada = data.es_portada !== undefined ? Boolean(data.es_portada) : existing.es_portada;
    const nextUrl = data.url_o_ruta || existing.url_o_ruta;

    if (isPortada && existing.parte_id) {
      const partRes = await client.query('SELECT unidad_id FROM unidad_partes WHERE id = $1', [existing.parte_id]);
      if (partRes.rows[0]) {
        await client.query(
          `UPDATE fotos SET es_portada = FALSE
           WHERE parte_id IN (SELECT id FROM unidad_partes WHERE unidad_id = $1) AND id <> $2`,
          [partRes.rows[0].unidad_id, id]
        );
      }
    } else if (isPortada && existing.seccion_general) {
      await client.query(
        'UPDATE fotos SET es_portada = FALSE WHERE seccion_general = $1 AND id <> $2',
        [existing.seccion_general, id]
      );
    }

    const { rows } = await client.query(
      `UPDATE fotos
       SET url_o_ruta = $1,
           titulo = $2,
           alt_text = $3,
           es_portada = $4,
           sort_order = $5
       WHERE id = $6
       RETURNING *`,
      [
        nextUrl,
        data.titulo !== undefined ? data.titulo : existing.titulo,
        data.alt_text !== undefined ? data.alt_text : existing.alt_text,
        isPortada,
        data.sort_order !== undefined ? parseInt(data.sort_order, 10) || 0 : existing.sort_order,
        id,
      ]
    );
    return rows[0];
  });
}

async function setPhotoAsCover(id) {
  return updatePhoto(id, { es_portada: true });
}

function tryDeleteLocalUpload(urlOrPath) {
  if (!urlOrPath || !urlOrPath.startsWith('/uploads/')) return;
  const fullPath = path.join(__dirname, '..', '..', 'public', urlOrPath.replace(/^\//, ''));
  fs.unlink(fullPath, () => {});
}

async function deletePhoto(id) {
  const existing = await getPhotoById(id);
  if (!existing) return null;
  await query('DELETE FROM fotos WHERE id = $1', [id]);
  tryDeleteLocalUpload(existing.url_o_ruta);
  return existing;
}

async function countAllPhotos() {
  const { rows } = await query('SELECT COUNT(*)::int AS total FROM fotos');
  return rows[0].total;
}

module.exports = {
  SECCIONES_GENERALES,
  VALID_SECCIONES,
  listGeneralPhotos,
  getHeroAndHistoryPhotos,
  listPublicGallery,
  getPhotoById,
  createPhoto,
  updatePhoto,
  setPhotoAsCover,
  deletePhoto,
  countAllPhotos,
};
