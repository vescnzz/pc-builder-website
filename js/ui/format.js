/**
 * Utilitas pemformatan dwibahasa (tanggal, spesifikasi komponen, filter chip kategori,
 * estimasi harga pasar Indonesia + rentang ±6%, serta tautan pencarian marketplace Indonesia).
 */

import { getStrings } from './i18n.js';
import { getLiveUsdIdrRate } from '../data/pricingOverlay.js';

const MARKET_RANGE_SPREAD = 0.06;

const DATE_FORMATTERS = {
  id: new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
  en: new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }),
};

const IDR_FORMATTER = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const USD_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function formatDate(isoString, lang = 'id') {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return (DATE_FORMATTERS[lang] || DATE_FORMATTERS.id).format(date);
}

export function formatCapacity(gb) {
  if (typeof gb !== 'number' || !Number.isFinite(gb)) return '-';
  if (gb >= 1000 && gb % 1000 === 0) return `${gb / 1000} TB`;
  if (gb >= 1024 && gb % 1024 === 0) return `${gb / 1024} TB`;
  return `${gb} GB`;
}

export function formatComponentTitle(comp) {
  if (!comp) return '';
  const brand = (comp.brand || '').trim();
  const name = (comp.name || '').trim();
  if (!brand) return name;
  if (name.toLowerCase().startsWith(brand.toLowerCase())) return name;
  return `${brand} ${name}`;
}

/**
 * Menghasilkan URL pencarian langsung non-afiliasi untuk Tokopedia, Shopee, dan Blibli.
 * Tautan dibuka di tab baru oleh klik pengguna (tanpa request jaringan saat load halaman).
 * @param {{ brand?: string, name?: string }} comp
 * @returns {Array<{ key: string, label: string, url: string }>}
 */
export function getMarketplaceLinks(comp) {
  const query = formatComponentTitle(comp).trim();
  if (!query) return [];
  const encoded = encodeURIComponent(query);
  return [
    { key: 'tokopedia', label: 'Tokopedia', url: `https://www.tokopedia.com/search?st=product&q=${encoded}` },
    { key: 'shopee', label: 'Shopee', url: `https://shopee.co.id/search?keyword=${encoded}` },
    { key: 'blibli', label: 'Blibli', url: `https://www.blibli.com/cari/${encoded}` },
  ];
}

/**
 * Format harga opsional HANYA bila priceMode !== 'off'.
 * Jika price_idr === null / bukan angka, tampilkan label jujur ("Harga belum tersedia" / "Price unavailable"),
 * TIDAK PERNAH menampilkan Rp 0 atau $0.
 */
export function formatOptionalPrice(priceIdr, priceMode, lang = 'id') {
  if (priceMode === 'off') return null;
  const s = getStrings(lang);
  if (typeof priceIdr !== 'number' || !Number.isFinite(priceIdr) || priceIdr <= 0) {
    return s.priceUnavailable;
  }
  if (priceMode === 'usd') {
    return USD_FORMATTER.format(Math.round(priceIdr / getLiveUsdIdrRate()));
  }
  return IDR_FORMATTER.format(priceIdr);
}

/**
 * Format angka Rupiah ringkas untuk rentang pasar (mis. Rp 11,8 jt / Rp 850 rb).
 */
export function formatCompactIdr(amount, lang = 'id') {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    return 'Rp 0';
  }
  if (amount >= 1000000) {
    const jt = Math.round((amount / 1000000) * 10) / 10;
    const str = lang === 'en' ? `${jt.toFixed(1)}M` : `${jt.toFixed(1).replace('.', ',')} jt`;
    return `Rp ${str}`;
  }
  const rb = Math.round(amount / 1000);
  return lang === 'en' ? `Rp ${rb}K` : `Rp ${rb} rb`;
}

/**
 * Menghitung statistik total estimasi harga build beserta kisaran rentang pasar ±6%.
 */
