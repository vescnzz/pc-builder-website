/**
 * Bespoke offline native SVG hardware artwork and local assets/parts/ photo drop-in slot
 * for aPart City (v3.0).
 *
 * Design specification: docs/DESIGN.md Section 5 (5.1, 5.2, 5.3).
 * - 100% offline SVG generated via document.createElementNS (pure DOM API, zero raw hex).
 * - Uses semantic CSS custom properties (--art-*, --accent, --pc3d-wood-slat, --pc3d-mesh-bg).
 * - Reserves exact 3:2 box dimensions (.part-visual--xl full-width banner, .part-visual--lg 120x80,
 *   .part-visual--md 96x64) plus .part-visual--empty silhouettes for zero CLS and drops failed
 *   photos immediately via img.remove().
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Valid relative local image paths strictly beneath assets/parts/.
 * Disallows schemes, protocol-relative URLs, path traversal, and non-raster extensions.
 */
const SAFE_LOCAL_PART_PHOTO_RE =
  /^assets\/parts\/(?:[a-zA-Z0-9][a-zA-Z0-9_-]*\/)*[a-zA-Z0-9][a-zA-Z0-9._-]*\.(?:webp|png|jpe?g)$/i;

/**
 * Canonical 26-case silhouette mapping aligned with docs/DESIGN.md Section 7.3.
 */
const CASE_SILHOUETTE_MAP = {
  'case-fractal-design-north': 'walnut-tower',
  'case-fractal-design-terra': 'walnut-sandwich',
  'case-lian-li-a4-h2o': 'aluminum-sandwich',
  'case-asus-prime-ap201': 'mesh-box',
  'case-lian-li-a3-matx': 'mesh-box',
  'case-thermaltake-the-tower-100': 'vertical-prism',
  'case-nzxt-h1-v2': 'vertical-monolith',
  'case-deepcool-ch160': 'handle-itx',
  'case-cooler-master-nr200p': 'itx-brick',
  'case-deepcool-matrexx-30': 'matx-tower',
  'case-cooler-master-masterbox-q300l': 'matx-tower',
  'case-montech-air-100-argb': 'matx-tower',
  'case-cube-gaming-florens': 'matx-tower',
  'case-tecware-forge-m2': 'matx-tower',
  'case-tecware-nexus-air-m2': 'matx-tower',
  'case-deepcool-ch370': 'matx-tower',
  'case-fractal-design-pop-mini-air': 'matx-tower',
  'case-montech-air-903-max': 'atx-panorama',
  'case-lian-li-lancool-216': 'atx-panorama',
  'case-phanteks-xt-pro-ultra': 'atx-panorama',
  'case-thermaltake-ceres-300-tg': 'atx-panorama',
  'case-nzxt-h7-flow': 'atx-panorama',
  'case-nzxt-h5-flow': 'atx-flow',
  'case-cube-gaming-varde': 'atx-flow',
  'case-deepcool-cc560-v2': 'atx-flow',
  'case-corsair-4000d-airflow': 'atx-flow',
};

let partPhotoManifest = new Map();

function svgEl(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value !== undefined && value !== null) {
      node.setAttribute(key, String(value));
    }
  }
  if (text !== null && text !== undefined) {
    node.textContent = String(text);
  }
  return node;
}

/**
 * Validates and normalizes a local relative photo path under assets/parts/.
 * Rejects external HTTP/HTTPS, protocol-relative, data, javascript, and parent-dir traversal.
 * @param {unknown} rawPath
 * @returns {string | null}
 */
