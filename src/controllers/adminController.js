'use strict';

const unidadModel = require('../models/unidadModel');
const fotoModel = require('../models/fotoModel');
const promocionModel = require('../models/promocionModel');
const disponibilidadModel = require('../models/disponibilidadModel');
const mensajeModel = require('../models/mensajeModel');
const backupModel = require('../models/backupModel');
const posadaConfig = require('../services/posadaConfig');

function popFlash(req) {
  const flash = req.session.flash || null;
  delete req.session.flash;
  return flash;
}

function setFlash(req, type, message) {
  req.session.flash = { type, message };
}

function resolveUploadedOrUrl(req, fieldName = 'url_o_ruta') {
  if (req.file) {
    return `/uploads/${req.file.filename}`;
  }
  return String(req.body[fieldName] || '').trim();
}

async function getAdminBaseLocals(req, activeNav) {
  const unreadCount = await mensajeModel.countUnreadMessages();
  return {
    posada: posadaConfig,
    activeNav,
    unreadCount,
    flash: popFlash(req),
    adminUser: req.session.adminUser || 'admin',
  };
}

function addDaysToIso(isoDate, days) {
  if (!isoDate || !days) return '';
  const dt = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return '';
  dt.setUTCDate(dt.getUTCDate() + parseInt(days, 10));
  return dt.toISOString().slice(0, 10);
}

function enrichMessages(messages, units) {
  const unitByNormalizedName = new Map(
    units.map((u) => [String(u.nombre || '').trim().toLowerCase(), u])
  );
  const medioLabels = { mail: 'Mail', llamada: 'Llamada', whatsapp: 'WhatsApp' };

  return messages.map((m) => {
    const waDigits = posadaConfig.normalizePhoneForWhatsApp(m.telefono);
    const datesPhrase =
      m.fecha_checkin && m.fecha_checkout
        ? ` del ${m.fecha_checkin} al ${m.fecha_checkout}`
        : m.fecha_checkin
          ? ` para el ${m.fecha_checkin}`
          : '';
    const replyText = encodeURIComponent(
      `Hola ${m.nombre}, te saludamos de Posada Eco Turística Virgen del Valle (Río Chico) en respuesta a tu consulta para ${m.unidad_interes}${datesPhrase}.`
    );
    const telClean = m.telefono ? String(m.telefono).replace(/[^\d+]/g, '') : '';

    const normInterest = String(m.unidad_interes || '').trim().toLowerCase();
    const matchedUnit = unitByNormalizedName.get(normInterest) || null;
    const isWholePosada = normInterest.includes('posada completa');
    const resolvedUnitId = matchedUnit ? String(matchedUnit.id) : isWholePosada ? 'all' : '';
    const resolvedUnitLabel = matchedUnit
      ? matchedUnit.nombre
      : isWholePosada
        ? 'Posada completa'
        : '';
    const resolvedFechaInicio = m.fecha_checkin || '';
    const resolvedFechaFin =
      m.fecha_checkout ||
      (m.fecha_checkin && m.noches ? addDaysToIso(m.fecha_checkin, m.noches) : m.fecha_checkin || '');

    const canQuickApprove = Boolean(
      !m.reserva_aprobada &&
        resolvedUnitId &&
        resolvedFechaInicio &&
        resolvedFechaFin &&
        resolvedFechaFin >= resolvedFechaInicio
    );

    return {
      ...m,
      createdAtFormatted: new Date(m.created_at).toLocaleString('es-VE'),
      medioContactoLabel: medioLabels[m.medio_contacto] || 'Mail',
      telUrl: telClean ? `tel:${telClean}` : null,
      waReplyUrl: waDigits ? `https://wa.me/${waDigits}?text=${replyText}` : null,
      mailtoUrl: `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(
        `Respuesta a tu consulta - ${posadaConfig.nombre}`
      )}&body=${replyText}`,
      resolvedUnitId,
      resolvedUnitLabel,
      resolvedFechaInicio,
      resolvedFechaFin,
      canQuickApprove,
    };
  });
}