export function calculateBuildPriceStats(build, componentsById, priceMode, lang = 'id') {
  if (priceMode === 'off') {
    return { visible: false, totalIdr: 0, formattedTotal: null, formattedRange: null, hasPrices: false };
  }

  const s = getStrings(lang);
  const ids = [];
  for (const [key, val] of Object.entries(build || {})) {
    if (key === 'storage' && Array.isArray(val)) {
      ids.push(...val);
    } else if (typeof val === 'string' && val) {
      ids.push(val);
    }
  }

  if (ids.length === 0) {
    return { visible: true, totalIdr: 0, formattedTotal: null, formattedRange: null, hasPrices: false };
  }

  let totalIdr = 0;
  let pricedCount = 0;
  for (const id of ids) {
    const comp = componentsById.get(id);
    if (comp && typeof comp.price_idr === 'number' && Number.isFinite(comp.price_idr) && comp.price_idr > 0) {
      totalIdr += comp.price_idr;
      pricedCount += 1;
    }
  }

  if (pricedCount === 0) {
    return {
      visible: true,
      totalIdr: 0,
      formattedTotal: s.priceUnavailable,
      formattedRange: null,
      hasPrices: false,
    };
  }

  const formattedTotal = formatOptionalPrice(totalIdr, priceMode, lang);
  const lowIdr = Math.round((totalIdr * (1 - MARKET_RANGE_SPREAD)) / 50000) * 50000;
  const highIdr = Math.round((totalIdr * (1 + MARKET_RANGE_SPREAD)) / 50000) * 50000;

  let formattedRange;
  if (priceMode === 'usd') {
    const fx = getLiveUsdIdrRate();
    const lowUsd = USD_FORMATTER.format(Math.round(lowIdr / fx));
    const highUsd = USD_FORMATTER.format(Math.round(highIdr / fx));
    formattedRange = `${s.priceRangePrefix} ${lowUsd} - ${highUsd}`;
  } else {
    formattedRange = `${s.priceRangePrefix} ${formatCompactIdr(lowIdr, lang)} - ${formatCompactIdr(highIdr, lang)}`;
  }

  return {
    visible: true,
    totalIdr,
    formattedTotal,
    formattedRange,
    hasPrices: true,
    missingCount: ids.length - pricedCount,
  };
}

function formatCoolerSocketsSummary(sockets, lang = 'id') {
  const en = lang === 'en';
  if (!Array.isArray(sockets) || sockets.length === 0) return '-';
  if (sockets.length >= 5) {
    return en ? 'Fits all modern AMD & Intel sockets' : 'Cocok semua soket modern AMD & Intel';
  }
  if (sockets.length === 1) {
    return en ? `Fits socket: ${sockets[0]} only` : `Cocok soket: ${sockets[0]} saja`;
  }
  return en ? `Fits sockets: ${sockets.join(', ')}` : `Cocok soket: ${sockets.join(', ')}`;
}

