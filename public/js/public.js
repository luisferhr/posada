(function () {
  'use strict';

  // --------------------------------------------------------------------------
  // 1. Header transparente sobre el hero + menú móvil
  // --------------------------------------------------------------------------
  const siteHeader = document.querySelector('.site-header');
  const mobileBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileNavDrawer');

  function syncHeaderScrollState() {
    if (!siteHeader) return;
    siteHeader.classList.toggle('scrolled', window.scrollY > 40);
  }
  if (siteHeader) {
    syncHeaderScrollState();
    window.addEventListener('scroll', syncHeaderScrollState, { passive: true });
  }

  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      mobileBtn.setAttribute('aria-expanded', String(open));
      if (siteHeader) siteHeader.classList.toggle('menu-open', open);
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        mobileBtn.setAttribute('aria-expanded', 'false');
        if (siteHeader) siteHeader.classList.remove('menu-open');
      });
    });
  }

  // --------------------------------------------------------------------------
  // 2. Lightbox accesible
  // --------------------------------------------------------------------------
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightboxImg');
  const lbTitle = document.getElementById('lightboxTitle');
  const lbAlt = document.getElementById('lightboxAlt');
  const lbCounter = document.getElementById('lightboxCounter');
  const lbPrev = document.getElementById('lightboxPrev');
  const lbNext = document.getElementById('lightboxNext');
  const lbClose = document.getElementById('lightboxClose');

  let lbItems = [];
  let lbIndex = 0;

  function renderLightbox() {
    if (!lbItems.length) return;
    const item = lbItems[lbIndex];
    lbImg.src = item.src;
    lbImg.alt = item.alt || item.title || 'Foto de Posada Virgen del Valle';
    lbTitle.textContent = item.title || 'Posada Eco Turística Virgen del Valle';
    lbAlt.textContent = item.subtitle || item.alt || '';
    lbCounter.textContent = `${lbIndex + 1} / ${lbItems.length}`;
    if (lbPrev) lbPrev.style.display = lbItems.length > 1 ? 'inline-flex' : 'none';
    if (lbNext) lbNext.style.display = lbItems.length > 1 ? 'inline-flex' : 'none';
  }

  function openLightbox(items, startIndex = 0) {
    if (!lightbox || !items.length) return;
    lbItems = items;
    lbIndex = Math.max(0, Math.min(startIndex, items.length - 1));
    renderLightbox();
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
  }

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) {
    lbPrev.addEventListener('click', () => {
      lbIndex = (lbIndex - 1 + lbItems.length) % lbItems.length;
      renderLightbox();
    });
  }
  if (lbNext) {
    lbNext.addEventListener('click', () => {
      lbIndex = (lbIndex + 1) % lbItems.length;
      renderLightbox();
    });
  }
  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (!lightbox || !lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft' && lbItems.length > 1) {
      lbIndex = (lbIndex - 1 + lbItems.length) % lbItems.length;
      renderLightbox();
    }
    if (e.key === 'ArrowRight' && lbItems.length > 1) {
      lbIndex = (lbIndex + 1) % lbItems.length;
      renderLightbox();
    }
  });

  // --------------------------------------------------------------------------
  // 3. Habitaciones y Anexos: tabs por parte + cambio de foto + lightbox
  // --------------------------------------------------------------------------
  document.querySelectorAll('[data-unit-card]').forEach((card) => {
    const mainPhotoBtn = card.querySelector('[data-unit-main-photo]');
    const mainImg = mainPhotoBtn ? mainPhotoBtn.querySelector('img') : null;
    const tabs = card.querySelectorAll('[data-part-tab]');
    const panels = card.querySelectorAll('[data-part-panel]');

    function collectUnitPhotos() {
      const photos = [];
      card.querySelectorAll('[data-part-thumb]').forEach((btn) => {
        photos.push({
          src: btn.dataset.src,
          title: btn.dataset.title,
          alt: btn.dataset.alt,
          subtitle: btn.dataset.subtitle,
        });
      });
      if (!photos.length && mainImg) {
        photos.push({ src: mainImg.src, title: mainImg.alt, alt: mainImg.alt });
      }
      return photos;
    }

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const targetId = tab.dataset.partTab;
        tabs.forEach((t) => t.classList.toggle('active', t === tab));
        panels.forEach((p) => {
          const isMatch = p.dataset.partPanel === targetId;
          p.classList.toggle('active', isMatch);
          if (isMatch) {
            const firstThumb = p.querySelector('[data-part-thumb]');
            if (firstThumb && mainImg) {
              mainImg.src = firstThumb.dataset.src;
              mainImg.alt = firstThumb.dataset.alt || firstThumb.dataset.title || '';
              p.querySelectorAll('[data-part-thumb]').forEach((b, idx) =>
                b.classList.toggle('active', idx === 0)
              );
            }
          }
        });
      });
    });

    card.querySelectorAll('[data-part-thumb]').forEach((thumb) => {
      thumb.addEventListener('click', () => {
        if (mainImg) {
          mainImg.src = thumb.dataset.src;
          mainImg.alt = thumb.dataset.alt || thumb.dataset.title || '';
        }
        const siblingPanel = thumb.closest('[data-part-panel]');
        if (siblingPanel) {
          siblingPanel.querySelectorAll('[data-part-thumb]').forEach((b) =>
            b.classList.toggle('active', b === thumb)
          );
        }
      });
    });

    if (mainPhotoBtn && mainImg) {
      mainPhotoBtn.addEventListener('click', () => {
        const photos = collectUnitPhotos();
        const currentPath = new URL(mainImg.src, window.location.origin).pathname;
        const idx = Math.max(
          0,
          photos.findIndex((p) => p.src === currentPath || mainImg.src.endsWith(p.src))
        );
        openLightbox(photos, idx);
      });
    }
  });

  // --------------------------------------------------------------------------
  // 4. Galería General: filtros por sección + lightbox
  // --------------------------------------------------------------------------
  const galleryFilters = document.querySelectorAll('[data-gallery-filter]');
  const galleryItems = Array.from(document.querySelectorAll('[data-gallery-item]'));

  galleryFilters.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.galleryFilter;
      galleryFilters.forEach((b) => b.classList.toggle('active', b === btn));
      galleryItems.forEach((item) => {
        const match = cat === 'all' || item.dataset.category === cat;
        item.classList.toggle('hidden', !match);
      });
    });
  });

  galleryItems.forEach((item) => {
    item.addEventListener('click', () => {
      const visible = galleryItems.filter((el) => !el.classList.contains('hidden'));
      const photos = visible.map((el) => ({
        src: el.dataset.src,
        title: el.dataset.title,
        alt: el.dataset.alt,
        subtitle: el.dataset.subtitle,
      }));
      const idx = visible.indexOf(item);
      openLightbox(photos, Math.max(0, idx));
    });
  });

  // --------------------------------------------------------------------------
  // 5. Utilidades y botones rápidos de Promociones
  // --------------------------------------------------------------------------
  const summaryComentariosField = document.getElementById('summary_comentarios');

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  document.querySelectorAll('[data-prefill-interest]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const note = btn.dataset.prefillNote || '';
      if (summaryComentariosField && note) {
        summaryComentariosField.value = note;
      }
      const calStatus = document.getElementById('calStatusBar');
      if (calStatus && note) {
        calStatus.innerHTML = `<strong>Promoción seleccionada:</strong> Elige tu habitación y haz clic en la fecha de entrada y salida para enviar tu consulta con esta promoción.`;
      }
      document.getElementById('disponibilidad')?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // --------------------------------------------------------------------------
  // 6. Calendario de Disponibilidad por Habitación (Radio + Preferencia de contacto + Entrada/Salida + Resumen)
  // --------------------------------------------------------------------------
  const calRoot = document.getElementById('availabilityCalendar');
  if (calRoot) {
    const unitRadios = Array.from(document.querySelectorAll('input[name="availUnit"]'));
    const unitRadioLabels = Array.from(document.querySelectorAll('[data-unit-radio-label]'));
    const contactPrefRadios = Array.from(document.querySelectorAll('input[name="medio_contacto"]'));
    const contactPrefLabels = Array.from(document.querySelectorAll('[data-contact-pref-label]'));
    const activeUnitBadge = document.getElementById('calActiveUnitBadge');
    const monthTitle = document.getElementById('calMonthTitle');
    const calGrid = document.getElementById('calGrid');
    const prevBtn = document.getElementById('calPrevMonth');
    const nextBtn = document.getElementById('calNextMonth');
    const statusBar = document.getElementById('calStatusBar');

    const rangeStartPill = document.getElementById('rangeStartPill');
    const rangeEndPill = document.getElementById('rangeEndPill');
    const rangeStartValue = document.getElementById('rangeStartValue');
    const rangeEndValue = document.getElementById('rangeEndValue');
    const clearDatesBtn = document.getElementById('calClearDates');

    const summaryCard = document.getElementById('availInquirySummary');
    const summaryUnitName = document.getElementById('summaryUnitName');
    const summaryUnitCap = document.getElementById('summaryUnitCap');
    const summaryCheckin = document.getElementById('summaryCheckin');
    const summaryCheckout = document.getElementById('summaryCheckout');
    const summaryNights = document.getElementById('summaryNights');
    const summaryContactPref = document.getElementById('summaryContactPref');
    const summaryEditDatesBtn = document.getElementById('summaryEditDatesBtn');
    const summaryForm = document.getElementById('availSummaryForm');
    const summaryFeedback = document.getElementById('availSummaryFeedback');
    const summaryPersonasInput = document.getElementById('summary_personas');
    const summaryTelefonoInput = document.getElementById('summary_telefono');
    const summaryTelefonoLabel = document.getElementById('summaryTelefonoLabel');

    const monthNames = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
    ];

    const contactPrefLabelsMap = {
      mail: 'Mail',
      llamada: 'Llamada',
      whatsapp: 'WhatsApp',
    };

    let currentYear = parseInt(calRoot.dataset.year, 10) || new Date().getFullYear();
    let currentMonth = parseInt(calRoot.dataset.month, 10) || new Date().getMonth() + 1;
    const todayIso = calRoot.dataset.today || new Date().toISOString().slice(0, 10);

    let selectedCheckIn = null;
    let selectedCheckOut = null;
    let currentMonthDays = [];
    const monthDaysCache = new Map();

    const statusLabels = {
      libre: 'Libre',
      ocupada: 'Ocupada',
      reservada: 'Reservada',
      pendiente: 'Pendiente',
      mantenimiento: 'Mant.',
    };

    function formatDateHuman(iso) {
      if (!iso) return '';
      const [y, m, d] = iso.split('-');
      return `${d}/${m}/${y}`;
    }

    function diffNights(startIso, endIso) {
      const ms = Date.parse(`${endIso}T00:00:00Z`) - Date.parse(`${startIso}T00:00:00Z`);
      return Math.max(1, Math.round(ms / 86400000));
    }

    function getSelectedUnit() {
      const checked = unitRadios.find((r) => r.checked) || unitRadios[0];
      if (!checked) return null;
      return {
        id: checked.value,
        name: checked.dataset.unitName || 'Habitación seleccionada',
        capacity: parseInt(checked.dataset.unitCapacity, 10) || 20,
        type: checked.dataset.unitType || 'Habitación',
      };
    }

    function getSelectedContactPref() {
      const checked = contactPrefRadios.find((r) => r.checked) || contactPrefRadios[0];
      return checked ? checked.value : 'mail';
    }

    function syncContactPrefStyles() {
      const pref = getSelectedContactPref();
      contactPrefLabels.forEach((lbl) => {
        const input = lbl.querySelector('input[type="radio"]');
        lbl.classList.toggle('selected', Boolean(input && input.checked));
      });
      if (summaryContactPref) {
        summaryContactPref.textContent = contactPrefLabelsMap[pref] || 'Mail';
      }
      const needsPhone = pref === 'llamada' || pref === 'whatsapp';
      if (summaryTelefonoInput) {
        summaryTelefonoInput.required = needsPhone;
      }
      if (summaryTelefonoLabel) {
        summaryTelefonoLabel.textContent = needsPhone
          ? `Teléfono / WhatsApp * (para ${contactPrefLabelsMap[pref]})`
          : 'Teléfono / WhatsApp';
      }
    }

    function syncRadioCardStyles() {
      unitRadioLabels.forEach((lbl) => {
        const input = lbl.querySelector('input[type="radio"]');
        lbl.classList.toggle('selected', Boolean(input && input.checked));
      });
      const unit = getSelectedUnit();
      if (unit && activeUnitBadge) {
        activeUnitBadge.textContent = unit.name;
      }
      if (unit && summaryPersonasInput) {
        summaryPersonasInput.max = String(unit.capacity);
        const currentVal = parseInt(summaryPersonasInput.value, 10) || 2;
        if (currentVal > unit.capacity) {
          summaryPersonasInput.value = String(unit.capacity);
        }
      }
    }

    function updateRangeIndicators() {
      if (rangeStartValue) {
        rangeStartValue.textContent = selectedCheckIn
          ? formatDateHuman(selectedCheckIn)
          : '1er clic en el calendario';
      }
      if (rangeEndValue) {
        rangeEndValue.textContent = selectedCheckOut
          ? formatDateHuman(selectedCheckOut)
          : selectedCheckIn
            ? 'Ahora elige fecha de salida'
            : '2do clic en el calendario';
      }
      if (rangeStartPill) rangeStartPill.classList.toggle('active', Boolean(selectedCheckIn));
      if (rangeEndPill) rangeEndPill.classList.toggle('active', Boolean(selectedCheckOut));
      if (clearDatesBtn) clearDatesBtn.hidden = !selectedCheckIn;
    }

    function hideSummary() {
      if (summaryCard) summaryCard.hidden = true;
      if (summaryFeedback) {
        summaryFeedback.className = 'form-feedback';
        summaryFeedback.innerHTML = '';
      }
    }

    function showSummary({ scroll = false } = {}) {
      const unit = getSelectedUnit();
      if (!summaryCard || !unit || !selectedCheckIn || !selectedCheckOut) return;
      const nights = diffNights(selectedCheckIn, selectedCheckOut);

      if (summaryUnitName) summaryUnitName.textContent = unit.name;
      if (summaryUnitCap) summaryUnitCap.textContent = `${unit.type} · Hasta ${unit.capacity} personas`;
      if (summaryCheckin) summaryCheckin.textContent = formatDateHuman(selectedCheckIn);
      if (summaryCheckout) summaryCheckout.textContent = formatDateHuman(selectedCheckOut);
      if (summaryNights) summaryNights.textContent = `${nights} noche${nights === 1 ? '' : 's'}`;
      syncContactPrefStyles();

      summaryCard.hidden = false;
      if (scroll) {
        summaryCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    function clearSelectedDates({ keepStatus = false } = {}) {
      selectedCheckIn = null;
      selectedCheckOut = null;
      updateRangeIndicators();
      hideSummary();
      renderCalendarDays();
      if (!keepStatus && statusBar) {
        const unit = getSelectedUnit();
        statusBar.textContent = unit
          ? `Mostrando disponibilidad de ${unit.name}. Haz clic en un día libre para la fecha de entrada y luego otro para la fecha de salida.`
          : 'Selecciona una habitación para ver su disponibilidad.';
      }
    }

    async function fetchMonthDays(unitId, year, month) {
      const key = `${unitId}:${year}-${month}`;
      const res = await fetch(
        `/api/disponibilidad?unidadId=${encodeURIComponent(unitId)}&year=${year}&month=${month}`
      );
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Error al cargar');
      monthDaysCache.set(key, data.days);
      return data.days;
    }

    async function isRangeAvailable(unitId, startIso, endIso) {
      const [startY, startM] = startIso.split('-').map(Number);
      const [endY, endM] = endIso.split('-').map(Number);

      let y = startY;
      let m = startM;
      const allDays = [];

      while (y < endY || (y === endY && m <= endM)) {
        const key = `${unitId}:${y}-${m}`;
        let days = monthDaysCache.get(key);
        if (!days) {
          days = await fetchMonthDays(unitId, y, m);
        }
        allDays.push(...days);
        m += 1;
        if (m > 12) {
          m = 1;
          y += 1;
        }
      }

      for (const dayObj of allDays) {
        if (dayObj.date >= startIso && dayObj.date <= endIso && dayObj.status !== 'libre') {
          return false;
        }
      }
      return true;
    }

    function renderCalendarDays() {
      if (!calGrid) return;
      const firstWeekday = new Date(Date.UTC(currentYear, currentMonth - 1, 1)).getUTCDay();
      const leadingBlanks = (firstWeekday + 6) % 7;

      calGrid.innerHTML = '';
      for (let i = 0; i < leadingBlanks; i++) {
        const blank = document.createElement('div');
        blank.className = 'cal-cell cal-empty';
        calGrid.appendChild(blank);
      }

      currentMonthDays.forEach((d) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        const isPast = d.date < todayIso;
        const isToday = d.date === todayIso;
        const isStart = selectedCheckIn && d.date === selectedCheckIn;
        const isEnd = selectedCheckOut && d.date === selectedCheckOut;
        const isBetween =
          selectedCheckIn && selectedCheckOut && d.date > selectedCheckIn && d.date < selectedCheckOut;

        const classes = [`cal-cell`, `cal-${d.status}`];
        if (isPast) classes.push('cal-past');
        if (isToday) classes.push('cal-today');
        if (isStart) classes.push('cal-range-start');
        if (isEnd) classes.push('cal-range-end');
        if (isBetween) classes.push('cal-range-between');

        cell.className = classes.join(' ');
        cell.disabled = isPast;

        const shortLabel = statusLabels[d.status] || d.status;
        const badgeHtml = isStart
          ? '<span class="cal-range-badge">Entrada</span>'
          : isEnd
            ? '<span class="cal-range-badge">Salida</span>'
            : '';

        cell.innerHTML = `
          <span class="cal-day-top">
            <span class="cal-day-num">${d.day}</span>
            ${badgeHtml}
          </span>
          <span class="cal-day-tag">${shortLabel}</span>
        `;

        cell.addEventListener('click', () => handleDayClick(d, isPast));
        calGrid.appendChild(cell);
      });
    }

    async function handleDayClick(d, isPast) {
      if (isPast) return;
      const unit = getSelectedUnit();
      if (!unit) return;

      if (d.status !== 'libre') {
        if (statusBar) {
          const label = statusLabels[d.status] || d.status;
          statusBar.innerHTML = `<strong>${formatDateHuman(d.date)}:</strong> No disponible (${escapeHtml(label)}) para <strong>${escapeHtml(unit.name)}</strong>. Selecciona un día marcado como <strong>Libre</strong>.`;
        }
        return;
      }

      if (!selectedCheckIn || (selectedCheckIn && selectedCheckOut)) {
        selectedCheckIn = d.date;
        selectedCheckOut = null;
        hideSummary();
        updateRangeIndicators();
        renderCalendarDays();
        if (statusBar) {
          statusBar.innerHTML = `<strong>Entrada: ${formatDateHuman(selectedCheckIn)}.</strong> Ahora haz clic en una fecha posterior libre para elegir la <strong>fecha de salida</strong>.`;
        }
        return;
      }

      if (d.date <= selectedCheckIn) {
        selectedCheckIn = d.date;
        selectedCheckOut = null;
        hideSummary();
        updateRangeIndicators();
        renderCalendarDays();
        if (statusBar) {
          statusBar.innerHTML = `<strong>Nueva entrada: ${formatDateHuman(selectedCheckIn)}.</strong> Ahora haz clic en una fecha posterior libre para elegir la <strong>fecha de salida</strong>.`;
        }
        return;
      }

      try {
        const available = await isRangeAvailable(unit.id, selectedCheckIn, d.date);
        if (!available) {
          if (statusBar) {
            statusBar.innerHTML = `<strong>Rango no disponible:</strong> Hay fechas ocupadas entre el ${formatDateHuman(selectedCheckIn)} y el ${formatDateHuman(d.date)} en <strong>${escapeHtml(unit.name)}</strong>. Elige otra fecha de salida.`;
          }
          return;
        }
      } catch (err) {
        if (statusBar) {
          statusBar.textContent = `No se pudo validar el rango seleccionado (${err.message}).`;
        }
        return;
      }

      selectedCheckOut = d.date;
      const nights = diffNights(selectedCheckIn, selectedCheckOut);
      updateRangeIndicators();
      renderCalendarDays();
      showSummary({ scroll: true });
      if (statusBar) {
        statusBar.innerHTML = `<strong>Rango seleccionado:</strong> del ${formatDateHuman(selectedCheckIn)} al ${formatDateHuman(selectedCheckOut)} (${nights} noche${nights === 1 ? '' : 's'}) en <strong>${escapeHtml(unit.name)}</strong>. Completa tus datos en el resumen inferior para enviar tu consulta.`;
      }
    }

    async function loadCalendar({ preserveDates = false } = {}) {
      const unit = getSelectedUnit();
      syncRadioCardStyles();

      if (monthTitle) {
        monthTitle.textContent = `${monthNames[currentMonth - 1]} ${currentYear}`;
      }
      if (!unit) {
        if (calGrid) {
          calGrid.innerHTML = '<div style="grid-column:1/-1;padding:24px;text-align:center;color:var(--neutral-40);">No hay habitaciones activas disponibles.</div>';
        }
        return;
      }

      if (!preserveDates) {
        selectedCheckIn = null;
        selectedCheckOut = null;
        updateRangeIndicators();
        hideSummary();
      }

      if (calGrid) {
        calGrid.innerHTML = '<div style="grid-column:1/-1;padding:24px;text-align:center;color:var(--neutral-40);">Sincronizando disponibilidad...</div>';
      }

      try {
        currentMonthDays = await fetchMonthDays(unit.id, currentYear, currentMonth);
        renderCalendarDays();

        if (statusBar && !selectedCheckIn) {
          statusBar.textContent = `Mostrando disponibilidad de ${unit.name}. Haz clic en un día libre para la fecha de entrada y luego otro para la fecha de salida.`;
        }
      } catch (err) {
        if (calGrid) {
          calGrid.innerHTML = `<div style="grid-column:1/-1;padding:20px;color:var(--error);">No se pudo cargar el calendario (${escapeHtml(err.message)}).</div>`;
        }
      }
    }

    function selectUnitById(unitId) {
      const targetRadio = unitRadios.find((r) => r.value === String(unitId));
      if (!targetRadio) return false;
      targetRadio.checked = true;
      monthDaysCache.clear();
      loadCalendar({ preserveDates: false });
      return true;
    }

    unitRadios.forEach((radio) => {
      radio.addEventListener('change', () => {
        monthDaysCache.clear();
        loadCalendar({ preserveDates: false });
      });
    });

    contactPrefRadios.forEach((radio) => {
      radio.addEventListener('change', syncContactPrefStyles);
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        currentMonth -= 1;
        if (currentMonth < 1) {
          currentMonth = 12;
          currentYear -= 1;
        }
        loadCalendar({ preserveDates: true });
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        currentMonth += 1;
        if (currentMonth > 12) {
          currentMonth = 1;
          currentYear += 1;
        }
        loadCalendar({ preserveDates: true });
      });
    }

    if (clearDatesBtn) {
      clearDatesBtn.addEventListener('click', () => clearSelectedDates());
    }

    if (summaryEditDatesBtn) {
      summaryEditDatesBtn.addEventListener('click', () => {
        clearSelectedDates();
        calRoot.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }

    // Selección desde la sección de Habitaciones y Anexos
    document.querySelectorAll('[data-check-unit-avail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.checkUnitAvail;
        if (uid) {
          selectUnitById(uid);
        }
        document.getElementById('disponibilidad')?.scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Envío de consulta desde el resumen de disponibilidad
    if (summaryForm && summaryFeedback) {
      summaryForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const unit = getSelectedUnit();
        if (!unit || !selectedCheckIn || !selectedCheckOut) {
          summaryFeedback.className = 'form-feedback form-feedback-error show';
          summaryFeedback.innerHTML = '<strong>Faltan datos:</strong> Selecciona primero una habitación, la fecha de entrada y la fecha de salida en el calendario.';
          return;
        }

        const submitBtn = summaryForm.querySelector('button[type="submit"]');
        const originalText = submitBtn ? submitBtn.textContent : '';
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Enviando consulta...';
        }

        const formData = Object.fromEntries(new FormData(summaryForm).entries());
        const nights = diffNights(selectedCheckIn, selectedCheckOut);
        const medioContacto = getSelectedContactPref();
        const payload = {
          nombre: formData.nombre,
          email: formData.email,
          telefono: formData.telefono,
          medio_contacto: medioContacto,
          unidad_interes: unit.name,
          personas: formData.personas,
          fecha_checkin: selectedCheckIn,
          fecha_checkout: selectedCheckOut,
          noches: nights,
          comentarios: formData.comentarios,
        };

        try {
          const res = await fetch('/api/mensajes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload),
          });
          const data = await res.json();

          if (!res.ok || !data.ok) {
            throw new Error(data.error || 'No se pudo enviar tu consulta.');
          }

          const medioLabel = contactPrefLabelsMap[medioContacto] || 'Mail';
          summaryFeedback.className = 'form-feedback form-feedback-success show';
          summaryFeedback.innerHTML = `
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;flex-wrap:wrap;">
              <span class="pill pill-eco">Consulta enviada</span>
              <strong style="font-size:18px;">¡Recibimos tu solicitud!</strong>
            </div>
            <p style="margin:0 0 8px;font-size:14px;">${escapeHtml(data.detail)}</p>
            <p style="margin:0;font-size:13px;opacity:0.9;">
              <strong>${escapeHtml(unit.name)}</strong> · Entrada: <span class="mono">${formatDateHuman(selectedCheckIn)}</span> · Salida: <span class="mono">${formatDateHuman(selectedCheckOut)}</span> (${nights} noche${nights === 1 ? '' : 's'}) · Contacto preferido: <strong>${escapeHtml(medioLabel)}</strong>
            </p>
            <div class="feedback-actions">
              <a href="${escapeHtml(data.mailtoUrl)}" class="btn btn-outline btn-sm">
                Responder / Enviar por Correo
              </a>
              <a href="${escapeHtml(data.whatsappUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-eco btn-sm">
                Responder / Enviar por WhatsApp
              </a>
            </div>
          `;
          summaryForm.reset();
          if (summaryPersonasInput) {
            summaryPersonasInput.value = String(Math.min(2, unit.capacity));
          }
          syncContactPrefStyles();
        } catch (err) {
          summaryFeedback.className = 'form-feedback form-feedback-error show';
          summaryFeedback.innerHTML = `<strong>No se pudo enviar la consulta:</strong> ${escapeHtml(err.message)}`;
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
          }
        }
      });
    }

    syncContactPrefStyles();
    updateRangeIndicators();
    loadCalendar({ preserveDates: false });
  }
})();