export function sanitizeLocalPartPhotoPath(rawPath) {
  if (typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim();
  if (!trimmed) return null;

  // Reject schemes, backslashes, query/hash fragments, percent-encoding, whitespace, or traversal.
  if (
    trimmed.includes(':') ||
    trimmed.includes('\\') ||
    trimmed.includes('..') ||
    trimmed.includes('//') ||
    trimmed.includes('?') ||
    trimmed.includes('#') ||
    trimmed.includes('%') ||
    /\s/.test(trimmed)
  ) {
    return null;
  }

  const normalized = trimmed.startsWith('./') ? trimmed.slice(2) : trimmed;
  if (!normalized.startsWith('assets/parts/')) return null;
  if (!SAFE_LOCAL_PART_PHOTO_RE.test(normalized)) return null;

  return normalized;
}

/**
 * Registers the boot-loaded local photo manifest ({ "<component-id>": "assets/parts/<file>" }).
 * Invalid or unsafe paths are silently discarded.
 * @param {Record<string, string> | Map<string, string> | null | undefined} manifest
 */
export function setPartPhotoManifest(manifest) {
  const next = new Map();
  if (manifest instanceof Map) {
    for (const [id, rawPath] of manifest.entries()) {
      if (typeof id !== 'string' || !id.trim()) continue;
      const safePath = sanitizeLocalPartPhotoPath(rawPath);
      if (safePath) next.set(id.trim(), safePath);
    }
  } else if (manifest && typeof manifest === 'object' && !Array.isArray(manifest)) {
    for (const [id, rawPath] of Object.entries(manifest)) {
      if (typeof id !== 'string' || !id.trim()) continue;
      const safePath = sanitizeLocalPartPhotoPath(rawPath);
      if (safePath) next.set(id.trim(), safePath);
    }
  }
  partPhotoManifest = next;
}

/**
 * Resolves a validated local assets/parts/ photo path for a component.
 * Priority: component.image first, then manifest[component.id].
 * @param {Record<string, any> | null | undefined} component
 * @param {Record<string, string> | Map<string, string> | null} [manifest]
 * @returns {string | null}
 */
export function resolveLocalPartPhoto(component, manifest = null) {
  if (!component || typeof component !== 'object') return null;

  const directPath = sanitizeLocalPartPhotoPath(component.image);
  if (directPath) return directPath;

  const id = typeof component.id === 'string' ? component.id.trim() : '';
  if (!id) return null;

  if (manifest instanceof Map) {
    return sanitizeLocalPartPhotoPath(manifest.get(id));
  }
  if (manifest && typeof manifest === 'object' && !Array.isArray(manifest)) {
    return sanitizeLocalPartPhotoPath(manifest[id]);
  }

  return sanitizeLocalPartPhotoPath(partPhotoManifest.get(id));
}

function getAltLabel(component, category) {
  if (component && typeof component === 'object') {
    const brand = typeof component.brand === 'string' ? component.brand.trim() : '';
    const name = typeof component.name === 'string' ? component.name.trim() : '';
    const combined = [brand, name].filter(Boolean).join(' ');
    if (combined) return combined;
  }
  return String(category || 'hardware').toUpperCase();
}

function addCanvasBase(svg) {
  svg.appendChild(svgEl('rect', { x: 0, y: 0, width: 120, height: 80, fill: 'var(--art-bg)' }));
  svg.appendChild(
    svgEl('line', {
      x1: 8,
      y1: 73,
      x2: 112,
      y2: 73,
      stroke: 'var(--art-border)',
      'stroke-width': 0.8,
    }),
  );
  // Drafting studio corner ticks
  svg.appendChild(
    svgEl('path', {
      d: 'M6 12 V6 H12 M108 6 H114 V12',
      fill: 'none',
      stroke: 'var(--art-border)',
      'stroke-width': 0.9,
    }),
  );
}

/* ==================== Category 1: CPU ==================== */
function drawCpuArt(svg, comp, isEmpty = false) {
  const specs = comp?.specs || {};
  const socket = isEmpty ? 'AM4' : String(specs.socket || 'AM5').toUpperCase();
  const cores = Number(specs.cores);
  const threads = Number(specs.threads);
  const coreText =
    Number.isFinite(cores) && cores > 0
      ? Number.isFinite(threads) && threads > 0
        ? `${cores}C/${threads}T`
        : `${cores}C`
      : 'CPU';
  const hasIgpu = !isEmpty && Boolean(specs.has_igpu);

  const isTallLga = socket === 'LGA1700' || socket === 'LGA1851';
  const isAm5 = socket === 'AM5';
  const isAm4 = socket === 'AM4';

  const subX = isTallLga ? 38 : 34;
  const subY = isTallLga ? 7 : 11;
  const subW = isTallLga ? 44 : 52;
  const subH = isTallLga ? 63 : 55;

  // Ceramic PCB substrate
  svg.appendChild(
    svgEl('rect', {
      x: subX,
      y: subY,
      width: subW,
      height: subH,
      rx: 3,
      fill: 'var(--art-pcb)',
      stroke: 'var(--art-ink)',
      'stroke-width': 1.2,
    }),
  );

  // Copper Pin-1 alignment triangle
  svg.appendChild(
    svgEl('polygon', {
      points: `${subX + 3},${subY + subH - 3} ${subX + 10.5},${subY + subH - 3} ${subX + 3},${subY + subH - 10.5}`,
      fill: 'var(--art-copper)',
    }),
  );

  if (isAm5) {
    // Signature AM5 8-tab notched IHS
    svg.appendChild(
      svgEl('path', {
        d: 'M43 16 H51 V19.5 H56.5 V16 H63.5 V19.5 H69 V16 H77 V24 H73.5 V31 H77 V46 H73.5 V53 H77 V61 H69 V57.5 H63.5 V61 H56.5 V57.5 H51 V61 H43 V53 H46.5 V46 H43 V31 H46.5 V24 H43 Z',
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.05,
      }),
    );
    // SMD resistor pads tucked into AM5 cutouts
    svg.appendChild(svgEl('rect', { x: 52, y: 16.5, width: 3.5, height: 1.8, fill: 'var(--art-copper)' }));
    svg.appendChild(svgEl('rect', { x: 64.5, y: 16.5, width: 3.5, height: 1.8, fill: 'var(--art-copper)' }));
    svg.appendChild(svgEl('rect', { x: 52, y: 58.7, width: 3.5, height: 1.8, fill: 'var(--art-copper)' }));
    svg.appendChild(svgEl('rect', { x: 64.5, y: 58.7, width: 3.5, height: 1.8, fill: 'var(--art-copper)' }));
    // Center raised heatspreader plane
    svg.appendChild(
      svgEl('rect', {
        x: 49,
        y: 23,
        width: 22,
        height: 31,
        rx: 2,
        fill: 'var(--art-metal-highlight)',
      }),
    );
  } else if (isTallLga) {
    // LGA1700 / LGA1851 elongated rectangular IHS + retention notches
    svg.appendChild(
      svgEl('rect', {
        x: 43,
        y: 12.5,
        width: 34,
        height: 52,
        rx: 3,
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.1,
      }),
    );
    svg.appendChild(svgEl('rect', { x: 38.5, y: 20, width: 2.5, height: 6, fill: 'var(--art-pcb-trace)' }));
    svg.appendChild(svgEl('rect', { x: 79, y: 20, width: 2.5, height: 6, fill: 'var(--art-pcb-trace)' }));
    svg.appendChild(
      svgEl('rect', {
        x: 47,
        y: 18,
        width: 26,
        height: 41,
        rx: 2,
        fill: 'var(--art-metal-highlight)',
      }),
    );
  } else if (isAm4) {
    // AM4 classic flat square IHS
    svg.appendChild(
      svgEl('rect', {
        x: 40,
        y: 17,
        width: 40,
        height: 43,
        rx: 3,
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.1,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 45,
        y: 22,
        width: 30,
        height: 33,
        rx: 2,
        fill: 'var(--art-metal-highlight)',
      }),
    );
  } else {
    // LGA1151 / LGA1200 classic square IHS with side clamping tabs
    svg.appendChild(
      svgEl('rect', {
        x: 38,
        y: 26,
        width: 44,
        height: 25,
        rx: 2,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.9,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 41,
        y: 17,
        width: 38,
        height: 43,
        rx: 3,
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.1,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 46,
        y: 22,
        width: 28,
        height: 33,
        rx: 2,
        fill: 'var(--art-metal-highlight)',
      }),
    );
  }

  // Socket & Cores/Threads stencil (clean generic "CPU" in empty silhouette mode)
  if (isEmpty) {
    svg.appendChild(
      svgEl(
        'text',
        {
          x: 60,
          y: 41,
          'text-anchor': 'middle',
          'font-family': 'var(--font-mono)',
          'font-size': 8.2,
          'font-weight': 700,
          fill: 'var(--art-ink)',
        },
        'CPU',
      ),
    );
  } else {
    svg.appendChild(
      svgEl(
        'text',
        {
          x: 60,
          y: 36,
          'text-anchor': 'middle',
          'font-family': 'var(--font-mono)',
          'font-size': socket.length > 5 ? 6.4 : 7.5,
          'font-weight': 700,
          fill: 'var(--art-ink)',
        },
        socket,
      ),
    );
    svg.appendChild(
      svgEl(
        'text',
        {
          x: 60,
          y: 46,
          'text-anchor': 'middle',
          'font-family': 'var(--font-mono)',
          'font-size': 6.4,
          'font-weight': 700,
          fill: 'var(--art-ink)',
        },
        coreText,
      ),
    );
  }

  // iGPU accent indicator dot
  if (hasIgpu) {
    const dotX = subX + subW - 6;
    const dotY = subY + 6;
    svg.appendChild(
      svgEl('circle', {
        cx: dotX,
        cy: dotY,
        r: 3.1,
        fill: 'var(--art-accent)',
        stroke: 'var(--art-bg)',
        'stroke-width': 0.9,
      }),
    );
  }
}

/* ==================== Category 2: GPU ==================== */
function drawGpuArt(svg, comp) {
  const specs = comp?.specs || {};
  const lengthMm = Number(specs.length_mm) || 260;
  const vramGb = Number(specs.vram_gb);
  const nameLower = String(comp?.name || '').toLowerCase();
  const isWorkstation = Boolean(specs.workstation) || /\b(quadro|ada|radeon pro)\b/.test(nameLower);

  if (isWorkstation) {
    const wsW = lengthMm < 185 ? 64 : 82;
    const wsX = Math.round((120 - wsW) / 2) + 2;
    const wsY = 23;
    const wsH = 31;

    // Rear stainless workstation I/O bracket
    svg.appendChild(
      svgEl('path', {
        d: `M${wsX - 5} 16 H${wsX} V59 H${wsX - 5} V21 H${wsX - 8} V16 Z`,
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1,
      }),
    );

    // Sleek enclosed blower workstation shroud
    svg.appendChild(
      svgEl('rect', {
        x: wsX,
        y: wsY,
        width: wsW,
        height: wsH,
        rx: 3,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );

    // Signature copper/gold workstation diagonal chamfer band
    svg.appendChild(
      svgEl('polygon', {
        points: `${wsX + 4},${wsY + 4} ${wsX + Math.round(wsW * 0.56)},${wsY + 4} ${wsX + Math.round(wsW * 0.44)},${wsY + wsH - 4} ${wsX + 4},${wsY + wsH - 4}`,
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-copper)',
        'stroke-width': 1.1,
      }),
    );

    // Precision intake louvers on left chamber
    for (let lx = wsX + 9; lx <= wsX + Math.round(wsW * 0.38); lx += 5) {
      svg.appendChild(
        svgEl('line', {
          x1: lx,
          y1: wsY + 8,
          x2: lx - 2,
          y2: wsY + wsH - 8,
          stroke: 'var(--art-copper)',
          'stroke-width': 0.9,
        }),
      );
    }

    // Radial blower turbine wheel on right chamber
    const bx = wsX + wsW - 16;
    const by = wsY + Math.round(wsH / 2);
    svg.appendChild(
      svgEl('circle', {
        cx: bx,
        cy: by,
        r: 9.5,
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-copper)',
        'stroke-width': 1.2,
      }),
    );
    svg.appendChild(
      svgEl('circle', {
        cx: bx,
        cy: by,
        r: 3.5,
        fill: 'var(--art-copper)',
      }),
    );

    // PCIe x16 gold edge connector
    svg.appendChild(
      svgEl('rect', {
        x: wsX + 8,
        y: wsY + wsH,
        width: Math.min(34, wsW - 20),
        height: 4.5,
        rx: 1,
        fill: 'var(--art-copper)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.8,
      }),
    );

    const wsLabel = Number.isFinite(vramGb) && vramGb > 0 ? `PRO ${vramGb}GB` : 'PRO GPU';
    svg.appendChild(
      svgEl(
        'text',
        {
          x: 60,
          y: 70,
          'text-anchor': 'middle',
          'font-family': 'var(--font-mono)',
          'font-size': 6.6,
          'font-weight': 700,
          fill: 'var(--art-ink)',
        },
        wsLabel,
      ),
    );
    return;
  }

  let fans = 2;
  let compactDual = false;
  if (lengthMm > 290) {
    fans = 3;
  } else if (lengthMm < 220) {
    if (lengthMm < 175 || /\b(itx|single|aero|mini)\b/.test(nameLower)) {
      fans = 1;
    } else {
      fans = 2;
      compactDual = true;
    }
  }

  const bodyW = fans === 3 ? 92 : fans === 2 ? (compactDual ? 68 : 80) : 54;
  const startX = Math.round((120 - bodyW) / 2) + 2;
  const bodyY = 21;
  const bodyH = 35;

  // Rear stainless I/O bracket with mounting lip & exhaust slots
  svg.appendChild(
    svgEl('path', {
      d: `M${startX - 5} 15 H${startX} V61 H${startX - 5} V20 H${startX - 8} V15 Z`,
      fill: 'var(--art-metal)',
      stroke: 'var(--art-ink)',
      'stroke-width': 1,
    }),
  );

  // Main GPU cooler shroud
  svg.appendChild(
    svgEl('rect', {
      x: startX,
      y: bodyY,
      width: bodyW,
      height: bodyH,
      rx: 4,
      fill: 'var(--art-metal-dark)',
      stroke: 'var(--art-ink)',
      'stroke-width': 1.2,
    }),
  );

  // Subtle top bevel & accent trim bar
  svg.appendChild(
    svgEl('line', {
      x1: startX + 5,
      y1: bodyY + 4,
      x2: startX + bodyW - 14,
      y2: bodyY + 4,
      stroke: 'var(--art-accent)',
      'stroke-width': 2,
    }),
  );

  // Top power connector block
  svg.appendChild(
    svgEl('rect', {
      x: startX + bodyW - 13,
      y: bodyY - 2.5,
      width: 9,
      height: 4,
      rx: 0.8,
      fill: 'var(--art-pcb)',
      stroke: 'var(--art-ink)',
      'stroke-width': 0.8,
    }),
  );

  // Gold PCIe x16 edge fingers + retention tab
  const fingerW = Math.min(34, bodyW - 20);
  svg.appendChild(
    svgEl('rect', {
      x: startX + 8,
      y: bodyY + bodyH,
      width: fingerW,
      height: 5,
      rx: 1,
      fill: 'var(--art-copper)',
      stroke: 'var(--art-ink)',
      'stroke-width': 0.8,
    }),
  );
  svg.appendChild(
    svgEl('rect', {
      x: startX + 11 + fingerW,
      y: bodyY + bodyH,
      width: 8,
      height: 4.5,
      rx: 0.8,
      fill: 'var(--art-copper)',
      stroke: 'var(--art-ink)',
      'stroke-width': 0.7,
    }),
  );

  // Triple-fan (>290mm) flow-through exhaust fin cutout on trailing edge
  const fanAreaW = fans === 3 ? bodyW - 12 : bodyW;
  if (fans === 3) {
    const finX = startX + bodyW - 11;
    svg.appendChild(
      svgEl('rect', {
        x: finX,
        y: bodyY + 8,
        width: 8,
        height: bodyH - 12,
        rx: 1.2,
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-metal-highlight)',
        'stroke-width': 0.7,
      }),
    );
    for (let fy = bodyY + 11; fy <= bodyY + bodyH - 7; fy += 3.5) {
      svg.appendChild(
        svgEl('line', {
          x1: finX + 1.5,
          y1: fy,
          x2: finX + 6.5,
          y2: fy,
          stroke: 'var(--art-metal-highlight)',
          'stroke-width': 0.7,
        }),
      );
    }
  }

  // Axial fans
  const fanR = fans === 3 ? 9.5 : compactDual ? 9.5 : 10.8;
  for (let i = 0; i < fans; i += 1) {
    const cx = startX + Math.round(((i + 0.5) / fans) * fanAreaW);
    const cy = bodyY + 20;
    svg.appendChild(
      svgEl('circle', {
        cx,
        cy,
        r: fanR,
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-metal-highlight)',
        'stroke-width': 1.15,
      }),
    );
    svg.appendChild(
      svgEl('line', {
        x1: cx - fanR + 2.5,
        y1: cy,
        x2: cx + fanR - 2.5,
        y2: cy,
        stroke: 'var(--art-pcb-trace)',
        'stroke-width': 1,
      }),
    );
    svg.appendChild(
      svgEl('line', {
        x1: cx,
        y1: cy - fanR + 2.5,
        x2: cx,
        y2: cy + fanR - 2.5,
        stroke: 'var(--art-pcb-trace)',
        'stroke-width': 1,
      }),
    );
    svg.appendChild(
      svgEl('circle', {
        cx,
        cy,
        r: 3.2,
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.8,
      }),
    );
  }

  // VRAM stencil
  if (Number.isFinite(vramGb) && vramGb > 0) {
    svg.appendChild(
      svgEl(
        'text',
        {
          x: startX + bodyW,
          y: 16,
          'text-anchor': 'end',
          'font-family': 'var(--font-mono)',
          'font-size': 7.2,
          'font-weight': 700,
          fill: 'var(--art-ink)',
        },
        `${vramGb}GB`,
      ),
    );
  }
}

