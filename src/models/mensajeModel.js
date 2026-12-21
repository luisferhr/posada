'use strict';

const { query } = require('../config/db');

async function listMessages({ filter = 'all' } = {}) {
  let where = '';
  if (filter === 'unread') where = 'WHERE leido = FALSE';
  if (filter === 'read') where = 'WHERE leido = TRUE';

  const { rows } = await query(
    `SELECT id, nombre, email, telefono, medio_contacto, unidad_interes, personas,
            TO_CHAR(fecha_checkin, 'YYYY-MM-DD') AS fecha_checkin,
            TO_CHAR(fecha_checkout, 'YYYY-MM-DD') AS fecha_checkout,
            noches, comentarios, leido, reserva_aprobada, created_at
     FROM mensajes
     ${where}
     ORDER BY leido ASC, created_at DESC`
  );
  return rows;
}

async function getMessageById(id) {
  const { rows } = await query(
    `SELECT id, nombre, email, telefono, medio_contacto, unidad_interes, personas,
            TO_CHAR(fecha_checkin, 'YYYY-MM-DD') AS fecha_checkin,
            TO_CHAR(fecha_checkout, 'YYYY-MM-DD') AS fecha_checkout,
            noches, comentarios, leido, reserva_aprobada, created_at
     FROM mensajes
     WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

async function createMessage(data) {
  const { rows } = await query(
    `INSERT INTO mensajes (nombre, email, telefono, medio_contacto, unidad_interes, personas, fecha_checkin, fecha_checkout, noches, comentarios, leido, reserva_aprobada)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, FALSE, FALSE)
     RETURNING id, nombre, email, telefono, medio_contacto, unidad_interes, personas,
               TO_CHAR(fecha_checkin, 'YYYY-MM-DD') AS fecha_checkin,
               TO_CHAR(fecha_checkout, 'YYYY-MM-DD') AS fecha_checkout,
               noches, comentarios, leido, reserva_aprobada, created_at`,
    [
      data.nombre,
      data.email,
      data.telefono || '',
      data.medio_contacto || 'mail',
      data.unidad_interes || 'Posada completa',
      parseInt(data.personas, 10) || 2,
      data.fecha_checkin || null,
      data.fecha_checkout || null,
      data.noches ? parseInt(data.noches, 10) : null,
      data.comentarios || '',
    ]
  );
  return rows[0];
}

async function markMessageApproved(id) {
  const { rows } = await query(
    'UPDATE mensajes SET reserva_aprobada = TRUE, leido = TRUE WHERE id = $1 RETURNING *',
    [id]
  );
  return rows[0] || null;
}

async function setMessageRead(id, leido) {
  const { rows } = await query(
    'UPDATE mensajes SET leido = $1 WHERE id = $2 RETURNING *',
    [Boolean(leido), id]
  );
  return rows[0] || null;
}

async function toggleMessageRead(id) {
  const { rows } = await query(
    'UPDATE mensajes SET leido = NOT leido WHERE id = $1 RETURNING *',
    [id]
  );
  return rows[0] || null;
}

async function deleteMessage(id) {
  await query('DELETE FROM mensajes WHERE id = $1', [id]);
}

async function countUnreadMessages() {
  const { rows } = await query(
    'SELECT COUNT(*)::int AS total FROM mensajes WHERE leido = FALSE'
  );
  return rows[0].total;
}

module.exports = {
  listMessages,
  getMessageById,
  createMessage,
  setMessageRead,
  toggleMessageRead,
  markMessageApproved,
  deleteMessage,
  countUnreadMessages,
};
