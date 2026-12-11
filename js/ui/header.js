/**
 * Render #app-header (Wordmark tipografis aPart City v3.0, Navigasi pill switch 2 Jendela:
 * PC Builder | FPS Calculator, ID|EN, Build Tersimpan, tombol Pengaturan berikon Gear,
 * serta garis circuit trace tipis di tepi bawah), #app-banner (KOSONG kecuali fallback stub),
 * dan #app-footer (satu baris ramah).
 */

import { el, clearEl, createIcon } from './dom.js';
import { getStrings } from './i18n.js';

export function renderHeader(
  container,
  {
    prefs,
    activeWindow,
    settingsOpen,
    showcaseOpen,
    savedCount,
    onSwitchWindow,
    onOpenSettings,
    onOpenShowcase,
    onUpdatePrefs,
  },
) {
  if (!container) return;
  clearEl(container);

  const s = getStrings(prefs.lang);
  const skipLink = document.querySelector('.skip-link');
  if (skipLink) skipLink.textContent = s.skipLink;

  // Navigasi 2 Jendela Utama: satu pill switch besar berikon
  const windowNav = el(
    'nav',
    {
      className: 'window-nav',
      'aria-label': s.navWindowLabel,
    },
    el(
      'button',
      {
        id: 'btn-win-builder',
        type: 'button',
        className: activeWindow === 'builder' ? 'window-nav-btn window-nav-btn--active' : 'window-nav-btn',
        'aria-current': activeWindow === 'builder' ? 'page' : null,
        onClick: () => onSwitchWindow('builder'),
      },
      createIcon('wrench', 17),
      s.navBuilder,
    ),
    el(
      'button',
      {
        id: 'btn-win-fps',
        type: 'button',
        className: activeWindow === 'fps' ? 'window-nav-btn window-nav-btn--active' : 'window-nav-btn',
        'aria-current': activeWindow === 'fps' ? 'page' : null,
        onClick: () => onSwitchWindow('fps'),
      },
      createIcon('fpsMeter', 17),
      s.navFps,
    ),
  );

  // Toggle Bahasa ID | EN
  const langSwitch = el(
    'div',
    {
      className: 'segmented-control',
      role: 'group',
      'aria-label': s.langSwitchLabel,
    },
    el(
      'button',
      {
        id: 'btn-lang-id',
        type: 'button',
        className: 'segmented-btn',
        'aria-pressed': String(prefs.lang === 'id'),
        onClick: () => {
          if (prefs.lang !== 'id') onUpdatePrefs({ lang: 'id' });
        },
      },
      'ID',
    ),
    el(
      'button',
      {
        id: 'btn-lang-en',
        type: 'button',
        className: 'segmented-btn',
        'aria-pressed': String(prefs.lang === 'en'),
        onClick: () => {
          if (prefs.lang !== 'en') onUpdatePrefs({ lang: 'en' });
        },
      },
      'EN',
    ),
  );

  // Tombol sekunder Build Tersimpan (non-primary agar Save Build tetap satu-satunya CTA terisi)
  const showcaseBtn = el(
    'button',
    {
      id: 'btn-open-showcase',
      type: 'button',
      className: showcaseOpen
        ? 'btn btn-accent-outline btn-header-action btn-header-action--active'
        : 'btn btn-header-action',
      'aria-expanded': String(Boolean(showcaseOpen)),
      'aria-haspopup': 'dialog',
      onClick: () => onOpenShowcase('__active__', 'btn-open-showcase'),
    },
    createIcon('save', 16),
    savedCount > 0 ? `${s.showcaseBtn} (${savedCount})` : s.showcaseBtn,
  );

  // Tombol Pengaturan jelas dengan ikon gear + label, permukaan & batas tegas (non-primary)
  const settingsBtn = el(
    'button',
    {
      id: 'btn-open-settings',
      type: 'button',
      className: settingsOpen ? 'btn btn-settings btn-settings--open' : 'btn btn-settings',
      'aria-expanded': String(Boolean(settingsOpen)),
      'aria-haspopup': 'dialog',
      onClick: () => onOpenSettings('btn-open-settings'),
    },
    createIcon('gear', 17),
    s.settingsBtn,
  );

  const inner = el(
    'div',
    { className: 'container header-inner' },
    el(
      'div',
      { className: 'header-hero-row' },
      el(
        'div',
        { className: 'brand-copy' },
        el(
          'div',
          { className: 'brand-title-line' },
          el(
            'h1',
            { className: 'brand-title' },
            el('span', { className: 'brand-word-light' }, 'aPart'),
            ' ',
            el('span', { className: 'brand-word-heavy' }, 'City'),
          ),
          el('span', { className: 'brand-version' }, s.versionTag),
        ),
      ),
      el(
        'div',
        { className: 'header-controls' },
        windowNav,
        langSwitch,
        showcaseBtn,
        settingsBtn,
      ),
    ),
  );

  container.appendChild(inner);
  container.appendChild(el('div', { className: 'header-circuit-trace', 'aria-hidden': 'true' }));
}

/**
 * #app-banner dibiarkan KOSONG pada pemakaian normal (ZERO banner/pop-up di bawah header).
 * Hanya tampil apabila fetch('./data/components.json') gagal total (mode cadangan stub).
 */
export function renderBanner(container, { lang, usingStubData, loadError }) {
  if (!container) return;
  clearEl(container);
  if (!usingStubData) return;

  const s = getStrings(lang);
  container.appendChild(
    el(
      'div',
      { className: 'container banner-stack' },
      el(
        'div',
        { className: 'banner-item banner-item--warning', role: 'alert' },
        el(
          'div',
          { className: 'banner-item-content' },
          createIcon('warning', 16),
          el('p', {}, el('strong', { className: 'banner-label' }, s.bannerStubTitle), s.bannerStubBody(loadError)),
        ),
      ),
    ),
  );
}

export function renderFooter(container, { lang }) {
  if (!container) return;
  clearEl(container);

  const s = getStrings(lang);
  container.appendChild(
    el(
      'div',
      { className: 'container footer-inner' },
      el('p', { className: 'footer-note' }, s.footerLeft),
    ),
  );
}