// ============================================================================
// DASHBOARD
// ============================================================================
async function renderDashboard(req, res, next) {
  try {
    const [base, unitMetrics, activePromosCount, bookingsCount, totalPhotos, recentMessages, upcomingBookings, units] =
      await Promise.all([
        getAdminBaseLocals(req, 'dashboard'),
        unidadModel.getUnitMetrics(),
        promocionModel.countActiveValidPromos(),
        disponibilidadModel.countUpcomingBookings(),
        fotoModel.countAllPhotos(),
        mensajeModel.listMessages({ filter: 'all' }),
        disponibilidadModel.listBookings({ includePast: false }),
        unidadModel.listAllUnitsSimple(),
      ]);

    const enrichedRecent = enrichMessages(recentMessages.slice(0, 5), units);

    res.render('admin/dashboard', {
      ...base,
      metrics: {
        unidadesActivas: unitMetrics.activas,
        unidadesOcultas: unitMetrics.ocultas,
        promosActivas: activePromosCount,
        fechasApartadas: bookingsCount,
        mensajesSinLeer: base.unreadCount,
        totalFotos: totalPhotos,
      },
      units,
      todayIso: new Date().toISOString().slice(0, 10),
      recentMessages: enrichedRecent,
      upcomingBookings: upcomingBookings.slice(0, 6),
    });
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// UNIDADES (HABITACIONES Y ANEXOS) + PARTES + FOTOS
// ============================================================================
async function renderUnidades(req, res, next) {
  try {
    const [base, units] = await Promise.all([
      getAdminBaseLocals(req, 'unidades'),
      unidadModel.listUnitsWithHierarchy({ onlyActive: false }),
    ]);

    res.render('admin/unidades', {
      ...base,
      units,
    });
  } catch (err) {
    next(err);
  }
}

async function createUnidad(req, res, next) {
  try {
    const { nombre, tipo, descripcion, capacidad, amenidades, is_active, sort_order } = req.body;
    if (!nombre || !String(nombre).trim()) {
      setFlash(req, 'error', 'El nombre de la unidad es obligatorio.');
      return res.redirect('/admin/unidades');
    }
    const created = await unidadModel.createUnit({
      nombre: String(nombre).trim(),
      tipo: tipo === 'anexo' ? 'anexo' : 'habitacion',
      descripcion: String(descripcion || '').trim(),
      capacidad: parseInt(capacidad, 10) || 2,
      amenidades: String(amenidades || '').trim(),
      is_active: is_active === 'on' || is_active === 'true' || is_active === true,
      sort_order: parseInt(sort_order, 10) || 0,
    });

    // Crear parte inicial por defecto para facilitar carga de fotos
    await unidadModel.createPart(created.id, {
      nombre: created.tipo === 'anexo' ? 'Anexo' : 'Dormitorio',
      descripcion: 'Espacio principal de la unidad.',
      sort_order: 1,
    });

    setFlash(req, 'success', `Unidad "${created.nombre}" creada. Ahora puedes agregar partes y fotos.`);
    return res.redirect(`/admin/unidades/${created.id}`);
  } catch (err) {
    next(err);
  }
}

async function renderUnidadDetail(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const [base, unit] = await Promise.all([
      getAdminBaseLocals(req, 'unidades'),
      unidadModel.getUnitByIdWithHierarchy(id),
    ]);

    if (!unit) {
      setFlash(req, 'error', 'La unidad solicitada no existe.');
      return res.redirect('/admin/unidades');
    }

    res.render('admin/unidad-detail', {
      ...base,
      unit,
    });
  } catch (err) {
    next(err);
  }
}

async function updateUnidad(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const { nombre, tipo, descripcion, capacidad, amenidades, is_active, sort_order } = req.body;
    await unidadModel.updateUnit(id, {
      nombre: String(nombre || '').trim(),
      tipo: tipo === 'anexo' ? 'anexo' : 'habitacion',
      descripcion: String(descripcion || '').trim(),
      capacidad: parseInt(capacidad, 10) || 2,
      amenidades: String(amenidades || '').trim(),
      is_active: is_active === 'on' || is_active === 'true' || is_active === true,
      sort_order: parseInt(sort_order, 10) || 0,
    });
    setFlash(req, 'success', 'Datos de la unidad actualizados correctamente.');
    return res.redirect(`/admin/unidades/${id}`);
  } catch (err) {
    next(err);
  }
}

