'use strict';

const env = require('../config/env');
const { getTransporter, isSmtpConfigured } = require('../config/mailer');
const posada = require('./posadaConfig');

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const CONTACT_LABELS = {
  mail: 'Correo electrónico (Mail)',
  llamada: 'Llamada telefónica',
  whatsapp: 'WhatsApp',
};

async function sendInquiryEmail(mensaje) {
  const subject = `Nueva consulta de reserva: ${mensaje.nombre} (${mensaje.unidad_interes})`;
  const medioLabel = CONTACT_LABELS[mensaje.medio_contacto] || 'Correo electrónico (Mail)';

  const dateRangeText =
    mensaje.fecha_checkin && mensaje.fecha_checkout
      ? `del ${mensaje.fecha_checkin} al ${mensaje.fecha_checkout}`
      : mensaje.fecha_checkin
        ? `para el ${mensaje.fecha_checkin}`
        : '';

  const replyGreeting = `Hola ${mensaje.nombre}, te saludamos de ${posada.nombre} (${posada.ubicacion}) en respuesta a tu consulta para ${mensaje.unidad_interes}${dateRangeText ? ' ' + dateRangeText : ''}.`;
  const replyMailtoUrl = `mailto:${encodeURIComponent(mensaje.email)}?subject=${encodeURIComponent(
    `Respuesta a tu consulta - ${posada.nombre}`
  )}&body=${encodeURIComponent(replyGreeting)}`;

  const waDigits = posada.normalizePhoneForWhatsApp(mensaje.telefono);
  const replyWhatsAppUrl = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(replyGreeting)}`
    : null;
  const replyTelUrl = mensaje.telefono ? `tel:${String(mensaje.telefono).replace(/[^\d+]/g, '')}` : null;

  const textBody = [
    `Nueva consulta recibida desde el sitio web de ${posada.nombre}`,
    '------------------------------------------------------------',
    `Nombre: ${mensaje.nombre}`,
    `Correo: ${mensaje.email}`,
    `Teléfono / WhatsApp: ${mensaje.telefono || 'No especificado'}`,
    `Prefiere contacto por: ${medioLabel}`,
    `Habitación / Interés: ${mensaje.unidad_interes}`,
    `Huéspedes: ${mensaje.personas}`,
    `Fecha de entrada (Check-in ${posada.checkin}): ${mensaje.fecha_checkin || 'Por definir'}`,
    `Fecha de salida (Check-out ${posada.checkout}): ${mensaje.fecha_checkout || 'Por definir'}`,
    `Noches: ${mensaje.noches || 'Por definir'}`,
    `Comentarios:\n${mensaje.comentarios || 'Sin comentarios adicionales'}`,
    '------------------------------------------------------------',
    `Responder por correo: ${replyMailtoUrl}`,
    ...(replyWhatsAppUrl ? [`Responder por WhatsApp: ${replyWhatsAppUrl}`] : []),
    ...(replyTelUrl ? [`Llamar al huésped: ${replyTelUrl}`] : []),
    `ID de registro: #${mensaje.id}`,
    `Panel admin: ${env.siteUrl}/admin/mensajes`,
  ].join('\n');

  const htmlBody = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; background:#FCFBF7; color:#1D352E; padding:24px; max-width:620px; margin:auto; border:1px solid #B1CCC2; border-radius:16px;">
      <div style="border-bottom:2px solid #B4741D; padding-bottom:14px; margin-bottom:20px;">
        <h2 style="margin:0; color:#1D352E; font-size:22px;">Nueva consulta de reserva</h2>
        <p style="margin:6px 0 0; color:#4B635B; font-size:14px;">${escapeHtml(posada.nombre)} · ${escapeHtml(posada.ubicacion)}</p>
      </div>
      <table style="width:100%; border-collapse:collapse; font-size:15px;">
        <tr><td style="padding:8px 0; color:#4B635B; width:190px;"><strong>Huésped:</strong></td><td style="padding:8px 0;">${escapeHtml(mensaje.nombre)}</td></tr>
        <tr><td style="padding:8px 0; color:#4B635B;"><strong>Correo:</strong></td><td style="padding:8px 0;"><a href="mailto:${escapeHtml(mensaje.email)}" style="color:#B4741D;">${escapeHtml(mensaje.email)}</a></td></tr>
        <tr><td style="padding:8px 0; color:#4B635B;"><strong>Teléfono / WhatsApp:</strong></td><td style="padding:8px 0;">${escapeHtml(mensaje.telefono || 'No indicado')}</td></tr>
        <tr><td style="padding:8px 0; color:#4B635B;"><strong>Prefiere contacto por:</strong></td><td style="padding:8px 0;"><strong style="color:#B4741D;">${escapeHtml(medioLabel)}</strong></td></tr>
        <tr><td style="padding:8px 0; color:#4B635B;"><strong>Habitación seleccionada:</strong></td><td style="padding:8px 0;"><strong>${escapeHtml(mensaje.unidad_interes)}</strong></td></tr>
        <tr><td style="padding:8px 0; color:#4B635B;"><strong>Huéspedes:</strong></td><td style="padding:8px 0;">${escapeHtml(mensaje.personas)} persona(s)</td></tr>
        <tr><td style="padding:8px 0; color:#4B635B;"><strong>Fecha de entrada:</strong></td><td style="padding:8px 0;">${escapeHtml(mensaje.fecha_checkin || 'Por definir')} <span style="color:#4B635B;font-size:13px;">(Check-in ${escapeHtml(posada.checkin)})</span></td></tr>
        <tr><td style="padding:8px 0; color:#4B635B;"><strong>Fecha de salida:</strong></td><td style="padding:8px 0;">${escapeHtml(mensaje.fecha_checkout || 'Por definir')} <span style="color:#4B635B;font-size:13px;">(Check-out ${escapeHtml(posada.checkout)})</span></td></tr>
        <tr><td style="padding:8px 0; color:#4B635B;"><strong>Noches:</strong></td><td style="padding:8px 0;">${escapeHtml(mensaje.noches || 'Por definir')}</td></tr>
      </table>
      <div style="margin-top:16px; padding:14px; background:#F3F6F4; border-radius:12px; border:1px solid #CDE9DE;">
        <div style="font-size:13px; font-weight:600; color:#4B635B; margin-bottom:6px;">Comentarios</div>
        <div style="white-space:pre-wrap; font-size:15px; line-height:1.5;">${escapeHtml(mensaje.comentarios || 'Sin comentarios adicionales.')}</div>
      </div>
      <div style="margin-top:22px; padding-top:16px; border-top:1px solid #CDE9DE;">
        <div style="font-size:13px; font-weight:600; color:#4B635B; margin-bottom:10px;">Responder directamente al huésped:</div>
        <div style="display:flex; flex-wrap:wrap; gap:10px;">
          <a href="${escapeHtml(replyMailtoUrl)}" style="display:inline-block; background:#B4741D; color:#FFFFFF; text-decoration:none; padding:10px 18px; border-radius:10px; font-weight:600; font-size:14px; margin-right:8px;">Responder por Correo</a>
          ${
            replyWhatsAppUrl
              ? `<a href="${escapeHtml(replyWhatsAppUrl)}" style="display:inline-block; background:#2E8B46; color:#FFFFFF; text-decoration:none; padding:10px 18px; border-radius:10px; font-weight:600; font-size:14px; margin-right:8px;">Responder por WhatsApp</a>`
              : ''
          }
          ${
            replyTelUrl
              ? `<a href="${escapeHtml(replyTelUrl)}" style="display:inline-block; background:#12B3A6; color:#00201D; text-decoration:none; padding:10px 18px; border-radius:10px; font-weight:600; font-size:14px;">Llamar</a>`
              : ''
          }
        </div>
      </div>
      <div style="margin-top:18px; font-size:13px; color:#4B635B;">
        Gestiona esta consulta en tu panel: <a href="${escapeHtml(env.siteUrl)}/admin/mensajes" style="color:#12B3A6; font-weight:600;">Abrir bandeja de mensajes</a>
      </div>
    </div>
  `;

  if (!isSmtpConfigured()) {
    console.warn(
      `[MAIL] SMTP no configurado en .env. Consulta #${mensaje.id} guardada en PostgreSQL; correo omitido en modo local.`
    );
    return { sent: false, skipped: true, reason: 'smtp_not_configured' };
  }

  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail({
      from: env.mailFrom,
      to: env.mailTo,
      replyTo: mensaje.email,
      subject,
      text: textBody,
      html: htmlBody,
    });
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    console.error('[MAIL] Error al enviar correo de consulta:', err.message);
    return { sent: false, error: err.message };
  }
}

module.exports = {
  sendInquiryEmail,
};
