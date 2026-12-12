/**
 * Shared UI Micro-Effects & Clipboard Utilities (aPart City v3.4).
 *
 * Extracted from js/main.js to keep bootstrap and orchestration lean.
 */

import { formatOptionalPrice } from './format.js';

export async function copyTextToClipboard(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback to execCommand below
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return Boolean(copied);
  } catch {
    return false;
  }
}

export function createPriceCountUpController(getMainMount, prefersReducedMotion) {
  let activeFrame = null;

  function cancel() {
    if (
      activeFrame !== null &&
      typeof window !== 'undefined' &&
      typeof window.cancelAnimationFrame === 'function'
    ) {
      window.cancelAnimationFrame(activeFrame);
      activeFrame = null;
    }
  }

  function animate(fromIdr, toIdr, priceMode, lang) {
    cancel();
    const root = getMainMount();
    if (!root || priceMode === 'off' || prefersReducedMotion()) return;
    if (typeof toIdr !== 'number' || !Number.isFinite(toIdr) || toIdr <= 0) return;

    const targets = Array.from(root.querySelectorAll('.hero-price-value, .summary-price-total'));
    if (targets.length === 0) return;

    const finalText = formatOptionalPrice(toIdr, priceMode, lang);
    if (!finalText) return;

    const safeFrom =
      typeof fromIdr === 'number' && Number.isFinite(fromIdr) && fromIdr > 0
        ? fromIdr
        : Math.round(toIdr * 0.25);

    if (safeFrom === toIdr || typeof window.requestAnimationFrame !== 'function') {
      for (const node of targets) node.textContent = finalText;
      return;
    }

    const durationMs = 320;
    const minDisplayIdr = priceMode === 'usd' ? 16000 : 1000;
    const startTime =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();

    const step = (now) => {
      const currentNow = typeof now === 'number' ? now : Date.now();
      const progress = Math.min(1, Math.max(0, (currentNow - startTime) / durationMs));
      const eased = 1 - Math.pow(1 - progress, 3);
      if (progress >= 1) {
        for (const node of targets) node.textContent = finalText;
        activeFrame = null;
        return;
      }
      const interpolated = Math.max(
        minDisplayIdr,
        Math.round(safeFrom + (toIdr - safeFrom) * eased),
      );
      const formatted = formatOptionalPrice(interpolated, priceMode, lang) || finalText;
      for (const node of targets) node.textContent = formatted;
      activeFrame = window.requestAnimationFrame(step);
    };

    activeFrame = window.requestAnimationFrame(step);
  }

  return { cancel, animate };
}

export function setupButtonClickPopAnimation() {
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener('click', (e) => {
    if (reducedMotionQuery.matches) return;
    const target =
      e.target instanceof Element
        ? e.target.closest('button:not(:disabled), .shop-link-btn, .preset-btn')
        : null;
    if (!target) return;
    target.classList.remove('btn-click-pop');
    void target.offsetWidth;
    target.classList.add('btn-click-pop');
    window.setTimeout(() => target.classList.remove('btn-click-pop'), 230);
  });
}