/* ==================== Category 3: Motherboard ==================== */
function drawMotherboardArt(svg, comp, isEmpty = false) {
  const specs = comp?.specs || {};
  const rawFf = String(specs.form_factor || 'ATX').toUpperCase();
  const ff = rawFf === 'ITX' ? 'ITX' : rawFf === 'MATX' ? 'mATX' : 'ATX';
  const dimmSlots = Number(specs.memory_slots) === 2 ? 2 : 4;
  const m2Slots = Math.max(0, Math.min(4, Number.isFinite(Number(specs.m2_slots)) ? Number(specs.m2_slots) : 2));

  const mW = ff === 'ITX' ? 48 : 60;
  const mH = ff === 'ATX' ? 66 : ff === 'mATX' ? 54 : 48;
  const mX = Math.round((120 - mW) / 2) - 4;
  const mY = Math.round((73 - mH) / 2) + 1;

  // Main PCB
  svg.appendChild(
    svgEl('rect', {
      x: mX,
      y: mY,
      width: mW,
      height: mH,
      rx: 2.5,
      fill: 'var(--art-pcb)',
      stroke: 'var(--art-ink)',
      'stroke-width': 1.2,
    }),
  );

  // Subtle PCB trace bus lines
  svg.appendChild(
    svgEl('path', {
      d: `M${mX + 12} ${mY + 28} H${mX + mW - 18} M${mX + 12} ${mY + 31} H${mX + mW - 22} M${mX + mW - 7} ${mY + 14} V${mY + mH - 18}`,
      fill: 'none',
      stroke: 'var(--art-pcb-trace)',
      'stroke-width': 0.7,
    }),
  );

  // Rear I/O shroud (left) + Top VRM heatsink
  svg.appendChild(
    svgEl('rect', {
      x: mX + 3,
      y: mY + 4,
      width: 8.5,
      height: ff === 'ITX' ? 20 : 23,
      rx: 1,
      fill: 'var(--art-metal)',
      stroke: 'var(--art-ink)',
      'stroke-width': 0.8,
    }),
  );
  svg.appendChild(
    svgEl('rect', {
      x: mX + 14,
      y: mY + 3,
      width: ff === 'ITX' ? 15 : 18,
      height: 5.5,
      rx: 1,
      fill: 'var(--art-metal-highlight)',
      stroke: 'var(--art-ink)',
      'stroke-width': 0.7,
    }),
  );

  // CPU Socket retention frame
  svg.appendChild(
    svgEl('rect', {
      x: mX + 15,
      y: mY + 11,
      width: 15,
      height: 15,
      rx: 1.5,
      fill: 'var(--art-metal-dark)',
      stroke: 'var(--art-copper)',
      'stroke-width': 1,
    }),
  );

  // Exact DIMM slots (2 or 4)
  const dimmBaseX = ff === 'ITX' ? mX + 34 : mX + 36;
  const dimmStep = dimmSlots === 4 ? 4.4 : 6;
  for (let d = 0; d < dimmSlots; d += 1) {
    svg.appendChild(
      svgEl('rect', {
        x: dimmBaseX + d * dimmStep,
        y: mY + 8,
        width: 2.3,
        height: 20,
        rx: 0.4,
        fill: d % 2 === 1 ? 'var(--art-accent)' : 'var(--art-metal)',
      }),
    );
  }

  // Exact PCIe lanes (ATX: 3, mATX: 2, ITX: 1)
  const pcieCount = ff === 'ATX' ? 3 : ff === 'mATX' ? 2 : 1;
  const pcieStartY = ff === 'ITX' ? mY + 37 : mY + 33;
  const pcieGap = ff === 'ATX' ? 11 : 10;
  for (let p = 0; p < pcieCount; p += 1) {
    const laneY = pcieStartY + p * pcieGap;
    svg.appendChild(
      svgEl('rect', {
        x: mX + 6,
        y: laneY,
        width: mW - 22,
        height: 3.3,
        rx: 0.7,
        fill: p === 0 ? 'var(--art-metal-highlight)' : 'var(--art-pcb-trace)',
      }),
    );
  }

  // Exact M.2 heatsink shields (ATX: up to 4, mATX: up to 3 within mH=54, ITX: up to 3 within mH=48)
  const m2Positions =
    ff === 'ITX'
      ? [
          { x: mX + 10, y: mY + 31, w: 20 },
          { x: mX + 10, y: mY + 42, w: 18 },
          { x: mX + 32, y: mY + 30, w: 11 },
        ]
      : ff === 'mATX'
        ? [
            { x: mX + 9, y: mY + 28.5, w: 22 },
            { x: mX + 9, y: mY + 38, w: 22 },
            { x: mX + 9, y: mY + 48, w: 22 },
          ]
        : [
            { x: mX + 9, y: mY + 38, w: 22 },
            { x: mX + 9, y: mY + 49, w: 22 },
            { x: mX + 9, y: mY + 59.5, w: 22 },
            { x: mX + 33, y: mY + 38, w: 10 },
          ];
  const visibleM2 = Math.min(m2Slots, m2Positions.length);
  for (let m = 0; m < visibleM2; m += 1) {
    const pos = m2Positions[m];
    if (!pos || pos.y + 3 > mY + mH - 2) continue;
    svg.appendChild(
      svgEl('rect', {
        x: pos.x,
        y: pos.y,
        width: pos.w,
        height: 2.8,
        rx: 0.7,
        fill: 'var(--art-copper)',
      }),
    );
  }

  // Chipset heatsink block
  svg.appendChild(
    svgEl('rect', {
      x: mX + mW - 14,
      y: mY + mH - 14,
      width: 10.5,
      height: 10.5,
      rx: 1.5,
      fill: 'var(--art-metal)',
      stroke: 'var(--art-ink)',
      'stroke-width': 0.8,
    }),
  );

  // Form factor micro-stencil on studio margin (omitted in empty silhouette mode)
  if (!isEmpty) {
    svg.appendChild(
      svgEl(
        'text',
        {
          x: mX + mW + 5,
          y: mY + mH - 3,
          'text-anchor': 'start',
          'font-family': 'var(--font-mono)',
          'font-size': 6.6,
          'font-weight': 700,
          fill: 'var(--art-ink)',
        },
        ff,
      ),
    );
  }
}

