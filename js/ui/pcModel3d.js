/**
 * Model 3D Casing PC Interaktif Tier 04 Final Tier (100% Pure CSS 3D preserve-3d + DOM/SVG native).
 * ZERO WebGL, ZERO library eksternal, ZERO CDN, DOM-native aman, ZERO raw hex.
 *
 * Mencakup seluruh 26 casing pada data/components.json ke dalam 8 arketipe nyata
 * (docs/DESIGN.md Section 7) beserta fallback Siluet Referensi Mid-Tower:
 * - Dimensi proporsional per casing (--rig-w, --rig-h, --rig-d)
 * - Material & ciri visual panel autentik (kayu walnut, all-mesh, carry handle,
 *   3-sided panoramic glass prism, angled bottom duct, oversized 140/160mm front fans)
 * - Tata letak ruang PSU & hardware internal dinamis tanpa clipping (termasuk GPU vertikal)
 * - Jalur aliran udara 3D intake/exhaust SVG yang dapat diaktifkan + legenda dwibahasa
 * - Navigasi keyboard penuh pada #pc3d-stage + dukungan prefers-reduced-motion
 */

import { estimateAirflow } from '../logic/airflow.js';
import { el, clearEl, createIcon } from './dom.js';
import { getStrings } from './i18n.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const DEFAULT_ROT_X = -14;
const DEFAULT_ROT_Y = -28;
const PITCH_MIN = -42;
const PITCH_MAX = 42;

const MM_TO_PX_SCALE = 0.53;
const BOX_W_MIN = 116;
const BOX_W_MAX = 268;
const BOX_H_MIN = 120;
const BOX_H_MAX = 276;
const BOX_D_MIN = 82;
const BOX_D_MAX = 156;

/**
 * Pemetaan lengkap 26 casing di data/components.json sesuai docs/DESIGN.md Section 7.3.
 */
