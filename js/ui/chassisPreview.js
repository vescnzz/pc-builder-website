/**
 * Interactive Live PC Chassis Cutaway Schematic (v1.3 Identity Motif).
 * 100% native SVG DOM tanpa library/gambar eksternal.
 *
 * Menampilkan 8 zona fisik nyata di dalam casing PC:
 * - Frame Casing (case), Top Cooler/Radiator (cooler), Motherboard Tray (motherboard),
 *   CPU Socket Die (cpu), RAM DIMM Slots (ram), M.2/Storage Bay (storage),
 *   PCIe Graphics Card (gpu, panjang kartu dinamis sesuai gpu.specs.length_mm),
 *   dan Bottom PSU Shroud (psu, menampilkan watt terpilih).
 * - Mengklik atau menekan Enter/Space pada zona mana saja membuka Slide-Over Catalog Drawer.
 */

import { el } from './dom.js';
import { getStrings } from './i18n.js';
import { formatComponentTitle } from './format.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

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

function getZoneDisplayName(category, build, componentsById, lang) {
  if (category === 'storage') {
    const list = Array.isArray(build.storage) ? build.storage : [];
    if (list.length === 0) return null;
    const first = componentsById.get(list[0]);
    const firstTitle = first ? formatComponentTitle(first) : list[0];
    return list.length > 1 ? `${firstTitle} (+${list.length - 1})` : firstTitle;
  }
  const id = build[category];
  if (!id) return null;
  const comp = componentsById.get(id);
  return comp ? formatComponentTitle(comp) : id;
}

/**
 * Membuat panel Interactive PC Chassis Cutaway Schematic.
 */
