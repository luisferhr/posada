'use strict';

const { query, withTransaction } = require('../config/db');

function parseAmenidades(raw) {
  if (!raw) return [];
  return String(raw)
    .split(/[,\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

async function listUnitsWithHierarchy({ onlyActive = false } = {}) {
  const unitSql = onlyActive
    ? 'SELECT * FROM unidades WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC'
    : 'SELECT * FROM unidades ORDER BY sort_order ASC, id ASC';

  const { rows: unidades } = await query(unitSql);
  if (unidades.length === 0) return [];

  const unitIds = unidades.map((u) => u.id);
  const { rows: partes } = await query(
    `SELECT * FROM unidad_partes
     WHERE unidad_id = ANY($1::int[])
     ORDER BY sort_order ASC, id ASC`,
    [unitIds]
  );

  const parteIds = partes.map((p) => p.id);
  let fotos = [];
  if (parteIds.length > 0) {
    const fotosRes = await query(
      `SELECT * FROM fotos
       WHERE parte_id = ANY($1::int[])
       ORDER BY es_portada DESC, sort_order ASC, id ASC`,
      [parteIds]
    );
    fotos = fotosRes.rows;
  }

  const fotosByParte = new Map();
  for (const foto of fotos) {
    if (!fotosByParte.has(foto.parte_id)) {
      fotosByParte.set(foto.parte_id, []);
    }
    fotosByParte.get(foto.parte_id).push(foto);
  }

  const partesByUnidad = new Map();
  for (const parte of partes) {
    const enrichedParte = {
      ...parte,
      fotos: fotosByParte.get(parte.id) || [],
    };
    if (!partesByUnidad.has(parte.unidad_id)) {
      partesByUnidad.set(parte.unidad_id, []);
    }
    partesByUnidad.get(parte.unidad_id).push(enrichedParte);
  }

  return unidades.map((unidad) => {
    const unitPartes = partesByUnidad.get(unidad.id) || [];
    const allPhotos = unitPartes.flatMap((p) =>
      p.fotos.map((f) => ({ ...f, parte_nombre: p.nombre, unidad_nombre: unidad.nombre }))
    );
    const portada = allPhotos.find((f) => f.es_portada) || allPhotos[0] || null;
    return {
      ...unidad,
      amenidades_list: parseAmenidades(unidad.amenidades),
      partes: unitPartes,
      portada,
      total_fotos: allPhotos.length,
    };
  });
}

async function getUnitByIdWithHierarchy(id) {
  const { rows } = await query('SELECT * FROM unidades WHERE id = $1', [id]);
  if (!rows[0]) return null;
  const unidad = rows[0];

  const { rows: partes } = await query(
    'SELECT * FROM unidad_partes WHERE unidad_id = $1 ORDER BY sort_order ASC, id ASC',
    [unidad.id]
  );

  const parteIds = partes.map((p) => p.id);
  let fotos = [];
  if (parteIds.length > 0) {
    const fotosRes = await query(
      'SELECT * FROM fotos WHERE parte_id = ANY($1::int[]) ORDER BY es_portada DESC, sort_order ASC, id ASC',
      [parteIds]
    );
    fotos = fotosRes.rows;
  }

  const fotosByParte = new Map();
  for (const f of fotos) {
    if (!fotosByParte.has(f.parte_id)) fotosByParte.set(f.parte_id, []);
    fotosByParte.get(f.parte_id).push(f);
  }

  const enrichedPartes = partes.map((p) => ({
    ...p,
    fotos: fotosByParte.get(p.id) || [],
  }));

  const allPhotos = enrichedPartes.flatMap((p) => p.fotos);
  const portada = allPhotos.find((f) => f.es_portada) || allPhotos[0] || null;

  return {
    ...unidad,
    amenidades_list: parseAmenidades(unidad.amenidades),
    partes: enrichedPartes,
    portada,
    total_fotos: allPhotos.length,
  };
}

async function createUnit(data) {
  const { rows } = await query(
    `INSERT INTO unidades (nombre, tipo, descripcion, capacidad, amenidades, is_active, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      data.nombre,
      data.tipo,
      data.descripcion || '',
      parseInt(data.capacidad, 10) || 2,
      data.amenidades || '',
      Boolean(data.is_active),
      parseInt(data.sort_order, 10) || 0,
    ]
  );
  return rows[0];
}

async function updateUnit(id, data) {
  const { rows } = await query(
    `UPDATE unidades
     SET nombre = $1,
         tipo = $2,
         descripcion = $3,
         capacidad = $4,
         amenidades = $5,
         is_active = $6,
         sort_order = $7,
         updated_at = NOW()
     WHERE id = $8
     RETURNING *`,
    [
      data.nombre,
      data.tipo,
      data.descripcion || '',
      parseInt(data.capacidad, 10) || 2,
      data.amenidades || '',
      Boolean(data.is_active),
      parseInt(data.sort_order, 10) || 0,
      id,
    ]
  );
  return rows[0] || null;
}

async function toggleUnitActive(id) {
  const { rows } = await query(
    `UPDATE unidades
     SET is_active = NOT is_active, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id]
  );
  return rows[0] || null;
}

async function reorderUnit(id, sortOrder) {
  const { rows } = await query(
    `UPDATE unidades
     SET sort_order = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING *`,
    [parseInt(sortOrder, 10) || 0, id]
  );
  return rows[0] || null;
}

async function deleteUnit(id) {
  await query('DELETE FROM unidades WHERE id = $1', [id]);
}

async function createPart(unidadId, data) {
  const { rows } = await query(
    `INSERT INTO unidad_partes (unidad_id, nombre, descripcion, sort_order)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [unidadId, data.nombre, data.descripcion || '', parseInt(data.sort_order, 10) || 0]
  );
  return rows[0];
}

async function updatePart(partId, data) {
  const { rows } = await query(
    `UPDATE unidad_partes
     SET nombre = $1, descripcion = $2, sort_order = $3
     WHERE id = $4
     RETURNING *`,
    [data.nombre, data.descripcion || '', parseInt(data.sort_order, 10) || 0, partId]
  );
  return rows[0] || null;
}

async function deletePart(partId) {
  await query('DELETE FROM unidad_partes WHERE id = $1', [partId]);
}

async function getPartById(partId) {
  const { rows } = await query('SELECT * FROM unidad_partes WHERE id = $1', [partId]);
  return rows[0] || null;
}

async function getUnitMetrics() {
  const { rows } = await query(`
    SELECT
      COUNT(*) FILTER (WHERE is_active = TRUE)::int AS activas,
      COUNT(*) FILTER (WHERE is_active = FALSE)::int AS ocultas,
      COUNT(*)::int AS total
    FROM unidades
  `);
  return rows[0];
}

async function listActiveUnitsSimple() {
  const { rows } = await query(
    'SELECT id, nombre, tipo, capacidad FROM unidades WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC'
  );
  return rows;
}

async function listAllUnitsSimple() {
  const { rows } = await query(
    'SELECT id, nombre, tipo, capacidad, is_active FROM unidades ORDER BY sort_order ASC, id ASC'
  );
  return rows;
}

module.exports = {
  parseAmenidades,
  listUnitsWithHierarchy,
  getUnitByIdWithHierarchy,
  createUnit,
  updateUnit,
  toggleUnitActive,
  reorderUnit,
  deleteUnit,
  createPart,
  updatePart,
  deletePart,
  getPartById,
  getUnitMetrics,
  listActiveUnitsSimple,
  listAllUnitsSimple,
  withTransaction,
};