const TIER04_CASE_PROFILES = {
  'case-deepcool-matrexx-30': {
    archetype: 'ARCH-MATX-TOWER',
    box: { w: 196, h: 216, d: 110 },
    frontFinish: 'honeycomb-strip',
    sideFinish: 'glass',
    backFinish: 'solid',
    topFinish: 'solid',
    psuLayout: 'bottom-rear-bay',
    frontFans: { count: 1, size: '120' },
    topVents: 0,
    rearFan: '120',
    airflow: 'front-to-rear',
    cue: {
      id: 'Strip mesh honeycomb depan, panel kaca samping, ruang PSU belakang bawah',
      en: 'Front honeycomb mesh strip, tempered glass side, compact rear-bottom PSU bay',
    },
    intakeText: { id: 'Depan (1x120)', en: 'Front (1x120)' },
    exhaustText: { id: 'Belakang (1x120)', en: 'Rear (1x120)' },
    psuZoneText: { id: 'Ruang PSU belakang bawah', en: 'Compact bottom-rear bay' },
  },
  'case-cooler-master-masterbox-q300l': {
    archetype: 'ARCH-MATX-TOWER',
    box: { w: 204, h: 214, d: 122 },
    frontFinish: 'geo-mesh',
    sideFinish: 'glass',
    backFinish: 'solid',
    topFinish: 'geo-mesh',
    psuLayout: 'bottom-open',
    frontFans: { count: 2, size: '140' },
    topVents: 2,
    rearFan: '120',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Filter debu magnetik pola geometris depan & atas, ruang PSU bawah terbuka',
      en: 'Geometric magnetic mesh filter on front and top, open bottom PSU bay',
    },
    intakeText: { id: 'Depan (2x140)', en: 'Front (2x140)' },
    exhaustText: { id: 'Belakang (1x120) + Atas (2x120)', en: 'Rear (1x120) + Top (2x120)' },
    psuZoneText: { id: 'Ruang PSU bawah terbuka', en: 'Open bottom PSU bay' },
  },
  'case-montech-air-100-argb': {
    archetype: 'ARCH-MATX-TOWER',
    box: { w: 210, h: 226, d: 116 },
    frontFinish: 'fine-mesh',
    sideFinish: 'glass-hinged',
    backFinish: 'solid',
    topFinish: 'mesh',
    psuLayout: 'bottom-shroud',
    frontFans: { count: 3, size: '120' },
    topVents: 2,
    rearFan: '120',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Panel depan fine-mesh magnetik penuh, pintu kaca engsel putar',
      en: 'Super-fine magnetic full-mesh front, swivel-hinged tempered glass side',
    },
    intakeText: { id: 'Depan (3x120)', en: 'Front (3x120)' },
    exhaustText: { id: 'Belakang (1x120) + Atas (2x120)', en: 'Rear (1x120) + Top (2x120)' },
    psuZoneText: { id: 'Shroud PSU bawah penuh', en: 'Bottom PSU shroud' },
  },
  'case-deepcool-ch160': {
    archetype: 'ARCH-ITX-CLASSIC',
    box: { w: 192, h: 162, d: 114 },
    frontFinish: 'mesh',
    sideFinish: 'glass',
    backFinish: 'mesh',
    topFinish: 'mesh',
    carryHandle: true,
    psuLayout: 'front-vertical',
    frontFans: { count: 1, size: '120' },
    topVents: 2,
    rearFan: '120',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Pegangan atas (carry handle), panel mesh depan/atas/kanan, sangkar PSU vertikal depan',
      en: 'Top carry handle, full-mesh front/top/right panels, front vertical PSU cage',
    },
    intakeText: { id: 'Depan (1x120)', en: 'Front (1x120)' },
    exhaustText: { id: 'Belakang (1x120) + Atas (2x120)', en: 'Rear (1x120) + Top (2x120)' },
    psuZoneText: { id: 'Sangkar vertikal depan (SFX/ATX)', en: 'Front vertical SFX/ATX cage' },
  },
  'case-cooler-master-nr200p': {
    archetype: 'ARCH-ITX-CLASSIC',
    box: { w: 208, h: 164, d: 106 },
    frontFinish: 'brushed-solid',
    sideFinish: 'glass',
    backFinish: 'mesh',
    topFinish: 'mesh',
    psuLayout: 'front-upper-sfx',
    frontFans: { count: 0, size: '120' },
    topVents: 2,
    rearFan: '92',
    airflow: 'bottom-to-top-rear',
    cue: {
      id: 'Wajah depan baja brushed minimalis, ventilasi atas, sangkar PSU SFX depan atas',
      en: 'Minimalist brushed steel front, vented top, front-upper SFX PSU cage',
    },
    intakeText: { id: 'Bawah (2x120)', en: 'Bottom (2x120)' },
    exhaustText: { id: 'Atas (2x120) + Belakang (1x92)', en: 'Top (2x120) + Rear (1x92)' },
    psuZoneText: { id: 'Sangkar SFX depan atas', en: 'Front-upper SFX PSU cage' },
  },
  'case-nzxt-h5-flow': {
    archetype: 'ARCH-ATX-FLOW',
    box: { w: 224, h: 252, d: 124 },
    frontFinish: 'micro-mesh',
    sideFinish: 'glass',
    backFinish: 'solid',
    topFinish: 'mesh',
    angledDuct: true,
    psuLayout: 'bottom-shroud-duct',
    frontFans: { count: 2, size: '140' },
    topVents: 2,
    rearFan: '120',
    airflow: 'front-angled-bottom-to-rear-top',
    cue: {
      id: 'Panel micro-perforasi depan, corong kipas GPU miring di dasar casing',
      en: 'Micro-perforated front panel, dedicated angled bottom GPU fan duct',
    },
    intakeText: { id: 'Depan (2x140) + Bawah Miring (1x120)', en: 'Front (2x140) + Angled Bottom (1x120)' },
    exhaustText: { id: 'Belakang (1x120) + Atas (2x120)', en: 'Rear (1x120) + Top (2x120)' },
    psuZoneText: { id: 'Shroud PSU bawah + duct GPU miring', en: 'Bottom PSU shroud + angled duct' },
  },
  'case-montech-air-903-max': {
    archetype: 'ARCH-ATX-PANORAMA',
    box: { w: 238, h: 266, d: 128 },
    frontFinish: 'high-mesh',
    sideFinish: 'glass',
    backFinish: 'solid',
    topFinish: 'mesh',
    psuLayout: 'bottom-shroud-vented',
    frontFans: { count: 3, size: '140' },
    topVents: 3,
    rearFan: '140',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Panel depan mesh porositas tinggi dengan 3 kipas besar 140mm',
      en: 'High-porosity metal mesh front with 3 oversized 140mm intake fans',
    },
    intakeText: { id: 'Depan (3x140)', en: 'Front (3x140)' },
    exhaustText: { id: 'Belakang (1x140) + Atas (3x120)', en: 'Rear (1x140) + Top (3x120)' },
    psuZoneText: { id: 'Shroud PSU bawah berventilasi', en: 'Ventilated bottom PSU shroud' },
  },
  'case-lian-li-lancool-216': {
    archetype: 'ARCH-ATX-PANORAMA',
    box: { w: 238, h: 264, d: 130 },
    frontFinish: 'wrap-mesh',
    sideFinish: 'glass-lower-mesh',
    backFinish: 'solid',
    topFinish: 'mesh',
    psuLayout: 'bottom-shroud-mesh',
    frontFans: { count: 2, size: '160' },
    topVents: 3,
    rearFan: '140',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Mesh melingkar depan ke atas, 2 kipas raksasa 160mm, kaca + strip mesh bawah',
      en: 'Wrap-around front-to-top mesh, dual oversized 160mm front fans, TG + lower side mesh',
    },
    intakeText: { id: 'Depan (2x160)', en: 'Front (2x160)' },
    exhaustText: { id: 'Belakang (1x140) + Atas (3x120)', en: 'Rear (1x140) + Top (3x120)' },
    psuZoneText: { id: 'Shroud PSU dinding mesh bawah', en: 'Mesh-walled bottom PSU shroud' },
  },
  'case-fractal-design-terra': {
    archetype: 'ARCH-ITX-SANDWICH',
    box: { w: 196, h: 124, d: 86 },
    frontFinish: 'terra-walnut',
    sideFinish: 'slotted-door',
    backFinish: 'slotted-door',
    topFinish: 'slotted-vent',
    psuLayout: 'spine-front-lower-sfx',
    frontFans: { count: 0, size: '120' },
    topVents: 0,
    rearFan: null,
    airflow: 'dual-side-to-bottom-top',
    cue: {
      id: 'Aluminium anodized, strip kayu walnut depan, pintu samping gull-wing berslot',
      en: 'Anodized aluminum shell, walnut front accent strip, gull-wing slotted side doors',
    },
    intakeText: { id: 'Dua Sisi Berslot', en: 'Dual Slotted Sides' },
    exhaustText: { id: 'Bawah (1x120) + Cerobong Pasif Atas', en: 'Bottom (1x120) + Top Passive Chimney' },
    psuZoneText: { id: 'Bay SFX depan bawah di spine tengah', en: 'Central-spine front-lower SFX bay' },
  },
  'case-lian-li-a4-h2o': {
    archetype: 'ARCH-ITX-SANDWICH',
    box: { w: 194, h: 146, d: 84 },
    frontFinish: 'brushed-solid',
    sideFinish: 'mesh',
    backFinish: 'mesh',
    topFinish: 'mesh',
    topAioChamber: true,
    psuLayout: 'spine-front-lower-sfx',
    frontFans: { count: 0, size: '120' },
    topVents: 2,
    rearFan: null,
    airflow: 'dual-side-to-top-chimney',
    cue: {
      id: 'Depan aluminium brushed polos, sisi mesh penuh, ruang radiator AIO 240mm atas',
      en: 'Brushed aluminum solid front, full mesh side panels, dedicated top 240mm AIO chamber',
    },
    intakeText: { id: 'Dua Sisi Mesh', en: 'Dual Mesh Sides' },
    exhaustText: { id: 'Cerobong Atas AIO (2x120)', en: 'Top AIO Chimney (2x120)' },
    psuZoneText: { id: 'Bay SFX depan bawah di spine tengah', en: 'Central-spine front-lower SFX bay' },
  },
  'case-nzxt-h1-v2': {
    archetype: 'ARCH-ITX-VERTICAL',
    box: { w: 118, h: 258, d: 118 },
    frontFinish: 'tinted-glass',
    sideFinish: 'mesh',
    backFinish: 'mesh',
    topFinish: 'mesh',
    psuLayout: 'rear-upper-sfx',
    frontFans: { count: 0, size: '120' },
    topVents: 1,
    rearFan: '92',
    airflow: 'dual-side-to-rear-top',
    cue: {
      id: 'Menara monolit vertikal, kaca depan gelap, dua panel samping mesh baja penuh',
      en: 'Vertical monolith, dark tinted glass front, dual perforated steel mesh sides',
    },
    intakeText: { id: 'Dua Sisi Perforasi', en: 'Dual Perforated Sides' },
    exhaustText: { id: 'Belakang (1x92) + Ventilasi Atas', en: 'Rear (1x92) + Top Vent' },
    psuZoneText: { id: 'Bay SFX internal belakang atas', en: 'Internal rear-upper SFX bay' },
  },
  'case-thermaltake-the-tower-100': {
    archetype: 'ARCH-ITX-VERTICAL',
    box: { w: 146, h: 268, d: 146 },
    frontFinish: 'glass-plinth',
    sideFinish: 'glass-plinth',
    backFinish: 'glass-plinth',
    topFinish: 'mesh',
    rearPlinth: true,
    psuLayout: 'bottom-plinth',
    frontFans: { count: 0, size: '120' },
    topVents: 1,
    rearFan: '120',
    airflow: 'bottom-to-top-rear-chimney',
    cue: {
      id: 'Prisma kaca panoramik 3 sisi (depan, kiri, kanan) di atas plinth PSU persegi',
      en: '3-sided panoramic tempered glass prism (front, left, right) over square PSU plinth',
    },
    intakeText: { id: 'Bawah + Ventilasi Sisi Plinth', en: 'Bottom + Lower Side Vents' },
    exhaustText: { id: 'Cerobong Atas (1x120) + Belakang (1x120)', en: 'Top (1x120) + Rear (1x120) Chimney' },
    psuZoneText: { id: 'Plinth PSU persegi bawah', en: 'Bottom square PSU plinth' },
  },
  'case-cube-gaming-florens': {
    archetype: 'ARCH-MATX-TOWER',
    box: { w: 198, h: 218, d: 112 },
    frontFinish: 'geo-mesh',
    sideFinish: 'glass',
    backFinish: 'solid',
    topFinish: 'mesh',
    psuLayout: 'bottom-shroud',
    frontFans: { count: 2, size: '120' },
    topVents: 2,
    rearFan: '120',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Bezel depan mesh geometris ringkas dengan panel samping kaca',
      en: 'Compact geometric mesh front bezel with tempered glass left panel',
    },
    intakeText: { id: 'Depan (2x120)', en: 'Front (2x120)' },
    exhaustText: { id: 'Belakang (1x120) + Atas (2x120)', en: 'Rear (1x120) + Top (2x120)' },
    psuZoneText: { id: 'Shroud PSU bawah', en: 'Bottom PSU shroud' },
  },
  'case-tecware-forge-m2': {
    archetype: 'ARCH-MATX-TOWER',
    box: { w: 204, h: 224, d: 116 },
    frontFinish: 'diamond-mesh',
    sideFinish: 'glass-hinged',
    backFinish: 'solid',
    topFinish: 'mesh',
    psuLayout: 'bottom-shroud',
    frontFans: { count: 2, size: '120' },
    topVents: 2,
    rearFan: '120',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Panel depan diamond-mesh airflow penuh dan pintu kaca berengsel',
      en: 'Full diamond-mesh airflow front with hinged tempered glass side door',
    },
    intakeText: { id: 'Depan (2x120)', en: 'Front (2x120)' },
    exhaustText: { id: 'Belakang (1x120) + Atas (2x120)', en: 'Rear (1x120) + Top (2x120)' },
    psuZoneText: { id: 'Shroud PSU bawah', en: 'Bottom PSU shroud' },
  },
  'case-tecware-nexus-air-m2': {
    archetype: 'ARCH-MATX-TOWER',
    box: { w: 204, h: 224, d: 116 },
    frontFinish: 'chamfer-mesh',
    sideFinish: 'glass',
    backFinish: 'solid',
    topFinish: 'mesh',
    psuLayout: 'bottom-shroud',
    frontFans: { count: 2, size: '120' },
    topVents: 2,
    rearFan: '120',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Panel depan fine-mesh penuh dengan tepi chamfer vertikal',
      en: 'Full fine-mesh front with vertical side chamfers and tempered glass side',
    },
    intakeText: { id: 'Depan (2x120)', en: 'Front (2x120)' },
    exhaustText: { id: 'Belakang (1x120) + Atas (2x120)', en: 'Rear (1x120) + Top (2x120)' },
    psuZoneText: { id: 'Shroud PSU bawah', en: 'Bottom PSU shroud' },
  },
  'case-deepcool-ch370': {
    archetype: 'ARCH-MATX-TOWER',
    box: { w: 214, h: 232, d: 118 },
    frontFinish: 'square-grid',
    sideFinish: 'glass-lower-mesh',
    backFinish: 'solid',
    topFinish: 'mesh',
    psuLayout: 'bottom-shroud-vented',
    frontFans: { count: 3, size: '120' },
    topVents: 2,
    rearFan: '120',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Ventilasi depan kisi kotak minimalis, kaca magnetik + strip mesh bawah PSU',
      en: 'Minimalist square-grid vented front, magnetic TG + lower mesh PSU strip',
    },
    intakeText: { id: 'Depan (3x120)', en: 'Front (3x120)' },
    exhaustText: { id: 'Belakang (1x120) + Atas (2x120)', en: 'Rear (1x120) + Top (2x120)' },
    psuZoneText: { id: 'Shroud PSU bawah berventilasi', en: 'Ventilated bottom PSU shroud' },
  },
  'case-asus-prime-ap201': {
    archetype: 'ARCH-MATX-MESH-BOX',
    box: { w: 244, h: 186, d: 114 },
    frontFinish: 'mesh',
    sideFinish: 'mesh',
    backFinish: 'mesh',
    topFinish: 'mesh',
    psuLayout: 'front-vertical',
    frontFans: { count: 0, size: '120' },
    topVents: 3,
    rearFan: '120',
    airflow: 'bottom-side-to-top-rear',
    cue: {
      id: 'Bodi 33L industrial all-mesh di seluruh sisi + sangkar PSU ATX vertikal depan',
      en: '33L industrial all-mesh enclosure on front/top/sides + front vertical ATX PSU cage',
    },
    intakeText: { id: 'Bawah (2x120) + Mesh Samping', en: 'Bottom (2x120) + Side Mesh' },
    exhaustText: { id: 'Atas (3x120) + Belakang (1x120)', en: 'Top (3x120) + Rear (1x120)' },
    psuZoneText: { id: 'Sangkar PSU ATX vertikal depan', en: 'Front vertical ATX PSU cage' },
  },
  'case-lian-li-a3-matx': {
    archetype: 'ARCH-MATX-MESH-BOX',
    box: { w: 248, h: 176, d: 108 },
    frontFinish: 'matte-solid',
    sideFinish: 'mesh',
    backFinish: 'mesh',
    topFinish: 'mesh',
    psuLayout: 'front-vertical',
    frontFans: { count: 0, size: '120' },
    topVents: 3,
    rearFan: '120',
    airflow: 'bottom-side-to-top-rear',
    cue: {
      id: 'Boks mATX ramping 26.3L, depan matte polos, samping & atas mesh baja penuh',
      en: 'Sleek 26.3L elongated mATX box, minimalist matte front, full steel mesh sides and top',
    },
    intakeText: { id: 'Bawah (3x120) + Mesh Samping', en: 'Bottom (3x120) + Side Mesh' },
    exhaustText: { id: 'Atas (3x120) + Belakang (1x120)', en: 'Top (3x120) + Rear (1x120)' },
    psuZoneText: { id: 'Braket PSU vertikal depan (ATX/SFX)', en: 'Adjustable front vertical PSU bracket' },
  },
  'case-fractal-design-pop-mini-air': {
    archetype: 'ARCH-MATX-TOWER',
    box: { w: 216, h: 226, d: 120 },
    frontFinish: 'honeycomb-drawer',
    sideFinish: 'glass',
    backFinish: 'solid',
    topFinish: 'mesh',
    frontDrawer: true,
    psuLayout: 'bottom-shroud',
    frontFans: { count: 2, size: '120' },
    topVents: 2,
    rearFan: '120',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Mesh baja honeycomb depan + laci magnetik tersembunyi di bawah bezel depan',
      en: 'Honeycomb steel mesh front + hidden magnetic lower front storage drawer',
    },
    intakeText: { id: 'Depan (2x120)', en: 'Front (2x120)' },
    exhaustText: { id: 'Belakang (1x120) + Atas (2x120)', en: 'Rear (1x120) + Top (2x120)' },
    psuZoneText: { id: 'Shroud PSU bawah', en: 'Bottom PSU shroud' },
  },
  'case-cube-gaming-varde': {
    archetype: 'ARCH-ATX-FLOW',
    box: { w: 216, h: 244, d: 118 },
    frontFinish: 'slotted-mesh',
    sideFinish: 'glass',
    backFinish: 'solid',
    topFinish: 'mesh',
    psuLayout: 'bottom-shroud',
    frontFans: { count: 3, size: '120' },
    topVents: 2,
    rearFan: '120',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Mid-tower ATX ringkas dengan panel depan slotted-mesh 3 kipas',
      en: 'Compact ATX slotted-mesh front panel with 3x120mm intake fans',
    },
    intakeText: { id: 'Depan (3x120)', en: 'Front (3x120)' },
    exhaustText: { id: 'Belakang (1x120) + Atas (2x120)', en: 'Rear (1x120) + Top (2x120)' },
    psuZoneText: { id: 'Shroud PSU bawah', en: 'Bottom PSU shroud' },
  },
  'case-deepcool-cc560-v2': {
    archetype: 'ARCH-ATX-FLOW',
    box: { w: 226, h: 254, d: 120 },
    frontFinish: 'angled-vent',
    sideFinish: 'glass',
    backFinish: 'solid',
    topFinish: 'mesh',
    psuLayout: 'bottom-shroud',
    frontFans: { count: 3, size: '120' },
    topVents: 2,
    rearFan: '120',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Ventilasi geometris bersudut di panel depan dengan 3 kipas 120mm',
      en: 'Angled geometric vented front panel with 3x120mm intake fans',
    },
    intakeText: { id: 'Depan (3x120)', en: 'Front (3x120)' },
    exhaustText: { id: 'Belakang (1x120) + Atas (2x120)', en: 'Rear (1x120) + Top (2x120)' },
    psuZoneText: { id: 'Shroud PSU bawah', en: 'Bottom PSU shroud' },
  },
  'case-corsair-4000d-airflow': {
    archetype: 'ARCH-ATX-FLOW',
    box: { w: 228, h: 256, d: 124 },
    frontFinish: 'tri-mesh',
    sideFinish: 'glass',
    backFinish: 'solid',
    topFinish: 'mesh',
    psuLayout: 'bottom-shroud',
    frontFans: { count: 3, size: '120' },
    topVents: 2,
    rearFan: '120',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Panel depan baja perforasi pola segitiga khas dengan trim samping terbenam',
      en: 'Signature triangular-cutout perforated steel front panel with recessed trim',
    },
    intakeText: { id: 'Depan (3x120)', en: 'Front (3x120)' },
    exhaustText: { id: 'Belakang (1x120) + Atas (2x120)', en: 'Rear (1x120) + Top (2x120)' },
    psuZoneText: { id: 'Shroud PSU bawah', en: 'Bottom PSU shroud' },
  },
  'case-fractal-design-north': {
    archetype: 'ARCH-ATX-WOOD',
    box: { w: 228, h: 258, d: 122 },
    frontFinish: 'wood-slats',
    sideFinish: 'glass',
    backFinish: 'solid',
    topFinish: 'wood-top',
    psuLayout: 'bottom-shroud',
    frontFans: { count: 2, size: '140' },
    topVents: 2,
    rearFan: '120',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Bilah kayu walnut vertikal di depan mesh intake + aksen atas bernuansa hangat',
      en: 'Vertical walnut wood slats over front intake mesh + warm-accented top panel',
    },
    intakeText: { id: 'Depan Bilah Kayu (2x140)', en: 'Front Wood Slats (2x140)' },
    exhaustText: { id: 'Belakang (1x120) + Atas (2x140)', en: 'Rear (1x120) + Top (2x140)' },
    psuZoneText: { id: 'Shroud PSU bawah penuh', en: 'Bottom PSU shroud' },
  },
  'case-phanteks-xt-pro-ultra': {
    archetype: 'ARCH-ATX-PANORAMA',
    box: { w: 238, h: 264, d: 128 },
    frontFinish: 'fine-mesh',
    sideFinish: 'glass',
    backFinish: 'solid',
    topFinish: 'mesh',
    psuLayout: 'bottom-shroud-vented',
    frontFans: { count: 3, size: '140' },
    topVents: 3,
    rearFan: '140',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Panel depan ultra-fine mesh lebar dengan 3 kipas 140mm dan shroud berventilasi',
      en: 'Wide ultra-fine mesh front with 3x140mm fans and ventilated PSU shroud',
    },
    intakeText: { id: 'Depan (3x140) + Mesh Bawah', en: 'Front (3x140) + Bottom Mesh' },
    exhaustText: { id: 'Belakang (1x140) + Atas (3x120)', en: 'Rear (1x140) + Top (3x120)' },
    psuZoneText: { id: 'Shroud PSU bawah berventilasi', en: 'Ventilated bottom PSU shroud' },
  },
  'case-thermaltake-ceres-300-tg': {
    archetype: 'ARCH-ATX-PANORAMA',
    box: { w: 234, h: 262, d: 128 },
    frontFinish: 'dual-zone-mesh',
    sideFinish: 'glass',
    backFinish: 'solid',
    topFinish: 'mesh',
    psuLayout: 'bottom-shroud-vented',
    frontFans: { count: 2, size: '140' },
    topVents: 3,
    rearFan: '140',
    airflow: 'front-to-rear-top',
    cue: {
      id: 'Panel depan dual-zone perforasi 55% dengan ventilasi atas penuh',
      en: '55% perforated sculpted dual-zone mesh front with vented top panel',
    },
    intakeText: { id: 'Depan (2x140)', en: 'Front (2x140)' },
    exhaustText: { id: 'Belakang (1x140) + Atas (3x120)', en: 'Rear (1x140) + Top (3x120)' },
    psuZoneText: { id: 'Shroud PSU bawah berventilasi', en: 'Vented bottom PSU shroud' },
  },
  'case-nzxt-h7-flow': {
    archetype: 'ARCH-ATX-PANORAMA',
    box: { w: 240, h: 272, d: 128 },
    frontFinish: 'micro-mesh',
    sideFinish: 'glass',
    backFinish: 'solid',
    topFinish: 'mesh',
    psuLayout: 'bottom-shroud-vented',
    frontFans: { count: 3, size: '140' },
    topVents: 3,
    rearFan: '140',
    airflow: 'front-bottom-to-rear-top',
    cue: {
      id: 'Flagship lebar dengan perforasi depan-atas minimalis + jalur intake bawah',
      en: 'Spacious flagship perforated front and top panels with dedicated bottom intake path',
    },
    intakeText: { id: 'Depan (3x140) + Intake Bawah', en: 'Front (3x140) + Bottom Intake' },
    exhaustText: { id: 'Belakang (1x140) + Atas (3x120)', en: 'Rear (1x140) + Top (3x120)' },
    psuZoneText: { id: 'Shroud PSU bawah + jalur intake bawah', en: 'Bottom PSU shroud with bottom intake' },
  },
};

