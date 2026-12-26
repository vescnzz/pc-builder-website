/**
 * Helper DOM aman berbasis createElement dan textContent, serta pembuat ikon SVG inline.
 * Semua teks dimasukkan lewat textContent agar aman dari XSS.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const URL_ATTRS = new Set(['href', 'src', 'action', 'formaction', 'xlink:href']);
const UNSAFE_CSS_VALUE_RE = /(?:url\s*\(|expression\s*\(|@import|javascript:|vbscript:)/i;
const SAFE_DATA_IMAGE_RE = /^data:image\/(?:png|jpeg|webp|gif);base64,/i;

/**
 * Validates URL attribute values as defense-in-depth against javascript:/vbscript:/data:text/html.
 * @param {unknown} rawUrl
 * @param {{ allowDataImage?: boolean, allowBlob?: boolean }} [options]
 * @returns {boolean}
 */
export function isSafeUrl(rawUrl, { allowDataImage = false, allowBlob = false } = {}) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  const compact = trimmed.replace(/[\u0000-\u0020\u007F]+/g, '');
  if (!compact) return false;
  if (compact.startsWith('//')) return false;

  const schemeMatch = compact.match(/^([a-z][a-z0-9+.-]*):/i);
  if (!schemeMatch) {
    return true;
  }

  const scheme = schemeMatch[1].toLowerCase();
  if (scheme === 'https' || scheme === 'http' || scheme === 'mailto') {
    return true;
  }
  if (scheme === 'blob' && allowBlob) {
    return true;
  }
  if (scheme === 'data' && allowDataImage && SAFE_DATA_IMAGE_RE.test(compact)) {
    return true;
  }
  return false;
}

function applySafeStyles(node, styleInput) {
  if (!node || !node.style) return;

  if (typeof styleInput === 'string') {
    const declarations = styleInput.split(';');
    for (const decl of declarations) {
      const sep = decl.indexOf(':');
      if (sep <= 0) continue;
      const prop = decl.slice(0, sep).trim();
      const val = decl.slice(sep + 1).trim();
      if (!prop || !val || UNSAFE_CSS_VALUE_RE.test(val)) continue;
      if (/^(?:--[a-z0-9_-]+|[a-z][a-z0-9-]*)$/i.test(prop)) {
        node.style.setProperty(prop, val);
      }
    }
    return;
  }

  if (styleInput && typeof styleInput === 'object') {
    for (const [prop, rawVal] of Object.entries(styleInput)) {
      if (rawVal === undefined || rawVal === null) continue;
      const val = String(rawVal).trim();
      if (!val || UNSAFE_CSS_VALUE_RE.test(val)) continue;
      if (/^(?:--[a-z0-9_-]+|[a-z][a-z0-9-]*)$/i.test(prop)) {
        node.style.setProperty(prop, val);
      }
    }
  }
}

/**
 * Membuat elemen DOM dengan atribut dan anak-anaknya secara aman.
 * @param {string} tag
 * @param {Record<string, any>} [attrs]
 * @param {...(Node | string | number | null | undefined | false)} children
 * @returns {HTMLElement}
 */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);

  if (attrs && typeof attrs === 'object') {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === undefined || value === null || value === false) continue;

      const lowerKey = key.toLowerCase();

      if (key === 'className') {
        node.className = String(value);
      } else if (key === 'dataset' && typeof value === 'object') {
        for (const [dataKey, dataVal] of Object.entries(value)) {
          if (dataVal !== undefined && dataVal !== null) {
            node.dataset[dataKey] = String(dataVal);
          }
        }
      } else if (lowerKey === 'style') {
        // Apply styles through CSSOM so strict `style-src 'self'` CSP stays intact
        applySafeStyles(node, value);
      } else if (lowerKey.startsWith('on')) {
        if (typeof value === 'function') {
          node.addEventListener(lowerKey.slice(2), value);
        }
      } else if (lowerKey === 'srcdoc') {
        continue;
      } else if (URL_ATTRS.has(lowerKey)) {
        const strVal = String(value);
        if (isSafeUrl(strVal, { allowDataImage: lowerKey === 'src', allowBlob: lowerKey === 'href' })) {
          node.setAttribute(key, strVal);
        }
      } else if (
        key === 'checked' ||
        key === 'disabled' ||
        key === 'selected' ||
        key === 'readOnly' ||
        key === 'required'
      ) {
        node[key] = Boolean(value);
      } else if (key === 'value') {
        node.value = String(value);
      } else {
        node.setAttribute(key, value === true ? '' : String(value));
      }
    }
  }

  appendChildren(node, children);
  return node;
}

