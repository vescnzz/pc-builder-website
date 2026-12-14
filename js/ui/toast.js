/**
 * Sistem notifikasi pop-up berbentuk gelembung (bubble) di pojok kanan bawah (#toast-root).
 * Muncul dengan animasi lembut lalu otomatis memudar hilang (fade away) setelah ~3.5 detik.
 * Setiap varian (ok, info, warning, error) menyertakan ikon SVG + teks label (bukan hanya warna).
 */

import { el, createIcon } from './dom.js';
import { getStrings } from './i18n.js';

let toastCounter = 0;

/**
 * Menampilkan bubble toast di pojok kanan bawah (#toast-root).
 * @param {string} message
 * @param {'ok' | 'info' | 'warning' | 'error'} [type='info']
 * @param {'id' | 'en'} [lang='id']
 * @param {number} [durationMs=3500]
 * @param {{ actionLabel?: string, onAction?: Function }} [options]
 */
export function showToast(message, type = 'info', lang = 'id', durationMs = 3500, options = {}) {
  const root = document.getElementById('toast-root');
  if (!root || !message) return;

  const s = getStrings(lang);
  const metaMap = {
    ok: { icon: 'check', label: s.toastOk },
    info: { icon: 'info', label: s.toastInfo },
    warning: { icon: 'warning', label: s.toastWarning },
    error: { icon: 'error', label: s.toastError },
  };
  const meta = metaMap[type] || metaMap.info;
  const id = ++toastCounter;
  let dismissed = false;
  let autoTimer = null;

  const removeNow = () => {
    if (toastEl.parentNode === root) {
      root.removeChild(toastEl);
    }
  };

  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    if (autoTimer) {
      window.clearTimeout(autoTimer);
      autoTimer = null;
    }
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      removeNow();
      return;
    }
    toastEl.classList.add('toast-item--leaving');
    window.setTimeout(removeNow, 300);
  };

  const actionBtn =
    options && typeof options.actionLabel === 'string' && typeof options.onAction === 'function'
      ? el(
          'button',
          {
            type: 'button',
            className: 'toast-action-btn',
            onClick: () => {
              const fn = options.onAction;
              dismiss();
              fn();
            },
          },
          createIcon('undo', 13),
          options.actionLabel,
        )
      : null;

  const closeBtn = el(
    'button',
    {
      type: 'button',
      className: 'toast-close-btn',
      'aria-label': s.toastClose,
      onClick: dismiss,
    },
    createIcon('close', 14),
  );

  const progressBar =
    durationMs > 0
      ? el('span', {
          className: 'toast-progress',
          style: `--toast-duration:${durationMs}ms;`,
          'aria-hidden': 'true',
        })
      : null;

  const toastEl = el(
    'div',
    {
      className: `toast-item toast-item--${type}`,
      role: type === 'error' || type === 'warning' ? 'alert' : 'status',
      dataset: { toastId: String(id), toastType: type },
    },
    el(
      'div',
      { className: 'toast-content' },
      createIcon(meta.icon, 18),
      el(
        'div',
        { className: 'toast-text' },
        el('strong', { className: 'banner-label' }, `${meta.label}:`),
        document.createTextNode(message),
      ),
    ),
    el('div', { className: 'toast-controls' }, actionBtn, closeBtn),
    progressBar,
  );

  while (root.children.length >= 3) {
    root.removeChild(root.firstChild);
  }
  root.appendChild(toastEl);

  if (durationMs > 0) {
    autoTimer = window.setTimeout(dismiss, durationMs);
  }
}