const REFERENCE_CASE_PROFILE = {
  archetype: 'ARCH-ATX-FLOW',
  box: { w: 224, h: 256, d: 124 },
  frontFinish: 'fine-mesh',
  sideFinish: 'glass',
  backFinish: 'solid',
  topFinish: 'mesh',
  psuLayout: 'bottom-shroud',
  frontFans: { count: 3, size: '120' },
  topVents: 2,
  rearFan: '120',
  airflow: 'front-to-rear-top',
  isReference: true,
  cue: {
    id: 'Pilih casing untuk memuat proporsi 3D nyata, material, dan jalur aliran udaranya',
    en: 'Select a case to load its real-world 3D proportions, materials, and airflow',
  },
  intakeText: { id: 'Depan (3x120)', en: 'Front (3x120)' },
  exhaustText: { id: 'Belakang (1x120) + Atas (2x120)', en: 'Rear (1x120) + Top (2x120)' },
  psuZoneText: { id: 'Shroud PSU bawah (referensi)', en: 'Bottom PSU shroud (reference)' },
};

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) {
      node.setAttribute(k, String(v));
    }
  }
  return node;
}

function resolveCaseProfile(caseObj) {
  if (caseObj && typeof caseObj.id === 'string' && TIER04_CASE_PROFILES[caseObj.id]) {
    return TIER04_CASE_PROFILES[caseObj.id];
  }
  return REFERENCE_CASE_PROFILE;
}

function isPositiveFinite(val) {
  return typeof val === 'number' && Number.isFinite(val) && val > 0;
}

/**
 * Menghitung dimensi 3D proporsional (--rig-w = depth_mm, --rig-h = height_mm, --rig-d = width_mm)
 * dari spesifikasi milimeter nyata casing dengan fallback aman ke profile.box.
 */
function resolveScaledBox(profile, caseObj) {
  const fallback = profile?.box || REFERENCE_CASE_PROFILE.box;
  const specs = caseObj?.specs;
  if (
    !specs ||
    !isPositiveFinite(specs.depth_mm) ||
    !isPositiveFinite(specs.height_mm) ||
    !isPositiveFinite(specs.width_mm)
  ) {
    return { ...fallback };
  }
  return {
    w: clamp(Math.round(specs.depth_mm * MM_TO_PX_SCALE), BOX_W_MIN, BOX_W_MAX),
    h: clamp(Math.round(specs.height_mm * MM_TO_PX_SCALE), BOX_H_MIN, BOX_H_MAX),
    d: clamp(Math.round(specs.width_mm * MM_TO_PX_SCALE), BOX_D_MIN, BOX_D_MAX),
  };
}

function detectAioSizeMm(cooler) {
  if (!cooler) return 240;
  const text = `${cooler.id || ''} ${cooler.name || ''}`;
  if (text.includes('360')) return 360;
  if (text.includes('280')) return 280;
  return 240;
}

function gpuFanCount(lengthMm, visualSpanPx) {
  if (visualSpanPx < 92 || lengthMm < 205) return 1;
  if (lengthMm > 285 && visualSpanPx >= 124) return 3;
  return 2;
}

function applyBoxStyle(node, rect) {
  node.style.left = `${Math.round(rect.left)}px`;
  node.style.top = `${Math.round(rect.top)}px`;
  if (typeof rect.width === 'number') node.style.width = `${Math.round(rect.width)}px`;
  if (typeof rect.height === 'number') node.style.height = `${Math.round(rect.height)}px`;
  node.style.transform = `translateZ(${Math.round(rect.z)}px)`;
}

function getSidePanelClasses(sideFinish) {
  if (sideFinish === 'mesh') return ' pc3d-surface--mesh pc3d-side--mesh';
  if (sideFinish === 'slotted-door') return ' pc3d-side--slotted';
  if (sideFinish === 'glass-plinth') return ' pc3d-surface--glass-side';
  if (sideFinish === 'glass-lower-mesh') return ' pc3d-side--lower-mesh';
  return '';
}

function isNonGlassSidePanel(sideFinish) {
  return sideFinish === 'mesh' || sideFinish === 'slotted-door';
}

function getFrontSurfaceClass(frontFinish) {
  switch (frontFinish) {
    case 'wood-slats':
    case 'mesh':
    case 'fine-mesh':
    case 'high-mesh':
    case 'wrap-mesh':
      return ' pc3d-surface--mesh';
    case 'micro-mesh':
      return ' pc3d-surface--micro-mesh';
    case 'geo-mesh':
      return ' pc3d-surface--geo-mesh';
    case 'diamond-mesh':
      return ' pc3d-surface--diamond-mesh';
    case 'chamfer-mesh':
      return ' pc3d-surface--mesh pc3d-surface--chamfer';
    case 'square-grid':
      return ' pc3d-surface--square-grid';
    case 'slotted-mesh':
    case 'angled-vent':
      return ' pc3d-surface--slotted-front';
    case 'tri-mesh':
      return ' pc3d-surface--tri-mesh';
    case 'dual-zone-mesh':
      return ' pc3d-surface--dual-zone';
    case 'honeycomb-strip':
      return '';
    case 'honeycomb-drawer':
      return ' pc3d-surface--honeycomb';
    case 'tinted-glass':
      return ' pc3d-surface--tinted-glass';
    case 'glass-plinth':
      return ' pc3d-surface--glass-side';
    case 'brushed-solid':
    case 'matte-solid':
      return ' pc3d-surface--brushed';
    default:
      return '';
  }
}

function getTopSurfaceClass(topFinish) {
  if (topFinish === 'mesh' || topFinish === 'wood-top') return ' pc3d-surface--mesh';
  if (topFinish === 'geo-mesh') return ' pc3d-surface--geo-mesh';
  if (topFinish === 'slotted-vent') return ' pc3d-surface--slotted-front';
  return '';
}

function getBackSurfaceClass(backFinish) {
  if (backFinish === 'mesh') return ' pc3d-surface--mesh';
  if (backFinish === 'glass-plinth') return ' pc3d-surface--glass-side';
  if (backFinish === 'slotted-door') return ' pc3d-side--slotted';
  return '';
}

/**
 * Membangun 6 sisi luar casing + ciri visual otentik (bilah kayu, handle atas,
 * plinth menara, kipas depan 120/140/160mm, pintu berslot, panel mesh).
 */
