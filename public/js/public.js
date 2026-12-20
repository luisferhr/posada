(function () {
  'use strict';

  // --------------------------------------------------------------------------
  // 1. Menú móvil
  // --------------------------------------------------------------------------
  const mobileBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileNavDrawer');
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      mobileBtn.setAttribute('aria-expanded', String(open));
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        mobileBtn.setAttribute('aria-expanded', 'false');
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
  // 5. Botones rápidos "Consultar Promo" y "Consultar esta unidad"
  // --------------------------------------------------------------------------
  const contactSection = document.getElementById('contacto');
  const unidadSelectForm = document.getElementById('unidad_interes');
  const comentariosField = document.getElementById('comentarios');

  document.querySelectorAll('[data-prefill-interest]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const interest = btn.dataset.prefillInterest;
      const note = btn.dataset.prefillNote || '';
      if (unidadSelectForm && interest) {
        let matched = false;
        Array.from(unidadSelectForm.options).forEach((opt) => {
          if (opt.value === interest) {
            unidadSelectForm.value = interest;
            matched = true;
          }
        });
        if (!matched) {
          const opt = document.createElement('option');
          opt.value = interest;
          opt.textContent = interest;
          unidadSelectForm.appendChild(opt);
          unidadSelectForm.value = interest;
        }
      }
      if (comentariosField && note) {
        comentariosField.value = note;
      }
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // --------------------------------------------------------------------------
  // 6. Calendario de Disponibilidad en Tiempo Real (PostgreSQL API)
  // --------------------------------------------------------------------------
  const calRoot = document.getElementById('availabilityCalendar');
  if (calRoot) {
    const unitSelector = document.getElementById('availUnitSelect');
    const monthTitle = document.getElementById('calMonthTitle');
    const calGrid = document.getElementById('calGrid');
    const prevBtn = document.getElementById('calPrevMonth');
    const nextBtn = document.getElementById('calNextMonth');
    const statusBar = document.getElementById('calStatusBar');
    const checkinInput = document.getElementById('fecha_checkin');

    const monthNames = [
      'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
      'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
    ];

    let currentYear = parseInt(calRoot.dataset.year, 10) || new Date().getFullYear();
    let currentMonth = parseInt(calRoot.dataset.month, 10) || new Date().getMonth() + 1;
    const todayIso = calRoot.dataset.today || new Date().toISOString().slice(0, 10);

    const statusLabels = {
      libre: 'Libre',
      parcial: 'Parcial',
      ocupada: 'Ocupada',
      reservada: 'Reservada',
      pendiente: 'Pendiente',
      mantenimiento: 'Mant.',
    };

    async function loadCalendar() {
      const unidadId = unitSelector ? unitSelector.value : 'all';
      if (monthTitle) {
        monthTitle.textContent = `${monthNames[currentMonth - 1]} ${currentYear}`;
      }
      if (calGrid) {
        calGrid.innerHTML = '<div style="grid-column:1/-1;padding:24px;text-align:center;color:var(--neutral-40);">Sincronizando disponibilidad...</div>';
      }

      try {
        const res = await fetch(
          `/api/disponibilidad?unidadId=${encodeURIComponent(unidadId)}&year=${currentYear}&month=${currentMonth}`
        );
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || 'Error al cargar');

        const firstWeekday = new Date(Date.UTC(currentYear, currentMonth - 1, 1)).getUTCDay();
        // Convert Sunday=0 to Monday-first offset (Mon=0..Sun=6)
        const leadingBlanks = (firstWeekday + 6) % 7;

        calGrid.innerHTML = '';
        for (let i = 0; i < leadingBlanks; i++) {
          const blank = document.createElement('div');
          blank.className = 'cal-cell cal-empty';
          calGrid.appendChild(blank);
        }

        data.days.forEach((d) => {
          const cell = document.createElement('button');
          cell.type = 'button';
          const isPast = d.date < todayIso;
          const isToday = d.date === todayIso;
          cell.className = `cal-cell cal-${d.status}${isPast ? ' cal-past' : ''}${isToday ? ' cal-today' : ''}`;
          cell.disabled = isPast;

          let shortLabel = statusLabels[d.status] || d.status;
          if (unidadId === 'all' && d.status === 'parcial') {
            shortLabel = `${d.availableCount}/${d.totalUnits} libre`;
          }

          cell.innerHTML = `
            <span class="cal-day-num">${d.day}</span>
            <span class="cal-day-tag">${shortLabel}</span>
          `;

          cell.addEventListener('click', () => {
            if (isPast) return;
            if (d.status === 'libre' || d.status === 'parcial') {
              if (checkinInput) checkinInput.value = d.date;
              if (statusBar) {
                statusBar.innerHTML = `<strong>${d.date}:</strong> ${
                  d.status === 'libre'
                    ? 'Disponible. Fecha seleccionada para tu consulta de reserva.'
                    : `Disponibilidad parcial (${d.availableCount} de ${d.totalUnits} unidades libres). Fecha prellenada en el formulario.`
                } <a href="#contacto" style="color:var(--ambar-dorado);font-weight:600;">Ir al formulario →</a>`;
              }
            } else if (statusBar) {
              const detailText = (d.details || [])
                .map((x) => `${x.unidad_nombre} (${x.estado})`)
                .join(', ');
              statusBar.innerHTML = `<strong>${d.date}:</strong> Fecha no disponible (${detailText || shortLabel}). Elige un día en turquesa para consultar.`;
            }
          });

          calGrid.appendChild(cell);
        });

        if (statusBar) {
          const selectedLabel = unitSelector
            ? unitSelector.options[unitSelector.selectedIndex].textContent
            : 'Posada completa';
          statusBar.textContent = `Mostrando disponibilidad en tiempo real para: ${selectedLabel}. Haz clic en una fecha libre para prellenar tu check-in.`;
        }
      } catch (err) {
        if (calGrid) {
          calGrid.innerHTML = `<div style="grid-column:1/-1;padding:20px;color:var(--error);">No se pudo cargar el calendario (${err.message}).</div>`;
        }
      }
    }

    if (unitSelector) unitSelector.addEventListener('change', loadCalendar);
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        currentMonth -= 1;
        if (currentMonth < 1) {
          currentMonth = 12;
          currentYear -= 1;
        }
        loadCalendar();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        currentMonth += 1;
        if (currentMonth > 12) {
          currentMonth = 1;
          currentYear += 1;
        }
        loadCalendar();
      });
    }

    // Permitir abrir calendario directamente filtrado por una unidad desde su tarjeta
    document.querySelectorAll('[data-check-unit-avail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.checkUnitAvail;
        if (unitSelector && uid) {
          unitSelector.value = uid;
          loadCalendar();
        }
        document.getElementById('disponibilidad')?.scrollIntoView({ behavior: 'smooth' });
      });
    });

    loadCalendar();
  }

  // --------------------------------------------------------------------------
  // 7. Formulario de Contacto / Consulta de Reserva
  // --------------------------------------------------------------------------
  const contactForm = document.getElementById('contactForm');
  const feedbackBox = document.getElementById('contactFeedback');

  if (contactForm && feedbackBox) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const originalText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando consulta...';
      }

      const payload = Object.fromEntries(new FormData(contactForm).entries());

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

        feedbackBox.className = 'form-feedback form-feedback-success show';
        feedbackBox.innerHTML = `
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
            <span class="pill pill-eco">Confirmado</span>
            <strong style="font-size:18px;">Mensaje enviado</strong>
          </div>
          <p style="margin:0;font-size:14px;">${data.detail || 'Recibimos tu consulta de reserva en Posada Eco Turística Virgen del Valle.'}</p>
          <div class="feedback-actions">
            <a href="${data.whatsappUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-eco btn-sm">
              Continuar por WhatsApp (+58 412 7035925)
            </a>
          </div>
        `;
        contactForm.reset();
      } catch (err) {
        feedbackBox.className = 'form-feedback form-feedback-error show';
        feedbackBox.innerHTML = `<strong>No se pudo enviar el mensaje:</strong> ${err.message}`;
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
        }
      }
    });
  }
})();