function appendChildren(parent, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (Array.isArray(child)) {
      appendChildren(parent, child);
    } else if (child instanceof Node) {
      parent.appendChild(child);
    } else {
      parent.appendChild(document.createTextNode(String(child)));
    }
  }
}

/**
 * Mengosongkan isi elemen secara aman.
 * @param {Element | null} node
 */
export function clearEl(node) {
  if (!node) return;
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

/**
 * Definisi path ikon SVG geometris 24x24 (tanpa dependensi eksternal).
 */
const ICON_DEFS = {
  error: [
    ['circle', { cx: '12', cy: '12', r: '10' }],
    ['line', { x1: '15', y1: '9', x2: '9', y2: '15' }],
    ['line', { x1: '9', y1: '9', x2: '15', y2: '15' }],
  ],
  warning: [
    ['path', { d: 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z' }],
    ['line', { x1: '12', y1: '9', x2: '12', y2: '13' }],
    ['line', { x1: '12', y1: '17', x2: '12.01', y2: '17' }],
  ],
  check: [
    ['circle', { cx: '12', cy: '12', r: '10' }],
    ['polyline', { points: '8.5 12.5 11 15 16 9.5' }],
  ],
  checkPlain: [['polyline', { points: '20 6 9 17 4 12' }]],
  info: [
    ['circle', { cx: '12', cy: '12', r: '10' }],
    ['line', { x1: '12', y1: '16', x2: '12', y2: '12' }],
    ['line', { x1: '12', y1: '8', x2: '12.01', y2: '8' }],
  ],
  save: [
    ['path', { d: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z' }],
    ['polyline', { points: '17 21 17 13 7 13 7 21' }],
    ['polyline', { points: '7 3 7 8 15 8' }],
  ],
  link: [
    ['path', { d: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71' }],
    ['path', { d: 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71' }],
  ],
  reset: [
    ['polyline', { points: '1 4 1 10 7 10' }],
    ['path', { d: 'M3.51 15a9 9 0 1 0 2.13-9.36L1 10' }],
  ],
  trash: [
    ['polyline', { points: '3 6 5 6 21 6' }],
    ['path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }],
  ],
  plus: [
    ['line', { x1: '12', y1: '5', x2: '12', y2: '19' }],
    ['line', { x1: '5', y1: '12', x2: '19', y2: '12' }],
  ],
  close: [
    ['line', { x1: '18', y1: '6', x2: '6', y2: '18' }],
    ['line', { x1: '6', y1: '6', x2: '18', y2: '18' }],
  ],
  sliders: [
    ['line', { x1: '4', y1: '21', x2: '4', y2: '14' }],
    ['line', { x1: '4', y1: '10', x2: '4', y2: '3' }],
    ['line', { x1: '12', y1: '21', x2: '12', y2: '12' }],
    ['line', { x1: '12', y1: '8', x2: '12', y2: '3' }],
    ['line', { x1: '20', y1: '21', x2: '20', y2: '16' }],
    ['line', { x1: '20', y1: '12', x2: '20', y2: '3' }],
    ['line', { x1: '1', y1: '14', x2: '7', y2: '14' }],
    ['line', { x1: '9', y1: '8', x2: '15', y2: '8' }],
    ['line', { x1: '17', y1: '16', x2: '23', y2: '16' }],
  ],
  copy: [
    ['rect', { x: '9', y: '9', width: '13', height: '13', rx: '2', ry: '2' }],
    ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }],
  ],
  sun: [
    ['circle', { cx: '12', cy: '12', r: '4' }],
    ['line', { x1: '12', y1: '2', x2: '12', y2: '4' }],
    ['line', { x1: '12', y1: '20', x2: '12', y2: '22' }],
    ['line', { x1: '4.93', y1: '4.93', x2: '6.34', y2: '6.34' }],
    ['line', { x1: '17.66', y1: '17.66', x2: '19.07', y2: '19.07' }],
    ['line', { x1: '2', y1: '12', x2: '4', y2: '12' }],
    ['line', { x1: '20', y1: '12', x2: '22', y2: '12' }],
    ['line', { x1: '6.34', y1: '17.66', x2: '4.93', y2: '19.07' }],
    ['line', { x1: '19.07', y1: '4.93', x2: '17.66', y2: '6.34' }],
  ],
  moon: [
    ['path', { d: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z' }],
  ],
  lock: [
    ['rect', { x: '3', y: '11', width: '18', height: '11', rx: '2', ry: '2' }],
    ['path', { d: 'M7 11V7a5 5 0 0 1 10 0v4' }],
  ],
  unlock: [
    ['rect', { x: '3', y: '11', width: '18', height: '11', rx: '2', ry: '2' }],
    ['path', { d: 'M7 11V7a5 5 0 0 1 9.9-1' }],
  ],
  download: [
    ['path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }],
    ['polyline', { points: '7 10 12 15 17 10' }],
    ['line', { x1: '12', y1: '15', x2: '12', y2: '3' }],
  ],
  upload: [
    ['path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }],
    ['polyline', { points: '17 8 12 3 7 8' }],
    ['line', { x1: '12', y1: '3', x2: '12', y2: '15' }],
  ],
  edit: [
    ['path', { d: 'M12 20h9' }],
    ['path', { d: 'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z' }],
  ],
  pencil: [
    ['path', { d: 'M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z' }],
    ['path', { d: 'm15 5 4 4' }],
  ],
  gauge: [
    ['path', { d: 'M12 14l4-4' }],
    ['path', { d: 'M3.34 19a10 10 0 1 1 17.32 0' }],
  ],
  cpuChip: [
    ['rect', { x: '6', y: '6', width: '12', height: '12', rx: '1.5' }],
    ['rect', { x: '9.5', y: '9.5', width: '5', height: '5', rx: '0.5' }],
    ['line', { x1: '9', y1: '2', x2: '9', y2: '6' }],
    ['line', { x1: '15', y1: '2', x2: '15', y2: '6' }],
    ['line', { x1: '9', y1: '18', x2: '9', y2: '22' }],
    ['line', { x1: '15', y1: '18', x2: '15', y2: '22' }],
    ['line', { x1: '2', y1: '9', x2: '6', y2: '9' }],
    ['line', { x1: '2', y1: '15', x2: '6', y2: '15' }],
    ['line', { x1: '18', y1: '9', x2: '22', y2: '9' }],
    ['line', { x1: '18', y1: '15', x2: '22', y2: '15' }],
  ],
  gpuCard: [
    ['rect', { x: '2', y: '6', width: '20', height: '12', rx: '2' }],
    ['circle', { cx: '8.5', cy: '12', r: '3' }],
    ['circle', { cx: '15.5', cy: '12', r: '3' }],
    ['line', { x1: '6', y1: '18', x2: '6', y2: '20' }],
    ['line', { x1: '12', y1: '18', x2: '12', y2: '20' }],
  ],
  externalLink: [
    ['path', { d: 'M14 3h7v7' }],
    ['line', { x1: '10', y1: '14', x2: '21', y2: '3' }],
    ['path', { d: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6' }],
  ],
  gear: [
    ['circle', { cx: '12', cy: '12', r: '3' }],
    ['path', { d: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z' }],
  ],
  cube3d: [
    ['path', { d: 'M12 2 3 7v10l9 5 9-5V7l-9-5z' }],
    ['polyline', { points: '3 7 12 12 21 7' }],
    ['line', { x1: '12', y1: '22', x2: '12', y2: '12' }],
  ],
  store: [
    ['path', { d: 'M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z' }],
    ['line', { x1: '3', y1: '6', x2: '21', y2: '6' }],
    ['path', { d: 'M16 10a4 4 0 0 1-8 0' }],
  ],
  rotateLeft: [
    ['polyline', { points: '1 4 1 10 7 10' }],
    ['path', { d: 'M3.51 15a9 9 0 1 0 2.13-9.36L1 10' }],
  ],
  rotateRight: [
    ['polyline', { points: '23 4 23 10 17 10' }],
    ['path', { d: 'M20.49 15a9 9 0 1 1-2.12-9.36L23 10' }],
  ],
  clipboardList: [
    ['rect', { x: '8', y: '2', width: '8', height: '4', rx: '1', ry: '1' }],
    ['path', { d: 'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2' }],
    ['line', { x1: '9', y1: '12', x2: '15', y2: '12' }],
    ['line', { x1: '9', y1: '16', x2: '13', y2: '16' }],
  ],
  fpsMeter: [
    ['polyline', { points: '22 12 18 12 15 21 9 3 6 12 2 12' }],
  ],
  arrowLeft: [
    ['line', { x1: '19', y1: '12', x2: '5', y2: '12' }],
    ['polyline', { points: '12 19 5 12 12 5' }],
  ],
  arrowRight: [
    ['line', { x1: '5', y1: '12', x2: '19', y2: '12' }],
    ['polyline', { points: '12 5 19 12 12 19' }],
  ],
  arrowUp: [
    ['line', { x1: '12', y1: '19', x2: '12', y2: '5' }],
    ['polyline', { points: '5 12 12 5 19 12' }],
  ],
  wind: [
    ['path', { d: 'M9.59 4.59A2 2 0 1 1 11 8H2' }],
    ['path', { d: 'M12.59 19.41A2 2 0 1 0 14 16H2' }],
    ['path', { d: 'M17.73 7.73A2.5 2.5 0 1 1 19.5 12H2' }],
  ],
  trendingUp: [
    ['polyline', { points: '22 7 13.5 15.5 8.5 10.5 2 17' }],
    ['polyline', { points: '16 7 22 7 22 13' }],
  ],
  wand: [
    ['path', { d: 'm15 4-1 1 5 5 1-1-5-5Z' }],
    ['path', { d: 'm13 6-9 9 5 5 9-9-5-5Z' }],
    ['line', { x1: '4', y1: '4', x2: '6', y2: '6' }],
    ['line', { x1: '18', y1: '18', x2: '20', y2: '20' }],
  ],
  compare: [
    ['rect', { x: '3', y: '4', width: '7', height: '16', rx: '1.5' }],
    ['rect', { x: '14', y: '4', width: '7', height: '16', rx: '1.5' }],
  ],
  undo: [
    ['polyline', { points: '9 14 4 9 9 4' }],
    ['path', { d: 'M20 20v-7a4 4 0 0 0-4-4H4' }],
  ],
  bolt: [
    ['polygon', { points: '13 2 3 14 12 14 11 22 21 10 12 10 13 2' }],
  ],
  wrench: [
    ['path', { d: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z' }],
  ],
  play: [
    ['polygon', { points: '6 4 20 12 6 20 6 4' }],
  ],
  pause: [
    ['rect', { x: '6', y: '4', width: '4', height: '16', rx: '1' }],
    ['rect', { x: '14', y: '4', width: '4', height: '16', rx: '1' }],
  ],
  monitor: [
    ['rect', { x: '2', y: '3', width: '20', height: '14', rx: '2', ry: '2' }],
    ['line', { x1: '8', y1: '21', x2: '16', y2: '21' }],
    ['line', { x1: '12', y1: '17', x2: '12', y2: '21' }],
  ],
  eye: [
    ['path', { d: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z' }],
    ['circle', { cx: '12', cy: '12', r: '3' }],
  ],
};

/**
 * Membuat ikon SVG aksesibel (aria-hidden="true").
 * @param {keyof typeof ICON_DEFS} name
 * @param {number} [size=16]
 * @param {string} [extraClass='']
 * @returns {SVGSVGElement}
 */
export function createIcon(name, size = 16, extraClass = '') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', extraClass ? `icon ${extraClass}` : 'icon');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  const shapes = ICON_DEFS[name] || ICON_DEFS.info;
  for (const [shapeTag, shapeAttrs] of shapes) {
    const shape = document.createElementNS(SVG_NS, shapeTag);
    for (const [k, v] of Object.entries(shapeAttrs)) {
      shape.setAttribute(k, v);
    }
    svg.appendChild(shape);
  }

  return svg;
}