function buildChassisShell(profile, caseObj, idPrefix = '') {
  const { w, h, d } = profile.box;
  const faces = [];

  // 1. Back wall (-Z, sisi belakang tray motherboard / kanan casing)
  const backChildren = [];
  if (profile.backFinish === 'slotted-door') {
    const slotWrap = el('div', { className: 'pc3d-terra-slots' });
    for (let i = 0; i < 7; i += 1) slotWrap.appendChild(el('span', { className: 'pc3d-terra-slot' }));
    backChildren.push(slotWrap);
  } else if (profile.backFinish === 'glass-plinth') {
    backChildren.push(el('div', { className: 'pc3d-plinth-band' }, 'PLINTH'));
  }
  faces.push(
    el('div', { className: `pc3d-face pc3d-face--back${getBackSurfaceClass(profile.backFinish)}` }, backChildren),
  );

  // 2. Top face (-Y)
  const topChildren = [];
  const ventSize = Math.min(44, Math.max(24, Math.floor(Math.min(d - 22, (w - 28) / Math.max(1, profile.topVents || 1) - 8))));
  for (let i = 0; i < (profile.topVents || 0); i += 1) {
    const vent = el('span', { className: 'pc3d-top-vent' });
    vent.style.width = `${ventSize}px`;
    vent.style.height = `${ventSize}px`;
    topChildren.push(vent);
  }
  if (profile.topFinish === 'wood-top') {
    topChildren.push(el('div', { className: 'pc3d-wood-top-trim' }));
  }
  faces.push(
    el('div', { className: `pc3d-face pc3d-face--top${getTopSurfaceClass(profile.topFinish)}` }, topChildren),
  );

  // Signature 3D carry handle on DeepCool CH160 (rising cleanly above top face)
  if (profile.carryHandle) {
    faces.push(
      el(
        'div',
        { className: 'pc3d-carry-handle' },
        el('span', { className: 'pc3d-carry-post pc3d-carry-post--l' }),
        el('span', { className: 'pc3d-carry-bar' }, 'CH160'),
        el('span', { className: 'pc3d-carry-post pc3d-carry-post--r' }),
      ),
    );
  }

  // 3. Bottom face (+Y)
  const bottomClass =
    profile.airflow.includes('bottom') || profile.angledDuct
      ? 'pc3d-face pc3d-face--bottom pc3d-surface--mesh'
      : 'pc3d-face pc3d-face--bottom';
  faces.push(el('div', { className: bottomClass }));

  // 4. Front face (+X, pc3d-face--right in viewer coordinate space)
  const frontChildren = [];
  const fanCount = profile.frontFans?.count || 0;
  const fanSizeCode = profile.frontFans?.size || '120';
  if (fanCount > 0) {
    const targetFanPx = fanSizeCode === '160' ? 72 : fanSizeCode === '140' ? 58 : 48;
    const maxByWidth = d - 20;
    const maxByHeight = Math.floor((h - 32 - (profile.frontDrawer ? 36 : 0)) / fanCount) - 8;
    const fanPx = clamp(Math.min(targetFanPx, maxByWidth, maxByHeight), 34, 74);
    for (let i = 0; i < fanCount; i += 1) {
      const fanEl = el('span', { className: `pc3d-front-fan pc3d-front-fan--${fanSizeCode}` });
      fanEl.style.width = `${fanPx}px`;
      fanEl.style.height = `${fanPx}px`;
      frontChildren.push(fanEl);
    }
  }

  if (profile.frontFinish === 'wood-slats') {
    const slats = el('div', { className: 'pc3d-wood-slats' });
    for (let i = 0; i < 8; i += 1) slats.appendChild(el('span', { className: 'pc3d-wood-slat' }));
    frontChildren.push(slats);
  } else if (profile.frontFinish === 'terra-walnut') {
    frontChildren.push(el('div', { className: 'pc3d-terra-walnut-bar' }));
  } else if (profile.frontFinish === 'honeycomb-strip') {
    frontChildren.push(el('div', { className: 'pc3d-front-mesh-strip pc3d-surface--honeycomb' }));
  } else if (profile.frontFinish === 'glass-plinth') {
    frontChildren.push(el('div', { className: 'pc3d-plinth-band' }, 'TOWER 100'));
  }

  if (profile.frontDrawer) {
    frontChildren.push(el('div', { className: 'pc3d-front-drawer' }, 'POP'));
  }

  faces.push(
    el(
      'div',
      { className: `pc3d-face pc3d-face--right${getFrontSurfaceClass(profile.frontFinish)}` },
      frontChildren,
    ),
  );

  // 5. Rear face (-X, pc3d-face--left in viewer coordinate space)
  const rearChildren = [];
  if (profile.rearFan) {
    const rearTarget = profile.rearFan === '140' ? 50 : profile.rearFan === '92' ? 34 : 42;
    const rearPx = clamp(Math.min(rearTarget, d - 24, Math.floor(h * 0.25)), 28, 52);
    const rearEl = el('span', { className: 'pc3d-rear-fan' });
    rearEl.style.width = `${rearPx}px`;
    rearEl.style.height = `${rearPx}px`;
    rearChildren.push(rearEl);
  }
  rearChildren.push(el('span', { className: 'pc3d-rear-io' }));
  if (profile.rearPlinth) {
    rearChildren.push(el('div', { className: 'pc3d-plinth-band' }, 'PLINTH'));
  }
  faces.push(el('div', { className: 'pc3d-face pc3d-face--left' }, rearChildren));

  // 6. Hinged Viewing Side Panel (+Z, #pc3d-glass-panel)
  const sideChildren = [];
  if (profile.sideFinish === 'slotted-door') {
    const slotWrap = el('div', { className: 'pc3d-terra-slots' });
    for (let i = 0; i < 7; i += 1) slotWrap.appendChild(el('span', { className: 'pc3d-terra-slot' }));
    sideChildren.push(slotWrap);
  } else if (profile.sideFinish === 'glass-plinth') {
    const label = caseObj ? caseObj.name.toUpperCase().slice(0, 14) : 'TOWER 100';
    sideChildren.push(el('div', { className: 'pc3d-plinth-band' }, label));
  } else if (profile.sideFinish === 'glass-lower-mesh') {
    sideChildren.push(el('div', { className: 'pc3d-lower-mesh-strip' }));
  }

  const sidePanel = el(
    'div',
    {
      id: `${idPrefix}pc3d-glass-panel`,
      className: `pc3d-face pc3d-face--glass${getSidePanelClasses(profile.sideFinish)}`,
    },
    sideChildren,
  );

  return { faces, sidePanel };
}

/**
 * Menghitung tata letak hardware internal secara proporsional terhadap dimensi (--rig-w/--rig-h/--rig-d)
 * sehingga seluruh komponen tetap berada strictly di dalam ruang casing (zero clipping).
 */
