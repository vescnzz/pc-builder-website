/**
 * Model 3D Casing PC Interaktif (100% Pure CSS 3D transform-style: preserve-3d + DOM native).
 * ZERO library eksternal, ZERO CDN, tanpa putaran otomatis tanpa henti (hormati prefers-reduced-motion).
 *
 * Fitur:
 * - Casing 3D 6 sisi dengan Panel Kaca Samping Tempered Glass yang bisa dibuka/tutup.
 * - Komponen 3D internal dinamis mengikuti build user:
 *   - Motherboard PCB 3D
 *   - CPU + Air Cooler menara (type === 'air') ATAU Radiator AIO atas + blok pompa (type === 'aio')
 *   - Keping RAM vertikal 1 / 2 / 4 keping (ram.specs.modules)
 *   - Kartu Grafis (GPU) horizontal dengan panjang dinamis (gpu.specs.length_mm)
 *   - Modul Storage 1-3 unit (build.storage.length)
 *   - Shroud PSU bawah menampilkan watt
 * - Drag mouse/sentuh bebas + tombol kontrol aksesibel keyboard.
 */

import { el, createIcon } from './dom.js';
import { getStrings } from './i18n.js';

export function createPcModel3d({ build, componentsById, lang }) {
  const s = getStrings(lang);

  let rotX = -14;
  let rotY = -28;
  let glassOpen = false;
  let dragging = false;
  let startX = 0;
  let startY = 0;

  const cpu = build.cpu ? componentsById.get(build.cpu) : null;
  const mb = build.motherboard ? componentsById.get(build.motherboard) : null;
  const ram = build.ram ? componentsById.get(build.ram) : null;
  const gpu = build.gpu ? componentsById.get(build.gpu) : null;
  const psu = build.psu ? componentsById.get(build.psu) : null;
  const cooler = build.cooler ? componentsById.get(build.cooler) : null;
  const storageIds = Array.isArray(build.storage) ? build.storage : [];

  const rigChildren = [
    // 6 Sisi Casing 3D
    el('div', { className: 'pc3d-face pc3d-face--back' }),
    el('div', { className: 'pc3d-face pc3d-face--top' }),
    el('div', { className: 'pc3d-face pc3d-face--bottom' }),
    el(
      'div',
      { className: 'pc3d-face pc3d-face--right' },
      el('span', { className: 'pc3d-front-fan' }),
      el('span', { className: 'pc3d-front-fan' }),
      el('span', { className: 'pc3d-front-fan' }),
    ),
    el('div', { className: 'pc3d-face pc3d-face--left' }),
  ];

  // Motherboard PCB 3D
  rigChildren.push(
    el(
      'div',
      { className: `pc3d-part pc3d-mb${mb ? ' pc3d-mb--active' : ''}` },
      mb ? `${mb.specs?.chipset || 'MB'} ${mb.specs?.form_factor || ''}` : 'MB',
    ),
  );

  // CPU & Cooler 3D (Air Cooler menara vs AIO Radiator + Pompa)
  if (cooler && cooler.specs?.type === 'aio') {
    rigChildren.push(el('div', { className: 'pc3d-part pc3d-aio-rad' }, 'AIO RADIATOR'));
    rigChildren.push(el('div', { className: 'pc3d-part pc3d-aio-pump' }, 'PUMP'));
  } else if (cooler && cooler.specs?.type === 'air') {
    rigChildren.push(
      el(
        'div',
        { className: 'pc3d-part pc3d-cooler-air' },
        cooler.specs?.height_mm ? `AIR ${cooler.specs.height_mm}mm` : 'AIR',
      ),
    );
  } else if (cpu) {
    rigChildren.push(el('div', { className: 'pc3d-part pc3d-cpu' }, cpu.specs?.socket || 'CPU'));
  }

  // Keping RAM 3D (1, 2, atau 4 keping vertikal)
  if (ram) {
    const sticks = Math.min(4, Math.max(1, Number(ram.specs?.modules) || 2));
    const bank = el(
      'div',
      { className: 'pc3d-ram-bank', title: `${ram.brand} ${ram.name}` },
      Array.from({ length: sticks }, () => el('div', { className: 'pc3d-ram-stick' })),
    );
    rigChildren.push(bank);
  }

  // GPU 3D dengan panjang dinamis sesuai length_mm
  if (gpu) {
    const mm = typeof gpu.specs?.length_mm === 'number' ? gpu.specs.length_mm : 250;
    const clampedMm = Math.min(360, Math.max(170, mm));
    const gpuW = Math.round(112 + ((clampedMm - 170) / 190) * 76);
    const gpuEl = el(
      'div',
      { className: 'pc3d-part pc3d-gpu' },
      el('span', {}, gpu.specs?.chipset || 'GPU'),
      el('div', { className: 'pc3d-gpu-fans' }, el('span', { className: 'pc3d-gpu-fan' }), el('span', { className: 'pc3d-gpu-fan' })),
    );
    gpuEl.style.width = `${gpuW}px`;
    rigChildren.push(gpuEl);
  }

  // Storage 3D (1-3 unit)
  if (storageIds.length > 0) {
    rigChildren.push(
      el(
        'div',
        { className: 'pc3d-storage-bay' },
        storageIds.slice(0, 3).map((id, idx) => {
          const st = componentsById.get(id);
          const lbl = st ? (st.specs?.interface === 'M.2' ? `M.2 #${idx + 1}` : `SSD #${idx + 1}`) : `STO #${idx + 1}`;
          return el('div', { className: 'pc3d-storage-unit' }, lbl);
        }),
      ),
    );
  }

  // PSU Shroud 3D di bawah
  rigChildren.push(
    el(
      'div',
      { className: `pc3d-part pc3d-psu${psu ? ' pc3d-psu--active' : ''}` },
      el('span', {}, 'PSU'),
      el('span', {}, psu && psu.specs?.wattage ? `${psu.specs.wattage}W ${psu.specs.efficiency || ''}` : '-'),
    ),
  );

  // Panel Kaca Samping Tempered Glass (berengsel, dapat dibuka/tutup)
  const glassPanel = el('div', { id: 'pc3d-glass-panel', className: 'pc3d-face pc3d-face--glass' });
  rigChildren.push(glassPanel);

  const rigEl = el('div', { id: 'pc3d-rig', className: 'pc3d-rig' }, ...rigChildren);

  const applyTransform = () => {
    rigEl.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
  };
  applyTransform();

  const stage = el(
    'div',
    {
      id: 'pc3d-stage',
      className: 'pc3d-stage',
      'aria-label': s.pc3dTitle,
      role: 'img',
    },
    rigEl,
  );

  // Interaksi Drag Mouse / Sentuh
  stage.addEventListener('pointerdown', (e) => {
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    rigEl.classList.add('pc3d-rig--dragging');
    if (typeof stage.setPointerCapture === 'function') {
      try { stage.setPointerCapture(e.pointerId); } catch {}
    }
  });

  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    startX = e.clientX;
    startY = e.clientY;
    rotY += dx * 0.65;
    rotX = Math.max(-40, Math.min(40, rotX - dy * 0.45));
    applyTransform();
  });

  const endDrag = () => {
    dragging = false;
    rigEl.classList.remove('pc3d-rig--dragging');
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  const glassToggleBtn = el(
    'button',
    {
      id: 'btn-3d-toggle-glass',
      type: 'button',
      className: 'btn btn-accent-outline btn-sm',
      'aria-pressed': 'false',
      onClick: () => {
        glassOpen = !glassOpen;
        glassPanel.classList.toggle('pc3d-glass--open', glassOpen);
        glassToggleBtn.setAttribute('aria-pressed', String(glassOpen));
        glassToggleBtn.textContent = glassOpen ? s.pc3dCloseGlass : s.pc3dOpenGlass;
      },
    },
    s.pc3dOpenGlass,
  );

  const controls = el(
    'div',
    { className: 'pc3d-controls', role: 'group', 'aria-label': s.pc3dTitle },
    el(
      'button',
      {
        id: 'btn-3d-rot-left',
        type: 'button',
        className: 'btn btn-sm',
        onClick: () => { rotY -= 30; applyTransform(); },
      },
      createIcon('rotateLeft', 13),
      s.pc3dRotLeft,
    ),
    el(
      'button',
      {
        id: 'btn-3d-rot-right',
        type: 'button',
        className: 'btn btn-sm',
        onClick: () => { rotY += 30; applyTransform(); },
      },
      createIcon('rotateRight', 13),
      s.pc3dRotRight,
    ),
    el(
      'button',
      {
        type: 'button',
        className: 'btn btn-sm',
        onClick: () => { rotX = -6; rotY = -88; applyTransform(); },
      },
      s.pc3dFront,
    ),
    el(
      'button',
      {
        type: 'button',
        className: 'btn btn-sm',
        onClick: () => { rotX = -8; rotY = -6; applyTransform(); },
      },
      s.pc3dSide,
    ),
    el(
      'button',
      {
        type: 'button',
        className: 'btn btn-sm',
        onClick: () => { rotX = -38; rotY = -28; applyTransform(); },
      },
      s.pc3dTop,
    ),
    glassToggleBtn,
    el(
      'button',
      {
        id: 'btn-3d-reset',
        type: 'button',
        className: 'btn btn-ghost btn-sm',
        onClick: () => {
          rotX = -14;
          rotY = -28;
          glassOpen = false;
          glassPanel.classList.remove('pc3d-glass--open');
          glassToggleBtn.setAttribute('aria-pressed', 'false');
          glassToggleBtn.textContent = s.pc3dOpenGlass;
          applyTransform();
        },
      },
      s.pc3dReset,
    ),
  );

  return el(
    'section',
    { className: 'pc3d-panel corner-frame', 'aria-labelledby': 'pc3d-title' },
    el(
      'div',
      { className: 'pc3d-head' },
      el('h3', { id: 'pc3d-title', className: 'pc3d-title' }, s.pc3dTitle),
      el('span', { className: 'pc3d-hint' }, s.pc3dHint),
    ),
    stage,
    controls,
  );
}
