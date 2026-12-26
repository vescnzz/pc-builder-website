/**
 * Interactive Live PC Chassis Cutaway Schematic (v2.0 Clean Hover-Only).
 * 100% native SVG DOM tanpa library/gambar eksternal.
 *
 * Pembaruan v2.0:
 * - Tampilan bersih & fokus pada gambar SVG interior (TANPA teks petunjuk atau deskripsi permanen).
 * - Deskripsi/nama zona HANYA tampil sebagai tooltip halus saat mouse diarahkan (mouseenter)
 *   atau difokuskan keyboard (focus), lalu menghilang saat mouseleave/blur.
 * - Mengklik atau menekan Enter/Space pada zona mana saja membuka Slide-Over Catalog Drawer.
 */

import { el, createIcon } from './dom.js';
import { getStrings } from './i18n.js';
import { formatComponentTitle } from './format.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const COMPACT_MEDIA =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(max-width: 479px)')
    : null;

function isCompactViewport() {
  if (COMPACT_MEDIA && COMPACT_MEDIA.matches) return true;
  if (typeof window !== 'undefined' && typeof window.innerWidth === 'number' && window.innerWidth > 0) {
    return window.innerWidth <= 479;
  }
  return false;
}

function svgEl(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) {
      node.setAttribute(k, String(v));
    }
  }
  if (text !== null) {
    node.textContent = String(text);
  }
  return node;
}

function getZoneSeverity(category, build, issues) {
  const ids =
    category === 'storage'
      ? Array.isArray(build.storage)
        ? build.storage
        : []
      : build[category]
        ? [build[category]]
        : [];
  if (ids.length === 0 || !Array.isArray(issues)) return null;
  let hasWarn = false;
  for (const issue of issues) {
    if (Array.isArray(issue.parts) && ids.some((id) => issue.parts.includes(id))) {
      if (issue.severity === 'error') return 'error';
      if (issue.severity === 'warning') hasWarn = true;
    }
  }
  return hasWarn ? 'warning' : null;
}

function getZoneDisplayName(category, build, componentsById) {
  if (category === 'storage') {
    const list = Array.isArray(build.storage) ? build.storage : [];
    if (list.length === 0) return null;
    const first = componentsById.get(list[0]);
    const firstTitle = first ? formatComponentTitle(first) : list[0];
    return list.length > 1 ? `${firstTitle} +${list.length - 1}` : firstTitle;
  }
  const id = build[category];
  if (!id) return null;
  const comp = componentsById.get(id);
  return comp ? formatComponentTitle(comp) : id;
}

