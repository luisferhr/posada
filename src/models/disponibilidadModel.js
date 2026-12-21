'use strict';

const { query, withTransaction } = require('../config/db');

const ESTADOS_VALIDOS = ['reservada', 'pendiente', 'mantenimiento'];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatDateISO(value) {
  if (!value) return '';
  if (value instanceof Date) {
    return `${value.getUTCFullYear()}-${pad2(value.getUTCMonth() + 1)}-${pad2(value.getUTCDate())}`;
  }
  return String(value).slice(0, 10);
}

async function listBookings({ unidadId = null, includePast = false } = {}) {
  const conditions = [];
  const params = [];

  if (unidadId) {
    params.push(parseInt(unidadId, 10));
    conditions.push(`fa.unidad_id = $${params.length}`);
  }
  if (!includePast) {
    conditions.push(`fa.fecha_fin >= CURRENT_DATE - INTERVAL '7 days'`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await query(
    `SELECT fa.id, fa.unidad_id,
            TO_CHAR(fa.fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
            TO_CHAR(fa.fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
            fa.estado, fa.nota_interna, fa.created_at,
            u.nombre AS unidad_nombre, u.tipo AS unidad_tipo, u.is_active AS unidad_activa
     FROM fechas_apartadas fa
     INNER JOIN unidades u ON u.id = fa.unidad_id
     ${where}
     ORDER BY fa.fecha_inicio ASC, u.sort_order ASC, fa.id DESC`,
    params
  );
  return rows;
}

async function getMonthAvailability({ unidadId = 'all', year, month }) {
  const y = parseInt(year, 10) || new Date().getFullYear();
  const m = parseInt(month, 10) || new Date().getMonth() + 1;
  const firstDay = `${y}-${pad2(m)}-01`;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lastDay = `${y}-${pad2(m)}-${pad2(daysInMonth)}`;

  const { rows: activeUnits } = await query(
    'SELECT id, nombre, tipo, capacidad FROM unidades WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC'
  );

  const isAll = !unidadId || unidadId === 'all';
  const targetIds = isAll
    ? activeUnits.map((u) => u.id)
    : [parseInt(unidadId, 10)].filter(Boolean);

  let bookings = [];
  if (targetIds.length > 0) {
    const res = await query(
      `SELECT fa.id, fa.unidad_id, u.nombre AS unidad_nombre,
              TO_CHAR(fa.fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
              TO_CHAR(fa.fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
              fa.estado
       FROM fechas_apartadas fa
       INNER JOIN unidades u ON u.id = fa.unidad_id
       WHERE fa.unidad_id = ANY($1::int[])
         AND fa.fecha_inicio <= $3::date
         AND fa.fecha_fin >= $2::date
       ORDER BY fa.fecha_inicio ASC`,
      [targetIds, firstDay, lastDay]
    );
    bookings = res.rows;
  }

  const days = [];
  const totalTrackedUnits = targetIds.length;

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${y}-${pad2(m)}-${pad2(day)}`;
    const dayMatches = bookings.filter(
      (b) => dateStr >= b.fecha_inicio && dateStr <= b.fecha_fin
    );

    const occupiedUnitMap = new Map();
    for (const b of dayMatches) {
      // Priority: reservada > mantenimiento > pendiente
      const prev = occupiedUnitMap.get(b.unidad_id);
      const priority = { reservada: 3, mantenimiento: 2, pendiente: 1 };
      if (!prev || (priority[b.estado] || 0) > (priority[prev.estado] || 0)) {
        occupiedUnitMap.set(b.unidad_id, b);
      }
    }

    const occupiedCount = occupiedUnitMap.size;
    let status = 'libre';
    if (isAll) {
      if (totalTrackedUnits > 0 && occupiedCount >= totalTrackedUnits) {
        status = 'ocupada';
      } else if (occupiedCount > 0) {
        status = 'parcial';
      }
    } else if (occupiedCount > 0) {
      const single = occupiedUnitMap.values().next().value;
      status = single.estado;
    }

    days.push({
      date: dateStr,
      day,
      status,
      occupiedCount,
      availableCount: Math.max(0, totalTrackedUnits - occupiedCount),
      totalUnits: totalTrackedUnits,
      details: Array.from(occupiedUnitMap.values()).map((b) => ({
        unidad_id: b.unidad_id,
        unidad_nombre: b.unidad_nombre,
        estado: b.estado,
      })),
    });
  }

  return {
    year: y,
    month: m,
    unidadId: isAll ? 'all' : targetIds[0],
    totalUnits: totalTrackedUnits,
    days,
  };
}

async function createBooking({ unidad_id, fecha_inicio, fecha_fin, estado, nota_interna }) {
  const safeEstado = ESTADOS_VALIDOS.includes(estado) ? estado : 'reservada';
  const { rows } = await query(
    `INSERT INTO fechas_apartadas (unidad_id, fecha_inicio, fecha_fin, estado, nota_interna)
     VALUES ($1, $2::date, $3::date, $4, $5)
     RETURNING id, unidad_id,
               TO_CHAR(fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
               TO_CHAR(fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
               estado, nota_interna, created_at`,
    [parseInt(unidad_id, 10), fecha_inicio, fecha_fin, safeEstado, nota_interna || '']
  );
  return rows[0];
}

async function updateBooking(id, { fecha_inicio, fecha_fin, estado, nota_interna }) {
  const safeEstado = ESTADOS_VALIDOS.includes(estado) ? estado : 'reservada';
  const { rows } = await query(
    `UPDATE fechas_apartadas
     SET fecha_inicio = $1::date,
         fecha_fin = $2::date,
         estado = $3,
         nota_interna = $4
     WHERE id = $5
     RETURNING *`,
    [fecha_inicio, fecha_fin, safeEstado, nota_interna || '', id]
  );
  return rows[0] || null;
}

async function deleteBooking(id) {
  await query('DELETE FROM fechas_apartadas WHERE id = $1', [id]);
}

async function blockWholePosada({ fecha_inicio, fecha_fin, estado = 'reservada', nota_interna = '' }) {
  const safeEstado = ESTADOS_VALIDOS.includes(estado) ? estado : 'reservada';
  return withTransaction(async (client) => {
    const { rows: activeUnits } = await client.query(
      'SELECT id, nombre FROM unidades WHERE is_active = TRUE ORDER BY sort_order ASC, id ASC'
    );
    if (activeUnits.length === 0) {
      return { count: 0, records: [] };
    }

    const created = [];
    for (const unit of activeUnits) {
      const { rows } = await client.query(
        `INSERT INTO fechas_apartadas (unidad_id, fecha_inicio, fecha_fin, estado, nota_interna)
         VALUES ($1, $2::date, $3::date, $4, $5)
         RETURNING id, unidad_id,
                   TO_CHAR(fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
                   TO_CHAR(fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
                   estado, nota_interna`,
        [
          unit.id,
          fecha_inicio,
          fecha_fin,
          safeEstado,
          nota_interna || 'Bloqueo de posada completa',
        ]
      );
      created.push(rows[0]);
    }

    return { count: created.length, records: created };
  });
}

async function findConflictingBookings({ unidadId, fecha_inicio, fecha_fin }) {
  const isAll = unidadId === 'all';
  if (isAll) {
    const { rows } = await query(
      `SELECT fa.id, fa.unidad_id, u.nombre AS unidad_nombre,
              TO_CHAR(fa.fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
              TO_CHAR(fa.fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
              fa.estado
       FROM fechas_apartadas fa
       INNER JOIN unidades u ON u.id = fa.unidad_id
       WHERE u.is_active = TRUE
         AND fa.estado IN ('reservada', 'mantenimiento')
         AND fa.fecha_inicio <= $2::date
         AND fa.fecha_fin >= $1::date`,
      [fecha_inicio, fecha_fin]
    );
    return rows;
  }

  const { rows } = await query(
    `SELECT fa.id, fa.unidad_id, u.nombre AS unidad_nombre,
            TO_CHAR(fa.fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
            TO_CHAR(fa.fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
            fa.estado
     FROM fechas_apartadas fa
     INNER JOIN unidades u ON u.id = fa.unidad_id
     WHERE fa.unidad_id = $1
       AND fa.estado IN ('reservada', 'mantenimiento')
       AND fa.fecha_inicio <= $3::date
       AND fa.fecha_fin >= $2::date`,
    [parseInt(unidadId, 10), fecha_inicio, fecha_fin]
  );
  return rows;
}

async function countUpcomingBookings() {
  const { rows } = await query(
    'SELECT COUNT(*)::int AS total FROM fechas_apartadas WHERE fecha_fin >= CURRENT_DATE'
  );
  return rows[0].total;
}

module.exports = {
  ESTADOS_VALIDOS,
  formatDateISO,
  listBookings,
  getMonthAvailability,
  createBooking,
  updateBooking,
  deleteBooking,
  blockWholePosada,
  findConflictingBookings,
  countUpcomingBookings,
};
