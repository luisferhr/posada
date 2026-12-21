(function () {
  'use strict';

  // Sidebar drawer en móvil
  const toggleBtn = document.getElementById('adminMobileToggle');
  const sidebar = document.getElementById('adminSidebar');
  if (toggleBtn && sidebar) {
    toggleBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });
    document.addEventListener('click', (e) => {
      if (
        sidebar.classList.contains('open') &&
        !sidebar.contains(e.target) &&
        !toggleBtn.contains(e.target)
      ) {
        sidebar.classList.remove('open');
      }
    });
  }

  // Confirmación en formularios destructivos
  document.querySelectorAll('form[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      const msg = form.dataset.confirm || '¿Confirmas esta acción?';
      if (!window.confirm(msg)) {
        e.preventDefault();
      }
    });
  });

  // Calendario sincronizado en /admin/disponibilidad
  const adminCal = document.getElementById('adminAvailabilityCal');
  if (adminCal) {
    const unitSelect = document.getElementById('adminCalUnit');
    const monthTitle = document.getElementById('adminCalTitle');
    const grid = document.getElementById('adminCalGrid');
    const prevBtn = document.getElementById('adminCalPrev');
    const nextBtn = document.getElementById('adminCalNext');

    const monthNames = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
    ];
    let year = parseInt(adminCal.dataset.year, 10) || new Date().getFullYear();
    let month = parseInt(adminCal.dataset.month, 10) || new Date().getMonth() + 1;

    async function renderCal() {
      const unidadId = unitSelect ? unitSelect.value : 'all';
      if (monthTitle) monthTitle.textContent = `${monthNames[month - 1]} ${year}`;
      if (grid) grid.innerHTML = '<div style="grid-column:1/-1;padding:18px;text-align:center;color:var(--neutral-40);">Cargando calendario...</div>';

      try {
        const res = await fetch(
          `/api/disponibilidad?unidadId=${encodeURIComponent(unidadId)}&year=${year}&month=${month}`
        );
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || 'Error');

        const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
        const leadingBlanks = (firstWeekday + 6) % 7;

        grid.innerHTML = '';
        for (let i = 0; i < leadingBlanks; i++) {
          const empty = document.createElement('div');
          empty.className = 'cal-cell cal-empty';
          grid.appendChild(empty);
        }

        const labels = {
          libre: 'Libre',
          parcial: 'Parcial',
          ocupada: 'Llena',
          reservada: 'Reservada',
          pendiente: 'Pendiente',
          mantenimiento: 'Mant.',
        };

        data.days.forEach((d) => {
          const cell = document.createElement('div');
          cell.className = `cal-cell cal-${d.status}`;
          const tag =
            unidadId === 'all' && d.status === 'parcial'
              ? `${d.occupiedCount}/${d.totalUnits} ocup.`
              : labels[d.status] || d.status;
          const titleInfo = (d.details || [])
            .map((x) => `${x.unidad_nombre}: ${x.estado}`)
            .join(' | ');
          cell.title = titleInfo || `${d.date}: Disponible`;
          cell.innerHTML = `<span class="cal-day-num">${d.day}</span><span class="cal-day-tag">${tag}</span>`;
          grid.appendChild(cell);
        });
      } catch (err) {
        grid.innerHTML = `<div style="grid-column:1/-1;color:var(--error);padding:12px;">${err.message}</div>`;
      }
    }

    if (unitSelect) unitSelect.addEventListener('change', renderCal);
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        month -= 1;
        if (month < 1) { month = 12; year -= 1; }
        renderCal();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        month += 1;
        if (month > 12) { month = 1; year += 1; }
        renderCal();
      });
    }

    renderCal();
  }

  // Modales interactivos en el Dashboard (/admin)
  const dashDataScript = document.getElementById('dashboardDataJson');
  if (dashDataScript) {
    let dashData = { inquiries: [], bookings: [], todayIso: '' };
    try {
      dashData = JSON.parse(dashDataScript.textContent || '{}');
    } catch (_err) {
      dashData = { inquiries: [], bookings: [], todayIso: '' };
    }

    const inquiryModal = document.getElementById('dashboardInquiryModal');
    const bookingModal = document.getElementById('dashboardBookingModal');
    const inquiriesById = new Map((dashData.inquiries || []).map((m) => [String(m.id), m]));
    const bookingsById = new Map((dashData.bookings || []).map((b) => [String(b.id), b]));

    function closeAllModals() {
      if (inquiryModal) inquiryModal.hidden = true;
      if (bookingModal) bookingModal.hidden = true;
      document.body.style.overflow = '';
    }

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', closeAllModals);
    });

    [inquiryModal, bookingModal].forEach((modal) => {
      if (!modal) return;
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeAllModals();
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllModals();
    });

    function openInquiryModal(id) {
      const m = inquiriesById.get(String(id));
      if (!m || !inquiryModal) return;

      const titleEl = document.getElementById('inqModalTitle');
      const pillEl = document.getElementById('inqModalStatusPill');
      const metaEl = document.getElementById('inqModalMeta');
      const unitEl = document.getElementById('inqModalUnit');
      const prefEl = document.getElementById('inqModalPref');
      const guestsEl = document.getElementById('inqModalGuests');
      const datesEl = document.getElementById('inqModalDates');
      const commentsWrap = document.getElementById('inqModalCommentsWrap');
      const commentsEl = document.getElementById('inqModalComments');

      const quickForm = document.getElementById('inqModalQuickApproveForm');
      const quickUnit = document.getElementById('inqQuickUnitId');
      const quickStart = document.getElementById('inqQuickStart');
      const quickEnd = document.getElementById('inqQuickEnd');

      const manualWrap = document.getElementById('inqModalManualApproveWrap');
      const manualForm = document.getElementById('inqModalManualApproveForm');
      const manualUnit = document.getElementById('inqManualUnit');
      const manualStart = document.getElementById('inqManualStart');
      const manualEnd = document.getElementById('inqManualEnd');

      const calLink = document.getElementById('inqModalCalendarLink');
      const mailLink = document.getElementById('inqModalMailLink');
      const telLink = document.getElementById('inqModalTelLink');
      const waLink = document.getElementById('inqModalWaLink');
      const toggleForm = document.getElementById('inqModalToggleReadForm');
      const toggleBtn = document.getElementById('inqModalToggleReadBtn');
      const deleteForm = document.getElementById('inqModalDeleteForm');

      if (titleEl) titleEl.textContent = m.nombre;
      if (pillEl) {
        if (m.reserva_aprobada) {
          pillEl.className = 'pill pill-eco';
          pillEl.textContent = '✓ Reserva aprobada';
        } else if (m.leido) {
          pillEl.className = 'pill pill-muted';
          pillEl.textContent = 'Leído';
        } else {
          pillEl.className = 'pill pill-amber';
          pillEl.textContent = 'Nuevo / Sin leer';
        }
      }
      if (metaEl) {
        const phoneStr = m.telefono ? ` · ${m.telefono}` : '';
        metaEl.textContent = `${m.email}${phoneStr} · Recibido: ${m.createdAtFormatted || ''}`;
      }
      if (unitEl) unitEl.textContent = m.unidad_interes || '—';
      if (prefEl) prefEl.textContent = m.medioContactoLabel || 'Mail';
      if (guestsEl) guestsEl.textContent = `${m.personas} huésped(es)`;
      if (datesEl) {
        if (m.fecha_checkin && m.fecha_checkout) {
          datesEl.textContent = `${m.fecha_checkin} → ${m.fecha_checkout}${m.noches ? ` (${m.noches} noche${m.noches === 1 ? '' : 's'})` : ''}`;
        } else if (m.fecha_checkin) {
          datesEl.textContent = `${m.fecha_checkin}${m.noches ? ` · ${m.noches} noche(s)` : ''}`;
        } else {
          datesEl.textContent = 'Por definir';
        }
      }

      if (commentsWrap && commentsEl) {
        if (m.comentarios) {
          commentsEl.textContent = m.comentarios;
          commentsWrap.hidden = false;
        } else {
          commentsWrap.hidden = true;
        }
      }

      if (calLink) calLink.hidden = !m.reserva_aprobada;

      if (quickForm) {
        if (!m.reserva_aprobada && m.canQuickApprove) {
          quickForm.action = `/admin/mensajes/${m.id}/aprobar`;
          quickForm.dataset.confirm = `¿Aprobar reserva de ${m.resolvedUnitLabel} del ${m.resolvedFechaInicio} al ${m.resolvedFechaFin} y actualizar el calendario?`;
          if (quickUnit) quickUnit.value = m.resolvedUnitId;
          if (quickStart) quickStart.value = m.resolvedFechaInicio;
          if (quickEnd) quickEnd.value = m.resolvedFechaFin;
          quickForm.hidden = false;
        } else {
          quickForm.hidden = true;
        }
      }

      if (manualWrap && manualForm) {
        if (!m.reserva_aprobada && !m.canQuickApprove) {
          manualForm.action = `/admin/mensajes/${m.id}/aprobar`;
          if (manualUnit && m.resolvedUnitId) manualUnit.value = m.resolvedUnitId;
          if (manualStart) manualStart.value = m.resolvedFechaInicio || dashData.todayIso || '';
          if (manualEnd) manualEnd.value = m.resolvedFechaFin || dashData.todayIso || '';
          manualWrap.hidden = false;
        } else {
          manualWrap.hidden = true;
        }
      }

      if (mailLink) mailLink.href = m.mailtoUrl || `mailto:${m.email}`;
      if (telLink) {
        if (m.telUrl) {
          telLink.href = m.telUrl;
          telLink.hidden = false;
        } else {
          telLink.hidden = true;
        }
      }
      if (waLink) {
        if (m.waReplyUrl) {
          waLink.href = m.waReplyUrl;
          waLink.hidden = false;
        } else {
          waLink.hidden = true;
        }
      }

      if (toggleForm && toggleBtn) {
        toggleForm.action = `/admin/mensajes/${m.id}/toggle-leido`;
        toggleBtn.textContent = m.leido ? 'Marcar sin leer' : 'Marcar leído';
      }
      if (deleteForm) {
        deleteForm.action = `/admin/mensajes/${m.id}/delete`;
      }

      inquiryModal.hidden = false;
      document.body.style.overflow = 'hidden';
    }

    function openBookingModal(id) {
      const b = bookingsById.get(String(id));
      if (!b || !bookingModal) return;

      const titleEl = document.getElementById('bkModalTitle');
      const pillEl = document.getElementById('bkModalStatusPill');
      const metaEl = document.getElementById('bkModalMeta');
      const updateForm = document.getElementById('bkModalUpdateForm');
      const deleteForm = document.getElementById('bkModalDeleteForm');
      const inicioInput = document.getElementById('bkModalInicio');
      const finInput = document.getElementById('bkModalFin');
      const estadoSelect = document.getElementById('bkModalEstado');
      const notaInput = document.getElementById('bkModalNota');

      if (titleEl) titleEl.textContent = b.unidad_nombre;
      if (pillEl) {
        pillEl.className = `pill ${
          b.estado === 'reservada'
            ? 'pill-danger'
            : b.estado === 'pendiente'
              ? 'pill-amber'
              : 'pill-muted'
        }`;
        pillEl.textContent = b.estado;
      }
      if (metaEl) metaEl.textContent = `Rango actual: ${b.fecha_inicio} → ${b.fecha_fin}`;
      if (updateForm) updateForm.action = `/admin/disponibilidad/${b.id}/update`;
      if (inicioInput) inicioInput.value = b.fecha_inicio;
      if (finInput) finInput.value = b.fecha_fin;
      if (estadoSelect) estadoSelect.value = b.estado;
      if (notaInput) notaInput.value = b.nota_interna || '';

      if (deleteForm) {
        deleteForm.action = `/admin/disponibilidad/${b.id}/delete`;
        deleteForm.dataset.confirm = `¿Liberar las fechas del ${b.fecha_inicio} al ${b.fecha_fin} para ${b.unidad_nombre}?`;
      }

      bookingModal.hidden = false;
      document.body.style.overflow = 'hidden';
    }

    // Confirmación dinámica en forms del modal que actualizan data-confirm al abrir
    const quickApproveForm = document.getElementById('inqModalQuickApproveForm');
    if (quickApproveForm) {
      quickApproveForm.addEventListener('submit', (e) => {
        const msg = quickApproveForm.dataset.confirm || '¿Confirmas aprobar esta reserva?';
        if (!window.confirm(msg)) e.preventDefault();
      });
    }
    const bkDeleteForm = document.getElementById('bkModalDeleteForm');
    if (bkDeleteForm) {
      bkDeleteForm.addEventListener('submit', (e) => {
        const msg = bkDeleteForm.dataset.confirm || '¿Liberar estas fechas?';
        if (!window.confirm(msg)) e.preventDefault();
      });
    }

    document.querySelectorAll('[data-open-inquiry]').forEach((row) => {
      const id = row.dataset.openInquiry;
      row.addEventListener('click', () => openInquiryModal(id));
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openInquiryModal(id);
        }
      });
    });

    document.querySelectorAll('[data-open-booking]').forEach((row) => {
      const id = row.dataset.openBooking;
      row.addEventListener('click', () => openBookingModal(id));
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openBookingModal(id);
        }
      });
    });
  }
})();
