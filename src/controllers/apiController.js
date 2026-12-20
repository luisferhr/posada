'use strict';

const disponibilidadModel = require('../models/disponibilidadModel');
const mensajeModel = require('../models/mensajeModel');
const mailService = require('../services/mailService');
const posadaConfig = require('../services/posadaConfig');

async function getAvailability(req, res, next) {
  try {
    const unidadId = req.query.unidadId || 'all';
    const now = new Date();
    const year = Math.min(2100, Math.max(2020, parseInt(req.query.year, 10) || now.getFullYear()));
    const month = Math.min(12, Math.max(1, parseInt(req.query.month, 10) || now.getMonth() + 1));

    const data = await disponibilidadModel.getMonthAvailability({ unidadId, year, month });
    res.json({ ok: true, ...data });
  } catch (err) {
    next(err);
  }
}

async function submitInquiry(req, res, next) {
  try {
    const {
      nombre,
      email,
      telefono,
      unidad_interes,
      personas,
      fecha_checkin,
      noches,
      comentarios,
    } = req.body;

    const cleanNombre = String(nombre || '').trim();
    const cleanEmail = String(email || '').trim();
    const cleanTelefono = String(telefono || '').trim();
    const cleanUnidad = String(unidad_interes || 'Posada completa').trim();
    const numPersonas = parseInt(personas, 10) || 2;
    const cleanCheckin = fecha_checkin ? String(fecha_checkin).trim().slice(0, 10) : null;
    const numNoches = noches ? parseInt(noches, 10) : null;
    const cleanComentarios = String(comentarios || '').trim();

    if (!cleanNombre || cleanNombre.length < 2) {
      return res.status(400).json({ ok: false, error: 'Por favor indica tu nombre completo.' });
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ ok: false, error: 'Por favor ingresa un correo electrónico válido.' });
    }
    if (numPersonas < 1 || numPersonas > 50) {
      return res.status(400).json({ ok: false, error: 'Indica una cantidad válida de huéspedes.' });
    }

    const saved = await mensajeModel.createMessage({
      nombre: cleanNombre,
      email: cleanEmail,
      telefono: cleanTelefono,
      unidad_interes: cleanUnidad,
      personas: numPersonas,
      fecha_checkin: cleanCheckin || null,
      noches: numNoches && numNoches > 0 ? numNoches : null,
      comentarios: cleanComentarios,
    });

    const mailStatus = await mailService.sendInquiryEmail(saved);

    const waLines = [
      `Hola Posada Virgen del Valle! Acabo de enviar una consulta desde la web:`,
      `• Nombre: ${saved.nombre}`,
      `• Interés: ${saved.unidad_interes}`,
      `• Personas: ${saved.personas}`,
    ];
    if (saved.fecha_checkin) waLines.push(`• Check-in: ${saved.fecha_checkin}`);
    if (saved.noches) waLines.push(`• Noches: ${saved.noches}`);
    if (saved.comentarios) waLines.push(`• Nota: ${saved.comentarios}`);

    return res.status(201).json({
      ok: true,
      message: 'Mensaje enviado',
      detail: 'Hemos recibido tu consulta de reserva y te responderemos muy pronto.',
      mailSent: Boolean(mailStatus.sent),
      whatsappUrl: posadaConfig.buildWhatsAppUrl(waLines.join('\n')),
      inquiryId: saved.id,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAvailability,
  submitInquiry,
};