function buildInternalHardware(profile, parts) {
  const { w, h, d } = profile.box;
  const arch = profile.archetype;
  const { cpu, mb, ram, gpu, psu, cooler, storageIds } = parts;
  const nodes = [];

  const isAio = Boolean(cooler && cooler.specs?.type === 'aio');
  const aioMm = detectAioSizeMm(cooler);
  const ramSticks = ram ? clamp(Number(ram.specs?.modules) || 2, 1, 4) : 0;
  const gpuMm = typeof gpu?.specs?.length_mm === 'number' ? gpu.specs.length_mm : 250;
  const gpuRatio = clamp((gpuMm - 162) / (348 - 162), 0, 1);

  const mbLabel = mb
    ? `${mb.specs?.chipset || 'MB'} ${mb.specs?.form_factor || ''}`.trim()
    : arch.startsWith('ARCH-ITX')
      ? 'ITX'
      : arch.startsWith('ARCH-MATX')
        ? 'mATX'
        : 'ATX';
  const psuWattText = psu && psu.specs?.wattage ? `${psu.specs.wattage}W` : '-';
  const psuFullText = psu && psu.specs?.wattage
    ? `${psu.specs.wattage}W ${psu.specs.efficiency || ''}`.trim()
    : '-';

  // Helper membuat GPU horizontal / sandwich / vertikal
  function makeGpuNode(rect, mode) {
    const spanPx = mode === 'vertical' ? rect.height : rect.width;
    const fCount = gpuFanCount(gpuMm, spanPx);
    const fanSize = mode === 'vertical' || rect.height <= 26 ? 11 : 14;
    const fans = Array.from({ length: fCount }, () => {
      const f = el('span', { className: 'pc3d-gpu-fan' });
      f.style.width = `${fanSize}px`;
      f.style.height = `${fanSize}px`;
      return f;
    });
    const chipLabel = (gpu.specs?.chipset || 'GPU').slice(0, mode === 'vertical' ? 8 : 14);
    const cls =
      mode === 'vertical'
        ? 'pc3d-part pc3d-gpu pc3d-gpu--vertical'
        : mode === 'sandwich'
          ? 'pc3d-part pc3d-gpu pc3d-gpu--sandwich'
          : 'pc3d-part pc3d-gpu';
    const gpuEl = el(
      'div',
      { className: cls },
      el('span', { className: 'pc3d-gpu-label' }, chipLabel),
      el('div', { className: 'pc3d-gpu-fans' }, fans),
    );
    applyBoxStyle(gpuEl, rect);
    return gpuEl;
  }

  // Helper membuat RAM bank proporsional
  function makeRamBank(left, top, stickH, stickW, z) {
    const bank = el(
      'div',
      { className: 'pc3d-ram-bank', title: `${ram.brand} ${ram.name}` },
      Array.from({ length: ramSticks }, () => {
        const st = el('div', { className: 'pc3d-ram-stick' });
        st.style.width = `${stickW}px`;
        st.style.height = `${stickH}px`;
        return st;
      }),
    );
    applyBoxStyle(bank, { left, top, z });
    return bank;
  }

  // Helper membuat storage bay (1-3 unit)
  function makeStorageBay(left, top, unitW, unitH, z) {
    const bay = el(
      'div',
      { className: 'pc3d-storage-bay' },
      storageIds.slice(0, 3).map((id, idx) => {
        const st = parts.componentsById.get(id);
        const lbl = st
          ? st.specs?.interface === 'M.2'
            ? `M.2 #${idx + 1}`
            : st.specs?.type === 'HDD'
              ? `HDD #${idx + 1}`
              : `SSD #${idx + 1}`
          : `STO #${idx + 1}`;
        const unit = el('div', { className: 'pc3d-storage-unit' }, lbl);
        unit.style.width = `${unitW}px`;
        unit.style.height = `${unitH}px`;
        return unit;
      }),
    );
    applyBoxStyle(bay, { left, top, z });
    return bay;
  }

  // -------------------------------------------------------------------------
  // ARCH-ITX-SANDWICH: Fractal Design Terra (196x124x86), Lian Li A4-H2O (194x146x84)
  // -------------------------------------------------------------------------
  if (arch === 'ARCH-ITX-SANDWICH') {
    nodes.push(el('div', { className: 'pc3d-spine' }));

    const hasTopRad = Boolean(isAio || profile.topAioChamber);
    const chamberTop = hasTopRad ? 24 : 10;

    if (isAio) {
      const rad = el('div', { className: 'pc3d-part pc3d-aio-rad' }, `${aioMm}mm AIO`);
      applyBoxStyle(rad, { left: 12, top: 6, width: w - 24, height: 14, z: 0 });
      nodes.push(rad);
    }

    // Rear/MB chamber behind spine (z < 0)
    const mbW = Math.min(76, Math.round(w * 0.42));
    const mbH = Math.min(h - chamberTop - 10, 82);
    const mbLeft = 10;
    const mbTop = chamberTop + 2;
    const mbNode = el('div', { className: `pc3d-part pc3d-mb${mb ? ' pc3d-mb--active' : ''}` }, mbLabel);
    applyBoxStyle(mbNode, { left: mbLeft, top: mbTop, width: mbW, height: mbH, z: -24 });
    nodes.push(mbNode);

    const coolerSize = 28;
    const cLeft = mbLeft + 10;
    const cTop = mbTop + Math.round((mbH - coolerSize) * 0.45);
    if (isAio) {
      const pump = el('div', { className: 'pc3d-part pc3d-aio-pump' }, 'PUMP');
      applyBoxStyle(pump, { left: cLeft, top: cTop, width: coolerSize, height: coolerSize, z: -15 });
      nodes.push(pump);
    } else if (cooler) {
      const airLbl = cooler.specs?.height_mm ? `LP ${cooler.specs.height_mm}` : 'AIR';
      const air = el('div', { className: 'pc3d-part pc3d-cooler-air' }, airLbl);
      applyBoxStyle(air, { left: cLeft, top: cTop, width: coolerSize, height: coolerSize, z: -14 });
      nodes.push(air);
    } else if (cpu) {
      const cpuNode = el('div', { className: 'pc3d-part pc3d-cpu' }, cpu.specs?.socket || 'CPU');
      applyBoxStyle(cpuNode, { left: cLeft, top: cTop, width: coolerSize, height: coolerSize, z: -18 });
      nodes.push(cpuNode);
    }

    if (ramSticks > 0) {
      const stickW = ramSticks >= 4 ? 4 : 5;
      const bankW = ramSticks * stickW + (ramSticks - 1) * 2;
      const ramLeft = Math.min(mbLeft + mbW - bankW - 4, cLeft + coolerSize + 6);
      nodes.push(makeRamBank(ramLeft, mbTop + 14, Math.min(30, mbH - 22), stickW, -18));
    }

    // Central-spine front-lower SFX PSU bay (z < 0)
    const psuW = Math.min(50, Math.round(w * 0.28));
    const psuH = Math.min(h - chamberTop - 10, 62);
    const psuLeft = w - psuW - 10;
    const psuTop = h - psuH - 8;
    const psuNode = el(
      'div',
      { className: `pc3d-part pc3d-psu pc3d-psu--vertical${psu ? ' pc3d-psu--active' : ''}` },
      el('span', {}, 'SFX'),
      el('span', {}, psuWattText),
    );
    applyBoxStyle(psuNode, { left: psuLeft, top: psuTop, width: psuW, height: psuH, z: -16 });
    nodes.push(psuNode);

    if (storageIds.length > 0) {
      const stoLeft = mbLeft + mbW + 4;
      const stoW = Math.max(18, Math.min(26, psuLeft - stoLeft - 4));
      nodes.push(makeStorageBay(stoLeft, chamberTop + 6, stoW, 14, -22));
    }

    // Front-of-spine GPU chamber (z = +18, standing vertically parallel to spine on riser)
    if (gpu) {
      const maxSpan = w - 28;
      const gpuW = Math.round(92 + gpuRatio * (maxSpan - 92));
      const gpuH = Math.min(44, Math.max(30, Math.round((h - chamberTop - 16) * 0.54)));
      const gpuTop = Math.round(chamberTop + (h - chamberTop - gpuH) * 0.5);
      nodes.push(makeGpuNode({ left: 14, top: gpuTop, width: gpuW, height: gpuH, z: 18 }, 'sandwich'));
    }

    return nodes;
  }

  // -------------------------------------------------------------------------
  // ARCH-ITX-VERTICAL: NZXT H1 V2 (118x258x118) & Thermaltake The Tower 100 (146x268x146)
  // -------------------------------------------------------------------------
  if (arch === 'ARCH-ITX-VERTICAL') {
    const isRearUpperSfx = profile.psuLayout === 'rear-upper-sfx';

    if (isRearUpperSfx) {
      // NZXT H1 V2: central spine + rear-upper SFX PSU + lower ITX MB + vertical hanging GPU
      nodes.push(el('div', { className: 'pc3d-spine' }));

      const topBandH = Math.min(48, Math.round(h * 0.22));
      const psuW = Math.min(44, Math.round((w - 24) * 0.48));
      const psuNode = el(
        'div',
        { className: `pc3d-part pc3d-psu pc3d-psu--vertical${psu ? ' pc3d-psu--active' : ''}` },
        el('span', {}, 'SFX'),
        el('span', {}, psuWattText),
      );
      applyBoxStyle(psuNode, { left: 10, top: 10, width: psuW, height: topBandH, z: -18 });
      nodes.push(psuNode);

      if (isAio) {
        const radLeft = 10 + psuW + 4;
        const radW = Math.max(34, w - radLeft - 10);
        const rad = el('div', { className: 'pc3d-part pc3d-aio-rad' }, 'AIO');
        applyBoxStyle(rad, { left: radLeft, top: 10, width: radW, height: topBandH, z: -12 });
        nodes.push(rad);
      }

      const mbTop = 10 + topBandH + 8;
      const mbW = Math.min(62, w - 48);
      const mbH = Math.min(72, Math.max(58, h - mbTop - 68));
      const mbNode = el('div', { className: `pc3d-part pc3d-mb${mb ? ' pc3d-mb--active' : ''}` }, mbLabel);
      applyBoxStyle(mbNode, { left: 10, top: mbTop, width: mbW, height: mbH, z: -24 });
      nodes.push(mbNode);

      const cTop = mbTop + Math.round((mbH - 28) * 0.45);
      if (isAio) {
        const pump = el('div', { className: 'pc3d-part pc3d-aio-pump' }, 'PUMP');
        applyBoxStyle(pump, { left: 16, top: cTop, width: 28, height: 28, z: -14 });
        nodes.push(pump);
      } else if (cooler) {
        const air = el('div', { className: 'pc3d-part pc3d-cooler-air' }, 'LP');
        applyBoxStyle(air, { left: 16, top: cTop, width: 28, height: 28, z: -14 });
        nodes.push(air);
      } else if (cpu) {
        const cpuNode = el('div', { className: 'pc3d-part pc3d-cpu' }, cpu.specs?.socket || 'CPU');
        applyBoxStyle(cpuNode, { left: 16, top: cTop, width: 28, height: 28, z: -18 });
        nodes.push(cpuNode);
      }

      if (ramSticks > 0) {
        const stickW = ramSticks >= 4 ? 3 : 4;
        const bankW = ramSticks * stickW + (ramSticks - 1) * 2;
        const ramLeft = Math.min(10 + mbW - bankW - 3, 48);
        nodes.push(makeRamBank(ramLeft, mbTop + 14, Math.min(28, mbH - 20), stickW, -18));
      }

      if (storageIds.length > 0) {
        nodes.push(makeStorageBay(10, mbTop + mbH + 6, Math.min(50, mbW), 14, -20));
      }

      if (gpu) {
        const gpuTop = mbTop;
        const maxGpuH = Math.max(92, h - gpuTop - 10);
        const minGpuH = Math.min(88, maxGpuH);
        const gpuH = Math.round(minGpuH + gpuRatio * (Math.min(158, maxGpuH) - minGpuH));
        nodes.push(makeGpuNode({ left: w - 36, top: gpuTop, width: 26, height: gpuH, z: 18 }, 'vertical'));
      }

      return nodes;
    }

    // Thermaltake The Tower 100 (146x268x146): Bottom Square Plinth PSU + Centered ITX MB + Vertical GPU
    const plinthH = 48;
    const psuTop = h - plinthH - 8;
    const psuNode = el(
      'div',
      { className: `pc3d-part pc3d-psu${psu ? ' pc3d-psu--active' : ''}` },
      el('span', {}, 'PSU'),
      el('span', {}, psuWattText),
    );
    applyBoxStyle(psuNode, { left: 12, top: psuTop, width: w - 24, height: plinthH, z: -6 });
    nodes.push(psuNode);

    const chamberTop = isAio ? 26 : 16;
    if (isAio) {
      const rad = el('div', { className: 'pc3d-part pc3d-aio-rad' }, `${aioMm} AIO`);
      applyBoxStyle(rad, { left: 18, top: 6, width: w - 36, height: 15, z: -10 });
      nodes.push(rad);
    }

    const mbNode = el('div', { className: `pc3d-part pc3d-mb${mb ? ' pc3d-mb--active' : ''}` }, mbLabel);
    applyBoxStyle(mbNode, { left: 14, top: chamberTop + 6, width: 78, height: 82, z: -34 });
    nodes.push(mbNode);

    if (isAio) {
      const pump = el('div', { className: 'pc3d-part pc3d-aio-pump' }, 'PUMP');
      applyBoxStyle(pump, { left: 26, top: chamberTop + 28, width: 32, height: 32, z: -18 });
      nodes.push(pump);
    } else if (cooler) {
      const airLbl = cooler.specs?.height_mm ? `AIR ${cooler.specs.height_mm}` : 'AIR';
      const air = el('div', { className: 'pc3d-part pc3d-cooler-air' }, airLbl);
      applyBoxStyle(air, { left: 22, top: chamberTop + 24, width: 38, height: 38, z: -10 });
      nodes.push(air);
    } else if (cpu) {
      const cpuNode = el('div', { className: 'pc3d-part pc3d-cpu' }, cpu.specs?.socket || 'CPU');
      applyBoxStyle(cpuNode, { left: 26, top: chamberTop + 28, width: 32, height: 32, z: -24 });
      nodes.push(cpuNode);
    }

    if (ramSticks > 0) {
      const stickW = ramSticks >= 4 ? 4 : 5;
      const bankW = ramSticks * stickW + (ramSticks - 1) * 2;
      const ramLeft = Math.min(14 + 78 - bankW - 4, 64);
      nodes.push(makeRamBank(ramLeft, chamberTop + 24, 34, stickW, -22));
    }

    if (storageIds.length > 0) {
      nodes.push(makeStorageBay(14, chamberTop + 96, 66, 16, -28));
    }

    if (gpu) {
      const maxGpuH = psuTop - (chamberTop + 14);
      const gpuH = Math.round(98 + gpuRatio * (Math.min(162, maxGpuH) - 98));
      nodes.push(makeGpuNode({ left: w - 42, top: chamberTop + 6, width: 30, height: gpuH, z: 12 }, 'vertical'));
    }

    return nodes;
  }

  // -------------------------------------------------------------------------
  // ARCH-MATX-MESH-BOX & ARCH-ITX-CLASSIC (Front Vertical PSU Cage)
  // AP201 (244x186x114), A3-mATX (248x176x108), CH160 (192x162x114), NR200P (208x164x106)
  // -------------------------------------------------------------------------
  if (arch === 'ARCH-MATX-MESH-BOX' || arch === 'ARCH-ITX-CLASSIC') {
    const isItxBox = arch === 'ARCH-ITX-CLASSIC';
    const chamberTop = isAio ? 24 : 12;

    if (isAio) {
      const rad = el('div', { className: 'pc3d-part pc3d-aio-rad' }, `${aioMm}mm AIO RAD`);
      applyBoxStyle(rad, { left: 14, top: 6, width: w - 28, height: 14, z: Math.round(-d * 0.12) });
      nodes.push(rad);
    }

    // Front vertical PSU cage on right (+X)
    const psuW = isItxBox ? 46 : 52;
    const psuH = isItxBox ? 72 : Math.round(h * 0.50);
    const psuLeft = w - psuW - 10;
    const psuTop = chamberTop + 2;
    const psuTag = profile.psuLayout === 'front-upper-sfx' ? 'SFX' : 'FRONT PSU';
    const psuNode = el(
      'div',
      { className: `pc3d-part pc3d-psu pc3d-psu--vertical${psu ? ' pc3d-psu--active' : ''}` },
      el('span', {}, psuTag),
      el('span', {}, psuWattText),
    );
    applyBoxStyle(psuNode, { left: psuLeft, top: psuTop, width: psuW, height: psuH, z: Math.round(-d * 0.08) });
    nodes.push(psuNode);

    // Motherboard on left
    const availW = psuLeft - 22;
    const gpuReserve = 42;
    const availH = h - chamberTop - gpuReserve;
    const mbFf = mb?.specs?.form_factor || (isItxBox ? 'ITX' : 'mATX');
    const mbW = mbFf === 'ITX' ? Math.min(availW, 88) : Math.min(availW, 128);
    const mbH = mbFf === 'ITX' ? Math.min(availH, 84) : Math.min(availH, 118);
    const mbLeft = 12;
    const mbTop = chamberTop + 2;
    const mbNode = el('div', { className: `pc3d-part pc3d-mb${mb ? ' pc3d-mb--active' : ''}` }, mbLabel);
    applyBoxStyle(mbNode, { left: mbLeft, top: mbTop, width: mbW, height: mbH, z: Math.round(-d * 0.36) });
    nodes.push(mbNode);

    const coolerSize = isItxBox ? 34 : 42;
    const cLeft = mbLeft + Math.round(mbW * 0.22);
    const cTop = mbTop + Math.round(Math.min(20, (mbH - coolerSize) * 0.4));
    if (isAio) {
      const pump = el('div', { className: 'pc3d-part pc3d-aio-pump' }, 'PUMP');
      applyBoxStyle(pump, { left: cLeft, top: cTop, width: coolerSize - 4, height: coolerSize - 4, z: Math.round(-d * 0.20) });
      nodes.push(pump);
    } else if (cooler) {
      const airLbl = cooler.specs?.height_mm ? `AIR ${cooler.specs.height_mm}` : 'AIR';
      const air = el('div', { className: 'pc3d-part pc3d-cooler-air' }, airLbl);
      applyBoxStyle(air, { left: cLeft, top: cTop, width: coolerSize, height: coolerSize, z: Math.round(-d * 0.12) });
      nodes.push(air);
    } else if (cpu) {
      const cpuNode = el('div', { className: 'pc3d-part pc3d-cpu' }, cpu.specs?.socket || 'CPU');
      applyBoxStyle(cpuNode, { left: cLeft, top: cTop, width: coolerSize - 4, height: coolerSize - 4, z: Math.round(-d * 0.26) });
      nodes.push(cpuNode);
    }

    if (ramSticks > 0) {
      const stickW = ramSticks >= 4 ? 4 : 5;
      const bankW = ramSticks * stickW + (ramSticks - 1) * 3;
      const ramLeft = Math.min(mbLeft + mbW - bankW - 5, cLeft + coolerSize + 6);
      nodes.push(makeRamBank(ramLeft, mbTop + 14, Math.min(34, mbH - 22), stickW, Math.round(-d * 0.22)));
    }

    if (storageIds.length > 0) {
      const stoLeft = Math.min(psuLeft - 30, mbLeft + mbW + 5);
      const stoW = Math.max(24, Math.min(32, psuLeft - stoLeft - 4));
      nodes.push(makeStorageBay(stoLeft, chamberTop + 6, stoW, 15, Math.round(-d * 0.30)));
    }

    // Horizontal GPU along lower floor (clears underneath front vertical PSU cage)
    if (gpu) {
      const gpuH = 26;
      const gpuTop = h - gpuH - 10;
      const maxGpuW = w - 26;
      const minGpuW = Math.min(92, Math.round(maxGpuW * 0.52));
      const gpuW = Math.round(minGpuW + gpuRatio * (maxGpuW - minGpuW));
      nodes.push(makeGpuNode({ left: 13, top: gpuTop, width: gpuW, height: gpuH, z: Math.round(-d * 0.06) }, 'horizontal'));
    }

    return nodes;
  }

  // -------------------------------------------------------------------------
  // STANDARD TOWERS: ARCH-ATX-FLOW, ARCH-ATX-WOOD, ARCH-ATX-PANORAMA, ARCH-MATX-TOWER
  // -------------------------------------------------------------------------
  const isMatxTower = arch === 'ARCH-MATX-TOWER';
  const psuH = clamp(Math.round(h * 0.172), 36, 46);
  const psuTop = h - psuH - 8;
  const psuZ = Math.round(-d * 0.08);

  if (profile.psuLayout === 'bottom-rear-bay' || profile.psuLayout === 'bottom-open') {
    const psuNode = el(
      'div',
      { className: `pc3d-part pc3d-psu${psu ? ' pc3d-psu--active' : ''}` },
      el('span', {}, 'PSU'),
      el('span', {}, psuWattText),
    );
    applyBoxStyle(psuNode, { left: 10, top: psuTop, width: Math.round(w * 0.56), height: psuH, z: psuZ });
    nodes.push(psuNode);
  } else if (profile.psuLayout === 'bottom-shroud-duct') {
    // NZXT H5 Flow: Bottom shroud + angled front-bottom GPU intake duct
    const shroudW = w - 58;
    const psuNode = el(
      'div',
      { className: `pc3d-part pc3d-psu${psu ? ' pc3d-psu--active' : ''}` },
      el('span', {}, 'PSU'),
      el('span', {}, psuFullText),
    );
    applyBoxStyle(psuNode, { left: 10, top: psuTop, width: shroudW, height: psuH, z: psuZ });
    nodes.push(psuNode);

    const duct = el('div', { className: 'pc3d-part pc3d-angled-duct' }, 'GPU DUCT');
    applyBoxStyle(duct, { left: 10 + shroudW + 4, top: psuTop, width: 34, height: psuH, z: psuZ });
    nodes.push(duct);
  } else {
    const shroudCls =
      profile.psuLayout === 'bottom-shroud-mesh' || profile.psuLayout === 'bottom-shroud-vented'
        ? 'pc3d-part pc3d-psu pc3d-psu--vented'
        : 'pc3d-part pc3d-psu';
    const psuNode = el(
      'div',
      { className: `${shroudCls}${psu ? ' pc3d-psu--active' : ''}` },
      el('span', {}, 'PSU'),
      el('span', {}, psuFullText),
    );
    applyBoxStyle(psuNode, { left: 10, top: psuTop, width: w - 20, height: psuH, z: psuZ });
    nodes.push(psuNode);
  }

  const chamberTop = isAio ? 26 : 12;
  const chamberBottom = psuTop - 6;
  const chamberH = chamberBottom - chamberTop;

  if (isAio) {
    const radScale = aioMm === 360 ? 1 : aioMm === 280 ? 0.86 : 0.74;
    const radW = clamp(Math.round((w - 28) * radScale), 116, w - 28);
    const rad = el('div', { className: 'pc3d-part pc3d-aio-rad' }, `${aioMm}mm AIO RAD`);
    applyBoxStyle(rad, { left: 14, top: 6, width: radW, height: 15, z: Math.round(-d * 0.12) });
    nodes.push(rad);
  }

  const mbFf = mb?.specs?.form_factor || (isMatxTower ? 'mATX' : 'ATX');
  const maxMbW = Math.round((w - 22) * 0.72);
  const maxMbH = chamberH - 4;
  let mbW = Math.min(maxMbW, Math.round(w * 0.64));
  let mbH = Math.min(maxMbH, Math.round(h * 0.58));
  if (mbFf === 'mATX') {
    mbW = Math.min(maxMbW, Math.round(w * 0.58));
    mbH = Math.min(maxMbH, Math.round(h * 0.50));
  } else if (mbFf === 'ITX') {
    mbW = Math.min(maxMbW, 86);
    mbH = Math.min(maxMbH, 84);
  }

  const mbLeft = 12;
  const mbTop = chamberTop + 2;
  const mbNode = el('div', { className: `pc3d-part pc3d-mb${mb ? ' pc3d-mb--active' : ''}` }, mbLabel);
  applyBoxStyle(mbNode, { left: mbLeft, top: mbTop, width: mbW, height: mbH, z: Math.round(-d * 0.36) });
  nodes.push(mbNode);

  const coolerSize = clamp(Math.round(mbW * 0.36), 34, 52);
  const cLeft = mbLeft + Math.round(mbW * 0.20);
  const cTop = mbTop + Math.round(Math.min(24, mbH * 0.18));
  if (isAio) {
    const pumpSize = clamp(coolerSize - 10, 30, 38);
    const pump = el('div', { className: 'pc3d-part pc3d-aio-pump' }, 'PUMP');
    applyBoxStyle(pump, { left: cLeft + 4, top: cTop + 4, width: pumpSize, height: pumpSize, z: Math.round(-d * 0.18) });
    nodes.push(pump);
  } else if (cooler) {
    const airLbl = cooler.specs?.height_mm ? `AIR ${cooler.specs.height_mm}mm` : 'AIR';
    const isLowProfile = typeof cooler.specs?.height_mm === 'number' && cooler.specs.height_mm <= 75;
    const air = el('div', { className: 'pc3d-part pc3d-cooler-air' }, airLbl);
    applyBoxStyle(air, {
      left: cLeft,
      top: cTop,
      width: coolerSize,
      height: coolerSize,
      z: isLowProfile ? Math.round(-d * 0.22) : Math.round(-d * 0.10),
    });
    nodes.push(air);
  } else if (cpu) {
    const cpuSize = clamp(coolerSize - 10, 30, 38);
    const cpuNode = el('div', { className: 'pc3d-part pc3d-cpu' }, cpu.specs?.socket || 'CPU');
    applyBoxStyle(cpuNode, { left: cLeft + 4, top: cTop + 4, width: cpuSize, height: cpuSize, z: Math.round(-d * 0.28) });
    nodes.push(cpuNode);
  }

  if (ramSticks > 0) {
    const stickW = ramSticks >= 4 ? 5 : 6;
    const bankW = ramSticks * stickW + (ramSticks - 1) * 3;
    const ramLeft = Math.min(mbLeft + mbW - bankW - 6, cLeft + coolerSize + 8);
    const ramH = clamp(Math.round(mbH * 0.34), 30, 46);
    nodes.push(makeRamBank(ramLeft, cTop + 2, ramH, stickW, Math.round(-d * 0.20)));
  }

  if (storageIds.length > 0) {
    const stoW = 32;
    const stoLeft = w - stoW - 10;
    nodes.push(makeStorageBay(stoLeft, chamberTop + 10, stoW, 18, Math.round(-d * 0.28)));
  }

  if (gpu) {
    const gpuH = clamp(Math.round(h * 0.125), 26, 32);
    const minGpuTop = cTop + coolerSize + 8;
    const targetGpuTop = mbTop + Math.round(mbH * 0.62);
    const gpuTop = clamp(Math.max(minGpuTop, targetGpuTop), mbTop + 48, chamberBottom - gpuH - 6);
    const maxGpuW = w - 28;
    const minGpuW = Math.min(96, Math.round(maxGpuW * 0.54));
    const gpuW = Math.round(minGpuW + gpuRatio * (maxGpuW - minGpuW));
    nodes.push(makeGpuNode({ left: 14, top: gpuTop, width: gpuW, height: gpuH, z: Math.round(-d * 0.08) }, 'horizontal'));
  }

  return nodes;
}

