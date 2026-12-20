'use strict';

const { query } = require('../config/db');

async function listActiveValidPromos() {
  const { rows } = await query(
    `SELECT *
     FROM promociones
     WHERE is_active = TRUE
       AND (fecha_inicio IS NULL OR fecha_inicio <= CURRENT_DATE)
       AND (fecha_fin IS NULL OR fecha_fin >= CURRENT_DATE)
     ORDER BY sort_order ASC, id ASC`
  );
  return rows;
}

async function listAllPromos() {
  const { rows } = await query(
    `SELECT *,
       CASE
         WHEN is_active = FALSE THEN 'oculta'
         WHEN fecha_fin IS NOT NULL AND fecha_fin < CURRENT_DATE THEN 'vencida'
         WHEN fecha_inicio IS NOT NULL AND fecha_inicio > CURRENT_DATE THEN 'programada'
         ELSE 'vigente'
       END AS estado_vigencia
     FROM promociones
     ORDER BY sort_order ASC, id DESC`
  );
  return rows;
}

async function getPromoById(id) {
  const { rows } = await query('SELECT * FROM promociones WHERE id = $1', [id]);
  return rows[0] || null;
}

async function createPromo(data) {
  const { rows } = await query(
    `INSERT INTO promociones (titulo, descripcion, condiciones, badge, imagen_url, fecha_inicio, fecha_fin, is_active, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      data.titulo,
      data.descripcion || '',
      data.condiciones || '',
      data.badge || 'Promo Especial',
      data.imagen_url || '',
      data.fecha_inicio || null,
      data.fecha_fin || null,
      Boolean(data.is_active),
      parseInt(data.sort_order, 10) || 0,
    ]
  );
  return rows[0];
}

async function updatePromo(id, data) {
  const { rows } = await query(
    `UPDATE promociones
     SET titulo = $1,
         descripcion = $2,
         condiciones = $3,
         badge = $4,
         imagen_url = $5,
         fecha_inicio = $6,
         fecha_fin = $7,
         is_active = $8,
         sort_order = $9,
         updated_at = NOW()
     WHERE id = $10
     RETURNING *`,
    [
      data.titulo,
      data.descripcion || '',
      data.condiciones || '',
      data.badge || 'Promo Especial',
      data.imagen_url || '',
      data.fecha_inicio || null,
      data.fecha_fin || null,
      Boolean(data.is_active),
      parseInt(data.sort_order, 10) || 0,
      id,
    ]
  );
  return rows[0] || null;
}

async function togglePromoActive(id) {
  const { rows } = await query(
    `UPDATE promociones
     SET is_active = NOT is_active, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id]
  );
  return rows[0] || null;
}

async function deletePromo(id) {
  await query('DELETE FROM promociones WHERE id = $1', [id]);
}

async function countActiveValidPromos() {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS total
     FROM promociones
     WHERE is_active = TRUE
       AND (fecha_inicio IS NULL OR fecha_inicio <= CURRENT_DATE)
       AND (fecha_fin IS NULL OR fecha_fin >= CURRENT_DATE)`
  );
  return rows[0].total;
}

module.exports = {
  listActiveValidPromos,
  listAllPromos,
  getPromoById,
  createPromo,
  updatePromo,
  togglePromoActive,
  deletePromo,
  countActiveValidPromos,
};
