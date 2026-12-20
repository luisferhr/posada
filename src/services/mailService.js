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

async function sendInquiryEmail(mensaje) {
  const subject = `Nueva consulta de reserva: ${mensaje.nombre} (${mensaje.unidad_interes})`;

  const textBody = [
    `Nueva consulta recibida desde el sitio web de ${posada.nombre}`,
    '------------------------------------------------------------',
    `Nombre: ${mensaje.nombre}`,
    `Correo: ${mensaje.email}`,
    `Teléfono: ${mensaje.telefono || 'No especificado'}`,
    `Unidad / Interés: ${mensaje.unidad_interes}`,
    `Personas: ${mensaje.personas}`,
    `Fecha Check-in: ${mensaje.fecha_checkin || 'Por definir'}`,
    `Noches: ${mensaje.noches || 'Por definir'}`,
    `Comentarios:\n${mensaje.comentarios || 'Sin comentarios adicionales'}`,
    '------------------------------------------------------------',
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
        <tr><td style="padding:8px 0; color:#4B635B; width:160px;"><strong>Huésped:</strong></td><td style="padding:8px 0;">${escapeHtml(mensaje.nombre)}</td></tr>
        <tr><td style="padding:8px 0; color:#4B635B;"><strong>Correo:</strong></td><td style="padding:8px 0;"><a href="mailto:${escapeHtml(mensaje.email)}" style="color:#B4741D;">${escapeHtml(mensaje.email)}</a></td></tr>
        <tr><td style="padding:8px 0; color:#4B635B;"><strong>Teléfono:</strong></td><td style="padding:8px 0;">${escapeHtml(mensaje.telefono || 'No indicado')}</td></tr>
        <tr><td style="padding:8px 0; color:#4B635B;"><strong>Unidad de interés:</strong></td><td style="padding:8px 0;"><strong>${escapeHtml(mensaje.unidad_interes)}</strong></td></tr>
        <tr><td style="padding:8px 0; color:#4B635B;"><strong>Huéspedes:</strong></td><td style="padding:8px 0;">${escapeHtml(mensaje.personas)} personas</td></tr>
        <tr><td style="padding:8px 0; color:#4B635B;"><strong>Check-in deseado:</strong></td><td style="padding:8px 0;">${escapeHtml(mensaje.fecha_checkin || 'Por definir')}</td></tr>
        <tr><td style="padding:8px 0; color:#4B635B;"><strong>Noches:</strong></td><td style="padding:8px 0;">${escapeHtml(mensaje.noches || 'Por definir')}</td></tr>
      </table>
      <div style="margin-top:16px; padding:14px; background:#F3F6F4; border-radius:12px; border:1px solid #CDE9DE;">
        <div style="font-size:13px; font-weight:600; color:#4B635B; margin-bottom:6px;">Comentarios</div>
        <div style="white-space:pre-wrap; font-size:15px; line-height:1.5;">${escapeHtml(mensaje.comentarios || 'Sin comentarios adicionales.')}</div>
      </div>
      <div style="margin-top:20px; font-size:13px; color:#4B635B;">
        Gestiona esta consulta en tu panel: <a href="${escapeHtml(env.siteUrl)}/admin/mensajes" style="color:#2E8B46; font-weight:600;">Abrir bandeja de mensajes</a>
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