/**
 * Membangun SVG aliran udara 3D (cool intake --airflow-intake, warm exhaust --airflow-exhaust)
 * sesuai topologi intake/exhaust masing-masing dari 26 casing (docs/DESIGN.md Section 7.3-7.4).
 */
function buildAirflowSvg(profile) {
  const { w, h } = profile.box;
  const vw = w + 112;
  const vh = h + 84;
  const svg = svgEl('svg', {
    class: 'pc3d-airflow-svg',
    viewBox: `0 0 ${vw} ${vh}`,
    'aria-hidden': 'true',
    focusable: 'false',
  });

  function addStream(kind, dPath, arrowPoints) {
    const isIntake = kind === 'intake';
    svg.appendChild(svgEl('path', {
      class: isIntake ? 'airflow-ribbon-intake' : 'airflow-ribbon-exhaust',
      d: dPath,
    }));
    svg.appendChild(svgEl('path', {
      class: isIntake ? 'airflow-path-intake' : 'airflow-path-exhaust',
      d: dPath,
    }));
    svg.appendChild(svgEl('polygon', {
      class: isIntake ? 'airflow-head-intake' : 'airflow-head-exhaust',
      points: arrowPoints,
    }));
  }

  function arrowLeft(x, y) {
    return `${x - 10},${y} ${x + 2},${y - 6} ${x + 2},${y + 6}`;
  }
  function arrowUp(x, y) {
    return `${x},${y - 10} ${x - 6},${y + 2} ${x + 6},${y + 2}`;
  }
  function arrowDown(x, y) {
    return `${x},${y + 10} ${x - 6},${y - 2} ${x + 6},${y - 2}`;
  }
  function arrowUpLeft(x, y) {
    return `${x - 8},${y - 8} ${x + 4},${y - 4} ${x - 4},${y + 4}`;
  }

  const flow = profile.airflow;

  if (flow === 'front-to-rear') {
    const yMid = Math.round(vh * 0.46);
    addStream('intake', `M ${vw - 8} ${yMid} L ${Math.round(vw * 0.50)} ${yMid}`, arrowLeft(Math.round(vw * 0.50), yMid));
    addStream('exhaust', `M ${Math.round(vw * 0.44)} ${yMid - 14} L 14 ${yMid - 14}`, arrowLeft(14, yMid - 14));
    return svg;
  }

  if (flow === 'front-angled-bottom-to-rear-top') {
    // NZXT H5 Flow: Front 2x140 + Angled Bottom 1x120 GPU duct -> Rear + Top
    const y1 = Math.round(vh * 0.38);
    const y2 = Math.round(vh * 0.58);
    addStream('intake', `M ${vw - 8} ${y1} L ${Math.round(vw * 0.48)} ${y1}`, arrowLeft(Math.round(vw * 0.48), y1));
    addStream('intake', `M ${vw - 8} ${y2} L ${Math.round(vw * 0.50)} ${y2}`, arrowLeft(Math.round(vw * 0.50), y2));
    // Angled bottom GPU intake sweeping diagonally up-left toward GPU
    const ax1 = Math.round(vw * 0.78);
    const ay1 = vh - 6;
    const ax2 = Math.round(vw * 0.56);
    const ay2 = Math.round(vh * 0.66);
    addStream('intake', `M ${ax1} ${ay1} L ${ax2} ${ay2}`, arrowUpLeft(ax2, ay2));
    // Rear + Top exhaust
    addStream('exhaust', `M ${Math.round(vw * 0.40)} ${Math.round(vh * 0.34)} L 14 ${Math.round(vh * 0.34)}`, arrowLeft(14, Math.round(vh * 0.34)));
    addStream('exhaust', `M ${Math.round(vw * 0.50)} ${Math.round(vh * 0.42)} L ${Math.round(vw * 0.50)} 14`, arrowUp(Math.round(vw * 0.50), 14));
    return svg;
  }

  if (flow === 'front-bottom-to-rear-top') {
    // NZXT H7 Flow: Front 3x140 + Bottom intake -> Rear + Top
    const y1 = Math.round(vh * 0.36);
    const y2 = Math.round(vh * 0.58);
    addStream('intake', `M ${vw - 8} ${y1} L ${Math.round(vw * 0.48)} ${y1}`, arrowLeft(Math.round(vw * 0.48), y1));
    addStream('intake', `M ${vw - 8} ${y2} L ${Math.round(vw * 0.50)} ${y2}`, arrowLeft(Math.round(vw * 0.50), y2));
    const bx = Math.round(vw * 0.62);
    const by = Math.round(vh * 0.68);
    addStream('intake', `M ${bx} ${vh - 6} L ${bx} ${by}`, arrowUp(bx, by));
    addStream('exhaust', `M ${Math.round(vw * 0.40)} ${Math.round(vh * 0.34)} L 14 ${Math.round(vh * 0.34)}`, arrowLeft(14, Math.round(vh * 0.34)));
    addStream('exhaust', `M ${Math.round(vw * 0.50)} ${Math.round(vh * 0.42)} L ${Math.round(vw * 0.50)} 14`, arrowUp(Math.round(vw * 0.50), 14));
    return svg;
  }

  if (flow === 'bottom-to-top-rear' || flow === 'bottom-side-to-top-rear') {
    // NR200P, AP201, A3-mATX: Bottom (+ Side mesh on 3D Z-Y cross plane) intake -> Top + Rear exhaust
    const x1 = Math.round(vw * 0.36);
    const x2 = Math.round(vw * 0.58);
    const yMid = Math.round(vh * 0.62);
    addStream('intake', `M ${x1} ${vh - 6} L ${x1} ${yMid}`, arrowUp(x1, yMid));
    addStream('intake', `M ${x2} ${vh - 6} L ${x2} ${yMid}`, arrowUp(x2, yMid));
    addStream('exhaust', `M ${Math.round(vw * 0.46)} ${Math.round(vh * 0.46)} L ${Math.round(vw * 0.46)} 14`, arrowUp(Math.round(vw * 0.46), 14));
    addStream('exhaust', `M ${Math.round(vw * 0.62)} ${Math.round(vh * 0.44)} L ${Math.round(vw * 0.62)} 14`, arrowUp(Math.round(vw * 0.62), 14));
    addStream('exhaust', `M ${Math.round(vw * 0.32)} ${Math.round(vh * 0.40)} L 14 ${Math.round(vh * 0.40)}`, arrowLeft(14, Math.round(vh * 0.40)));
    return svg;
  }

  if (flow === 'dual-side-to-bottom-top') {
    // Fractal Design Terra: Dual Slotted Sides (+Z/-Z cross plane) intake -> Top passive chimney + Bottom 1x120 exhaust
    addStream('exhaust', `M ${Math.round(vw * 0.48)} ${Math.round(vh * 0.44)} L ${Math.round(vw * 0.48)} 12`, arrowUp(Math.round(vw * 0.48), 12));
    addStream('exhaust', `M ${Math.round(vw * 0.54)} ${Math.round(vh * 0.60)} L ${Math.round(vw * 0.54)} ${vh - 12}`, arrowDown(Math.round(vw * 0.54), vh - 12));
    return svg;
  }

  if (flow === 'dual-side-to-top-chimney') {
    // Lian Li A4-H2O: Dual Mesh Sides (+Z/-Z cross plane) intake -> Top 240mm AIO Rad chimney exhaust
    addStream('exhaust', `M ${Math.round(vw * 0.42)} ${Math.round(vh * 0.44)} L ${Math.round(vw * 0.42)} 12`, arrowUp(Math.round(vw * 0.42), 12));
    addStream('exhaust', `M ${Math.round(vw * 0.58)} ${Math.round(vh * 0.44)} L ${Math.round(vw * 0.58)} 12`, arrowUp(Math.round(vw * 0.58), 12));
    return svg;
  }

  if (flow === 'dual-side-to-rear-top') {
    // NZXT H1 V2: Dual Perforated Sides (+Z/-Z cross plane) intake -> Rear 92mm + Top vent exhaust
    addStream('exhaust', `M ${Math.round(vw * 0.44)} ${Math.round(vh * 0.42)} L 14 ${Math.round(vh * 0.42)}`, arrowLeft(14, Math.round(vh * 0.42)));
    addStream('exhaust', `M ${Math.round(vw * 0.52)} ${Math.round(vh * 0.34)} L ${Math.round(vw * 0.52)} 14`, arrowUp(Math.round(vw * 0.52), 14));
    return svg;
  }

  if (flow === 'bottom-to-top-rear-chimney') {
    // Thermaltake The Tower 100: Bottom + Lower Side Vents -> Top 120 + Rear 120 Chimney
    const x1 = Math.round(vw * 0.42);
    const x2 = Math.round(vw * 0.58);
    const yIn = Math.round(vh * 0.64);
    addStream('intake', `M ${x1} ${vh - 6} L ${x1} ${yIn}`, arrowUp(x1, yIn));
    addStream('intake', `M ${x2} ${vh - 6} L ${x2} ${yIn}`, arrowUp(x2, yIn));
    addStream('exhaust', `M ${Math.round(vw * 0.50)} ${Math.round(vh * 0.48)} L ${Math.round(vw * 0.50)} 14`, arrowUp(Math.round(vw * 0.50), 14));
    addStream('exhaust', `M ${Math.round(vw * 0.40)} ${Math.round(vh * 0.34)} L 14 ${Math.round(vh * 0.34)}`, arrowLeft(14, Math.round(vh * 0.34)));
    return svg;
  }

  // Default: front-to-rear-top (ATX Flow, ATX Wood, ATX Panorama, mATX Tower, CH160, Reference)
  const frontCount = profile.frontFans?.count || 2;
  const intakeLines = frontCount >= 3 ? [0.34, 0.50, 0.66] : frontCount === 1 ? [0.50] : [0.40, 0.62];
  for (const frac of intakeLines) {
    const y = Math.round(vh * frac);
    const endX = Math.round(vw * 0.48);
    addStream(
      'intake',
      `M ${vw - 8} ${y} C ${Math.round(vw * 0.72)} ${y}, ${Math.round(vw * 0.58)} ${y}, ${endX} ${y}`,
      arrowLeft(endX, y),
    );
  }
  const rearY = Math.round(vh * 0.35);
  addStream('exhaust', `M ${Math.round(vw * 0.42)} ${rearY} L 14 ${rearY}`, arrowLeft(14, rearY));
  const topX = Math.round(vw * 0.52);
  addStream(
    'exhaust',
    `M ${topX} ${Math.round(vh * 0.48)} C ${topX} ${Math.round(vh * 0.28)}, ${topX} 30, ${topX} 14`,
    arrowUp(topX, 14),
  );
  return svg;
}