async function toggleUnidad(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const updated = await unidadModel.toggleUnitActive(id);
    if (updated) {
      setFlash(
        req,
        'success',
        `"${updated.nombre}" ahora está ${updated.is_active ? 'visible en la web pública' : 'oculta del público'}.`
      );
    }
    return res.redirect(req.body.redirect || '/admin/unidades');
  } catch (err) {
    next(err);
  }
}

async function reorderUnidad(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    await unidadModel.reorderUnit(id, req.body.sort_order);
    setFlash(req, 'success', 'Orden actualizado.');
    return res.redirect('/admin/unidades');
  } catch (err) {
    next(err);
  }
}

async function deleteUnidad(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    await unidadModel.deleteUnit(id);
    setFlash(req, 'success', 'Unidad eliminada correctamente.');
    return res.redirect('/admin/unidades');
  } catch (err) {
    next(err);
  }
}

// Partes dentro de una unidad
async function createParte(req, res, next) {
  try {
    const unidadId = parseInt(req.params.unidadId, 10);
    const { nombre, descripcion, sort_order } = req.body;
    if (!nombre || !String(nombre).trim()) {
      setFlash(req, 'error', 'Indica un nombre para la parte o subcategoría.');
      return res.redirect(`/admin/unidades/${unidadId}`);
    }
    await unidadModel.createPart(unidadId, {
      nombre: String(nombre).trim(),
      descripcion: String(descripcion || '').trim(),
      sort_order: parseInt(sort_order, 10) || 0,
    });
    setFlash(req, 'success', `Subcategoría "${String(nombre).trim()}" agregada.`);
    return res.redirect(`/admin/unidades/${unidadId}`);
  } catch (err) {
    next(err);
  }
}

async function updateParte(req, res, next) {
  try {
    const partId = parseInt(req.params.partId, 10);
    const part = await unidadModel.getPartById(partId);
    if (!part) return res.redirect('/admin/unidades');

    await unidadModel.updatePart(partId, {
      nombre: String(req.body.nombre || part.nombre).trim(),
      descripcion: String(req.body.descripcion || '').trim(),
      sort_order: parseInt(req.body.sort_order, 10) || 0,
    });
    setFlash(req, 'success', 'Subcategoría actualizada.');
    return res.redirect(`/admin/unidades/${part.unidad_id}`);
  } catch (err) {
    next(err);
  }
}

async function deleteParte(req, res, next) {
  try {
    const partId = parseInt(req.params.partId, 10);
    const part = await unidadModel.getPartById(partId);
    if (!part) return res.redirect('/admin/unidades');
    await unidadModel.deletePart(partId);
    setFlash(req, 'success', 'Subcategoría y sus fotos eliminadas.');
    return res.redirect(`/admin/unidades/${part.unidad_id}`);
  } catch (err) {
    next(err);
  }
}