/* ==================== Category 4: RAM ==================== */
function drawRamArt(svg, comp, isEmpty = false) {
  const specs = comp?.specs || {};
  const rawModules = Number(specs.modules);
  const sticks = rawModules === 1 ? 1 : rawModules === 4 ? 4 : 2;
  const ramType = String(specs.type || 'DDR5').toUpperCase();
  const isDdr5 = ramType === 'DDR5';
  const capacityGb = Number(specs.capacity_gb);

  const stickW = sticks === 4 ? 15 : 21;
  const gap = sticks === 4 ? 6 : 10;
  const totalW = sticks * stickW + (sticks - 1) * gap;
  const startX = Math.round((120 - totalW) / 2);

  for (let i = 0; i < sticks; i += 1) {
    const sx = startX + i * (stickW + gap);

    if (isDdr5) {
      // DDR5 straight monolithic heatspreader + flat linear diffuser top bar
      svg.appendChild(
        svgEl('rect', {
          x: sx,
          y: 13,
          width: stickW,
          height: 48,
          rx: 2,
          fill: 'var(--art-metal-dark)',
          stroke: 'var(--art-ink)',
          'stroke-width': 1.1,
        }),
      );
      svg.appendChild(
        svgEl('rect', {
          x: sx + 1,
          y: 13,
          width: stickW - 2,
          height: 5,
          rx: 1,
          fill: 'var(--art-accent)',
        }),
      );
    } else {
      // DDR4 chamfered stepped heatsink silhouette
      const topPath = `M${sx} 18 L${sx + 3} 13 H${sx + stickW - 3} L${sx + stickW} 18 V61 H${sx} Z`;
      svg.appendChild(
        svgEl('path', {
          d: topPath,
          fill: 'var(--art-metal-dark)',
          stroke: 'var(--art-ink)',
          'stroke-width': 1.1,
        }),
      );
      svg.appendChild(
        svgEl('rect', {
          x: sx + 3.5,
          y: 15,
          width: stickW - 7,
          height: 2.5,
          fill: 'var(--art-accent)',
        }),
      );
    }

    // Center metallic facet plate
    svg.appendChild(
      svgEl('rect', {
        x: sx + 3,
        y: 23,
        width: stickW - 6,
        height: 28,
        rx: 1,
        fill: 'var(--art-metal)',
      }),
    );

    // Gold edge contact fingers with DDR5 vs DDR4 key notch position
    const notchOffset = isDdr5 ? Math.round(stickW * 0.46) : Math.round(stickW * 0.34);
    svg.appendChild(
      svgEl('rect', {
        x: sx + 2,
        y: 61,
        width: stickW - 4,
        height: 4.5,
        fill: 'var(--art-copper)',
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: sx + notchOffset,
        y: 61,
        width: 2.6,
        height: 4.8,
        fill: 'var(--art-bg)',
      }),
    );
  }

  const label = isEmpty
    ? 'RAM'
    : Number.isFinite(capacityGb) && capacityGb > 0
      ? `${ramType} ${capacityGb}GB`
      : ramType;
  svg.appendChild(
    svgEl(
      'text',
      {
        x: 60,
        y: 77,
        'text-anchor': 'middle',
        'font-family': 'var(--font-mono)',
        'font-size': 6.8,
        'font-weight': 700,
        fill: 'var(--art-ink)',
      },
      label,
    ),
  );
}

/* ==================== Category 5: Storage ==================== */
function drawStorageArt(svg, comp, isEmpty = false) {
  const specs = comp?.specs || {};
  const sType = String(specs.type || 'NVMe');
  const iface = String(specs.interface || '');
  const isNvme = /nvme/i.test(sType) || /m\.2/i.test(iface);
  const isHdd = /hdd/i.test(sType);

  if (isNvme) {
    // M.2 2280 NVMe stick
    svg.appendChild(
      svgEl('rect', {
        x: 18,
        y: 25,
        width: 84,
        height: 24,
        rx: 2,
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );
    // Gold M-key pins
    svg.appendChild(svgEl('rect', { x: 14.5, y: 28, width: 4.5, height: 18, fill: 'var(--art-copper)' }));
    svg.appendChild(svgEl('rect', { x: 14.5, y: 39.5, width: 4.5, height: 2.5, fill: 'var(--art-bg)' }));
    // Controller IC + dual NAND chips + copper foil label strip
    svg.appendChild(svgEl('rect', { x: 25, y: 30, width: 12, height: 14, rx: 1, fill: 'var(--art-metal)' }));
    svg.appendChild(
      svgEl('rect', {
        x: 42,
        y: 29,
        width: 24,
        height: 16,
        rx: 1,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-copper)',
        'stroke-width': 0.9,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 70,
        y: 29,
        width: 22,
        height: 16,
        rx: 1,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-pcb-trace)',
        'stroke-width': 0.9,
      }),
    );
    svg.appendChild(
      svgEl('line', {
        x1: 42,
        y1: 37,
        x2: 92,
        y2: 37,
        stroke: 'var(--art-accent)',
        'stroke-width': 1.5,
      }),
    );
    // Semicircular mounting screw notch
    svg.appendChild(
      svgEl('circle', {
        cx: 102,
        cy: 37,
        r: 3.2,
        fill: 'var(--art-bg)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1,
      }),
    );
    svg.appendChild(
      svgEl(
        'text',
        {
          x: 60,
          y: 65,
          'text-anchor': 'middle',
          'font-family': 'var(--font-mono)',
          'font-size': 7,
          'font-weight': 700,
          fill: 'var(--art-ink)',
        },
        isEmpty ? 'SSD' : 'M.2 NVMe',
      ),
    );
  } else if (isHdd) {
    // 3.5-inch Mechanical HDD with cast-aluminum shell, platter disc contour & actuator arm
    svg.appendChild(
      svgEl('rect', {
        x: 27,
        y: 10,
        width: 66,
        height: 52,
        rx: 3,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );
    // Inner cast cover
    svg.appendChild(
      svgEl('rect', {
        x: 31,
        y: 14,
        width: 58,
        height: 44,
        rx: 2,
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.8,
      }),
    );
    // Platter disc contour + spindle hub
    svg.appendChild(
      svgEl('circle', {
        cx: 54,
        cy: 34,
        r: 17,
        fill: 'var(--art-metal-highlight)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.9,
      }),
    );
    svg.appendChild(
      svgEl('circle', {
        cx: 54,
        cy: 34,
        r: 5,
        fill: 'var(--art-copper)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.8,
      }),
    );
    // Actuator pivot boss & read/write arm reaching onto platter
    svg.appendChild(
      svgEl('circle', {
        cx: 79,
        cy: 47,
        r: 5,
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.9,
      }),
    );
    svg.appendChild(
      svgEl('path', {
        d: 'M77 45 L62 35 L64 32.5 L80 43 Z',
        fill: 'var(--art-accent)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.7,
      }),
    );
    // Corner screws
    for (const [sx, sy] of [
      [34, 17],
      [86, 17],
      [34, 55],
      [86, 55],
    ]) {
      svg.appendChild(svgEl('circle', { cx: sx, cy: sy, r: 1.4, fill: 'var(--art-ink)' }));
    }
    svg.appendChild(
      svgEl(
        'text',
        {
          x: 60,
          y: 71,
          'text-anchor': 'middle',
          'font-family': 'var(--font-mono)',
          'font-size': 6.8,
          'font-weight': 700,
          fill: 'var(--art-ink)',
        },
        '3.5" HDD',
      ),
    );
  } else {
    // 2.5-inch SATA SSD brushed housing + corner screws + SATA lip
    svg.appendChild(
      svgEl('rect', {
        x: 28,
        y: 13,
        width: 64,
        height: 46,
        rx: 4,
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 36,
        y: 20,
        width: 48,
        height: 24,
        rx: 2,
        fill: 'var(--art-metal-highlight)',
        stroke: 'var(--art-border)',
        'stroke-width': 0.8,
      }),
    );
    svg.appendChild(
      svgEl('line', {
        x1: 36,
        y1: 32,
        x2: 84,
        y2: 32,
        stroke: 'var(--art-accent)',
        'stroke-width': 2.2,
      }),
    );
    // Corner screws
    for (const [sx, sy] of [
      [32, 17],
      [88, 17],
      [32, 55],
      [88, 55],
    ]) {
      svg.appendChild(svgEl('circle', { cx: sx, cy: sy, r: 1.3, fill: 'var(--art-ink)' }));
    }
    // SATA data + power gold connector lip
    svg.appendChild(svgEl('rect', { x: 35, y: 59, width: 15, height: 4, fill: 'var(--art-copper)' }));
    svg.appendChild(svgEl('rect', { x: 53, y: 59, width: 22, height: 4, fill: 'var(--art-copper)' }));
    svg.appendChild(
      svgEl(
        'text',
        {
          x: 60,
          y: 72,
          'text-anchor': 'middle',
          'font-family': 'var(--font-mono)',
          'font-size': 6.8,
          'font-weight': 700,
          fill: 'var(--art-ink)',
        },
        '2.5" SATA',
      ),
    );
  }
}

/* ==================== Category 6: PSU ==================== */
function drawPsuArt(svg, comp, isEmpty = false) {
  const specs = comp?.specs || {};
  const isSfx = String(specs.form_factor || 'ATX').toUpperCase() === 'SFX';
  const wattage = Number(specs.wattage);
  const eff = String(specs.efficiency || '');
  const isPlatinum = /platinum/i.test(eff);
  const isGold = /gold/i.test(eff);
  const isBronze = /bronze/i.test(eff);

  const pw = isSfx ? 60 : 84;
  const ph = isSfx ? 46 : 48;
  const px = Math.round((120 - pw) / 2);
  const py = 13;

  // Main power supply chassis
  svg.appendChild(
    svgEl('rect', {
      x: px,
      y: py,
      width: pw,
      height: ph,
      rx: 3,
      fill: 'var(--art-metal-dark)',
      stroke: 'var(--art-ink)',
      'stroke-width': 1.2,
    }),
  );

  // Circular turbine fan grille (left side)
  const fanCx = px + Math.round(pw * 0.33);
  const fanCy = py + 22;
  const fanR = isSfx ? 13.5 : 15.5;
  svg.appendChild(
    svgEl('circle', {
      cx: fanCx,
      cy: fanCy,
      r: fanR,
      fill: 'var(--art-pcb)',
      stroke: 'var(--art-metal-highlight)',
      'stroke-width': 1.2,
    }),
  );
  svg.appendChild(
    svgEl('circle', {
      cx: fanCx,
      cy: fanCy,
      r: fanR * 0.62,
      fill: 'none',
      stroke: 'var(--art-metal)',
      'stroke-width': 0.9,
    }),
  );
  svg.appendChild(
    svgEl('line', {
      x1: fanCx - fanR + 2,
      y1: fanCy,
      x2: fanCx + fanR - 2,
      y2: fanCy,
      stroke: 'var(--art-metal)',
      'stroke-width': 0.75,
    }),
  );
  svg.appendChild(
    svgEl('line', {
      x1: fanCx,
      y1: fanCy - fanR + 2,
      x2: fanCx,
      y2: fanCy + fanR - 2,
      stroke: 'var(--art-metal)',
      'stroke-width': 0.75,
    }),
  );
  svg.appendChild(svgEl('circle', { cx: fanCx, cy: fanCy, r: 3.6, fill: 'var(--art-metal)' }));

  // AC inlet + rocker power switch (upper right)
  const rightX = px + pw - (isSfx ? 22 : 28);
  svg.appendChild(
    svgEl('rect', {
      x: rightX,
      y: py + 6,
      width: 11,
      height: 8.5,
      rx: 1,
      fill: 'var(--art-pcb)',
      stroke: 'var(--art-metal)',
      'stroke-width': 0.8,
    }),
  );
  svg.appendChild(
    svgEl('rect', {
      x: rightX + 13,
      y: py + 6.5,
      width: 6.5,
      height: 7.5,
      rx: 1,
      fill: 'var(--art-pcb)',
      stroke: 'var(--art-accent)',
      'stroke-width': 0.9,
    }),
  );

  // Modular cable connector port cluster (mid right)
  const modCols = isSfx ? 2 : 3;
  for (let c = 0; c < modCols; c += 1) {
    svg.appendChild(
      svgEl('rect', {
        x: rightX + c * 7.5,
        y: py + 19,
        width: 5.8,
        height: 6,
        rx: 0.7,
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-metal)',
        'stroke-width': 0.75,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: rightX + c * 7.5,
        y: py + 27.5,
        width: 5.8,
        height: 6,
        rx: 0.7,
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-metal)',
        'stroke-width': 0.75,
      }),
    );
  }

  // 80+ efficiency stripe across bottom edge
  const stripeFill = isGold || isPlatinum ? 'var(--art-accent)' : isBronze ? 'var(--art-copper)' : 'var(--art-metal)';
  svg.appendChild(
    svgEl('rect', {
      x: px + 2,
      y: py + ph - 5,
      width: pw - 4,
      height: 3.2,
      fill: stripeFill,
    }),
  );
  if (isPlatinum) {
    svg.appendChild(
      svgEl('rect', {
        x: px + 2,
        y: py + ph - 8.2,
        width: pw - 4,
        height: 1.6,
        fill: 'var(--art-metal-highlight)',
      }),
    );
  }

  // Wattage & form-factor stencil beneath chassis
  const label = isEmpty
    ? 'PSU'
    : Number.isFinite(wattage) && wattage > 0
      ? `${wattage}W${isSfx ? ' SFX' : ''}`
      : isSfx
        ? 'SFX PSU'
        : 'ATX PSU';
  svg.appendChild(
    svgEl(
      'text',
      {
        x: 60,
        y: 72,
        'text-anchor': 'middle',
        'font-family': 'var(--font-mono)',
        'font-size': 7,
        'font-weight': 700,
        fill: 'var(--art-ink)',
      },
      label,
    ),
  );
}

