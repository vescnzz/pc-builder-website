/**
 * Render #app-header (Brand PartCraft, Navigasi 2 Jendela: PC Builder | FPS Calculator,
 * ID|EN, Build Tersimpan, dan tombol Pengaturan berikon Gear),
 * #app-banner (KOSONG kecuali fallback stub error kritis), dan #app-footer.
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

  // Navigasi 2 Jendela Utama: PC Builder | FPS Calculator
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
      createIcon('wrench', 15),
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
      createIcon('fpsMeter', 15),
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

  // Tombol Tab Build Tersimpan & Daftar Belanja
  const showcaseBtn = el(
    'button',
    {
      id: 'btn-open-showcase',
      type: 'button',
      className: showcaseOpen ? 'btn btn-primary btn-sm' : 'btn btn-accent-outline btn-sm',
      'aria-expanded': String(Boolean(showcaseOpen)),
      'aria-haspopup': 'dialog',
      onClick: () => onOpenShowcase('__active__', 'btn-open-showcase'),
    },
    createIcon('save', 15),
    savedCount > 0 ? `${s.showcaseBtn} (${savedCount})` : s.showcaseBtn,
  );

  // Tombol Tab Pengaturan Penuh berikon Gear
  const settingsBtn = el(
    'button',
    {
      id: 'btn-open-settings',
      type: 'button',
      className: settingsOpen ? 'btn btn-primary btn-sm' : 'btn btn-sm',
      'aria-expanded': String(Boolean(settingsOpen)),
      'aria-haspopup': 'dialog',
      onClick: () => onOpenSettings('btn-open-settings'),
    },
    createIcon('gear', 16),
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
        { className: 'brand-group' },
        el('span', { className: 'brand-mark', 'aria-hidden': 'true' }, createIcon('cpuChip', 26)),
        el(
          'div',
          { className: 'brand-copy' },
          el(
            'div',
            { className: 'brand-title-line' },
            el('h1', { className: 'brand-title' }, s.appTitle),
            el('span', { className: 'brand-version' }, s.versionTag),
          ),
          el('p', { className: 'brand-tagline' }, s.appTagline),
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

export function renderFooter(container, { lang, totalComponents, usingStubData }) {
  if (!container) return;
  clearEl(container);

  const s = getStrings(lang);
  container.appendChild(
    el(
      'div',
      { className: 'container footer-inner' },
      el('p', {}, s.footerLeft),
      el(
        'p',
        { className: 'mono' },
        usingStubData ? s.footerRightStub(totalComponents) : s.footerRightLive(totalComponents),
      ),
    ),
  );
}
