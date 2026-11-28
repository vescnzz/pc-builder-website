/**
 * Sistem notifikasi toast sederhana di #toast-root (dwibahasa ID/EN).
 * Setiap jenis notifikasi menyertakan ikon SVG dan teks label, bukan hanya warna.
 */

import { el, createIcon } from './dom.js';
import { getStrings } from './i18n.js';

let toastCounter = 0;

/**
 * Menampilkan toast ke #toast-root.
 * @param {string} message
 * @param {'ok' | 'info' | 'warning' | 'error'} [type='info']
 * @param {'id' | 'en'} [lang='id']
 * @param {number} [durationMs=4200]
 */
export function showToast(message, type = 'info', lang = 'id', durationMs = 4200) {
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

  const dismiss = () => {
    if (toastEl.parentNode === root) {
      root.removeChild(toastEl);
    }
  };

  const closeBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn btn-ghost btn-icon btn-sm',
      'aria-label': s.toastClose,
      onClick: dismiss,
    },
    createIcon('close', 14),
  );

  const toastEl = el(
    'div',
    {
      className: `toast-item toast-item--${type}`,
      dataset: { toastId: String(id) },
    },
    el(
      'div',
      { className: 'toast-content' },
      createIcon(meta.icon, 16),
      el(
        'div',
        {},
        el('strong', { className: 'banner-label' }, `${meta.label}:`),
        document.createTextNode(message),
      ),
    ),
    closeBtn,
  );

  while (root.children.length >= 3) {
    root.removeChild(root.firstChild);
  }
  root.appendChild(toastEl);

  if (durationMs > 0) {
    window.setTimeout(dismiss, durationMs);
  }
}
