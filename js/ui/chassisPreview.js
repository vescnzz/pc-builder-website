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

  // Tooltip hover-only (tersembunyi penuh saat tidak hover/fokus)
  const tooltipName = el('span', { className: 'chassis-tooltip-name' }, '');
  const tooltipAction = el('span', { className: 'chassis-tooltip-action' }, '');
  const hoverTooltip = el(
    'div',
    {
      id: 'chassis-hover-tooltip',
      className: 'chassis-hover-tooltip',
      'aria-live': 'polite',
      'aria-hidden': 'true',
    },
    tooltipName,
    tooltipAction,
  );

  const showTooltip = (category) => {
    const catInfo = s.categories[category] || { short: category };
    const partName = getZoneDisplayName(category, build, componentsById);
    tooltipName.textContent = partName ? `${catInfo.short}: ${partName}` : `${catInfo.short}: ${s.chassisEmptyZone}`;
    tooltipAction.textContent = partName ? s.slotReplace : s.drawerPickBtn;
    hoverTooltip.classList.add('chassis-hover-tooltip--visible');
    hoverTooltip.setAttribute('aria-hidden', 'false');
  };

  const hideTooltip = () => {
    hoverTooltip.classList.remove('chassis-hover-tooltip--visible');
    hoverTooltip.setAttribute('aria-hidden', 'true');
  };

  // Panjang & jumlah kipas GPU dinamis berdasarkan gpu.specs.length_mm
  const gpuComp = build.gpu ? componentsById.get(build.gpu) : null;
  const gpuLengthMm = gpuComp && typeof gpuComp.specs?.length_mm === 'number' ? gpuComp.specs.length_mm : 240;
  const clampedMm = Math.min(360, Math.max(170, gpuLengthMm));
  const gpuWidthPx = Math.round(92 + ((clampedMm - 170) / 190) * 86);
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
  const caseLabel = caseComp ? caseComp.brand.toUpperCase() : 'CASE';

  const isCompactNow = () => isCompactViewport();
  const zoneEntries = [];

  const svg = svgEl('svg', {
    class: 'chassis-svg',
    viewBox: '0 0 360 250',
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
    g.addEventListener('mouseenter', () => {
      if (!isCompactNow()) showTooltip(category);
    });
    g.addEventListener('focus', () => {
      if (!isCompactNow()) showTooltip(category);
    });
    g.addEventListener('mouseleave', hideTooltip);
    g.addEventListener('blur', hideTooltip);

    return g;
  };

  svg.appendChild(
    makeZone(
      'case',
      [
        svgEl('rect', { class: 'zone-shape', x: 10, y: 10, width: 340, height: 230, rx: 8 }),
        svgEl('rect', { class: 'zone-shape', x: 312, y: 24, width: 26, height: 158, rx: 3, opacity: '0.55' }),
      ],
      { x: 325, y: 198, anchor: 'middle' },
      caseLabel,
    ),
  );

  const coolerShapes =
    coolerComp && coolerComp.specs?.type !== 'aio'
      ? [
          svgEl('rect', { class: 'zone-shape', x: 96, y: 19, width: 122, height: 25, rx: 4 }),
          svgEl('line', { class: 'zone-shape', x1: 112, y1: 23, x2: 112, y2: 40 }),
          svgEl('line', { class: 'zone-shape', x1: 128, y1: 23, x2: 128, y2: 40 }),
          svgEl('line', { class: 'zone-shape', x1: 186, y1: 23, x2: 186, y2: 40 }),
          svgEl('line', { class: 'zone-shape', x1: 202, y1: 23, x2: 202, y2: 40 }),
        ]
      : [
          svgEl('rect', { class: 'zone-shape', x: 52, y: 20, width: 210, height: 24, rx: 4 }),
          svgEl('circle', { class: 'zone-shape', cx: 92, cy: 32, r: 7 }),
          svgEl('circle', { class: 'zone-shape', cx: 157, cy: 32, r: 7 }),
          svgEl('circle', { class: 'zone-shape', cx: 222, cy: 32, r: 7 }),
        ];

  svg.appendChild(
    makeZone(
      'cooler',
      coolerShapes,
      { x: 157, y: 35, anchor: 'middle' },
      coolerLabel,
    ),
  );

  svg.appendChild(
    makeZone(
      'motherboard',
      [svgEl('rect', { class: 'zone-shape', x: 34, y: 52, width: 206, height: 132, rx: 5 })],
      { x: 42, y: 66, anchor: 'start' },
      mbLabel,
    ),
  );

  svg.appendChild(
    makeZone(
      'cpu',
      [
        svgEl('rect', { class: 'zone-shape', x: 86, y: 74, width: 52, height: 48, rx: 4 }),
        svgEl('rect', { class: 'zone-shape', x: 98, y: 86, width: 28, height: 24, rx: 2 }),
      ],
      { x: 112, y: 101, anchor: 'middle' },
      cpuLabel,
    ),
  );

  const ramStickXs = [152, 166, 180, 194];
  const ramActiveIndices =
    ramModules === 4 ? [0, 1, 2, 3] : ramModules === 2 ? [1, 3] : ramModules === 1 ? [1] : [];
  const ramShapes = ramStickXs.map((xPos, idx) =>
    svgEl('rect', {
      class:
        ramModules > 0 && !ramActiveIndices.includes(idx)
          ? 'zone-shape zone-shape--idle'
          : 'zone-shape',
      x: xPos,
      y: 70,
      width: 10,
      height: 56,
      rx: 2,
    }),
  );

  svg.appendChild(
    makeZone(
      'ram',
      ramShapes,
      { x: 178, y: 66, anchor: 'middle' },
      ramLabel,
    ),
  );

  const gpuShapes = [
    svgEl('rect', { class: 'zone-shape', x: 38, y: 138, width: gpuWidthPx, height: 32, rx: 4 }),
  ];
  for (let i = 0; i < gpuFans; i += 1) {
    const fanCx = Math.round(38 + ((i + 0.5) / gpuFans) * gpuWidthPx);
    gpuShapes.push(
      svgEl('circle', {
        class: 'zone-shape',
        cx: fanCx,
        cy: 154,
        r: gpuFans === 3 ? 7.5 : 9,
      }),
    );
  }

  svg.appendChild(
    makeZone(
      'gpu',
      gpuShapes,
      { x: 38 + Math.round(gpuWidthPx / 2), y: 157, anchor: 'middle' },
      gpuComp ? `GPU ${gpuLengthMm}mm` : 'GPU',
    ),
  );

  const storageShapes = [
    svgEl('rect', { class: 'zone-shape', x: 248, y: 78, width: 54, height: 86, rx: 4 }),
    svgEl('rect', {
      class: storageCount >= 1 ? 'zone-shape' : 'zone-shape zone-shape--idle',
      x: 254,
      y: 85,
      width: 42,
      height: 18,
      rx: 2,
    }),
    svgEl('rect', {
      class: storageCount >= 2 ? 'zone-shape' : 'zone-shape zone-shape--idle',
      x: 254,
      y: 112,
      width: 42,
      height: 18,
      rx: 2,
    }),
    svgEl('rect', {
      class: storageCount >= 3 ? 'zone-shape' : 'zone-shape zone-shape--idle',
      x: 254,
      y: 139,
      width: 42,
      height: 18,
      rx: 2,
    }),
  ];

  svg.appendChild(
    makeZone(
      'storage',
      storageShapes,
      { x: 275, y: 72, anchor: 'middle' },
      storageLabel,
    ),
  );

  svg.appendChild(
    makeZone(
      'psu',
      [
        svgEl('rect', { class: 'zone-shape', x: 24, y: 194, width: 132, height: 36, rx: 4 }),
        svgEl('rect', { class: 'zone-shape', x: 164, y: 194, width: 138, height: 36, rx: 4, opacity: '0.55' }),
      ],
      { x: 90, y: 215, anchor: 'middle' },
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
    if (compact) hideTooltip();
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
      el('div', { className: 'chassis-svg-wrap chassis-svg-wrap--hero' }, svg, hoverTooltip),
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
    el('div', { className: 'chassis-svg-wrap' }, svg, hoverTooltip),
  );
}