export function formatSummarySpecLine(comp, lang = 'id') {
  if (!comp || !comp.specs) return '';
  const s = comp.specs;
  const en = lang === 'en';

  switch (comp.category) {
    case 'cpu':
      return `${s.socket} · ${s.cores}C/${s.threads}T · ${s.tdp_w}W · ${s.has_igpu ? (en ? 'iGPU' : 'Ada iGPU') : (en ? 'No iGPU' : 'Tanpa iGPU')}`;
    case 'motherboard':
      return `${s.socket} · ${s.chipset} · ${s.form_factor} · ${s.memory_type} ${s.memory_slots} slot · ${s.m2_slots} M.2`;
    case 'ram':
      return `${s.type} · ${s.capacity_gb} GB · ${s.modules}x${Math.round(s.capacity_gb / Math.max(1, s.modules))} GB · ${s.speed_mhz} MHz`;
    case 'gpu':
      return `${s.chipset} · ${s.vram_gb} GB VRAM · ${s.tgp_w}W TGP · ${s.length_mm} mm`;
    case 'storage':
      return `${s.type} · ${s.interface} · ${formatCapacity(s.capacity_gb)}`;
    case 'psu':
      return `${s.wattage}W · ${s.efficiency} · ${s.form_factor}`;
    case 'case':
      return `${Array.isArray(s.form_factors_supported) ? s.form_factors_supported.join(', ') : '-'} · GPU <= ${s.max_gpu_length_mm} mm · Cooler <= ${s.max_cooler_height_mm} mm`;
    case 'cooler': {
      const socketLabel = formatCoolerSocketsSummary(s.sockets_supported, lang);
      if (s.type === 'aio') {
        return en ? `AIO Liquid · ${socketLabel}` : `Liquid AIO · ${socketLabel}`;
      }
      const heightStr = typeof s.height_mm === 'number' ? `${en ? '' : 'Tinggi '}${s.height_mm} mm` : '-';
      return en ? `Air Cooler · ${heightStr} · ${socketLabel}` : `Kipas Menara · ${heightStr} · ${socketLabel}`;
    }
    case 'monitor':
      return `${s.size_inch}" · ${s.resolution_px || String(s.resolution || '').toUpperCase()} · ${s.refresh_hz}Hz · ${s.panel_type}${s.color_gamut ? ` · ${s.color_gamut}` : ''}`;
    default:
      return '';
  }
}

export function formatSpecsChips(comp, lang = 'id') {
  if (!comp || !comp.specs) return [];
  const s = comp.specs;
  const en = lang === 'en';

  switch (comp.category) {
    case 'cpu':
      return [
        s.socket,
        `${s.cores}C/${s.threads}T`,
        `TDP ${s.tdp_w}W`,
        s.has_igpu ? (en ? 'iGPU' : 'Ada iGPU') : (en ? 'No iGPU' : 'Tanpa iGPU'),
        Array.isArray(s.memory_types) ? s.memory_types.join('/') : null,
      ].filter(Boolean);

    case 'motherboard':
      return [
        s.socket,
        s.chipset,
        s.form_factor,
        `${s.memory_type} ${s.memory_slots} slot`,
        `${s.max_memory_gb}GB maks`,
        `${s.m2_slots} M.2`,
      ].filter(Boolean);

    case 'ram':
      return [
        s.type,
        `${s.capacity_gb} GB · ${s.modules}x${Math.round(s.capacity_gb / Math.max(1, s.modules))}GB`,
        `${s.speed_mhz} MHz`,
      ].filter(Boolean);

    case 'gpu':
      return [
        s.workstation ? 'Workstation' : null,
        s.chipset,
        `${s.vram_gb} GB VRAM`,
        `TGP ${s.tgp_w}W`,
        `${s.length_mm} mm`,
      ].filter(Boolean);

    case 'storage':
      return [s.type, s.interface, formatCapacity(s.capacity_gb)].filter(Boolean);

    case 'psu':
      return [`${s.wattage}W`, s.efficiency, s.form_factor].filter(Boolean);

    case 'case': {
      const radTop = Array.isArray(s.radiator_support_mm?.top) ? s.radiator_support_mm.top : [];
      const radFront = Array.isArray(s.radiator_support_mm?.front) ? s.radiator_support_mm.front : [];
      const maxRad = [...radTop, ...radFront].reduce((m, v) => (typeof v === 'number' && v > m ? v : m), 0);
      return [
        Array.isArray(s.form_factors_supported) ? s.form_factors_supported.join('/') : null,
        Array.isArray(s.psu_form_factors_supported) && s.psu_form_factors_supported.length > 0
          ? `PSU ${s.psu_form_factors_supported.join('/')}`
          : null,
        `GPU <= ${s.max_gpu_length_mm}mm`,
        `Cooler <= ${s.max_cooler_height_mm}mm`,
        maxRad > 0 ? `AIO <= ${maxRad}mm` : null,
      ].filter(Boolean);
    }

    case 'cooler':
      return [
        s.type === 'aio' ? (en ? 'AIO Liquid' : 'Liquid AIO') : (en ? 'Air Cooler' : 'Kipas Menara'),
        s.type === 'air' && typeof s.height_mm === 'number'
          ? `${s.height_mm} mm`
          : typeof s.radiator_mm === 'number'
            ? `Radiator ${s.radiator_mm} mm`
            : 'Radiator AIO',
        formatCoolerSocketsSummary(s.sockets_supported, lang),
      ].filter(Boolean);

    case 'monitor':
      return [
        `${s.size_inch}"`,
        s.aspect_ratio && s.aspect_ratio !== '16:9' ? s.aspect_ratio : null,
        s.resolution_px || String(s.resolution || '').toUpperCase(),
        `${s.refresh_hz}Hz`,
        s.panel_type,
        s.color_gamut,
      ].filter(Boolean);

    default:
      return [];
  }
}

