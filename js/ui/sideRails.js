/**
 * Rel Dekoratif Hardware Kiri & Kanan (.side-rail--left & .side-rail--right).
 * Hanya tampil pada layar lebar >= 1440px, non-interaktif (pointer-events: none, aria-hidden="true").
 * Memberi nuansa studio hardware presisi (penggaris mm & spek vertikal) yang mengikuti aksen & tema.
 */

import { el, clearEl } from './dom.js';

export function renderSideRails() {
  const left = document.querySelector('.side-rail--left');
  const right = document.querySelector('.side-rail--right');

  if (left) {
    clearEl(left);
    const marks = ['000', '080', '160', '240', '320', '400mm'];
    left.appendChild(el('span', { className: 'rail-accent-bar' }));
    left.appendChild(
      el(
        'div',
        { className: 'rail-ruler' },
        marks.map((label, idx) =>
          el(
            'div',
            { className: 'rail-tick-row' },
            el('span', { className: idx % 2 === 0 ? 'rail-tick rail-tick--major' : 'rail-tick' }),
            el('span', {}, label),
          ),
        ),
      ),
    );
    left.appendChild(el('span', { className: 'rail-vertical-label' }, 'ATX / mATX / ITX · PCIe x16'));
  }

  if (right) {
    clearEl(right);
    right.appendChild(el('span', { className: 'rail-vertical-label' }, 'DDR4 / DDR5 · NVMe M.2 · TDP / TGP'));
    right.appendChild(
      el(
        'div',
        { className: 'rail-ruler' },
        ['01', '02', '03', '04', '05', '06', '07', '08'].map((slot) =>
          el(
            'div',
            { className: 'rail-tick-row' },
            el('span', {}, slot),
            el('span', { className: 'rail-tick rail-tick--major' }),
          ),
        ),
      ),
    );
    right.appendChild(el('span', { className: 'rail-accent-bar' }));
  }
}
