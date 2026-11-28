/**
 * Helper DOM aman (tanpa innerHTML) dan pembuat ikon SVG inline.
 * Semua teks dimasukkan lewat textContent agar aman dari XSS.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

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

      if (key === 'className') {
        node.className = String(value);
      } else if (key === 'dataset' && typeof value === 'object') {
        for (const [dataKey, dataVal] of Object.entries(value)) {
          if (dataVal !== undefined && dataVal !== null) {
            node.dataset[dataKey] = String(dataVal);
          }
        }
      } else if (key.startsWith('on') && typeof value === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), value);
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