async function addPartePhoto(req, res, next) {
  try {
    const partId = parseInt(req.params.partId, 10);
    const part = await unidadModel.getPartById(partId);
    if (!part) return res.redirect('/admin/unidades');

    const urlOrPath = resolveUploadedOrUrl(req, 'url_o_ruta');
    if (!urlOrPath) {
      setFlash(req, 'error', 'Debes subir un archivo de imagen o ingresar una URL válida.');
      return res.redirect(`/admin/unidades/${part.unidad_id}`);
    }

    await fotoModel.createPhoto({
      parte_id: partId,
      seccion_general: null,
      url_o_ruta: urlOrPath,
      titulo: String(req.body.titulo || '').trim(),
      alt_text: String(req.body.alt_text || '').trim(),
      es_portada: req.body.es_portada === 'on' || req.body.es_portada === 'true',
      sort_order: parseInt(req.body.sort_order, 10) || 0,
    });

    setFlash(req, 'success', 'Foto agregada a la subcategoría.');
    return res.redirect(`/admin/unidades/${part.unidad_id}`);
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// GALERÍA GENERAL + OPERACIONES DE FOTOS
// ============================================================================
async function renderGaleria(req, res, next) {
  try {
    const selectedSeccion = fotoModel.VALID_SECCIONES.has(req.query.seccion)
      ? req.query.seccion
      : 'all';

    const [base, photos] = await Promise.all([
      getAdminBaseLocals(req, 'galeria'),
      fotoModel.listGeneralPhotos(selectedSeccion === 'all' ? null : selectedSeccion),
    ]);

    res.render('admin/galeria', {
      ...base,
      secciones: fotoModel.SECCIONES_GENERALES,
      selectedSeccion,
      photos,
    });
  } catch (err) {
    next(err);
  }
}

async function addGeneralPhoto(req, res, next) {
  try {
    const seccion = req.body.seccion_general;
    if (!fotoModel.VALID_SECCIONES.has(seccion)) {
      setFlash(req, 'error', 'Sección general inválida.');
      return res.redirect('/admin/galeria');
    }

    const urlOrPath = resolveUploadedOrUrl(req, 'url_o_ruta');
    if (!urlOrPath) {
      setFlash(req, 'error', 'Sube una imagen o proporciona una URL.');
      return res.redirect(`/admin/galeria?seccion=${seccion}`);
    }

    await fotoModel.createPhoto({
      parte_id: null,
      seccion_general: seccion,
      url_o_ruta: urlOrPath,
      titulo: String(req.body.titulo || '').trim(),
      alt_text: String(req.body.alt_text || '').trim(),
      es_portada: req.body.es_portada === 'on' || req.body.es_portada === 'true',
      sort_order: parseInt(req.body.sort_order, 10) || 0,
    });

    setFlash(req, 'success', 'Foto agregada a la galería general.');
    return res.redirect(`/admin/galeria?seccion=${seccion}`);
  } catch (err) {
    next(err);
  }
}

async function updatePhoto(req, res, next) {
  try {
    const photoId = parseInt(req.params.photoId, 10);
    const existing = await fotoModel.getPhotoById(photoId);
    if (!existing) {
      setFlash(req, 'error', 'Foto no encontrada.');
      return res.redirect(req.body.redirect || '/admin/galeria');
    }

    const nextUrl = resolveUploadedOrUrl(req, 'url_o_ruta') || existing.url_o_ruta;
    await fotoModel.updatePhoto(photoId, {
      url_o_ruta: nextUrl,
      titulo: String(req.body.titulo || '').trim(),
      alt_text: String(req.body.alt_text || '').trim(),
      es_portada: req.body.es_portada === 'on' || req.body.es_portada === 'true',
      sort_order: parseInt(req.body.sort_order, 10) || 0,
    });

    setFlash(req, 'success', 'Foto actualizada.');
    return res.redirect(req.body.redirect || '/admin/galeria');
  } catch (err) {
    next(err);
  }
}

async function setPhotoCover(req, res, next) {
  try {
    const photoId = parseInt(req.params.photoId, 10);
    await fotoModel.setPhotoAsCover(photoId);
    setFlash(req, 'success', 'Foto establecida como portada.');
    return res.redirect(req.body.redirect || '/admin/galeria');
  } catch (err) {
    next(err);
  }
}

async function deletePhoto(req, res, next) {
  try {
    const photoId = parseInt(req.params.photoId, 10);
    await fotoModel.deletePhoto(photoId);
    setFlash(req, 'success', 'Foto eliminada.');
    return res.redirect(req.body.redirect || '/admin/galeria');
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// PROMOCIONES
// ============================================================================
async function renderPromociones(req, res, next) {
  try {
    const [base, promos] = await Promise.all([
      getAdminBaseLocals(req, 'promociones'),
      promocionModel.listAllPromos(),
    ]);
    res.render('admin/promociones', {
      ...base,
      promos,
    });
  } catch (err) {
    next(err);
  }
}

async function createPromocion(req, res, next) {
  try {
    const { titulo, descripcion, condiciones, badge, fecha_inicio, fecha_fin, is_active, sort_order } = req.body;
    if (!titulo || !String(titulo).trim()) {
      setFlash(req, 'error', 'El título de la promoción es obligatorio.');
      return res.redirect('/admin/promociones');
    }
    if (fecha_inicio && fecha_fin && fecha_fin < fecha_inicio) {
      setFlash(req, 'error', 'La fecha fin debe ser igual o posterior a la fecha de inicio.');
      return res.redirect('/admin/promociones');
    }

    const imagenUrl = resolveUploadedOrUrl(req, 'imagen_url') || '/images/piscina-24h.jpg';

    await promocionModel.createPromo({
      titulo: String(titulo).trim(),
      descripcion: String(descripcion || '').trim(),
      condiciones: String(condiciones || '').trim(),
      badge: String(badge || 'Promo Especial').trim(),
      imagen_url: imagenUrl,
      fecha_inicio: fecha_inicio || null,
      fecha_fin: fecha_fin || null,
      is_active: is_active === 'on' || is_active === 'true',
      sort_order: parseInt(sort_order, 10) || 0,
    });

    setFlash(req, 'success', 'Promoción creada correctamente.');
    return res.redirect('/admin/promociones');
  } catch (err) {
    next(err);
  }
}

async function updatePromocion(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const existing = await promocionModel.getPromoById(id);
    if (!existing) {
      setFlash(req, 'error', 'Promoción no encontrada.');
      return res.redirect('/admin/promociones');
    }
    const { titulo, descripcion, condiciones, badge, fecha_inicio, fecha_fin, is_active, sort_order } = req.body;
    if (fecha_inicio && fecha_fin && fecha_fin < fecha_inicio) {
      setFlash(req, 'error', 'La fecha fin debe ser igual o posterior a la fecha de inicio.');
      return res.redirect('/admin/promociones');
    }
    const imagenUrl = resolveUploadedOrUrl(req, 'imagen_url') || existing.imagen_url;

    await promocionModel.updatePromo(id, {
      titulo: String(titulo || existing.titulo).trim(),
      descripcion: String(descripcion || '').trim(),
      condiciones: String(condiciones || '').trim(),
      badge: String(badge || 'Promo Especial').trim(),
      imagen_url: imagenUrl,
      fecha_inicio: fecha_inicio || null,
      fecha_fin: fecha_fin || null,
      is_active: is_active === 'on' || is_active === 'true',
      sort_order: parseInt(sort_order, 10) || 0,
    });

    setFlash(req, 'success', 'Promoción actualizada.');
    return res.redirect('/admin/promociones');
  } catch (err) {
    next(err);
  }
}

async function togglePromocion(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    const updated = await promocionModel.togglePromoActive(id);
    if (updated) {
      setFlash(req, 'success', `Promoción "${updated.titulo}" ${updated.is_active ? 'activada' : 'desactivada'}.`);
    }
    return res.redirect('/admin/promociones');
  } catch (err) {
    next(err);
  }
}

async function deletePromocion(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    await promocionModel.deletePromo(id);
    setFlash(req, 'success', 'Promoción eliminada.');
    return res.redirect('/admin/promociones');
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// CALENDARIO Y DISPONIBILIDAD
// ============================================================================
async function renderDisponibilidad(req, res, next) {
  try {
    const filterUnitId = req.query.unidad_id ? parseInt(req.query.unidad_id, 10) : null;
    const includePast = req.query.past === '1';
    const [base, units, bookings] = await Promise.all([
      getAdminBaseLocals(req, 'disponibilidad'),
      unidadModel.listAllUnitsSimple(),
      disponibilidadModel.listBookings({ unidadId: filterUnitId, includePast }),
    ]);

    const today = new Date();
    res.render('admin/disponibilidad', {
      ...base,
      units,
      bookings,
      filterUnitId,
      includePast,
      todayIso: today.toISOString().slice(0, 10),
      initialYear: today.getFullYear(),
      initialMonth: today.getMonth() + 1,
    });
  } catch (err) {
    next(err);
  }
}

async function createReservaBloqueo(req, res, next) {
  try {
    const { unidad_id, fecha_inicio, fecha_fin, estado, nota_interna } = req.body;
    if (!unidad_id || !fecha_inicio || !fecha_fin) {
      setFlash(req, 'error', 'Debes seleccionar unidad, fecha inicio y fecha fin.');
      return res.redirect('/admin/disponibilidad');
    }
    if (fecha_fin < fecha_inicio) {
      setFlash(req, 'error', 'La fecha fin debe ser igual o posterior a la fecha de inicio.');
      return res.redirect('/admin/disponibilidad');
    }

    await disponibilidadModel.createBooking({
      unidad_id,
      fecha_inicio,
      fecha_fin,
      estado,
      nota_interna: String(nota_interna || '').trim(),
    });
    setFlash(req, 'success', 'Rango de fechas apartado correctamente.');
    return res.redirect('/admin/disponibilidad');
  } catch (err) {
    next(err);
  }
}

async function blockWholePosada(req, res, next) {
  try {
    const { fecha_inicio, fecha_fin, estado, nota_interna } = req.body;
    if (!fecha_inicio || !fecha_fin) {
      setFlash(req, 'error', 'Indica fecha inicio y fecha fin para bloquear toda la posada.');
      return res.redirect('/admin/disponibilidad');
    }
    if (fecha_fin < fecha_inicio) {
      setFlash(req, 'error', 'La fecha fin debe ser igual o posterior a la fecha de inicio.');
      return res.redirect('/admin/disponibilidad');
    }

    const result = await disponibilidadModel.blockWholePosada({
      fecha_inicio,
      fecha_fin,
      estado: estado || 'reservada',
      nota_interna: String(nota_interna || 'Posada completa bloqueada').trim(),
    });

    if (result.count === 0) {
      setFlash(req, 'error', 'No hay unidades activas para bloquear.');
    } else {
      setFlash(
        req,
        'success',
        `Toda la posada bloqueada (${result.count} unidades activas marcadas del ${fecha_inicio} al ${fecha_fin}).`
      );
    }
    return res.redirect('/admin/disponibilidad');
  } catch (err) {
    next(err);
  }
}

async function updateReservaBloqueo(req, res, next) {
  const redirectUrl = req.body.redirect || '/admin/disponibilidad';
  try {
    const id = parseInt(req.params.id, 10);
    const { fecha_inicio, fecha_fin, estado, nota_interna } = req.body;
    if (fecha_fin < fecha_inicio) {
      setFlash(req, 'error', 'La fecha fin debe ser igual o posterior a la fecha de inicio.');
      return res.redirect(redirectUrl);
    }
    await disponibilidadModel.updateBooking(id, {
      fecha_inicio,
      fecha_fin,
      estado,
      nota_interna: String(nota_interna || '').trim(),
    });
    setFlash(req, 'success', 'Bloqueo actualizado correctamente.');
    return res.redirect(redirectUrl);
  } catch (err) {
    next(err);
  }
}

async function deleteReservaBloqueo(req, res, next) {
  const redirectUrl = req.body.redirect || '/admin/disponibilidad';
  try {
    const id = parseInt(req.params.id, 10);
    await disponibilidadModel.deleteBooking(id);
    setFlash(req, 'success', 'Fechas liberadas correctamente.');
    return res.redirect(redirectUrl);
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// MENSAJES
// ============================================================================
async function renderMensajes(req, res, next) {
  try {
    const filter = ['unread', 'read', 'all'].includes(req.query.filter) ? req.query.filter : 'all';
    const [base, messages, units] = await Promise.all([
      getAdminBaseLocals(req, 'mensajes'),
      mensajeModel.listMessages({ filter }),
      unidadModel.listAllUnitsSimple(),
    ]);

    const enriched = enrichMessages(messages, units);

    res.render('admin/mensajes', {
      ...base,
      filter,
      units,
      todayIso: new Date().toISOString().slice(0, 10),
      messages: enriched,
    });
  } catch (err) {
    next(err);
  }
}

async function approveMensajeReserva(req, res, next) {
  const redirectUrl = req.body.redirect || '/admin/mensajes';
  try {
    const id = parseInt(req.params.id, 10);
    const m = await mensajeModel.getMessageById(id);
    if (!m) {
      setFlash(req, 'error', 'Consulta no encontrada.');
      return res.redirect(redirectUrl);
    }
    if (m.reserva_aprobada) {
      setFlash(req, 'error', 'Esta consulta ya fue aprobada anteriormente.');
      return res.redirect(redirectUrl);
    }

    const units = await unidadModel.listAllUnitsSimple();
    const rawUnitId = String(req.body.unidad_id || '').trim();
    const fechaInicio = String(req.body.fecha_inicio || m.fecha_checkin || '').trim().slice(0, 10);
    const fechaFin = String(
      req.body.fecha_fin ||
        m.fecha_checkout ||
        (fechaInicio && m.noches ? addDaysToIso(fechaInicio, m.noches) : fechaInicio)
    )
      .trim()
      .slice(0, 10);

    let unidadTarget = rawUnitId;
    if (!unidadTarget) {
      const normInterest = String(m.unidad_interes || '').trim().toLowerCase();
      if (normInterest.includes('posada completa')) {
        unidadTarget = 'all';
      } else {
        const found = units.find((u) => String(u.nombre || '').trim().toLowerCase() === normInterest);
        if (found) unidadTarget = String(found.id);
      }
    }

    if (!unidadTarget) {
      setFlash(req, 'error', 'Selecciona una habitación (o Posada completa) para aprobar la reserva.');
      return res.redirect(redirectUrl);
    }
    if (!fechaInicio || !fechaFin) {
      setFlash(req, 'error', 'Indica la fecha de entrada y salida para aprobar la reserva.');
      return res.redirect(redirectUrl);
    }
    if (fechaFin < fechaInicio) {
      setFlash(req, 'error', 'La fecha de salida debe ser igual o posterior a la fecha de entrada.');
      return res.redirect(redirectUrl);
    }

    const conflicts = await disponibilidadModel.findConflictingBookings({
      unidadId: unidadTarget,
      fecha_inicio: fechaInicio,
      fecha_fin: fechaFin,
    });
    if (conflicts.length > 0) {
      const summaryConflict = conflicts
        .map((c) => `${c.unidad_nombre} (${c.fecha_inicio} al ${c.fecha_fin}, ${c.estado})`)
        .join('; ');
      setFlash(
        req,
        'error',
        `No se pudo aprobar: ya existen fechas bloqueadas en ese rango (${summaryConflict}).`
      );
      return res.redirect(redirectUrl);
    }

    const notaInterna =
      String(req.body.nota_interna || '').trim() ||
      `Reserva aprobada · ${m.nombre} (${m.personas} pers.) · Consulta #${m.id}`;

    let unitLabel = 'Posada completa';
    if (unidadTarget === 'all') {
      const result = await disponibilidadModel.blockWholePosada({
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin,
        estado: 'reservada',
        nota_interna: notaInterna,
      });
      if (result.count === 0) {
        setFlash(req, 'error', 'No hay habitaciones activas para reservar.');
        return res.redirect(redirectUrl);
      }
    } else {
      const unitObj = units.find((u) => String(u.id) === unidadTarget);
      if (!unitObj) {
        setFlash(req, 'error', 'La habitación seleccionada no existe.');
        return res.redirect(redirectUrl);
      }
      unitLabel = unitObj.nombre;
      await disponibilidadModel.createBooking({
        unidad_id: unitObj.id,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin,
        estado: 'reservada',
        nota_interna: notaInterna,
      });
    }

    await mensajeModel.markMessageApproved(m.id);
    setFlash(
      req,
      'success',
      `Reserva aprobada para ${m.nombre} (${unitLabel}) del ${fechaInicio} al ${fechaFin}. El calendario de disponibilidad fue actualizado.`
    );
    return res.redirect(redirectUrl);
  } catch (err) {
    next(err);
  }
}

async function toggleMensajeLeido(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    await mensajeModel.toggleMessageRead(id);
    return res.redirect(req.body.redirect || '/admin/mensajes');
  } catch (err) {
    next(err);
  }
}

async function deleteMensaje(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    await mensajeModel.deleteMessage(id);
    setFlash(req, 'success', 'Mensaje eliminado de la bandeja.');
    return res.redirect(req.body.redirect || '/admin/mensajes');
  } catch (err) {
    next(err);
  }
}

// ============================================================================
// RESPALDO / EXPORTACIÓN JSON
// ============================================================================
async function exportBackupJson(_req, res, next) {
  try {
    const payload = await backupModel.exportFullBackup();
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `posada-virgen-del-valle-respaldo-${dateStamp}.json`;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(JSON.stringify(payload, null, 2));
  } catch (err) {
    next(err);
  }
}

module.exports = {
  renderDashboard,
  renderUnidades,
  createUnidad,
  renderUnidadDetail,
  updateUnidad,
  toggleUnidad,
  reorderUnidad,
  deleteUnidad,
  createParte,
  updateParte,
  deleteParte,
  addPartePhoto,
  renderGaleria,
  addGeneralPhoto,
  updatePhoto,
  setPhotoCover,
  deletePhoto,
  renderPromociones,
  createPromocion,
  updatePromocion,
  togglePromocion,
  deletePromocion,
  renderDisponibilidad,
  createReservaBloqueo,
  blockWholePosada,
  updateReservaBloqueo,
  deleteReservaBloqueo,
  renderMensajes,
  approveMensajeReserva,
  toggleMensajeLeido,
  deleteMensaje,
  exportBackupJson,
};