/**
 * Bidang aliran samping 3D tegak lurus (rotateY 90deg) untuk casing Dual-Side Intake
 * (Terra, A4-H2O, H1 V2) serta Side Mesh Intake (AP201, A3-mATX) agar udara masuk
 * tepat melalui panel samping +Z dan -Z tanpa menembus panel depan/belakang solid.
 */
function buildSideIntakeCrossPlaneSvg(profile) {
  const { h, d } = profile.box;
  const vw = d + 96;
  const vh = h + 64;
  const svg = svgEl('svg', {
    class: 'pc3d-airflow-svg',
    viewBox: `0 0 ${vw} ${vh}`,
    'aria-hidden': 'true',
    focusable: 'false',
  });
  const rows = profile.airflow === 'dual-side-to-rear-top' ? [0.42, 0.66] : [0.54];
  const leftEnd = Math.round(vw * 0.40);
  const rightEnd = Math.round(vw * 0.60);

  for (const frac of rows) {
    const y = Math.round(vh * frac);
    const streams = [
      { d: `M 8 ${y} L ${leftEnd} ${y}`, pts: `${leftEnd + 10},${y} ${leftEnd - 2},${y - 6} ${leftEnd - 2},${y + 6}` },
      { d: `M ${vw - 8} ${y} L ${rightEnd} ${y}`, pts: `${rightEnd - 10},${y} ${rightEnd + 2},${y - 6} ${rightEnd + 2},${y + 6}` },
    ];
    for (const st of streams) {
      svg.appendChild(svgEl('path', { class: 'airflow-ribbon-intake', d: st.d }));
      svg.appendChild(svgEl('path', { class: 'airflow-path-intake', d: st.d }));
      svg.appendChild(svgEl('polygon', { class: 'airflow-head-intake', points: st.pts }));
    }
  }
  return svg;
}