export function createChassisPreview({
  build,
  componentsById,
  issues,
  activeDrawerCategory,
  lastChangedCategory = null,
  variant = 'card',
  lang,
  onOpenDrawer,
  onOpen3dViewer,
}) {
  const s = getStrings(lang);

  const filledCount =
    ['cpu', 'motherboard', 'ram', 'gpu', 'psu', 'case', 'cooler'].filter((k) => Boolean(build?.[k])).length +
    (Array.isArray(build?.storage) && build.storage.length > 0 ? 1 : 0);
  const idleStatusText =
    filledCount > 0 && typeof s.chassisStatusReady === 'function'
      ? s.chassisStatusReady(filledCount, 8)
      : s.chassisStatusIdle;

  // Non-overlapping status bar below the 2D diagram (replaces floating absolute tooltip)
  const statusName = el('span', { className: 'chassis-status-name' }, idleStatusText);
  const statusAction = el('span', { className: 'chassis-status-action' }, '');
  const statusStrip = el(
    'div',
    {
      id: 'chassis-status-strip',
      className: 'chassis-status-strip',
      'aria-live': 'polite',
    },
    statusName,
    statusAction,
  );

  const showStatus = (category) => {
    const catInfo = s.categories[category] || { short: category };
    const partName = getZoneDisplayName(category, build, componentsById);
    statusName.textContent = partName ? `${catInfo.short}: ${partName}` : `${catInfo.short}: ${s.chassisEmptyZone}`;
    statusAction.textContent = partName ? s.slotReplace : s.drawerPickBtn;
    statusStrip.classList.add('chassis-status-strip--active');
  };

  const resetStatus = () => {
    statusName.textContent = idleStatusText;
    statusAction.textContent = '';
    statusStrip.classList.remove('chassis-status-strip--active');
  };

  // GPU width stays strictly inside Motherboard/Case clearance (116..206px) with zero overlap
  const gpuComp = build.gpu ? componentsById.get(build.gpu) : null;
  const gpuLengthMm = gpuComp && typeof gpuComp.specs?.length_mm === 'number' ? gpuComp.specs.length_mm : 240;
  const clampedMm = Math.min(360, Math.max(170, gpuLengthMm));
  const gpuWidthPx = Math.round(116 + ((clampedMm - 170) / 190) * 90);
  const gpuFans = gpuComp ? (gpuLengthMm > 290 ? 3 : gpuLengthMm < 175 ? 1 : 2) : 2;

  const psuComp = build.psu ? componentsById.get(build.psu) : null;
  const psuLabel = psuComp && psuComp.specs?.wattage ? `PSU ${psuComp.specs.wattage}W` : 'PSU';
  const coolerComp = build.cooler ? componentsById.get(build.cooler) : null;
  const coolerLabel = coolerComp ? (coolerComp.specs?.type === 'aio' ? 'AIO' : 'AIR') : 'COOLER';
  const storageCount = Array.isArray(build.storage) ? build.storage.length : 0;
  const storageLabel = storageCount > 0 ? `STO ${storageCount}/3` : 'STO';
  const cpuComp = build.cpu ? componentsById.get(build.cpu) : null;
  const cpuLabel = cpuComp && cpuComp.specs?.socket ? cpuComp.specs.socket : 'CPU';
  const ramComp = build.ram ? componentsById.get(build.ram) : null;
  const ramLabel = ramComp && ramComp.specs?.type ? ramComp.specs.type : 'RAM';
  const ramModules = ramComp ? Math.min(4, Math.max(1, Number(ramComp.specs?.modules) || 2)) : 0;
  const mbComp = build.motherboard ? componentsById.get(build.motherboard) : null;
  const mbLabel = mbComp && mbComp.specs?.form_factor ? mbComp.specs.form_factor : 'MB';
  const caseComp = build.case ? componentsById.get(build.case) : null;
  const rawCaseBrand = caseComp ? caseComp.brand.toUpperCase() : 'CASE';
  const caseLabel = rawCaseBrand.length > 13 ? `${rawCaseBrand.slice(0, 12)}.` : rawCaseBrand;

  const isCompactNow = () => isCompactViewport();
  const zoneEntries = [];

  const svg = svgEl('svg', {
    class: 'chassis-svg',
    viewBox: '0 0 380 272',
    role: isCompactNow() ? 'img' : 'group',
    'aria-label': s.chassisTitle,
  });

  const makeZone = (category, shapes, labelCoords, labelText) => {
    const partName = getZoneDisplayName(category, build, componentsById);
    const filled = Boolean(partName);
    const severity = getZoneSeverity(category, build, issues);
    const isActive = activeDrawerCategory === category;
    const isJustAdded =
      filled && (lastChangedCategory === category || lastChangedCategory === 'all');
    const catInfo = s.categories[category] || { label: category };
    const zoneId = `chassis-zone-${category}`;
    const zoneAriaLabel = s.chassisZoneAria(catInfo.label, partName);

    const cls = [
      'chassis-zone',
      filled ? 'chassis-zone--filled' : '',
      severity ? `chassis-zone--${severity}` : '',
      isActive ? 'chassis-zone--active' : '',
      isJustAdded ? 'chassis-zone--just-added' : '',
    ]
      .filter(Boolean)
      .join(' ');

    const g = svgEl('g', {
      id: zoneId,
      class: cls,
      'data-zone': category,
    });

    if (!isCompactNow()) {
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', zoneAriaLabel);
    }
    zoneEntries.push({ node: g, ariaLabel: zoneAriaLabel });

    for (const sh of shapes) g.appendChild(sh);
    if (labelText) {
      g.appendChild(
        svgEl(
          'text',
          {
            class: 'zone-text',
            x: labelCoords.x,
            y: labelCoords.y,
            'text-anchor': labelCoords.anchor || 'start',
          },
          labelText,
        ),
      );
    }

    const activate = () => {
      if (isCompactNow()) return;
      onOpenDrawer(category, null, zoneId);
    };
    g.addEventListener('click', (e) => {
      if (isCompactNow()) return;
      e.stopPropagation();
      activate();
    });
    g.addEventListener('keydown', (e) => {
      if (isCompactNow()) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        activate();
      }
    });
    g.addEventListener('mouseenter', (e) => {
      e.stopPropagation();
      if (!isCompactNow()) showStatus(category);
    });
    g.addEventListener('focus', (e) => {
      e.stopPropagation();
      if (!isCompactNow()) showStatus(category);
    });
    g.addEventListener('mouseleave', resetStatus);
    g.addEventListener('blur', resetStatus);

    return g;
  };

  // Outer Case frame + Front Intake column + Dedicated Bottom-Right Brand Badge Bay (148px wide, zero clipping)
  svg.appendChild(
    makeZone(
      'case',
      [
        svgEl('rect', { class: 'zone-shape', x: 10, y: 10, width: 360, height: 252, rx: 10 }),
        svgEl('rect', { class: 'zone-shape', x: 336, y: 24, width: 24, height: 170, rx: 4, opacity: '0.5' }),
        svgEl('rect', { class: 'zone-shape', x: 212, y: 208, width: 148, height: 42, rx: 5, opacity: '0.55' }),
      ],
      { x: 286, y: 233, anchor: 'middle' },
      caseLabel,
    ),
  );

  // Top Cooler bay (label cleanly separated from fins/fans)
  const coolerShapes =
    coolerComp && coolerComp.specs?.type !== 'aio'
      ? [
          svgEl('rect', { class: 'zone-shape', x: 92, y: 20, width: 126, height: 26, rx: 5 }),
          svgEl('line', { class: 'zone-shape', x1: 108, y1: 25, x2: 108, y2: 41 }),
          svgEl('line', { class: 'zone-shape', x1: 122, y1: 25, x2: 122, y2: 41 }),
          svgEl('line', { class: 'zone-shape', x1: 188, y1: 25, x2: 188, y2: 41 }),
          svgEl('line', { class: 'zone-shape', x1: 202, y1: 25, x2: 202, y2: 41 }),
        ]
      : [
          svgEl('rect', { class: 'zone-shape', x: 36, y: 20, width: 216, height: 26, rx: 5 }),
          svgEl('circle', { class: 'zone-shape', cx: 66, cy: 33, r: 7 }),
          svgEl('circle', { class: 'zone-shape', cx: 222, cy: 33, r: 7 }),
        ];

  svg.appendChild(
    makeZone(
      'cooler',
      coolerShapes,
      { x: coolerComp && coolerComp.specs?.type !== 'aio' ? 155 : 144, y: 36, anchor: 'middle' },
      coolerLabel,
    ),
  );

  // Motherboard tray (spacious 226x142 with label anchored top-left clear of CPU/RAM/GPU)
  svg.appendChild(
    makeZone(
      'motherboard',
      [svgEl('rect', { class: 'zone-shape', x: 26, y: 56, width: 226, height: 142, rx: 6 })],
      { x: 36, y: 71, anchor: 'start' },
      mbLabel,
    ),
  );

  // CPU Socket (spacious inner box fits LGA1851 / AM5 cleanly)
  svg.appendChild(
    makeZone(
      'cpu',
      [
        svgEl('rect', { class: 'zone-shape', x: 70, y: 80, width: 68, height: 48, rx: 5 }),
        svgEl('rect', { class: 'zone-shape', x: 80, y: 88, width: 48, height: 32, rx: 3 }),
      ],
      { x: 104, y: 107, anchor: 'middle' },
      cpuLabel,
    ),
  );

  // RAM 4-slot bank (clean clearance right of CPU, label centered cleanly above)
  const ramStickXs = [158, 173, 188, 203];
  const ramActiveIndices =
    ramModules === 4 ? [0, 1, 2, 3] : ramModules === 2 ? [1, 3] : ramModules === 1 ? [1] : [];
  const ramShapes = ramStickXs.map((xPos, idx) =>
    svgEl('rect', {
      class:
        ramModules > 0 && !ramActiveIndices.includes(idx)
          ? 'zone-shape zone-shape--idle'
          : 'zone-shape',
      x: xPos,
      y: 78,
      width: 10,
      height: 52,
      rx: 2,
    }),
  );

  svg.appendChild(
    makeZone(
      'ram',
      ramShapes,
      { x: 185, y: 71, anchor: 'middle' },
      ramLabel,
    ),
  );

  // GPU Shroud (taller 46px: top text row y=155 completely clear of bottom fan circles cy=174!)
  const gpuShapes = [
    svgEl('rect', { class: 'zone-shape', x: 34, y: 142, width: gpuWidthPx, height: 46, rx: 5 }),
  ];
  for (let i = 0; i < gpuFans; i += 1) {
    const fanCx = Math.round(34 + ((i + 0.5) / gpuFans) * gpuWidthPx);
    gpuShapes.push(
      svgEl('circle', {
        class: 'zone-shape',
        cx: fanCx,
        cy: 174,
        r: 7.5,
      }),
    );
  }

  svg.appendChild(
    makeZone(
      'gpu',
      gpuShapes,
      { x: 34 + Math.round(gpuWidthPx / 2), y: 156, anchor: 'middle' },
      gpuComp ? `GPU ${gpuLengthMm}mm` : 'GPU',
    ),
  );

  // Storage Bay (completely clear to the right of Motherboard)
  const storageShapes = [
    svgEl('rect', { class: 'zone-shape', x: 264, y: 72, width: 60, height: 126, rx: 5 }),
    svgEl('rect', {
      class: storageCount >= 1 ? 'zone-shape' : 'zone-shape zone-shape--idle',
      x: 271,
      y: 82,
      width: 46,
      height: 26,
      rx: 3,
    }),
    svgEl('rect', {
      class: storageCount >= 2 ? 'zone-shape' : 'zone-shape zone-shape--idle',
      x: 271,
      y: 118,
      width: 46,
      height: 26,
      rx: 3,
    }),
    svgEl('rect', {
      class: storageCount >= 3 ? 'zone-shape' : 'zone-shape zone-shape--idle',
      x: 271,
      y: 154,
      width: 46,
      height: 26,
      rx: 3,
    }),
  ];

  svg.appendChild(
    makeZone(
      'storage',
      storageShapes,
      { x: 294, y: 65, anchor: 'middle' },
      storageLabel,
    ),
  );

  // PSU Shroud (bottom-left, clean separation from bottom-right Case badge bay)
  svg.appendChild(
    makeZone(
      'psu',
      [svgEl('rect', { class: 'zone-shape', x: 26, y: 208, width: 176, height: 42, rx: 5 })],
      { x: 114, y: 233, anchor: 'middle' },
      psuLabel,
    ),
  );

  const syncInteractivityForViewport = () => {
    if (!svg.isConnected) {
      if (COMPACT_MEDIA && typeof COMPACT_MEDIA.removeEventListener === 'function') {
        COMPACT_MEDIA.removeEventListener('change', syncInteractivityForViewport);
      }
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('resize', syncInteractivityForViewport);
      }
      return;
    }
    const compact = isCompactViewport();
    svg.setAttribute('role', compact ? 'img' : 'group');
    if (compact) resetStatus();
    for (const entry of zoneEntries) {
      if (compact) {
        entry.node.removeAttribute('tabindex');
        entry.node.removeAttribute('role');
        entry.node.removeAttribute('aria-label');
      } else {
        entry.node.setAttribute('tabindex', '0');
        entry.node.setAttribute('role', 'button');
        entry.node.setAttribute('aria-label', entry.ariaLabel);
      }
    }
  };

  if (COMPACT_MEDIA && typeof COMPACT_MEDIA.addEventListener === 'function') {
    COMPACT_MEDIA.addEventListener('change', syncInteractivityForViewport);
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('resize', syncInteractivityForViewport);
  }

  const open3dBtn = onOpen3dViewer
    ? el(
        'button',
        {
          id: 'btn-open-3d-viewer',
          type: 'button',
          className: 'btn btn-accent-outline btn-sm',
          'aria-haspopup': 'dialog',
          onClick: () => onOpen3dViewer(build, null, 'btn-open-3d-viewer'),
        },
        createIcon('cube3d', 15),
        s.model3dBtn,
      )
    : null;

  if (variant === 'hero') {
    return el(
      'div',
      { className: 'chassis-stage chassis-stage--hero' },
      el(
        'div',
        { className: 'chassis-stage-bar' },
        el('span', { id: 'chassis-preview-title', className: 'chassis-card-title' }, s.chassisTitle),
        open3dBtn,
      ),
      el('div', { className: 'chassis-svg-wrap chassis-svg-wrap--hero' }, svg),
      statusStrip,
    );
  }

  return el(
    'section',
    { className: 'chassis-card', 'aria-labelledby': 'chassis-preview-title' },
    el(
      'div',
      { className: 'chassis-card-head' },
      el('h2', { id: 'chassis-preview-title', className: 'chassis-card-title' }, s.chassisTitle),
      open3dBtn,
    ),
    el('div', { className: 'chassis-svg-wrap' }, svg),
    statusStrip,
  );
}