/* ==================== Category 7: Case ==================== */
function resolveCaseSilhouette(comp) {
  const id = typeof comp?.id === 'string' ? comp.id.trim() : '';
  if (id && CASE_SILHOUETTE_MAP[id]) {
    return CASE_SILHOUETTE_MAP[id];
  }

  const nameLower = String(comp?.name || '').toLowerCase();
  if (nameLower.includes('north')) return 'walnut-tower';
  if (nameLower.includes('terra')) return 'walnut-sandwich';
  if (nameLower.includes('a4-h2o')) return 'aluminum-sandwich';
  if (nameLower.includes('ap201') || nameLower.includes('a3-matx')) return 'mesh-box';
  if (nameLower.includes('tower 100')) return 'vertical-prism';
  if (nameLower.includes('h1')) return 'vertical-monolith';
  if (nameLower.includes('ch160')) return 'handle-itx';

  const supported = Array.isArray(comp?.specs?.form_factors_supported)
    ? comp.specs.form_factors_supported.map((f) => String(f).toUpperCase())
    : [];
  if (supported.includes('ATX')) return 'atx-flow';
  if (supported.includes('MATX')) return 'matx-tower';
  if (supported.includes('ITX')) return 'itx-brick';
  return 'atx-flow';
}

function drawCaseArt(svg, comp) {
  const silhouette = resolveCaseSilhouette(comp);

  if (silhouette === 'walnut-tower') {
    // Fractal Design North: mid-tower with vertical walnut slats & glass left panel
    svg.appendChild(
      svgEl('rect', {
        x: 24,
        y: 10,
        width: 72,
        height: 58,
        rx: 3,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );
    svg.appendChild(svgEl('line', { x1: 28, y1: 12.5, x2: 72, y2: 12.5, stroke: 'var(--art-copper)', 'stroke-width': 1.3 }));
    svg.appendChild(
      svgEl('rect', {
        x: 28,
        y: 15,
        width: 44,
        height: 36,
        rx: 2,
        fill: 'var(--art-glass)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.9,
      }),
    );
    svg.appendChild(svgEl('rect', { x: 28, y: 53, width: 44, height: 11, rx: 1, fill: 'var(--art-pcb)' }));
    // Iconic vertical walnut wood slats on front bezel
    for (let s = 0; s < 5; s += 1) {
      svg.appendChild(
        svgEl('rect', {
          x: 75.5 + s * 3.7,
          y: 13,
          width: 2.4,
          height: 52,
          rx: 0.6,
          fill: 'var(--pc3d-wood-slat)',
        }),
      );
    }
    svg.appendChild(svgEl('rect', { x: 30, y: 68, width: 8, height: 3, fill: 'var(--art-ink)' }));
    svg.appendChild(svgEl('rect', { x: 82, y: 68, width: 8, height: 3, fill: 'var(--art-ink)' }));
  } else if (silhouette === 'walnut-sandwich') {
    // Fractal Design Terra: low ultra-slim aluminum SFF with solid walnut front bar
    svg.appendChild(
      svgEl('rect', {
        x: 18,
        y: 25,
        width: 84,
        height: 35,
        rx: 3,
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );
    for (let sl = 0; sl < 5; sl += 1) {
      svg.appendChild(
        svgEl('line', {
          x1: 24,
          y1: 30.5 + sl * 5.6,
          x2: 79,
          y2: 30.5 + sl * 5.6,
          stroke: 'var(--art-ink)',
          'stroke-width': 1.1,
        }),
      );
    }
    svg.appendChild(
      svgEl('rect', {
        x: 84,
        y: 25,
        width: 18,
        height: 35,
        rx: 2,
        fill: 'var(--pc3d-wood-slat)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1,
      }),
    );
    svg.appendChild(svgEl('rect', { x: 24, y: 60, width: 8, height: 3, fill: 'var(--art-ink)' }));
    svg.appendChild(svgEl('rect', { x: 88, y: 60, width: 8, height: 3, fill: 'var(--art-ink)' }));
  } else if (silhouette === 'aluminum-sandwich') {
    // Lian Li A4-H2O: brushed aluminum SFF slab + top AIO chamber + perforated side
    svg.appendChild(
      svgEl('rect', {
        x: 20,
        y: 21,
        width: 80,
        height: 41,
        rx: 3,
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );
    svg.appendChild(svgEl('rect', { x: 23, y: 24, width: 58, height: 8, rx: 1, fill: 'var(--art-metal-dark)' }));
    svg.appendChild(svgEl('line', { x1: 24, y1: 28, x2: 79, y2: 28, stroke: 'var(--art-accent)', 'stroke-width': 1.4 }));
    for (let gx = 26; gx <= 78; gx += 7) {
      svg.appendChild(svgEl('line', { x1: gx, y1: 35, x2: gx, y2: 58, stroke: 'var(--art-pcb-trace)', 'stroke-width': 0.8 }));
    }
    svg.appendChild(
      svgEl('rect', {
        x: 84,
        y: 21,
        width: 16,
        height: 41,
        rx: 2,
        fill: 'var(--art-metal-highlight)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1,
      }),
    );
  } else if (silhouette === 'mesh-box') {
    // ASUS Prime AP201 / Lian Li A3-mATX: low-slung all-mesh front-PSU box
    svg.appendChild(
      svgEl('rect', {
        x: 15,
        y: 20,
        width: 90,
        height: 44,
        rx: 3,
        fill: 'var(--pc3d-mesh-bg)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );
    for (let mx = 21; mx < 100; mx += 7.5) {
      svg.appendChild(svgEl('line', { x1: mx, y1: 23, x2: mx, y2: 61, stroke: 'var(--art-pcb-trace)', 'stroke-width': 0.75 }));
    }
    // Front-mounted vertical PSU bay
    svg.appendChild(
      svgEl('rect', {
        x: 83,
        y: 24,
        width: 17,
        height: 26,
        rx: 1.2,
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.9,
      }),
    );
    svg.appendChild(svgEl('line', { x1: 20, y1: 24, x2: 78, y2: 24, stroke: 'var(--art-accent)', 'stroke-width': 1.4 }));
    svg.appendChild(svgEl('rect', { x: 22, y: 64, width: 8, height: 3, fill: 'var(--art-ink)' }));
    svg.appendChild(svgEl('rect', { x: 90, y: 64, width: 8, height: 3, fill: 'var(--art-ink)' }));
  } else if (silhouette === 'vertical-prism') {
    // Thermaltake The Tower 100: 3-sided panoramic glass showcase prism over plinth
    svg.appendChild(
      svgEl('rect', {
        x: 37,
        y: 8,
        width: 46,
        height: 61,
        rx: 3,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );
    // 3-sided showcase glass panes
    svg.appendChild(
      svgEl('rect', {
        x: 42,
        y: 12,
        width: 36,
        height: 39,
        rx: 1.5,
        fill: 'var(--art-glass)',
        stroke: 'var(--art-accent)',
        'stroke-width': 1.1,
      }),
    );
    svg.appendChild(svgEl('line', { x1: 49, y1: 12, x2: 49, y2: 51, stroke: 'var(--art-ink)', 'stroke-width': 0.8 }));
    svg.appendChild(svgEl('line', { x1: 71, y1: 12, x2: 71, y2: 51, stroke: 'var(--art-ink)', 'stroke-width': 0.8 }));
    // Square bottom PSU plinth
    svg.appendChild(
      svgEl('rect', {
        x: 37,
        y: 53,
        width: 46,
        height: 16,
        rx: 1,
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1,
      }),
    );
  } else if (silhouette === 'vertical-monolith') {
    // NZXT H1 V2: tall slim monolith with dark tinted front glass & side mesh
    svg.appendChild(
      svgEl('rect', {
        x: 42,
        y: 8,
        width: 36,
        height: 61,
        rx: 2.5,
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 45,
        y: 12,
        width: 17,
        height: 52,
        rx: 1,
        fill: 'var(--art-glass)',
        stroke: 'var(--art-metal-highlight)',
        'stroke-width': 0.8,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 64,
        y: 12,
        width: 11,
        height: 52,
        rx: 1,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-pcb-trace)',
        'stroke-width': 0.8,
      }),
    );
    svg.appendChild(svgEl('line', { x1: 45, y1: 10, x2: 75, y2: 10, stroke: 'var(--art-accent)', 'stroke-width': 1.3 }));
  } else if (silhouette === 'handle-itx') {
    // DeepCool CH160: compact ITX box with unmistakable top carrying handle
    svg.appendChild(
      svgEl('path', {
        d: 'M44 22 V14 Q44 11 48 11 H72 Q76 11 76 14 V22',
        fill: 'none',
        stroke: 'var(--art-ink)',
        'stroke-width': 2.6,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 24,
        y: 22,
        width: 72,
        height: 43,
        rx: 3,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 28,
        y: 26,
        width: 44,
        height: 35,
        rx: 1.5,
        fill: 'var(--art-glass)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.9,
      }),
    );
    svg.appendChild(svgEl('rect', { x: 75, y: 26, width: 17, height: 22, rx: 1, fill: 'var(--art-pcb)' }));
    svg.appendChild(svgEl('rect', { x: 75, y: 51, width: 17, height: 10, rx: 1, fill: 'var(--pc3d-mesh-bg)' }));
  } else if (silhouette === 'itx-brick') {
    // Cooler Master NR200P: horizontal desktop SFF ITX brick
    svg.appendChild(
      svgEl('rect', {
        x: 21,
        y: 22,
        width: 78,
        height: 42,
        rx: 3,
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 25,
        y: 27,
        width: 50,
        height: 32,
        rx: 1.5,
        fill: 'var(--art-glass)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.9,
      }),
    );
    svg.appendChild(svgEl('rect', { x: 79, y: 22, width: 20, height: 42, rx: 2, fill: 'var(--art-metal-highlight)', stroke: 'var(--art-ink)', 'stroke-width': 1 }));
    svg.appendChild(svgEl('line', { x1: 27, y1: 24.5, x2: 73, y2: 24.5, stroke: 'var(--art-accent)', 'stroke-width': 1.5 }));
  } else if (silhouette === 'matx-tower') {
    // Compact mATX Mini-Tower
    svg.appendChild(
      svgEl('rect', {
        x: 29,
        y: 15,
        width: 62,
        height: 52,
        rx: 3,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 33,
        y: 19,
        width: 37,
        height: 32,
        rx: 1.5,
        fill: 'var(--art-glass)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.9,
      }),
    );
    svg.appendChild(svgEl('rect', { x: 33, y: 53, width: 37, height: 10, rx: 1, fill: 'var(--art-pcb)' }));
    // Compact front mesh + 2 intake fan hints
    svg.appendChild(svgEl('rect', { x: 73, y: 18, width: 14, height: 45, rx: 1, fill: 'var(--pc3d-mesh-bg)', stroke: 'var(--art-ink)', 'stroke-width': 0.8 }));
    svg.appendChild(svgEl('circle', { cx: 80, cy: 31, r: 4.5, fill: 'none', stroke: 'var(--art-accent)', 'stroke-width': 1 }));
    svg.appendChild(svgEl('circle', { cx: 80, cy: 48, r: 4.5, fill: 'none', stroke: 'var(--art-accent)', 'stroke-width': 1 }));
  } else if (silhouette === 'atx-panorama') {
    // Wide high-airflow sculpted ATX tower (3x140 / 2x160 front fans)
    svg.appendChild(
      svgEl('rect', {
        x: 21,
        y: 9,
        width: 78,
        height: 59,
        rx: 3,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 25,
        y: 13,
        width: 48,
        height: 39,
        rx: 1.5,
        fill: 'var(--art-glass)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.9,
      }),
    );
    svg.appendChild(svgEl('rect', { x: 25, y: 54, width: 48, height: 10, rx: 1, fill: 'var(--art-pcb)' }));
    svg.appendChild(svgEl('rect', { x: 76, y: 12, width: 19, height: 52, rx: 1.5, fill: 'var(--pc3d-mesh-bg)', stroke: 'var(--art-ink)', 'stroke-width': 0.8 }));
    svg.appendChild(svgEl('circle', { cx: 85.5, cy: 23, r: 5.2, fill: 'none', stroke: 'var(--art-accent)', 'stroke-width': 1.1 }));
    svg.appendChild(svgEl('circle', { cx: 85.5, cy: 38, r: 5.2, fill: 'none', stroke: 'var(--art-accent)', 'stroke-width': 1.1 }));
    svg.appendChild(svgEl('circle', { cx: 85.5, cy: 53, r: 5.2, fill: 'none', stroke: 'var(--art-accent)', 'stroke-width': 1.1 }));
  } else {
    // Classic ATX Flow Mid-Tower
    svg.appendChild(
      svgEl('rect', {
        x: 24,
        y: 10,
        width: 72,
        height: 58,
        rx: 3,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.2,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 28,
        y: 14,
        width: 45,
        height: 38,
        rx: 1.5,
        fill: 'var(--art-glass)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.9,
      }),
    );
    svg.appendChild(svgEl('rect', { x: 28, y: 54, width: 45, height: 10, rx: 1, fill: 'var(--art-pcb)' }));
    // Perforated front mesh strip
    svg.appendChild(svgEl('rect', { x: 76, y: 13, width: 16, height: 51, rx: 1, fill: 'var(--pc3d-mesh-bg)', stroke: 'var(--art-ink)', 'stroke-width': 0.8 }));
    for (let y = 18; y <= 60; y += 5) {
      svg.appendChild(svgEl('line', { x1: 78, y1: y, x2: 90, y2: y, stroke: 'var(--art-pcb-trace)', 'stroke-width': 0.9 }));
    }
    svg.appendChild(svgEl('line', { x1: 31, y1: 18, x2: 31, y2: 48, stroke: 'var(--art-accent)', 'stroke-width': 1.5 }));
  }
}

/* ==================== Category 8: Cooler ==================== */
function drawCoolerArt(svg, comp) {
  const specs = comp?.specs || {};
  const isAio = String(specs.type || '').toLowerCase() === 'aio';
  const heightMm = Number(specs.height_mm);
  const nameText = `${comp?.name || ''} ${comp?.id || ''}`;

  if (isAio) {
    const explicitRad = Number(specs.radiator_mm);
    const radSize =
      Number.isFinite(explicitRad) && explicitRad > 0
        ? explicitRad
        : /360/.test(nameText)
          ? 360
          : /280/.test(nameText)
            ? 280
            : /120/.test(nameText)
              ? 120
              : 240;
    const fanCount = radSize >= 360 ? 3 : radSize <= 120 ? 1 : 2;
    const radW = fanCount === 3 ? 92 : radSize === 280 ? 82 : fanCount === 2 ? 76 : 48;
    const radX = Math.round((120 - radW) / 2);

    // Top horizontal finned radiator
    svg.appendChild(
      svgEl('rect', {
        x: radX,
        y: 11,
        width: radW,
        height: 15,
        rx: 2,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.15,
      }),
    );
    // Radiator fans mounted along radiator
    for (let i = 0; i < fanCount; i += 1) {
      const fcx = radX + Math.round(((i + 0.5) / fanCount) * radW);
      svg.appendChild(
        svgEl('circle', {
          cx: fcx,
          cy: 18.5,
          r: radSize === 280 ? 5.6 : 4.8,
          fill: 'var(--art-pcb)',
          stroke: 'var(--art-metal-highlight)',
          'stroke-width': 1,
        }),
      );
      svg.appendChild(svgEl('circle', { cx: fcx, cy: 18.5, r: 1.6, fill: 'var(--art-metal)' }));
    }

    // Twin curved coolant tubes from radiator fittings to pump head
    const fitX = radX + radW - 10;
    svg.appendChild(
      svgEl('path', {
        d: `M${fitX} 26 C ${fitX + 8} 40, ${fitX + 2} 54, 68 55`,
        fill: 'none',
        stroke: 'var(--art-ink)',
        'stroke-width': 2.5,
      }),
    );
    svg.appendChild(
      svgEl('path', {
        d: `M${fitX - 6} 26 C ${fitX} 38, ${fitX - 4} 50, 66 51`,
        fill: 'none',
        stroke: 'var(--art-pcb-trace)',
        'stroke-width': 2,
      }),
    );

    // Circular CPU cold-plate pump head
    svg.appendChild(
      svgEl('circle', {
        cx: 55,
        cy: 52,
        r: 13.5,
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-accent)',
        'stroke-width': 1.8,
      }),
    );
    svg.appendChild(
      svgEl('circle', {
        cx: 55,
        cy: 52,
        r: 6,
        fill: 'var(--art-copper)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.8,
      }),
    );

    // Radiator size stencil
    svg.appendChild(
      svgEl(
        'text',
        {
          x: 24,
          y: 56,
          'text-anchor': 'middle',
          'font-family': 'var(--font-mono)',
          'font-size': 7,
          'font-weight': 700,
          fill: 'var(--art-ink)',
        },
        `${radSize}`,
      ),
    );
    return;
  }

  // Low-profile SFF air cooler (height <= 75mm)
  if (Number.isFinite(heightMm) && heightMm > 0 && heightMm <= 75) {
    // Copper cold-plate & horizontal heatpipes
    svg.appendChild(
      svgEl('rect', {
        x: 45,
        y: 56,
        width: 30,
        height: 6,
        rx: 1,
        fill: 'var(--art-copper)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.9,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 24,
        y: 38,
        width: 72,
        height: 17,
        rx: 2,
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.1,
      }),
    );
    for (let x = 30; x <= 90; x += 6) {
      svg.appendChild(svgEl('line', { x1: x, y1: 39, x2: x, y2: 54, stroke: 'var(--art-ink)', 'stroke-width': 0.7 }));
    }
    // Slim top-down fan cap
    svg.appendChild(
      svgEl('rect', {
        x: 28,
        y: 28,
        width: 64,
        height: 10,
        rx: 2,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-accent)',
        'stroke-width': 1.1,
      }),
    );
    svg.appendChild(
      svgEl(
        'text',
        {
          x: 60,
          y: 71,
          'text-anchor': 'middle',
          'font-family': 'var(--font-mono)',
          'font-size': 6.8,
          'font-weight': 700,
          fill: 'var(--art-ink)',
        },
        `${heightMm}mm LP`,
      ),
    );
    return;
  }

  // Dual-tower vs Single-tower air cooler
  const isDualTower =
    /(peerless|phantom|nh-d|ak620|dark rock pro|dual)/i.test(nameText) ||
    (Number.isFinite(heightMm) && heightMm >= 158);

  // Copper cold-plate base
  svg.appendChild(
    svgEl('rect', {
      x: 47,
      y: 60,
      width: 26,
      height: 6,
      rx: 1,
      fill: 'var(--art-copper)',
      stroke: 'var(--art-ink)',
      'stroke-width': 0.9,
    }),
  );

  if (isDualTower) {
    // 6 copper heatpipes branching into twin fin towers
    svg.appendChild(
      svgEl('path', {
        d: 'M50 60 L38 52 V13 M54 60 L44 52 V13 M58 60 L50 52 V13 M62 60 L70 52 V13 M66 60 L76 52 V13 M70 60 L82 52 V13',
        fill: 'none',
        stroke: 'var(--art-copper)',
        'stroke-width': 1.5,
      }),
    );
    // Left fin tower + right fin tower
    svg.appendChild(
      svgEl('rect', {
        x: 31,
        y: 14,
        width: 23,
        height: 40,
        rx: 2,
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.05,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 66,
        y: 14,
        width: 23,
        height: 40,
        rx: 2,
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.05,
      }),
    );
    for (let ly = 18; ly <= 50; ly += 4) {
      svg.appendChild(svgEl('line', { x1: 33, y1: ly, x2: 52, y2: ly, stroke: 'var(--art-ink)', 'stroke-width': 0.6 }));
      svg.appendChild(svgEl('line', { x1: 68, y1: ly, x2: 87, y2: ly, stroke: 'var(--art-ink)', 'stroke-width': 0.6 }));
    }
    // Center 120mm fan wedged between towers
    svg.appendChild(
      svgEl('rect', {
        x: 55.5,
        y: 15,
        width: 9,
        height: 39,
        rx: 1.2,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-accent)',
        'stroke-width': 1,
      }),
    );
  } else {
    // Single-tower 4-heatpipe air cooler + side 120mm fan
    svg.appendChild(
      svgEl('path', {
        d: 'M51 60 V13 M57 60 V13 M63 60 V13 M69 60 V13',
        fill: 'none',
        stroke: 'var(--art-copper)',
        'stroke-width': 1.7,
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: 41,
        y: 14,
        width: 34,
        height: 40,
        rx: 2,
        fill: 'var(--art-metal)',
        stroke: 'var(--art-ink)',
        'stroke-width': 1.1,
      }),
    );
    for (let ly = 18; ly <= 50; ly += 4) {
      svg.appendChild(svgEl('line', { x1: 43, y1: ly, x2: 73, y2: ly, stroke: 'var(--art-ink)', 'stroke-width': 0.6 }));
    }
    // Side-mounted 120mm fan frame
    svg.appendChild(
      svgEl('rect', {
        x: 76,
        y: 16,
        width: 9,
        height: 37,
        rx: 1.2,
        fill: 'var(--art-metal-dark)',
        stroke: 'var(--art-accent)',
        'stroke-width': 1,
      }),
    );
  }
}

function createPartArtSvg(component, category, isEmpty = false) {
  const cat = String(category || component?.category || 'cpu').toLowerCase();
  const svgAttrs = {
    class: 'part-visual-svg',
    viewBox: '0 0 120 80',
    preserveAspectRatio: 'xMidYMid meet',
    focusable: 'false',
  };
  if (isEmpty) {
    svgAttrs['aria-hidden'] = 'true';
  } else {
    svgAttrs.role = 'img';
    svgAttrs['aria-label'] = getAltLabel(component, cat);
  }
  const svg = svgEl('svg', svgAttrs);

  addCanvasBase(svg);

  switch (cat) {
    case 'cpu':
      drawCpuArt(svg, component, isEmpty);
      break;
    case 'gpu':
      drawGpuArt(svg, component);
      break;
    case 'motherboard':
      drawMotherboardArt(svg, component, isEmpty);
      break;
    case 'ram':
      drawRamArt(svg, component, isEmpty);
      break;
    case 'storage':
      drawStorageArt(svg, component, isEmpty);
      break;
    case 'psu':
      drawPsuArt(svg, component, isEmpty);
      break;
    case 'case':
      drawCaseArt(svg, component);
      break;
    case 'cooler':
      drawCoolerArt(svg, component);
      break;
    case 'monitor':
      drawMonitorArt(svg, component, isEmpty);
      break;
    default:
      drawCpuArt(svg, component, isEmpty);
      break;
  }

  return svg;
}

/* ==================== Category 9: Monitor ==================== */
function drawMonitorArt(svg, comp, isEmpty = false) {
  const specs = comp?.specs || {};
  const aspect = String(specs.aspect_ratio || '16:9');
  const isUltrawide = aspect === '21:9';
  const sizeInch = Number(specs.size_inch) || 27;
  const panel = String(specs.panel_type || 'IPS').toUpperCase();
  const isOled = panel.includes('OLED');
  const purpose = String(specs.purpose || 'gaming').toLowerCase();
  const refreshHz = Number(specs.refresh_hz) || 144;
  const resLabel = String(specs.resolution || '1440p').toUpperCase();

  const screenW = isUltrawide ? 96 : sizeInch >= 31 ? 84 : sizeInch <= 25 ? 72 : 78;
  const screenH = isUltrawide ? 38 : sizeInch >= 31 ? 46 : sizeInch <= 25 ? 40 : 43;
  const screenX = Math.round((120 - screenW) / 2);
  const screenY = isUltrawide ? 14 : 10;

  // Neck + Stand base (V-wing for gaming, studio square plate for creator/work)
  const neckTop = screenY + screenH;
  svg.appendChild(
    svgEl('rect', {
      x: 56,
      y: neckTop,
      width: 8,
      height: 10,
      fill: 'var(--art-metal)',
      stroke: 'var(--art-ink)',
      'stroke-width': 0.9,
    }),
  );

  if (purpose === 'gaming' && !isEmpty) {
    svg.appendChild(
      svgEl('path', {
        d: `M38 ${neckTop + 13} L60 ${neckTop + 8} L82 ${neckTop + 13}`,
        fill: 'none',
        stroke: 'var(--art-ink)',
        'stroke-width': 2.4,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      }),
    );
  } else {
    svg.appendChild(
      svgEl('rect', {
        x: 41,
        y: neckTop + 9,
        width: 38,
        height: 4,
        rx: 1.5,
        fill: 'var(--art-metal-highlight)',
        stroke: 'var(--art-ink)',
        'stroke-width': 0.9,
      }),
    );
  }

  // Outer ultra-thin bezel frame
  svg.appendChild(
    svgEl('rect', {
      x: screenX,
      y: screenY,
      width: screenW,
      height: screenH,
      rx: 3,
      fill: 'var(--art-metal-dark)',
      stroke: isOled && !isEmpty ? 'var(--art-copper)' : 'var(--art-ink)',
      'stroke-width': 1.3,
    }),
  );

  // Inner display canvas
  const pad = 2.5;
  const inX = screenX + pad;
  const inY = screenY + pad;
  const inW = screenW - pad * 2;
  const inH = screenH - pad * 2 - 2;
  svg.appendChild(
    svgEl('rect', {
      x: inX,
      y: inY,
      width: inW,
      height: inH,
      rx: 1.5,
      fill: 'var(--art-pcb)',
    }),
  );

  if (isEmpty) {
    svg.appendChild(
      svgEl(
        'text',
        {
          x: 60,
          y: screenY + Math.round(screenH / 2) + 2,
          'text-anchor': 'middle',
          'font-family': 'var(--font-mono)',
          'font-size': 7.5,
          'font-weight': 700,
          fill: 'var(--art-ink)',
        },
        'MONITOR',
      ),
    );
    return;
  }

  if (purpose === 'creator' || isOled) {
    // Creator / OLED studio color calibration swatches & contrast horizon
    const swW = Math.floor((inW - 16) / 3);
    svg.appendChild(
      svgEl('rect', {
        x: inX + 5,
        y: inY + 5,
        width: swW,
        height: inH - 16,
        rx: 1.5,
        fill: 'var(--art-accent)',
        opacity: '0.88',
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: inX + 8 + swW,
        y: inY + 5,
        width: swW,
        height: inH - 16,
        rx: 1.5,
        fill: 'var(--art-copper)',
        opacity: '0.9',
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: inX + 11 + swW * 2,
        y: inY + 5,
        width: swW,
        height: inH - 16,
        rx: 1.5,
        fill: 'var(--art-metal-highlight)',
      }),
    );
  } else if (purpose === 'work') {
    // Clean split-window productivity workspace layout
    svg.appendChild(
      svgEl('rect', {
        x: inX + 5,
        y: inY + 5,
        width: Math.round(inW * 0.42),
        height: inH - 15,
        rx: 1.5,
        fill: 'var(--art-metal)',
      }),
    );
    svg.appendChild(
      svgEl('rect', {
        x: inX + 8 + Math.round(inW * 0.42),
        y: inY + 5,
        width: Math.round(inW * 0.44),
        height: inH - 15,
        rx: 1.5,
        fill: 'var(--art-metal-highlight)',
      }),
    );
  } else {
    // High-refresh gaming crosshair & telemetry horizon
    const cx = 60;
    const cy = inY + Math.round((inH - 8) / 2);
    svg.appendChild(
      svgEl('circle', {
        cx,
        cy,
        r: 7.5,
        fill: 'none',
        stroke: 'var(--art-screen-accent)',
        'stroke-width': 1.2,
      }),
    );
    svg.appendChild(
      svgEl('line', {
        x1: cx - 12,
        y1: cy,
        x2: cx + 12,
        y2: cy,
        stroke: 'var(--art-screen-copper)',
        'stroke-width': 1,
      }),
    );
    svg.appendChild(
      svgEl('line', {
        x1: cx,
        y1: cy - 10,
        x2: cx,
        y2: cy + 10,
        stroke: 'var(--art-screen-copper)',
        'stroke-width': 1,
      }),
    );
  }

  // Bottom HUD spec stencil inside screen (uses screen-safe token for dark & light contrast)
  const tagText = `${isOled ? 'OLED' : resLabel} ${refreshHz}HZ`;
  svg.appendChild(
    svgEl(
      'text',
      {
        x: 60,
        y: inY + inH - 3,
        'text-anchor': 'middle',
        'font-family': 'var(--font-mono)',
        'font-size': 6.2,
        'font-weight': 700,
        fill: 'var(--art-screen-ink)',
      },
      tagText,
    ),
  );
}

/**
 * Creates a zero-CLS 3:2 visual container holding bespoke offline SVG hardware art
 * with an optional seamless local assets/parts/ photo drop-in overlay.
 * Supports size 'xl' (full-width banner), 'lg' (120x80), and 'md' (96x64), plus
 * empty: true muted studio silhouette mode when no part is picked yet.
 *
 * @param {Record<string, any> | null | undefined} component
 * @param {{ size?: 'xl' | 'lg' | 'md', empty?: boolean, category?: string, manifest?: Record<string, string> | Map<string, string> | null, className?: string }} [options]
 * @returns {HTMLDivElement}
 */
export function createPartVisual(component, options = {}) {
  const size = options.size === 'xl' ? 'xl' : options.size === 'lg' ? 'lg' : 'md';
  const isEmpty = options.empty === true || (!component && options.empty !== false);
  const category = String(options.category || component?.category || 'cpu').toLowerCase();
  const interactive = typeof options.onInspect === 'function' && !isEmpty && Boolean(component);

  const sizeClass =
    size === 'xl'
      ? 'part-visual--xl'
      : size === 'lg'
        ? 'part-visual--lg'
        : 'part-visual--md';

  const container = document.createElement(interactive ? 'button' : 'div');
  const classList = ['part-visual', sizeClass];
  if (isEmpty) {
    classList.push('part-visual--empty');
  }
  if (typeof options.className === 'string' && options.className.trim()) {
    classList.push(options.className.trim());
  }
  container.className = classList.join(' ');
  container.dataset.partCategory = category;
  if (isEmpty) {
    container.dataset.empty = 'true';
    container.setAttribute('aria-hidden', 'true');
  }
  if (component && typeof component.id === 'string' && component.id) {
    container.dataset.partId = component.id;
  }
  if (interactive) {
    container.type = 'button';
    container.setAttribute('aria-label', options.inspectAriaLabel || getAltLabel(component, category));
    container.addEventListener('click', () => {
      options.onInspect(component, category, container.id || null);
    });
  }

  const svg = createPartArtSvg(component, category, isEmpty);
  container.appendChild(svg);

  const localPhotoPath = isEmpty ? null : resolveLocalPartPhoto(component, options.manifest ?? null);
  if (localPhotoPath) {
    const photoMat = document.createElement('div');
    photoMat.className = 'part-visual-photo-mat';

    const img = document.createElement('img');
    img.className = 'part-visual-photo';
    const imgWidth = size === 'xl' ? '240' : size === 'lg' ? '120' : '96';
    const imgHeight = size === 'xl' ? '160' : size === 'lg' ? '80' : '64';
    img.setAttribute('width', imgWidth);
    img.setAttribute('height', imgHeight);
    img.setAttribute('alt', getAltLabel(component, category));
    img.setAttribute('loading', options.eager === true ? 'eager' : 'lazy');
    if (options.eager === true) {
      img.setAttribute('fetchpriority', 'high');
    }
    img.setAttribute('decoding', 'async');

    const handleReady = () => {
      if (img.naturalWidth > 0) {
        img.classList.add('part-visual-photo--ready');
        photoMat.classList.add('part-visual-photo-mat--ready');
        svg.setAttribute('aria-hidden', 'true');
      } else {
        photoMat.remove();
        svg.removeAttribute('aria-hidden');
      }
    };

    const handleError = () => {
      photoMat.remove();
      svg.removeAttribute('aria-hidden');
    };

    img.addEventListener('load', handleReady, { once: true });
    img.addEventListener('error', handleError, { once: true });
    img.src = localPhotoPath;

    if (img.complete && img.naturalWidth > 0) {
      handleReady();
    }

    photoMat.appendChild(img);
    container.appendChild(photoMat);
  }

  if (interactive && size === 'xl') {
    const hint = document.createElement('span');
    hint.className = 'inspect-hint';
    hint.setAttribute('aria-hidden', 'true');
    const eyeSvg = svgEl('svg', {
      width: 13,
      height: 13,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });
    eyeSvg.appendChild(svgEl('path', { d: 'M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z' }));
    eyeSvg.appendChild(svgEl('circle', { cx: 12, cy: 12, r: 3 }));
    hint.appendChild(eyeSvg);
    hint.appendChild(document.createTextNode(options.inspectLabel || 'Detail'));
    container.appendChild(hint);
  }

  return container;
}