export function createPcModel3d({ build, db = null, componentsById, lang, embedded = false }) {
  const s = getStrings(lang);
  const loc = lang === 'en' ? 'en' : 'id';
  const idPrefix = embedded ? 'tier4-' : '';
  const makeId = (baseId) => `${idPrefix}${baseId}`;

  const safeBuild = build || {};
  const cpu = safeBuild.cpu ? componentsById.get(safeBuild.cpu) : null;
  const mb = safeBuild.motherboard ? componentsById.get(safeBuild.motherboard) : null;
  const ram = safeBuild.ram ? componentsById.get(safeBuild.ram) : null;
  const gpu = safeBuild.gpu ? componentsById.get(safeBuild.gpu) : null;
  const psu = safeBuild.psu ? componentsById.get(safeBuild.psu) : null;
  const cooler = safeBuild.cooler ? componentsById.get(safeBuild.cooler) : null;
  const caseObj = safeBuild.case ? componentsById.get(safeBuild.case) : null;
  const storageIds = Array.isArray(safeBuild.storage) ? safeBuild.storage : [];

  const baseProfile = resolveCaseProfile(caseObj);
  const scaledBox = resolveScaledBox(baseProfile, caseObj);
  const profile = { ...baseProfile, box: scaledBox };
  const isRefFallback = !caseObj || Boolean(profile.isReference);

  const airflowDb = db || (componentsById ? Array.from(componentsById.values()) : []);
  const airflowReport = estimateAirflow(safeBuild, airflowDb);
  const airflowRating =
    airflowReport.hasCase && airflowReport.rating ? airflowReport.rating : null;

  let rotX = DEFAULT_ROT_X;
  let rotY = DEFAULT_ROT_Y;
  let glassOpen = false;
  const defaultAirflowOn = Boolean(embedded && caseObj);
  let airflowOn = defaultAirflowOn;
  let dragging = false;
  let startX = 0;
  let startY = 0;

  const caseDisplayName = caseObj ? `${caseObj.brand} ${caseObj.name}` : s.pc3dRefFallback;
  const maxGpuMm = caseObj?.specs?.max_gpu_length_mm ?? 360;
  const maxCoolerMm = caseObj?.specs?.max_cooler_height_mm ?? 165;
  const supportedFf = Array.isArray(caseObj?.specs?.form_factors_supported)
    ? caseObj.specs.form_factors_supported.join('/')
    : 'ATX/mATX/ITX';

  const { faces, sidePanel } = buildChassisShell(profile, caseObj, idPrefix);
  const internalNodes = buildInternalHardware(profile, {
    cpu,
    mb,
    ram,
    gpu,
    psu,
    cooler,
    storageIds,
    componentsById,
  });

  // 3D Airflow Streamlines Layer inside rig coordinate space
  const airflowLayer = el('div', { className: 'pc3d-airflow-layer' }, buildAirflowSvg(profile));
  const rigChildren = [...faces, ...internalNodes, sidePanel, airflowLayer];

  if (profile.airflow.startsWith('dual-side-') || profile.airflow === 'bottom-side-to-top-rear') {
    const crossLayer = el(
      'div',
      { className: 'pc3d-airflow-layer pc3d-airflow-layer--cross' },
      buildSideIntakeCrossPlaneSvg(profile),
    );
    rigChildren.push(crossLayer);
  }

  const rigClasses = ['pc3d-rig', `pc3d-rig--${profile.archetype.toLowerCase()}`];
  if (isRefFallback) rigClasses.push('pc3d-rig--reference');
  if (airflowRating) rigClasses.push(`pc3d-rig--airflow-rating-${airflowRating}`);
  if (airflowOn) rigClasses.push('pc3d-rig--airflow-on');

  const rigEl = el('div', { id: makeId('pc3d-rig'), className: rigClasses.join(' ') }, ...rigChildren);
  rigEl.style.setProperty('--rig-w', `${profile.box.w}px`);
  rigEl.style.setProperty('--rig-h', `${profile.box.h}px`);
  rigEl.style.setProperty('--rig-d', `${profile.box.d}px`);

  const angleBadge = el('span', { className: 'pc3d-stage-angle', 'aria-hidden': 'true' }, '');

  const applyTransform = () => {
    rigEl.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
    angleBadge.textContent = s.pc3dAngleReadout(Math.round(rotX), Math.round(rotY));
  };
  applyTransform();

  const stageBadgeText = embedded
    ? caseDisplayName
    : isRefFallback
      ? `${s.pc3dRefFallback} | ${profile.archetype}`
      : `${caseDisplayName} | ${profile.archetype}`;

  const scaler = el('div', { className: 'pc3d-rig-scaler' }, rigEl);

  const stage = el(
    'div',
    {
      id: makeId('pc3d-stage'),
      className: 'pc3d-stage',
      tabindex: '0',
      role: 'region',
      'aria-roledescription': s.pc3dRoleDesc,
      'aria-label': s.pc3dStageAria(caseDisplayName),
      'aria-describedby': makeId('pc3d-kbd-hint'),
    },
    el('span', { className: 'pc3d-stage-badge' }, stageBadgeText),
    scaler,
    angleBadge,
  );

  // Interaksi Drag Mouse / Sentuh
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    rigEl.classList.add('pc3d-rig--dragging');
    if (typeof stage.setPointerCapture === 'function') {
      try { stage.setPointerCapture(e.pointerId); } catch {}
    }
  });

  stage.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    startX = e.clientX;
    startY = e.clientY;
    rotY += dx * 0.65;
    rotX = clamp(rotX - dy * 0.45, PITCH_MIN, PITCH_MAX);
    applyTransform();
  });

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    rigEl.classList.remove('pc3d-rig--dragging');
    if (e && typeof stage.releasePointerCapture === 'function') {
      try {
        if (typeof stage.hasPointerCapture !== 'function' || stage.hasPointerCapture(e.pointerId)) {
          stage.releasePointerCapture(e.pointerId);
        }
      } catch {}
    }
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('lostpointercapture', endDrag);

  const useSideLabel = isNonGlassSidePanel(profile.sideFinish);
  const openPanelLabel = useSideLabel ? s.pc3dOpenSide : s.pc3dOpenGlass;
  const closePanelLabel = useSideLabel ? s.pc3dCloseSide : s.pc3dCloseGlass;

  const glassToggleBtn = el(
    'button',
    {
      id: makeId('btn-3d-toggle-glass'),
      type: 'button',
      className: 'btn btn-accent-outline btn-sm',
      'aria-pressed': 'false',
      onClick: () => toggleGlass(),
    },
    openPanelLabel,
  );

  const airflowToggleBtn = el(
    'button',
    {
      id: makeId('btn-3d-toggle-airflow'),
      type: 'button',
      className: 'btn btn-accent-outline btn-sm',
      'aria-pressed': String(airflowOn),
      onClick: () => toggleAirflow(),
    },
    createIcon('wind', 14),
    airflowOn ? s.pc3dAirflowHide : s.pc3dAirflowShow,
  );

  const isBottomIntake = profile.airflow.startsWith('bottom-');
  const isVerticalExhaust =
    profile.airflow.includes('chimney') || profile.airflow === 'dual-side-to-bottom-top';

  const airflowLegend = el(
    'div',
    {
      className: 'pc3d-airflow-legend',
      role: 'note',
      'aria-label': s.pc3dLegendAria,
      hidden: !airflowOn,
    },
    el(
      'span',
      { className: 'airflow-legend-item airflow-legend-item--intake' },
      createIcon(isBottomIntake ? 'arrowUp' : 'arrowRight', 14),
      `${s.pc3dIntakeLabel}: ${profile.intakeText[loc]}`,
    ),
    el(
      'span',
      { className: 'airflow-legend-item airflow-legend-item--exhaust' },
      createIcon(isVerticalExhaust ? 'arrowUp' : 'arrowLeft', 14),
      `${s.pc3dExhaustLabel}: ${profile.exhaustText[loc]}`,
    ),
  );

  function syncAirflowBtn() {
    airflowToggleBtn.setAttribute('aria-pressed', String(airflowOn));
    airflowToggleBtn.className = airflowOn
      ? 'btn btn-accent-outline btn-toggle-active btn-sm'
      : 'btn btn-accent-outline btn-sm';
    clearEl(airflowToggleBtn);
    airflowToggleBtn.appendChild(createIcon('wind', 14));
    airflowToggleBtn.appendChild(
      document.createTextNode(airflowOn ? s.pc3dAirflowHide : s.pc3dAirflowShow),
    );
    airflowLegend.hidden = !airflowOn;
  }
  syncAirflowBtn();

  function toggleGlass() {
    glassOpen = !glassOpen;
    sidePanel.classList.toggle('pc3d-glass--open', glassOpen);
    glassToggleBtn.setAttribute('aria-pressed', String(glassOpen));
    glassToggleBtn.textContent = glassOpen ? closePanelLabel : openPanelLabel;
  }

  function toggleAirflow() {
    airflowOn = !airflowOn;
    rigEl.classList.toggle('pc3d-rig--airflow-on', airflowOn);
    syncAirflowBtn();
  }

  function resetViewer() {
    rotX = DEFAULT_ROT_X;
    rotY = DEFAULT_ROT_Y;
    glassOpen = false;
    airflowOn = defaultAirflowOn;
    sidePanel.classList.remove('pc3d-glass--open');
    rigEl.classList.toggle('pc3d-rig--airflow-on', airflowOn);
    glassToggleBtn.setAttribute('aria-pressed', 'false');
    glassToggleBtn.textContent = openPanelLabel;
    syncAirflowBtn();
    applyTransform();
  }

  // Navigasi Keyboard Penuh pada stage 3D (docs/DESIGN.md Section 7.5)
  stage.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      rotY -= 15;
      applyTransform();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      rotY += 15;
      applyTransform();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      rotX = clamp(rotX + 10, PITCH_MIN, PITCH_MAX);
      applyTransform();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      rotX = clamp(rotX - 10, PITCH_MIN, PITCH_MAX);
      applyTransform();
    } else if (e.key === 'g' || e.key === 'G') {
      e.preventDefault();
      toggleGlass();
    } else if (e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      toggleAirflow();
    } else if (e.key === '0' || e.key === 'Home') {
      e.preventDefault();
      resetViewer();
    }
  });

  const controls = el(
    'div',
    { className: 'pc3d-controls', role: 'group', 'aria-label': s.pc3dControlsAria },
    el(
      'button',
      {
        id: makeId('btn-3d-rot-left'),
        type: 'button',
        className: 'btn btn-sm',
        onClick: () => {
          rotY -= 30;
          applyTransform();
        },
      },
      createIcon('rotateLeft', 13),
      s.pc3dRotLeft,
    ),
    el(
      'button',
      {
        id: makeId('btn-3d-rot-right'),
        type: 'button',
        className: 'btn btn-sm',
        onClick: () => {
          rotY += 30;
          applyTransform();
        },
      },
      createIcon('rotateRight', 13),
      s.pc3dRotRight,
    ),
    el(
      'button',
      {
        type: 'button',
        className: 'btn btn-sm',
        onClick: () => {
          rotX = -6;
          rotY = -88;
          applyTransform();
        },
      },
      s.pc3dFront,
    ),
    el(
      'button',
      {
        type: 'button',
        className: 'btn btn-sm',
        onClick: () => {
          rotX = -8;
          rotY = -6;
          applyTransform();
        },
      },
      s.pc3dSide,
    ),
    el(
      'button',
      {
        type: 'button',
        className: 'btn btn-sm',
        onClick: () => {
          rotX = -38;
          rotY = -28;
          applyTransform();
        },
      },
      s.pc3dTop,
    ),
    glassToggleBtn,
    airflowToggleBtn,
    el(
      'button',
      {
        id: makeId('btn-3d-reset'),
        type: 'button',
        className: 'btn btn-ghost btn-sm',
        onClick: resetViewer,
      },
      s.pc3dReset,
    ),
  );

  const ratingWord = airflowRating ? s.airflowRatings?.[airflowRating] || airflowRating : null;
  const ratingBadge = ratingWord
    ? el(
        'span',
        {
          className: `airflow-rating-badge airflow-rating-badge--${airflowRating}`,
          'aria-label': s.airflowRatingAria ? s.airflowRatingAria(ratingWord) : ratingWord,
        },
        ratingWord,
      )
    : null;

  const hasRealDims =
    caseObj?.specs &&
    isPositiveFinite(caseObj.specs.height_mm) &&
    isPositiveFinite(caseObj.specs.width_mm) &&
    isPositiveFinite(caseObj.specs.depth_mm);
  const dimVolumeText = hasRealDims
    ? s.caseDimVolume(
        caseObj.specs.height_mm,
        caseObj.specs.width_mm,
        caseObj.specs.depth_mm,
        airflowReport.volumeLiters,
      )
    : null;

  if (embedded) {
    const embeddedBar = el(
      'div',
      { className: 'pc3d-embedded-bar' },
      el('span', { id: makeId('pc3d-title'), className: 'sr-only' }, s.pc3dTitle),
      el(
        'span',
        { className: 'pc3d-dim-pill' },
        dimVolumeText || (caseObj ? supportedFf : s.pc3dRefFallback),
      ),
      ratingBadge,
    );

    const embeddedKbdHint = el(
      'p',
      { id: makeId('pc3d-kbd-hint'), className: 'pc3d-kbd-hint' },
      s.pc3dKbdHint,
    );

    return el(
      'section',
      { className: 'pc3d-panel pc3d-panel--embedded', 'aria-labelledby': makeId('pc3d-title') },
      embeddedBar,
      stage,
      airflowLegend,
      controls,
      embeddedKbdHint,
    );
  }

  const archTitle = s.pc3dArchetypeLabels?.[profile.archetype] || profile.archetype;

  const metaPills = el(
    'div',
    { className: 'pc3d-meta-pills' },
    el('span', { className: 'pc3d-case-pill' }, caseDisplayName),
    ratingBadge,
    dimVolumeText ? el('span', { className: 'status-tag mono' }, dimVolumeText) : null,
    el('span', { className: 'status-tag status-tag--accent mono', title: archTitle }, profile.archetype),
    el('span', { className: 'status-tag mono' }, supportedFf),
    el('span', { className: 'status-tag mono' }, s.pc3dClearanceGpu(maxGpuMm)),
    el('span', { className: 'status-tag mono' }, s.pc3dClearanceCooler(maxCoolerMm)),
  );

  const kbdHint = el(
    'p',
    { id: makeId('pc3d-kbd-hint'), className: 'pc3d-kbd-hint' },
    `${s.pc3dKbdHint} ${s.pc3dPsuZoneLabel}: ${profile.psuZoneText[loc]}. ${profile.cue[loc]}.`,
  );

  return el(
    'section',
    { className: 'pc3d-panel corner-frame', 'aria-labelledby': makeId('pc3d-title') },
    el(
      'div',
      { className: 'pc3d-head' },
      el(
        'div',
        { className: 'pc3d-head-main' },
        el(
          'div',
          { className: 'pc3d-title-row' },
          el('span', { className: 'tier-code' }, s.pc3dTierBadge),
          el('h3', { id: makeId('pc3d-title'), className: 'pc3d-title' }, s.pc3dTitle),
        ),
        metaPills,
      ),
      el('span', { className: 'pc3d-hint' }, s.pc3dHint),
    ),
    stage,
    airflowLegend,
    controls,
    kbdHint,
  );
}
