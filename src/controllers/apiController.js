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

const VALID_CONTACT_CHANNELS = {
  mail: 'Mail',
  llamada: 'Llamada',
  whatsapp: 'WhatsApp',
};

async function submitInquiry(req, res, next) {
  try {
    const {
      nombre,
      email,
      telefono,
      medio_contacto,
      unidad_interes,
      personas,
      fecha_checkin,
      fecha_checkout,
      noches,
      comentarios,
    } = req.body;

    const cleanNombre = String(nombre || '').trim();
    const cleanEmail = String(email || '').trim();
    const cleanTelefono = String(telefono || '').trim();
    const rawMedio = String(medio_contacto || 'mail').trim().toLowerCase();
    const cleanMedio = Object.prototype.hasOwnProperty.call(VALID_CONTACT_CHANNELS, rawMedio)
      ? rawMedio
      : 'mail';
    const cleanUnidad = String(unidad_interes || 'Posada completa').trim();
    const numPersonas = parseInt(personas, 10) || 2;
    const cleanCheckin = fecha_checkin ? String(fecha_checkin).trim().slice(0, 10) : null;
    const cleanCheckout = fecha_checkout ? String(fecha_checkout).trim().slice(0, 10) : null;
    let numNoches = noches ? parseInt(noches, 10) : null;
    const cleanComentarios = String(comentarios || '').trim();

    if (!cleanNombre || cleanNombre.length < 2) {
      return res.status(400).json({ ok: false, error: 'Por favor indica tu nombre completo.' });
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ ok: false, error: 'Por favor ingresa un correo electrónico válido.' });
    }
    if ((cleanMedio === 'llamada' || cleanMedio === 'whatsapp') && cleanTelefono.length < 7) {
      return res.status(400).json({
        ok: false,
        error: `Por favor indica tu número de teléfono para contactarte por ${VALID_CONTACT_CHANNELS[cleanMedio]}.`,
      });
    }
    if (numPersonas < 1 || numPersonas > 50) {
      return res.status(400).json({ ok: false, error: 'Indica una cantidad válida de huéspedes.' });
    }
    if (cleanCheckin && cleanCheckout) {
      if (cleanCheckout <= cleanCheckin) {
        return res.status(400).json({
          ok: false,
          error: 'La fecha de salida debe ser posterior a la fecha de entrada.',
        });
      }
      const diffMs = Date.parse(`${cleanCheckout}T00:00:00Z`) - Date.parse(`${cleanCheckin}T00:00:00Z`);
      if (!Number.isNaN(diffMs) && diffMs > 0) {
        numNoches = Math.round(diffMs / 86400000);
      }
    }

    const saved = await mensajeModel.createMessage({
      nombre: cleanNombre,
      email: cleanEmail,
      telefono: cleanTelefono,
      medio_contacto: cleanMedio,
      unidad_interes: cleanUnidad,
      personas: numPersonas,
      fecha_checkin: cleanCheckin || null,
      fecha_checkout: cleanCheckout || null,
      noches: numNoches && numNoches > 0 ? numNoches : null,
      comentarios: cleanComentarios,
    });

    const mailStatus = await mailService.sendInquiryEmail(saved);
    const medioLabel = VALID_CONTACT_CHANNELS[saved.medio_contacto] || 'Mail';

    const detailLines = [
      `Hola ${posadaConfig.nombre}! Acabo de enviar una consulta desde la web:`,
      `• Nombre: ${saved.nombre}`,
      `• Correo: ${saved.email}`,
      ...(saved.telefono ? [`• Teléfono: ${saved.telefono}`] : []),
      `• Medio de contacto preferido: ${medioLabel}`,
      `• Habitación / Interés: ${saved.unidad_interes}`,
      `• Huéspedes: ${saved.personas}`,
    ];
    if (saved.fecha_checkin) {
      detailLines.push(`• Fecha de entrada (Check-in ${posadaConfig.checkin}): ${saved.fecha_checkin}`);
    }
    if (saved.fecha_checkout) {
      detailLines.push(`• Fecha de salida (Check-out ${posadaConfig.checkout}): ${saved.fecha_checkout}`);
    }
    if (saved.noches) {
      detailLines.push(`• Noches: ${saved.noches}`);
    }
    if (saved.comentarios) {
      detailLines.push(`• Comentarios: ${saved.comentarios}`);
    }

    const summaryText = detailLines.join('\n');
    const mailSubject = `Consulta de reserva: ${saved.unidad_interes} (${saved.nombre})`;
    const mailtoUrl = `mailto:${encodeURIComponent(posadaConfig.email)}?subject=${encodeURIComponent(
      mailSubject
    )}&body=${encodeURIComponent(summaryText)}`;

    return res.status(201).json({
      ok: true,
      message: 'Consulta enviada correctamente',
      detail: mailStatus.sent
        ? 'Tu consulta fue registrada en nuestro panel y enviada por correo a la posada.'
        : 'Tu consulta fue registrada en nuestro panel de administración. También puedes continuarla por correo o WhatsApp.',
      mailSent: Boolean(mailStatus.sent),
      mailSkipped: Boolean(mailStatus.skipped),
      whatsappUrl: posadaConfig.buildWhatsAppUrl(summaryText),
      mailtoUrl,
      inquiryId: saved.id,
      inquiry: saved,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAvailability,
  submitInquiry,
};
