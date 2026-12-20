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
})();
