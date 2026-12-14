/**
 * Halaman Sambutan (Welcome Stage + 1.5s "Make it yourself" Intro + Button-Free 4-Slide Loop)
 * & Whoosh + Blurred-Background Pop-Up Tab 3 Langkah Pertanyaan Cepat (#onboarding-root)
 * untuk aPart City v3.2 (docs/DESIGN.md Section 10).
 *
 * - 100% DOM & SVG native (el() + document.createElementNS), zero innerHTML, zero raw hex.
 * - Terhubung penuh dengan token tema css/theme.css (Dark/Light x 4 aksen).
 * - Menghormati prefers-reduced-motion: reduce & membersihkan seluruh timer di destroyWelcomeView().
 */

import { estimatePower } from '../logic/power.js';
import { el, clearEl, createIcon } from './dom.js';
import { getStrings } from './i18n.js';
import { calculateBuildPriceStats } from './format.js';
import { createPartVisual } from './partArt.js';
import {
  ONBOARDING_PURPOSES,
  getOnboardingPresetsByPurpose,
} from './presets.js';
import { VALID_EXPERIENCES } from './onboarding.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const INTRO_HOLD_MS = 1500;
const SLIDE_INTERVAL_MS = 3800;

let activeIntroTimer = null;
let activeSlideTimer = null;
let activePopupKeydownHandler = null;
let activePopupTransitionTimer = null;
let lastPopupTriggerId = null;

/**
 * Menghentikan seluruh timer Halaman Sambutan (intro 1.5s & loop 4 slide).
 */
export function destroyWelcomeView() {
  if (activeIntroTimer !== null) {
    clearTimeout(activeIntroTimer);
    activeIntroTimer = null;
  }
  if (activeSlideTimer !== null) {
    clearInterval(activeSlideTimer);
    activeSlideTimer = null;
  }
}

/**
 * Membersihkan listener keyboard & timer transisi pop-up Pertanyaan Cepat.
 */
export function destroyOnboardingPopup() {
  if (activePopupKeydownHandler) {
    document.removeEventListener('keydown', activePopupKeydownHandler);
    activePopupKeydownHandler = null;
  }
  if (activePopupTransitionTimer !== null) {
    clearTimeout(activePopupTransitionTimer);
    activePopupTransitionTimer = null;
  }
}

function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  );
}

function isReducedMotionPreferred() {
  return Boolean(
    typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
}

function svgEl(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val !== undefined && val !== null && val !== false) {
      node.setAttribute(key, String(val));
    }
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (child instanceof Node) {
      node.appendChild(child);
    } else {
      node.appendChild(document.createTextNode(String(child)));
    }
  }
  return node;
}

/* ==================== 4 Ilustrasi SVG Slideshow (360 x 164) ==================== */