export function getCategoryQuickChips(category, lang = 'id') {
  const allLabel = getStrings(lang).drawerAllChips;
  const base = [{ key: 'all', label: allLabel }];

  switch (category) {
    case 'cpu':
    case 'motherboard':
      return [
        ...base,
        { key: 'AM4', label: 'AM4' },
        { key: 'AM5', label: 'AM5' },
        { key: 'LGA1151', label: 'LGA1151' },
        { key: 'LGA1200', label: 'LGA1200' },
        { key: 'LGA1700', label: 'LGA1700' },
        { key: 'LGA1851', label: 'LGA1851' },
      ];
    case 'ram':
      return [...base, { key: 'DDR4', label: 'DDR4' }, { key: 'DDR5', label: 'DDR5' }];
    case 'gpu':
      return [
        ...base,
        { key: 'NVIDIA', label: 'NVIDIA' },
        { key: 'AMD', label: 'AMD' },
        { key: 'Intel', label: 'Intel' },
        { key: 'Workstation', label: 'Workstation' },
      ];
    case 'storage':
      return [...base, { key: 'NVMe', label: 'NVMe' }, { key: 'SATA SSD', label: 'SATA SSD' }, { key: 'HDD', label: 'HDD' }];
    case 'psu':
      return [...base, { key: 'ATX', label: 'ATX' }, { key: 'SFX', label: 'SFX' }];
    case 'case':
      return [...base, { key: 'ATX', label: 'ATX' }, { key: 'mATX', label: 'mATX' }, { key: 'ITX', label: 'ITX' }];
    case 'cooler':
      return [...base, { key: 'air', label: 'Air' }, { key: 'aio', label: 'AIO' }];
    default:
      return base;
  }
}

export function matchesQuickChip(comp, chipKey) {
  if (!chipKey || chipKey === 'all') return true;
  if (!comp || !comp.specs) return false;
  const s = comp.specs;

  switch (comp.category) {
    case 'cpu':
    case 'motherboard':
      return s.socket === chipKey;
    case 'ram':
      return s.type === chipKey;
    case 'gpu': {
      const chip = String(s.chipset || '').toUpperCase();
      if (chipKey === 'Workstation') {
        return Boolean(s.workstation) || chip.includes('QUADRO') || chip.includes('ADA') || chip.includes('PRO W');
      }
      if (chipKey === 'NVIDIA') return chip.includes('RTX') || chip.includes('GTX') || chip.includes('QUADRO');
      if (chipKey === 'AMD') return chip.includes('RX ') || chip.includes('RADEON PRO');
      if (chipKey === 'Intel') return chip.includes('ARC');
      return true;
    }
    case 'storage':
      return s.type === chipKey;
    case 'psu':
      return s.form_factor === chipKey;
    case 'case':
      return Array.isArray(s.form_factors_supported) && s.form_factors_supported.includes(chipKey);
    case 'cooler':
      return s.type === chipKey;
    default:
      return true;
  }
}

export function buildSearchableText(comp) {
  if (!comp) return '';
  const specsStr = comp.specs ? Object.values(comp.specs).flat().join(' ') : '';
  return `${comp.brand || ''} ${comp.name || ''} ${specsStr}`.toLowerCase();
}
