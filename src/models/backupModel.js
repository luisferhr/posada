'use strict';

const { query } = require('../config/db');
const posadaConfig = require('../services/posadaConfig');

async function exportFullBackup() {
  const [unidades, partes, fotos, promociones, fechasApartadas, mensajes] = await Promise.all([
    query('SELECT * FROM unidades ORDER BY sort_order ASC, id ASC'),
    query('SELECT * FROM unidad_partes ORDER BY unidad_id ASC, sort_order ASC, id ASC'),
    query('SELECT * FROM fotos ORDER BY id ASC'),
    query('SELECT * FROM promociones ORDER BY sort_order ASC, id ASC'),
    query(`SELECT id, unidad_id,
                  TO_CHAR(fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
                  TO_CHAR(fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
                  estado, nota_interna, created_at
           FROM fechas_apartadas ORDER BY fecha_inicio ASC, id ASC`),
    query(`SELECT id, nombre, email, telefono, medio_contacto, unidad_interes, personas,
                  TO_CHAR(fecha_checkin, 'YYYY-MM-DD') AS fecha_checkin,
                  TO_CHAR(fecha_checkout, 'YYYY-MM-DD') AS fecha_checkout,
                  noches, comentarios, leido, reserva_aprobada, created_at
           FROM mensajes ORDER BY created_at DESC`),
  ]);

  return {
    meta: {
      proyecto: posadaConfig.nombre,
      ubicacion: posadaConfig.ubicacion,
      exportado_en: new Date().toISOString(),
      version_esquema: '1.0',
    },
    configuracion_base: posadaConfig,
    datos: {
      unidades: unidades.rows,
      unidad_partes: partes.rows,
      fotos: fotos.rows,
      promociones: promociones.rows,
      fechas_apartadas: fechasApartadas.rows,
      mensajes: mensajes.rows,
    },
  };
}

module.exports = {
  exportFullBackup,
};