function createSlideIllustration(slideId) {
  const root = svgEl('svg', {
    class: `welcome-slide-svg welcome-slide-svg--${slideId}`,
    viewBox: '0 0 360 164',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  // Latar kanvas studio dalam ilustrasi
  root.appendChild(
    svgEl('rect', {
      x: '4',
      y: '4',
      width: '352',
      height: '156',
      rx: '12',
      fill: 'var(--art-bg)',
      stroke: 'var(--art-border)',
      'stroke-width': '1.5',
    }),
  );

  if (slideId === 'assemble') {
    // Casing & Motherboard dengan part CPU, RAM, GPU yang "snap-in"
    root.appendChild(
      svgEl(
        'g',
        {},
        svgEl('rect', {
          x: '56',
          y: '18',
          width: '248',
          height: '128',
          rx: '10',
          fill: 'var(--art-metal-dark)',
          stroke: 'var(--art-metal-highlight)',
          'stroke-width': '1.6',
        }),
        svgEl('rect', {
          x: '74',
          y: '28',
          width: '156',
          height: '92',
          rx: '5',
          fill: 'var(--art-pcb)',
          stroke: 'var(--art-pcb-trace)',
          'stroke-width': '1.2',
        }),
        svgEl('path', {
          d: 'M86 106 H156 L168 94 H216 M184 38 V72 L172 84',
          fill: 'none',
          stroke: 'var(--art-copper)',
          'stroke-width': '1.6',
          opacity: '0.8',
        }),
        // PSU shroud bawah
        svgEl('rect', {
          x: '74',
          y: '124',
          width: '212',
          height: '14',
          rx: '3',
          fill: 'var(--art-metal)',
        }),
        // Kipas depan casing
        svgEl('circle', {
          cx: '274',
          cy: '52',
          r: '16',
          fill: 'none',
          stroke: 'var(--art-metal-highlight)',
          'stroke-width': '2',
        }),
        svgEl('circle', {
          cx: '274',
          cy: '92',
          r: '16',
          fill: 'none',
          stroke: 'var(--art-metal-highlight)',
          'stroke-width': '2',
        }),
      ),
    );

    // CPU snap-in
    root.appendChild(
      svgEl(
        'g',
        { class: 'wsvg-anim-cpu' },
        svgEl('rect', {
          x: '106',
          y: '40',
          width: '36',
          height: '36',
          rx: '4',
          fill: 'var(--art-metal)',
          stroke: 'var(--accent)',
          'stroke-width': '1.8',
        }),
        svgEl('rect', {
          x: '115',
          y: '49',
          width: '18',
          height: '18',
          rx: '2',
          fill: 'var(--art-copper)',
        }),
      ),
    );

    // RAM sticks snap-in
    root.appendChild(
      svgEl(
        'g',
        { class: 'wsvg-anim-ram' },
        svgEl('rect', {
          x: '158',
          y: '38',
          width: '7',
          height: '42',
          rx: '1.5',
          fill: 'var(--art-metal-highlight)',
          stroke: 'var(--accent)',
          'stroke-width': '1.2',
        }),
        svgEl('rect', {
          x: '170',
          y: '38',
          width: '7',
          height: '42',
          rx: '1.5',
          fill: 'var(--art-metal-highlight)',
          stroke: 'var(--accent)',
          'stroke-width': '1.2',
        }),
      ),
    );

    // GPU dual-fan snap-in
    root.appendChild(
      svgEl(
        'g',
        { class: 'wsvg-anim-gpu' },
        svgEl('rect', {
          x: '86',
          y: '86',
          width: '132',
          height: '26',
          rx: '4',
          fill: 'var(--art-metal)',
          stroke: 'var(--accent)',
          'stroke-width': '1.8',
        }),
        svgEl('circle', {
          cx: '122',
          cy: '99',
          r: '8.5',
          fill: 'var(--art-metal-dark)',
          stroke: 'var(--art-ink)',
          'stroke-width': '1.2',
        }),
        svgEl('circle', {
          cx: '176',
          cy: '99',
          r: '8.5',
          fill: 'var(--art-metal-dark)',
          stroke: 'var(--art-ink)',
          'stroke-width': '1.2',
        }),
      ),
    );
    return root;
  }

  if (slideId === 'compat') {
    // 3 baris pemeriksaan kompatibilitas yang menyala berurutan
    const rows = [
      { y: 26, label: 'AM5 CPU + B650 Board', tag: 'SOCKET OK', cls: 'wsvg-check-1' },
      { y: 66, label: 'DDR5-6000 + 2x16GB', tag: 'RAM OK', cls: 'wsvg-check-2' },
      { y: 106, label: 'GPU 261mm + PSU 750W', tag: 'FIT & WATT OK', cls: 'wsvg-check-3' },
    ];
    for (const row of rows) {
      root.appendChild(
        svgEl(
          'g',
          { class: row.cls },
          svgEl('rect', {
            x: '30',
            y: row.y,
            width: '300',
            height: '32',
            rx: '7',
            fill: 'var(--art-pcb)',
            stroke: 'var(--art-border)',
            'stroke-width': '1.4',
          }),
          svgEl('circle', {
            cx: '50',
            cy: row.y + 16,
            r: '9',
            fill: 'var(--airflow-great)',
          }),
          svgEl('polyline', {
            points: `${45.5} ${row.y + 16.2} ${48.8} ${row.y + 19.5} ${55} ${row.y + 12.8}`,
            fill: 'none',
            stroke: 'var(--bg-page)',
            'stroke-width': '2.2',
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          }),
          svgEl(
            'text',
            {
              x: '68',
              y: row.y + 20,
              fill: 'var(--art-screen-ink)',
              'font-family': 'var(--font-mono)',
              'font-size': '11.5',
              'font-weight': '700',
            },
            row.label,
          ),
          svgEl(
            'text',
            {
              x: '316',
              y: row.y + 20,
              'text-anchor': 'end',
              fill: 'var(--art-screen-accent)',
              'font-family': 'var(--font-mono)',
              'font-size': '10',
              'font-weight': '700',
            },
            row.tag,
          ),
        ),
      );
    }
    return root;
  }

  if (slideId === 'fps') {
    // Gauge FPS di kiri + bar 1080p / 1440p / 4K di kanan
    root.appendChild(
      svgEl(
        'g',
        {},
        svgEl('path', {
          d: 'M 42 118 A 56 56 0 0 1 154 118',
          fill: 'none',
          stroke: 'var(--art-metal)',
          'stroke-width': '10',
          'stroke-linecap': 'round',
        }),
        svgEl('path', {
          d: 'M 42 118 A 56 56 0 0 1 142 84',
          fill: 'none',
          stroke: 'var(--accent)',
          'stroke-width': '10',
          'stroke-linecap': 'round',
        }),
        svgEl(
          'g',
          { class: 'wsvg-fps-needle' },
          svgEl('line', {
            x1: '98',
            y1: '118',
            x2: '136',
            y2: '82',
            stroke: 'var(--art-copper)',
            'stroke-width': '3.5',
            'stroke-linecap': 'round',
          }),
          svgEl('circle', {
            cx: '98',
            cy: '118',
            r: '5.5',
            fill: 'var(--art-ink)',
          }),
        ),
        svgEl(
          'text',
          {
            x: '98',
            y: '142',
            'text-anchor': 'middle',
            fill: 'var(--art-ink)',
            'font-family': 'var(--font-mono)',
            'font-size': '13',
            'font-weight': '800',
          },
          '165+ FPS',
        ),
      ),
    );

    const bars = [
      { y: 34, label: '1080p', w: 126, cls: 'wsvg-bar-1' },
      { y: 74, label: '1440p', w: 98, cls: 'wsvg-bar-2' },
      { y: 114, label: '4K', w: 68, cls: 'wsvg-bar-3' },
    ];
    for (const bar of bars) {
      root.appendChild(
        svgEl(
          'g',
          {},
          svgEl(
            'text',
            {
              x: '182',
              y: bar.y + 11,
              fill: 'var(--art-ink)',
              'font-family': 'var(--font-mono)',
              'font-size': '10.5',
              'font-weight': '700',
            },
            bar.label,
          ),
          svgEl('rect', {
            x: '226',
            y: bar.y,
            width: '104',
            height: '14',
            rx: '7',
            fill: 'var(--art-metal-dark)',
          }),
          svgEl('rect', {
            class: bar.cls,
            x: '226',
            y: bar.y,
            width: String(Math.min(104, bar.w)),
            height: '14',
            rx: '7',
            fill: 'var(--accent)',
          }),
        ),
      );
    }
    return root;
  }

  // Slide 4: price (Kartu referensi harga IDR & tombol marketplace)
  root.appendChild(
    svgEl(
      'g',
      {},
      svgEl('rect', {
        x: '32',
        y: '24',
        width: '296',
        height: '76',
        rx: '9',
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-border)',
        'stroke-width': '1.5',
      }),
      svgEl(
        'text',
        {
          x: '48',
          y: '46',
          fill: 'var(--art-screen-copper)',
          'font-family': 'var(--font-mono)',
          'font-size': '10.5',
          'font-weight': '700',
        },
        'MARKETPLACE PRICING',
      ),
      svgEl(
        'text',
        {
          class: 'wsvg-price-total',
          x: '48',
          y: '74',
          fill: 'var(--art-screen-ink)',
          'font-family': 'var(--font-display)',
          'font-size': '22',
          'font-weight': '800',
        },
        'Rp 24.850.000',
      ),
      svgEl('rect', {
        x: '48',
        y: '84',
        width: '264',
        height: '6',
        rx: '3',
        fill: 'var(--art-metal-dark)',
      }),
      svgEl('rect', {
        class: 'wsvg-price-meter',
        x: '48',
        y: '84',
        width: '198',
        height: '6',
        rx: '3',
        fill: 'var(--art-screen-copper)',
      }),
      // 3 chip marketplace bawah
      svgEl('rect', {
        x: '32',
        y: '114',
        width: '92',
        height: '26',
        rx: '6',
        fill: 'var(--shop-tokopedia-bg)',
        stroke: 'var(--shop-tokopedia-border)',
        'stroke-width': '1.3',
      }),
      svgEl(
        'text',
        {
          x: '78',
          y: '131',
          'text-anchor': 'middle',
          fill: 'var(--shop-tokopedia-text)',
          'font-family': 'var(--font-sans)',
          'font-size': '11',
          'font-weight': '700',
        },
        'Tokopedia',
      ),
      svgEl('rect', {
        x: '134',
        y: '114',
        width: '92',
        height: '26',
        rx: '6',
        fill: 'var(--shop-shopee-bg)',
        stroke: 'var(--shop-shopee-border)',
        'stroke-width': '1.3',
      }),
      svgEl(
        'text',
        {
          x: '180',
          y: '131',
          'text-anchor': 'middle',
          fill: 'var(--shop-shopee-text)',
          'font-family': 'var(--font-sans)',
          'font-size': '11',
          'font-weight': '700',
        },
        'Shopee',
      ),
      svgEl('rect', {
        x: '236',
        y: '114',
        width: '92',
        height: '26',
        rx: '6',
        fill: 'var(--shop-blibli-bg)',
        stroke: 'var(--shop-blibli-border)',
        'stroke-width': '1.3',
      }),
      svgEl(
        'text',
        {
          x: '282',
          y: '131',
          'text-anchor': 'middle',
          fill: 'var(--shop-blibli-text)',
          'font-family': 'var(--font-sans)',
          'font-size': '11',
          'font-weight': '700',
        },
        'Blibli',
      ),
    ),
  );

  return root;
}

/* ==================== 6 Ilustrasi SVG Kartu Pertanyaan (180 x 96) ==================== */

function createExperienceSvg(kind) {
  const root = svgEl('svg', {
    class: 'onboard-card-svg',
    viewBox: '0 0 180 96',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  root.appendChild(
    svgEl('rect', {
      x: '2',
      y: '2',
      width: '176',
      height: '92',
      rx: '10',
      fill: 'var(--art-bg)',
      stroke: 'var(--art-border)',
      'stroke-width': '1.4',
    }),
  );

  if (kind === 'beginner') {
    // Buku panduan terbuka + chip CPU bertanda panah bantu
    root.appendChild(
      svgEl(
        'g',
        {},
        svgEl('rect', {
          x: '24',
          y: '22',
          width: '56',
          height: '52',
          rx: '6',
          fill: 'var(--art-pcb)',
          stroke: 'var(--accent)',
          'stroke-width': '1.6',
        }),
        svgEl('line', { x1: '34', y1: '36', x2: '68', y2: '36', stroke: 'var(--art-ink)', 'stroke-width': '2', 'stroke-linecap': 'round' }),
        svgEl('line', { x1: '34', y1: '47', x2: '62', y2: '47', stroke: 'var(--art-copper)', 'stroke-width': '2', 'stroke-linecap': 'round' }),
        svgEl('line', { x1: '34', y1: '58', x2: '56', y2: '58', stroke: 'var(--art-metal-highlight)', 'stroke-width': '2', 'stroke-linecap': 'round' }),
        svgEl('rect', {
          x: '102',
          y: '26',
          width: '48',
          height: '44',
          rx: '6',
          fill: 'var(--art-metal)',
          stroke: 'var(--art-metal-highlight)',
          'stroke-width': '1.5',
        }),
        svgEl('rect', {
          x: '115',
          y: '37',
          width: '22',
          height: '22',
          rx: '3',
          fill: 'var(--art-copper)',
        }),
        svgEl('path', {
          d: 'M84 48 H96',
          stroke: 'var(--art-copper)',
          'stroke-width': '2',
          'stroke-linecap': 'round',
        }),
        svgEl('polygon', {
          points: '94,44.5 100,48 94,51.5',
          fill: 'var(--art-copper)',
        }),
      ),
    );
    return root;
  }

  if (kind === 'intermediate') {
    // Pasangan CPU + GPU seimbang dengan lencana centang
    root.appendChild(
      svgEl(
        'g',
        {},
        svgEl('rect', {
          x: '22',
          y: '26',
          width: '44',
          height: '44',
          rx: '6',
          fill: 'var(--art-metal)',
          stroke: 'var(--art-metal-highlight)',
          'stroke-width': '1.5',
        }),
        svgEl('rect', { x: '33', y: '37', width: '22', height: '22', rx: '2.5', fill: 'var(--art-copper)' }),
        svgEl('rect', {
          x: '82',
          y: '32',
          width: '76',
          height: '32',
          rx: '6',
          fill: 'var(--art-pcb)',
          stroke: 'var(--accent)',
          'stroke-width': '1.6',
        }),
        svgEl('circle', { cx: '104', cy: '48', r: '10', fill: 'var(--art-metal-dark)', stroke: 'var(--art-ink)', 'stroke-width': '1.3' }),
        svgEl('circle', { cx: '136', cy: '48', r: '10', fill: 'var(--art-metal-dark)', stroke: 'var(--art-ink)', 'stroke-width': '1.3' }),
        svgEl('circle', { cx: '74', cy: '24', r: '9', fill: 'var(--airflow-great)' }),
        svgEl('polyline', {
          points: '70 24.2 73 27.2 78.5 21.2',
          fill: 'none',
          stroke: 'var(--bg-page)',
          'stroke-width': '2',
          'stroke-linecap': 'round',
        }),
      ),
    );
    return root;
  }

  // expert: Rak spesifikasi padat 4 keping RAM + dual M.2 + garis penggaris presisi
  root.appendChild(
    svgEl(
      'g',
      {},
      svgEl('rect', {
        x: '20',
        y: '16',
        width: '140',
        height: '64',
        rx: '6',
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-metal-highlight)',
        'stroke-width': '1.5',
      }),
      svgEl('rect', { x: '30', y: '24', width: '28', height: '28', rx: '3', fill: 'var(--art-metal)', stroke: 'var(--accent)', 'stroke-width': '1.4' }),
      svgEl('rect', { x: '37', y: '31', width: '14', height: '14', rx: '1.5', fill: 'var(--art-copper)' }),
      svgEl('rect', { x: '68', y: '22', width: '5', height: '32', rx: '1', fill: 'var(--art-metal-highlight)' }),
      svgEl('rect', { x: '76', y: '22', width: '5', height: '32', rx: '1', fill: 'var(--accent)' }),
      svgEl('rect', { x: '84', y: '22', width: '5', height: '32', rx: '1', fill: 'var(--art-metal-highlight)' }),
      svgEl('rect', { x: '92', y: '22', width: '5', height: '32', rx: '1', fill: 'var(--accent)' }),
      svgEl('rect', { x: '108', y: '24', width: '42', height: '12', rx: '2', fill: 'var(--art-metal)', stroke: 'var(--art-copper)', 'stroke-width': '1.2' }),
      svgEl('rect', { x: '108', y: '42', width: '42', height: '12', rx: '2', fill: 'var(--art-metal)', stroke: 'var(--art-copper)', 'stroke-width': '1.2' }),
      svgEl('rect', { x: '30', y: '60', width: '120', height: '12', rx: '2.5', fill: 'var(--art-metal)', stroke: 'var(--accent)', 'stroke-width': '1.3' }),
    ),
  );
  return root;
}

function createPurposeSvg(purpose) {
  const root = svgEl('svg', {
    class: 'onboard-card-svg',
    viewBox: '0 0 180 96',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  root.appendChild(
    svgEl('rect', {
      x: '2',
      y: '2',
      width: '176',
      height: '92',
      rx: '10',
      fill: 'var(--art-bg)',
      stroke: 'var(--art-border)',
      'stroke-width': '1.4',
    }),
  );

  if (purpose === 'gaming') {
    // Monitor gaming high-refresh + GPU dual fan + HUD FPS
    root.appendChild(
      svgEl(
        'g',
        {},
        svgEl('rect', {
          x: '24',
          y: '16',
          width: '96',
          height: '54',
          rx: '5',
          fill: 'var(--art-pcb)',
          stroke: 'var(--accent)',
          'stroke-width': '1.7',
        }),
        svgEl('rect', { x: '60', y: '70', width: '24', height: '6', fill: 'var(--art-metal-highlight)' }),
        svgEl('rect', { x: '48', y: '76', width: '48', height: '4', rx: '2', fill: 'var(--art-metal)' }),
        svgEl('circle', { cx: '72', cy: '43', r: '11', fill: 'none', stroke: 'var(--art-copper)', 'stroke-width': '1.6' }),
        svgEl('line', { x1: '72', y1: '28', x2: '72', y2: '58', stroke: 'var(--art-copper)', 'stroke-width': '1.3' }),
        svgEl('line', { x1: '57', y1: '43', x2: '87', y2: '43', stroke: 'var(--art-copper)', 'stroke-width': '1.3' }),
        svgEl('text', { x: '31', y: '28', fill: 'var(--accent)', 'font-family': 'var(--font-mono)', 'font-size': '8.5', 'font-weight': '800' }, '144+'),
        // Mini vertikal GPU di kanan
        svgEl('rect', { x: '130', y: '18', width: '28', height: '60', rx: '5', fill: 'var(--art-metal)', stroke: 'var(--art-metal-highlight)', 'stroke-width': '1.4' }),
        svgEl('circle', { cx: '144', cy: '34', r: '8', fill: 'var(--art-metal-dark)', stroke: 'var(--art-ink)', 'stroke-width': '1.2' }),
        svgEl('circle', { cx: '144', cy: '60', r: '8', fill: 'var(--art-metal-dark)', stroke: 'var(--art-ink)', 'stroke-width': '1.2' }),
      ),
    );
    return root;
  }

  if (purpose === 'editing') {
    // Timeline NLE multi-track + playhead tembaga
    root.appendChild(
      svgEl(
        'g',
        {},
        svgEl('rect', {
          x: '20',
          y: '16',
          width: '140',
          height: '64',
          rx: '6',
          fill: 'var(--art-pcb)',
          stroke: 'var(--art-metal-highlight)',
          'stroke-width': '1.5',
        }),
        svgEl('rect', { x: '30', y: '26', width: '58', height: '10', rx: '3', fill: 'var(--accent)' }),
        svgEl('rect', { x: '94', y: '26', width: '54', height: '10', rx: '3', fill: 'var(--art-metal-highlight)' }),
        svgEl('rect', { x: '30', y: '43', width: '84', height: '10', rx: '3', fill: 'var(--art-copper)' }),
        svgEl('rect', { x: '120', y: '43', width: '28', height: '10', rx: '3', fill: 'var(--accent)' }),
        svgEl('rect', { x: '44', y: '60', width: '92', height: '9', rx: '3', fill: 'var(--art-metal)' }),
        svgEl('line', { x1: '86', y1: '18', x2: '86', y2: '76', stroke: 'var(--art-ink)', 'stroke-width': '2' }),
        svgEl('polygon', { points: '81,18 91,18 86,24', fill: 'var(--art-ink)' }),
      ),
    );
    return root;
  }

  // work: Layar kerja dua panel + menara PC senyap ringkas
  root.appendChild(
    svgEl(
      'g',
      {},
      svgEl('rect', {
        x: '20',
        y: '18',
        width: '94',
        height: '52',
        rx: '5',
        fill: 'var(--art-pcb)',
        stroke: 'var(--art-metal-highlight)',
        'stroke-width': '1.5',
      }),
      svgEl('rect', { x: '27', y: '25', width: '38', height: '38', rx: '3', fill: 'var(--art-metal-dark)' }),
      svgEl('line', { x1: '32', y1: '33', x2: '58', y2: '33', stroke: 'var(--accent)', 'stroke-width': '2', 'stroke-linecap': 'round' }),
      svgEl('line', { x1: '32', y1: '42', x2: '54', y2: '42', stroke: 'var(--art-ink)', 'stroke-width': '1.8', 'stroke-linecap': 'round' }),
      svgEl('line', { x1: '32', y1: '51', x2: '60', y2: '51', stroke: 'var(--art-metal-highlight)', 'stroke-width': '1.8', 'stroke-linecap': 'round' }),
      svgEl('rect', { x: '71', y: '25', width: '36', height: '17', rx: '3', fill: 'var(--art-metal)' }),
      svgEl('rect', { x: '71', y: '46', width: '36', height: '17', rx: '3', fill: 'var(--art-metal-dark)', stroke: 'var(--art-copper)', 'stroke-width': '1.2' }),
      svgEl('rect', { x: '56', y: '70', width: '22', height: '6', fill: 'var(--art-metal-highlight)' }),
      // Menara casing ringkas di kanan
      svgEl('rect', {
        x: '126',
        y: '20',
        width: '32',
        height: '56',
        rx: '5',
        fill: 'var(--art-metal)',
        stroke: 'var(--accent)',
        'stroke-width': '1.5',
      }),
      svgEl('circle', { cx: '142', cy: '30', r: '2.5', fill: 'var(--accent)' }),
      svgEl('line', { x1: '133', y1: '44', x2: '151', y2: '44', stroke: 'var(--art-metal-dark)', 'stroke-width': '2' }),
      svgEl('line', { x1: '133', y1: '52', x2: '151', y2: '52', stroke: 'var(--art-metal-dark)', 'stroke-width': '2' }),
      svgEl('line', { x1: '133', y1: '60', x2: '151', y2: '60', stroke: 'var(--art-metal-dark)', 'stroke-width': '2' }),
    ),
  );
  return root;
}

/* ==================== 1. Welcome Stage (activeWindow === 'welcome') ==================== */

export function createWelcomeView({
  prefs,
  pickedCount = 0,
  onStartOnboarding,
  onGoBuilder,
  onKeepCurrentBuild,
}) {
  destroyWelcomeView();

  const s = getStrings(prefs.lang);
  const w = s.welcome;
  const slides = Array.isArray(w.slides) ? w.slides : [];

  const showcaseSection = el('section', {
    className: 'welcome-showcase welcome-rise-4',
    'aria-label': w.slideshowAria,
  });

  function mountSlideshowLoop(startIndex) {
    let currentIndex = startIndex;

    function drawSlide(restoreFocusIdx = null) {
      const slide = slides[currentIndex] || slides[0];
      if (!slide) return;

      clearEl(showcaseSection);

      const stage = el(
        'div',
        { className: 'welcome-showcase-stage' },
        el('div', { className: 'welcome-slide-visual' }, createSlideIllustration(slide.id)),
        el(
          'div',
          { className: 'welcome-slide-copy', 'aria-live': 'polite' },
          el('span', { className: 'welcome-slide-count mono' }, `0${currentIndex + 1} / 0${slides.length}`),
          el('h2', { className: 'welcome-slide-title' }, slide.title),
          el('p', { className: 'welcome-slide-caption' }, slide.caption),
        ),
      );

      // 4 progress-fill dots only (Prev/Next/Pause removed per R-37 recorded owner override)
      const dotsBar = el(
        'div',
        { className: 'welcome-dots-bar', role: 'group', 'aria-label': w.slideshowAria },
        slides.map((sl, dIdx) =>
          el(
            'button',
            {
              id: `welcome-slide-dot-${dIdx}`,
              type: 'button',
              className: dIdx === currentIndex ? 'welcome-dot-btn welcome-dot-btn--active' : 'welcome-dot-btn',
              'aria-label': w.slideDotAria(dIdx + 1, sl.title),
              'aria-pressed': String(dIdx === currentIndex),
              onClick: () => {
                currentIndex = dIdx;
                drawSlide(dIdx);
                restartLoop();
              },
            },
            el(
              'span',
              { className: 'welcome-dot-track', 'aria-hidden': 'true' },
              el('span', { className: 'welcome-dot-fill' }),
            ),
          ),
        ),
      );

      showcaseSection.append(stage, dotsBar);

      if (typeof restoreFocusIdx === 'number') {
        const dotEl = showcaseSection.querySelector(`#welcome-slide-dot-${restoreFocusIdx}`);
        if (dotEl && typeof dotEl.focus === 'function') {
          dotEl.focus({ preventScroll: true });
        }
      }
    }

    function restartLoop() {
      if (activeSlideTimer !== null) {
        clearInterval(activeSlideTimer);
        activeSlideTimer = null;
      }
      if (isReducedMotionPreferred() || slides.length <= 1) return;
      activeSlideTimer = window.setInterval(() => {
        if (!showcaseSection.isConnected) {
          destroyWelcomeView();
          return;
        }
        if (document.hidden) return;
        currentIndex = (currentIndex + 1) % slides.length;
        drawSlide(null);
      }, SLIDE_INTERVAL_MS);
    }

    showcaseSection.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        currentIndex = ((currentIndex - 1) % slides.length + slides.length) % slides.length;
        drawSlide(currentIndex);
        restartLoop();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        currentIndex = (currentIndex + 1) % slides.length;
        drawSlide(currentIndex);
        restartLoop();
      }
    });

    drawSlide(null);
    restartLoop();
  }

  if (isReducedMotionPreferred()) {
    mountSlideshowLoop(0);
  } else {
    showcaseSection.appendChild(
      el(
        'div',
        { className: 'welcome-intro-splash' },
        el('p', { className: 'welcome-intro-note' }, w.introNote),
        el('span', { className: 'welcome-intro-rule', 'aria-hidden': 'true' }),
      ),
    );
    activeIntroTimer = window.setTimeout(() => {
      activeIntroTimer = null;
      if (!showcaseSection.isConnected) return;
      mountSlideshowLoop(0);
    }, INTRO_HOLD_MS);
  }

  const secondaryBtn =
    pickedCount > 0
      ? el(
          'button',
          {
            id: 'btn-welcome-keep-build',
            type: 'button',
            className: 'btn btn-accent-outline btn-welcome-secondary',
            onClick: onKeepCurrentBuild || onGoBuilder,
          },
          w.keepBuildCta(pickedCount),
        )
      : el(
          'button',
          {
            id: 'btn-welcome-continue',
            type: 'button',
            className: 'btn btn-welcome-secondary',
            onClick: onGoBuilder,
          },
          w.continueBuilderCta,
        );

  const ctaRow = el(
    'div',
    { className: 'welcome-cta-row welcome-rise-3' },
    el(
      'button',
      {
        id: 'btn-welcome-start',
        type: 'button',
        className: 'btn btn-primary btn-welcome-cta',
        onClick: onStartOnboarding,
      },
      w.startCta,
      createIcon('arrowRight', 18),
    ),
    secondaryBtn,
  );

  const stageCard = el(
    'div',
    { className: 'welcome-stage-card' },
    el(
      'div',
      { className: 'welcome-hero-copy' },
      el('p', { className: 'welcome-lead welcome-rise-1' }, w.lead),
      el(
        'h1',
        { id: 'welcome-heading', className: 'welcome-headline welcome-rise-2' },
        w.headlinePrefix,
        el('span', { className: 'welcome-accent-word' }, w.headlineAccent),
      ),
      el('p', { className: 'welcome-subtitle welcome-rise-2' }, w.subtitle),
      ctaRow,
    ),
    showcaseSection,
  );

  return el('div', { className: 'container welcome-shell' }, stageCard);
}

/* ==================== 2. Whoosh + Blurred-Background Pop-Up Tab (#onboarding-root) ==================== */

/**
 * Memutar animasi whoosh keluar pada tahap pertanyaan saat ini sebelum berganti ke tahap berikutnya.
 * Langsung memanggil onSwap() tanpa jeda bila prefers-reduced-motion aktif.
 */
export function transitionOnboardingPopupStep(root, dir, onSwap) {
  if (activePopupTransitionTimer !== null) {
    clearTimeout(activePopupTransitionTimer);
    activePopupTransitionTimer = null;
  }
  const stage = root ? root.querySelector('#onboard-question-stage') : null;
  if (!stage || isReducedMotionPreferred()) {
    onSwap();
    return;
  }
  stage.classList.remove('whoosh-in-fwd', 'whoosh-in-back');
  stage.classList.add(dir === 'back' ? 'whoosh-out-back' : 'whoosh-out-fwd');
  activePopupTransitionTimer = window.setTimeout(() => {
    activePopupTransitionTimer = null;
    onSwap();
  }, 130);
}

/**
 * Merender Pop-Up Tab 3 Langkah Pertanyaan Cepat di #onboarding-root di atas latar belakang buram.
 * Mendukung reuseSheet agar langkah 1->2->3 bertransisi mulus tanpa mengulang animasi masuk backdrop/sheet.
 */
export function renderOnboardingPopup(
  root,
  popupState,
  {
    experience = null,
    purpose = 'gaming',
    pickedCount = 0,
    db,
    componentsById,
    prefs,
    onClose,
    onBack,
    onSkip,
    onKeepCurrentBuild,
    onSelectExperience,
    onSelectPurpose,
    onChangePurposeFilter,
    onSelectPreset,
    onStartEmpty,
    onOpenAutoBuilder,
  },
) {
  if (!root) return;

  if (activePopupKeydownHandler) {
    document.removeEventListener('keydown', activePopupKeydownHandler);
    activePopupKeydownHandler = null;
  }

  const wasOpen = root.childNodes.length > 0;

  if (!popupState) {
    destroyOnboardingPopup();
    clearEl(root);
    if (wasOpen && !document.querySelector('#modal-root .modal-dialog')) {
      const target =
        (lastPopupTriggerId && document.getElementById(lastPopupTriggerId)) ||
        document.getElementById('btn-welcome-start') ||
        document.getElementById('app-main');
      lastPopupTriggerId = null;
      if (target && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    } else if (!wasOpen) {
      lastPopupTriggerId = null;
    }
    return;
  }

  if (popupState.triggerId) {
    lastPopupTriggerId = popupState.triggerId;
  }

  const s = getStrings(prefs.lang);
  const ob = s.onboarding;
  const safeStep = popupState.step === 2 || popupState.step === 3 ? popupState.step : 1;
  const safePurpose = ONBOARDING_PURPOSES.includes(purpose) ? purpose : 'gaming';
  const dir = popupState.dir || 'fwd';

  const stepBars = [1, 2, 3].map((idx) =>
    el('span', {
      className:
        idx < safeStep
          ? 'onboard-step-bar onboard-step-bar--done'
          : idx === safeStep
            ? 'onboard-step-bar onboard-step-bar--current'
            : 'onboard-step-bar',
      'aria-hidden': 'true',
    }),
  );

  const topRightBtn =
    pickedCount > 0
      ? el(
          'button',
          {
            id: 'btn-onboard-top-keep',
            type: 'button',
            className: 'btn btn-accent-outline btn-sm',
            onClick: onKeepCurrentBuild,
          },
          ob.keepCurrentBtn(pickedCount),
        )
      : el(
          'button',
          {
            id: 'btn-onboard-skip',
            type: 'button',
            className: 'btn btn-ghost btn-sm',
            onClick: onSkip,
          },
          ob.skipBtn,
        );

  const topBar = el(
    'div',
    { className: 'onboard-topbar' },
    el(
      'button',
      {
        id: 'btn-onboard-back',
        type: 'button',
        className: 'btn btn-sm',
        onClick: safeStep === 1 ? onClose : onBack,
      },
      createIcon(safeStep === 1 ? 'close' : 'arrowLeft', 15),
      safeStep === 1 ? ob.closeBtn : ob.backBtn,
    ),
    el(
      'div',
      { className: 'onboard-progress-wrap' },
      el('span', { className: 'onboard-step-label mono' }, ob.stepCounter(safeStep, 3)),
      el('div', { className: 'onboard-step-bars' }, stepBars),
    ),
    topRightBtn,
  );

  const stageAnimClass =
    dir === 'back'
      ? 'onboard-question-stage whoosh-in-back'
      : dir === 'fwd'
        ? 'onboard-question-stage whoosh-in-fwd'
        : 'onboard-question-stage';

  let stageNode = null;

  if (safeStep === 1) {
    /* Only highlight an option chosen during THIS popup session (resets cleanly on reopen!) */
    const activeExp = popupState.sessionExperience !== undefined ? popupState.sessionExperience : null;
    const cards = VALID_EXPERIENCES.map((expKey) => {
      const copy = ob.experiences[expKey];
      const isSelected = activeExp === expKey;
      return el(
        'button',
        {
          id: `btn-exp-${expKey}`,
          type: 'button',
          className: isSelected
            ? 'onboard-choice-card onboard-choice-card--selected'
            : 'onboard-choice-card',
          'aria-pressed': String(isSelected),
          onClick: (e) => {
            if (e.currentTarget instanceof HTMLElement) e.currentTarget.blur();
            onSelectExperience(expKey);
          },
        },
        createExperienceSvg(expKey),
        el(
          'div',
          { className: 'onboard-choice-head' },
          el('span', { className: 'onboard-choice-title' }, copy.title),
          el('span', { className: 'onboard-choice-tag' }, copy.badge),
        ),
        el('p', { className: 'onboard-choice-desc' }, copy.desc),
      );
    });

    stageNode = el(
      'div',
      { id: 'onboard-question-stage', className: stageAnimClass },
      el(
        'div',
        { className: 'onboard-heading-block' },
        el('h2', { id: 'onboard-step-heading', className: 'onboard-title', tabindex: '-1' }, ob.step1Title),
        el('p', { className: 'onboard-sub' }, ob.step1Sub),
      ),
      el('div', { className: 'onboard-choice-grid' }, cards),
    );
  } else if (safeStep === 2) {
    const activePurp = popupState.sessionPurpose !== undefined ? popupState.sessionPurpose : null;
    const cards = ONBOARDING_PURPOSES.map((purposeKey) => {
      const copy = ob.purposes[purposeKey];
      const isSelected = activePurp === purposeKey;
      return el(
        'button',
        {
          id: `btn-purpose-${purposeKey}`,
          type: 'button',
          className: isSelected
            ? 'onboard-choice-card onboard-choice-card--selected'
            : 'onboard-choice-card',
          'aria-pressed': String(isSelected),
          onClick: (e) => {
            if (e.currentTarget instanceof HTMLElement) e.currentTarget.blur();
            onSelectPurpose(purposeKey);
          },
        },
        createPurposeSvg(purposeKey),
        el(
          'div',
          { className: 'onboard-choice-head' },
          el('span', { className: 'onboard-choice-title' }, copy.title),
          el('span', { className: 'onboard-choice-tag' }, copy.badge),
        ),
        el('p', { className: 'onboard-choice-desc' }, copy.desc),
      );
    });

    stageNode = el(
      'div',
      { id: 'onboard-question-stage', className: stageAnimClass },
      el(
        'div',
        { className: 'onboard-heading-block' },
        el('h2', { id: 'onboard-step-heading', className: 'onboard-title', tabindex: '-1' }, ob.step2Title),
        el('p', { className: 'onboard-sub' }, ob.step2Sub),
      ),
      el('div', { className: 'onboard-choice-grid' }, cards),
    );
  } else {
    const purposeTabs = el(
      'div',
      { className: 'onboard-purpose-tabs', role: 'group', 'aria-label': ob.purposeFilterAria },
      ONBOARDING_PURPOSES.map((pKey) =>
        el(
          'button',
          {
            id: `btn-step3-purpose-${pKey}`,
            type: 'button',
            className: 'prefs-choice-btn',
            'aria-pressed': String(safePurpose === pKey),
            onClick: () => onChangePurposeFilter(pKey),
          },
          ob.purposes[pKey].title,
        ),
      ),
    );

    const effectivePriceMode = prefs.priceMode === 'off' ? 'idr' : prefs.priceMode;
    const presets = getOnboardingPresetsByPurpose(safePurpose);

    const presetCards = presets.map((preset) => {
      const priceStats = calculateBuildPriceStats(
        preset.build,
        componentsById,
        effectivePriceMode,
        prefs.lang,
      );
      const power = estimatePower(preset.build, db);
      const heroCompId = preset.build.gpu || preset.build.cpu;
      const heroComp = heroCompId ? componentsById.get(heroCompId) : null;
      const heroVisual = createPartVisual(heroComp, {
        category: preset.build.gpu ? 'gpu' : 'cpu',
        size: 'lg',
      });

      const tierLabel = ob.tiers[preset.tier] || preset.tier;
      const titleText = preset.title[prefs.lang] || preset.title.id;
      const descText = preset.desc[prefs.lang] || preset.desc.id;
      const highlightText = preset.highlight[prefs.lang] || preset.highlight.id;

      return el(
        'article',
        {
          className:
            preset.tier === 'balanced'
              ? 'onboard-preset-card onboard-preset-card--featured'
              : 'onboard-preset-card',
        },
        el(
          'div',
          { className: 'onboard-preset-top' },
          el('span', { className: 'onboard-choice-tag' }, tierLabel),
          power.estimated_w > 0
            ? el('span', { className: 'onboard-power-chip mono' }, ob.powerTag(power.estimated_w))
            : null,
        ),
        el('div', { className: 'onboard-preset-visual-row' }, heroVisual),
        el('h3', { className: 'onboard-preset-title' }, titleText),
        el('p', { className: 'onboard-preset-spec mono' }, descText),
        el('p', { className: 'onboard-preset-highlight' }, highlightText),
        priceStats.hasPrices
          ? el('div', { className: 'onboard-preset-price tabular-nums' }, priceStats.formattedTotal)
          : null,
        el(
          'button',
          {
            id: `btn-preset-pick-${preset.id}`,
            type: 'button',
            className: 'btn btn-accent-outline onboard-preset-btn',
            onClick: () => onSelectPreset(preset),
          },
          ob.usePresetBtn,
        ),
      );
    });

    const bottomStrip = el(
      'div',
      { className: 'onboard-empty-strip' },
      el(
        'div',
        { className: 'onboard-empty-copy' },
        el(
          'h3',
          { className: 'onboard-empty-title' },
          pickedCount > 0 ? ob.keepCardTitle(pickedCount) : ob.emptyCardTitle,
        ),
        el(
          'p',
          { className: 'onboard-empty-desc' },
          pickedCount > 0 ? ob.keepHint : ob.emptyCardDesc,
        ),
      ),
      el(
        'div',
        { className: 'onboard-bottom-actions' },
        pickedCount > 0
          ? el(
              'button',
              {
                id: 'btn-onboard-keep-build',
                type: 'button',
                className: 'btn btn-primary',
                onClick: onKeepCurrentBuild,
              },
              ob.keepCurrentBtn(pickedCount),
            )
          : null,
        typeof onOpenAutoBuilder === 'function'
          ? el(
              'button',
              {
                id: 'btn-onboard-autobuilder',
                type: 'button',
                className: 'btn btn-accent-outline',
                onClick: onOpenAutoBuilder,
              },
              createIcon('sliders', 15),
              s.advisor.step3AutoBuildBtn,
            )
          : null,
        el(
          'button',
          {
            id: 'btn-onboard-empty',
            type: 'button',
            className: 'btn',
            onClick: onStartEmpty,
          },
          ob.emptyCardTitle,
          createIcon('arrowRight', 15),
        ),
      ),
    );

    stageNode = el(
      'div',
      { id: 'onboard-question-stage', className: stageAnimClass },
      el(
        'div',
        { className: 'onboard-heading-block' },
        el('h2', { id: 'onboard-step-heading', className: 'onboard-title', tabindex: '-1' }, ob.step3Title),
        el('p', { className: 'onboard-sub' }, ob.step3Sub),
        purposeTabs,
      ),
      el('div', { className: 'onboard-preset-grid' }, presetCards),
      bottomStrip,
    );
  }

  let sheet = popupState.reuseSheet ? root.querySelector('.onboard-popup-sheet') : null;

  if (sheet) {
    clearEl(sheet);
    sheet.append(topBar, stageNode);
  } else {
    clearEl(root);
    sheet = el(
      'div',
      {
        className: 'onboard-popup-sheet',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'onboard-step-heading',
      },
      topBar,
      stageNode,
    );

    const backdrop = el(
      'div',
      {
        className: 'onboard-popup-backdrop',
        onClick: (e) => {
          if (e.target === backdrop) onClose();
        },
      },
      sheet,
    );

    root.appendChild(backdrop);
  }

  const activeSheet = sheet;
  activePopupKeydownHandler = (e) => {
    if (document.querySelector('#modal-root .modal-dialog')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = getFocusableElements(activeSheet);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };
  document.addEventListener('keydown', activePopupKeydownHandler);

  if (!document.querySelector('#modal-root .modal-dialog')) {
    window.requestAnimationFrame(() => {
      const focusEl =
        (popupState.focusTargetId && document.getElementById(popupState.focusTargetId)) ||
        document.getElementById('onboard-step-heading');
      if (focusEl && typeof focusEl.focus === 'function') {
        focusEl.focus({ preventScroll: true });
      }
    });
  }
}