export function createChassisPreview({
  build,
  componentsById,
  issues,
  activeDrawerCategory,
  lang,
  onOpenDrawer,
}) {
  const s = getStrings(lang);

  // Caption dinamis di bawah skema saat hover/fokus
  const captionZoneEl = el('span', { className: 'chassis-caption-name' }, s.chassisDefaultCaption);
  const captionStateEl = el('span', { className: 'mono' }, '');
  const captionBar = el(
    'div',
    { className: 'chassis-caption', 'aria-live': 'polite' },
    captionZoneEl,
    captionStateEl,
  );

  const setCaption = (category) => {
    if (!category) {
      captionZoneEl.textContent = s.chassisDefaultCaption;
      captionStateEl.textContent = '';
      return;
    }
    const catInfo = s.categories[category] || { short: category };
    const partName = getZoneDisplayName(category, build, componentsById, lang);
    captionZoneEl.textContent = partName ? `${catInfo.short}: ${partName}` : `${catInfo.short}: ${s.chassisEmptyZone}`;
    captionStateEl.textContent = partName ? s.slotReplace : s.drawerPickBtn;
  };

  // Hitung panjang GPU dinamis (180mm..360mm -> 95px..176px pada viewBox 360x250)
  const gpuComp = build.gpu ? componentsById.get(build.gpu) : null;
  const gpuLengthMm = gpuComp && typeof gpuComp.specs?.length_mm === 'number' ? gpuComp.specs.length_mm : 240;
  const clampedMm = Math.min(360, Math.max(170, gpuLengthMm));
  const gpuWidthPx = Math.round(92 + ((clampedMm - 170) / 190) * 86);

  // Info PSU watt & Cooler tipe
  const psuComp = build.psu ? componentsById.get(build.psu) : null;
  const psuLabel = psuComp && psuComp.specs?.wattage ? `PSU ${psuComp.specs.wattage}W` : 'PSU';
  const coolerComp = build.cooler ? componentsById.get(build.cooler) : null;
  const coolerLabel = coolerComp ? (coolerComp.specs?.type === 'aio' ? 'AIO RADIATOR' : 'AIR COOLER') : 'COOLER';
  const storageCount = Array.isArray(build.storage) ? build.storage.length : 0;
  const storageLabel = storageCount > 0 ? `STORAGE ${storageCount}/3` : 'STORAGE 0/3';
  const cpuComp = build.cpu ? componentsById.get(build.cpu) : null;
  const cpuLabel = cpuComp && cpuComp.specs?.socket ? `CPU ${cpuComp.specs.socket}` : 'CPU';
  const ramComp = build.ram ? componentsById.get(build.ram) : null;
  const ramLabel = ramComp && ramComp.specs?.type ? `${ramComp.specs.type}` : 'RAM';
  const mbComp = build.motherboard ? componentsById.get(build.motherboard) : null;
  const mbLabel = mbComp && mbComp.specs?.form_factor ? `MB ${mbComp.specs.form_factor}` : 'MOTHERBOARD';
  const caseComp = build.case ? componentsById.get(build.case) : null;
  const caseLabel = caseComp ? caseComp.brand.toUpperCase() : 'CHASSIS';

  const svg = svgEl('svg', {
    class: 'chassis-svg',
    viewBox: '0 0 360 250',
    role: 'group',
    'aria-label': s.chassisTitle,
  });

  // Helper membuat zona interaktif aksesibel keyboard (Tab + Enter/Space + Click)
  const makeZone = (category, shapes, labelCoords, labelText) => {
    const partName = getZoneDisplayName(category, build, componentsById, lang);
    const filled = Boolean(partName);
    const severity = getZoneSeverity(category, build, issues);
    const isActive = activeDrawerCategory === category;
    const catInfo = s.categories[category] || { label: category };
    const zoneId = `chassis-zone-${category}`;

    const cls = [
      'chassis-zone',
      filled ? 'chassis-zone--filled' : '',
      severity ? `chassis-zone--${severity}` : '',
      isActive ? 'chassis-zone--active' : '',
    ]
      .filter(Boolean)
      .join(' ');

    const g = svgEl('g', {
      id: zoneId,
      class: cls,
      tabindex: '0',
      role: 'button',
      'aria-label': s.chassisZoneAria(catInfo.label, partName),
      'data-zone': category,
    });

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

    const activate = () => onOpenDrawer(category, null, zoneId);
    g.addEventListener('click', (e) => {
      e.stopPropagation();
      activate();
    });
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        activate();
      }
    });
    g.addEventListener('mouseenter', () => setCaption(category));
    g.addEventListener('focus', () => setCaption(category));
    g.addEventListener('mouseleave', () => setCaption(null));
    g.addEventListener('blur', () => setCaption(null));

    return g;
  };

  // 1. Frame Casing (outer shell)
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

  // 2. Top Cooler / Radiator bay
  svg.appendChild(
    makeZone(
      'cooler',
      [
        svgEl('rect', { class: 'zone-shape', x: 52, y: 20, width: 210, height: 24, rx: 4 }),
        svgEl('circle', { class: 'zone-shape', cx: 92, cy: 32, r: 7 }),
        svgEl('circle', { class: 'zone-shape', cx: 157, cy: 32, r: 7 }),
        svgEl('circle', { class: 'zone-shape', cx: 222, cy: 32, r: 7 }),
      ],
      { x: 157, y: 35, anchor: 'middle' },
      coolerLabel,
    ),
  );

  // 3. Motherboard tray
  svg.appendChild(
    makeZone(
      'motherboard',
      [svgEl('rect', { class: 'zone-shape', x: 34, y: 52, width: 206, height: 132, rx: 5 })],
      { x: 42, y: 66, anchor: 'start' },
      mbLabel,
    ),
  );

  // 4. CPU Socket Die (inside Motherboard)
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

  // 5. RAM DIMM Slots (right of CPU)
  svg.appendChild(
    makeZone(
      'ram',
      [
        svgEl('rect', { class: 'zone-shape', x: 152, y: 70, width: 10, height: 56, rx: 2 }),
        svgEl('rect', { class: 'zone-shape', x: 166, y: 70, width: 10, height: 56, rx: 2 }),
        svgEl('rect', { class: 'zone-shape', x: 180, y: 70, width: 10, height: 56, rx: 2 }),
        svgEl('rect', { class: 'zone-shape', x: 194, y: 70, width: 10, height: 56, rx: 2 }),
      ],
      { x: 178, y: 66, anchor: 'middle' },
      ramLabel,
    ),
  );

  // 6. PCIe GPU Card (dynamic width from gpu.specs.length_mm!)
  svg.appendChild(
    makeZone(
      'gpu',
      [
        svgEl('rect', { class: 'zone-shape', x: 38, y: 138, width: gpuWidthPx, height: 32, rx: 4 }),
        svgEl('circle', { class: 'zone-shape', cx: 64, cy: 154, r: 9 }),
        svgEl('circle', { class: 'zone-shape', cx: 38 + Math.max(54, Math.round(gpuWidthPx * 0.65)), cy: 154, r: 9 }),
      ],
      { x: 38 + Math.round(gpuWidthPx / 2), y: 157, anchor: 'middle' },
      gpuComp ? `GPU ${gpuLengthMm}mm` : 'GPU SLOT',
    ),
  );

  // 7. Storage Drive Bay (right front bay + M.2 indicator)
  svg.appendChild(
    makeZone(
      'storage',
      [
        svgEl('rect', { class: 'zone-shape', x: 248, y: 78, width: 54, height: 86, rx: 4 }),
        svgEl('line', { class: 'zone-shape', x1: 254, y1: 106, x2: 296, y2: 106 }),
        svgEl('line', { class: 'zone-shape', x1: 254, y1: 134, x2: 296, y2: 134 }),
      ],
      { x: 275, y: 72, anchor: 'middle' },
      storageLabel,
    ),
  );

  // 8. Bottom PSU Shroud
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

  return el(
    'section',
    { className: 'chassis-card corner-frame', 'aria-labelledby': 'chassis-preview-title' },
    el(
      'div',
      { className: 'chassis-card-head' },
      el('h2', { id: 'chassis-preview-title', className: 'chassis-card-title' }, s.chassisTitle),
      el('span', { className: 'chassis-card-hint' }, s.chassisHint),
    ),
    el('div', { className: 'chassis-svg-wrap' }, svg),
    captionBar,
  );
}
