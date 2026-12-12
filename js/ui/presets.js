/**
 * Starter Presets 1-Klik di PC Builder (STARTER_PRESETS) dan
 * 9 Preset Rekomendasi Pertanyaan Cepat v3.2 (ONBOARDING_PRESETS:
 * 3 tujuan gaming / editing / work x 3 kelas budget / balanced / high).
 * Seluruh ID diverifikasi terhadap data/components.json dengan 0 error & 0 warning kompatibilitas.
 */

export const STARTER_PRESETS = [
  {
    id: 'esports-1080p',
    title: { id: 'Esports 1080p', en: 'Esports 1080p' },
    desc: {
      id: 'Ryzen 5 5600 + RX 6600 | AM4 DDR4 efisien',
      en: 'Ryzen 5 5600 + RX 6600 | Efficient AM4 DDR4',
    },
    build: {
      cpu: 'cpu-amd-ryzen-5-5600',
      motherboard: 'mb-msi-b550m-pro-vdh',
      ram: 'ram-kingston-fury-beast-16gb-ddr4-3200',
      gpu: 'gpu-asrock-rx-6600-challenger-d',
      storage: ['sto-wd-sn580-1tb'],
      psu: 'psu-msi-mag-a550bn',
      case: 'case-montech-air-100-argb',
      cooler: 'cool-id-cooling-se-214-xt',
    },
  },
  {
    id: 'gaming-1440p',
    title: { id: 'Gaming 1440p', en: 'Gaming 1440p' },
    desc: {
      id: 'Ryzen 5 7600 + RTX 4070 Super | AM5 DDR5',
      en: 'Ryzen 5 7600 + RTX 4070 Super | AM5 DDR5',
    },
    build: {
      cpu: 'cpu-amd-ryzen-5-7600',
      motherboard: 'mb-msi-pro-b650m-a-wifi',
      ram: 'ram-gskill-flare-x5-32gb-ddr5-6000',
      gpu: 'gpu-gigabyte-rtx-4070-super-windforce-oc',
      storage: ['sto-samsung-990-pro-1tb'],
      psu: 'psu-msi-mag-a750gl-pcie5',
      case: 'case-nzxt-h5-flow',
      cooler: 'cool-thermalright-peerless-assassin-120-se',
    },
  },
  {
    id: 'workstation',
    title: { id: 'Workstation & Editing', en: 'Workstation & Editing' },
    desc: {
      id: 'Core i7-14700K + RTX 4080 Super | 64GB + 2 NVMe',
      en: 'Core i7-14700K + RTX 4080 Super | 64GB + 2 NVMe',
    },
    build: {
      cpu: 'cpu-intel-core-i7-14700k',
      motherboard: 'mb-gigabyte-z790-aorus-elite-ax',
      ram: 'ram-gskill-trident-z5-neo-64gb-2x32-ddr5-6000',
      gpu: 'gpu-asus-tuf-rtx-4080-super-16gb',
      storage: ['sto-samsung-990-pro-1tb', 'sto-crucial-p3-plus-2tb'],
      psu: 'psu-corsair-rm850e',
      case: 'case-lian-li-lancool-216',
      cooler: 'cool-arctic-liquid-freezer-iii-240',
    },
  },
  {
    id: 'mini-itx',
    title: { id: 'Mini-ITX Ringkas', en: 'Compact Mini-ITX' },
    desc: {
      id: 'Ryzen 5 7600 + RTX 4060 | NR200P SFX',
      en: 'Ryzen 5 7600 + RTX 4060 | NR200P SFX',
    },
    build: {
      cpu: 'cpu-amd-ryzen-5-7600',
      motherboard: 'mb-asrock-a620i-lightning-wifi',
      ram: 'ram-kingston-fury-beast-32gb-ddr5-5600',
      gpu: 'gpu-msi-rtx-4060-ventus-2x-black',
      storage: ['sto-wd-sn580-1tb'],
      psu: 'psu-cooler-master-v750-sfx-gold',
      case: 'case-cooler-master-nr200p',
      cooler: 'cool-deepcool-ak400',
    },
  },
];

export const ONBOARDING_PURPOSES = Object.freeze(['gaming', 'editing', 'work']);
export const ONBOARDING_TIERS = Object.freeze(['budget', 'balanced', 'high']);

export const ONBOARDING_PRESETS = [
  // ==================== GAMING (3) ====================
  {
    id: 'gaming-budget',
    purpose: 'gaming',
    tier: 'budget',
    title: { id: 'Gaming Hemat 1080p', en: 'Budget 1080p Gaming' },
    desc: {
      id: 'Ryzen 5 5600 + RX 6600 8GB | 16GB DDR4',
      en: 'Ryzen 5 5600 + RX 6600 8GB | 16GB DDR4',
    },
    highlight: {
      id: 'Lancar esports & AAA 1080p dengan konsumsi daya efisien.',
      en: 'Smooth 1080p esports and AAA gaming with low power draw.',
    },
    build: {
      cpu: 'cpu-amd-ryzen-5-5600',
      motherboard: 'mb-msi-b550m-pro-vdh',
      ram: 'ram-kingston-fury-beast-16gb-ddr4-3200',
      gpu: 'gpu-asrock-rx-6600-challenger-d',
      storage: ['sto-wd-sn580-1tb'],
      psu: 'psu-msi-mag-a550bn',
      case: 'case-montech-air-100-argb',
      cooler: 'cool-id-cooling-se-214-xt',
    },
  },
  {
    id: 'gaming-balanced',
    purpose: 'gaming',
    tier: 'balanced',
    title: { id: 'Gaming 1440p Seimbang', en: 'Balanced 1440p Gaming' },
    desc: {
      id: 'Ryzen 5 7600 + RTX 4070 Super | 32GB DDR5',
      en: 'Ryzen 5 7600 + RTX 4070 Super | 32GB DDR5',
    },
    highlight: {
      id: 'Titik manis QHD 144Hz di platform AM5 modern.',
      en: 'Sweet-spot 144Hz QHD rig on a modern AM5 platform.',
    },
    build: {
      cpu: 'cpu-amd-ryzen-5-7600',
      motherboard: 'mb-msi-pro-b650m-a-wifi',
      ram: 'ram-gskill-flare-x5-32gb-ddr5-6000',
      gpu: 'gpu-gigabyte-rtx-4070-super-windforce-oc',
      storage: ['sto-samsung-990-pro-1tb'],
      psu: 'psu-msi-mag-a750gl-pcie5',
      case: 'case-nzxt-h5-flow',
      cooler: 'cool-thermalright-peerless-assassin-120-se',
    },
  },
  {
    id: 'gaming-high',
    purpose: 'gaming',
    tier: 'high',
    title: { id: 'Gaming 4K Flagship', en: 'High-End 4K Gaming' },
    desc: {
      id: 'Ryzen 7 9800X3D + RTX 5080 16GB | 32GB DDR5',
      en: 'Ryzen 7 9800X3D + RTX 5080 16GB | 32GB DDR5',
    },
    highlight: {
      id: 'Performa puncak 4K Ultra & FPS kompetitif tertinggi.',
      en: 'Top-tier 4K Ultra visuals and high-refresh competitive FPS.',
    },
    build: {
      cpu: 'cpu-amd-ryzen-7-9800x3d',
      motherboard: 'mb-msi-mag-b850-tomahawk-max-wifi',
      ram: 'ram-teamgroup-t-force-delta-32gb-2x16-ddr5-6000',
      gpu: 'gpu-asus-prime-rtx-5080-16gb',
      storage: ['sto-wd-black-sn850x-2tb'],
      psu: 'psu-seasonic-focus-gx-1000',
      case: 'case-lian-li-lancool-216',
      cooler: 'cool-arctic-liquid-freezer-iii-240',
    },
  },

  // ==================== EDITING (3) ====================
  {
    id: 'editing-budget',
    purpose: 'editing',
    tier: 'budget',
    title: { id: 'Kreator & Video Awal', en: 'Starter Creator Rig' },
    desc: {
      id: 'Core i5-13400F + RTX 3060 12GB | 32GB DDR4',
      en: 'Core i5-13400F + RTX 3060 12GB | 32GB DDR4',
    },
    highlight: {
      id: 'VRAM 12GB & RAM 32GB lega untuk timeline 1080p/4K ringan.',
      en: '12GB VRAM and 32GB RAM ready for 1080p and entry 4K timelines.',
    },
    build: {
      cpu: 'cpu-intel-core-i5-13400f',
      motherboard: 'mb-msi-pro-b760m-a-wifi-d4',
      ram: 'ram-gskill-ripjaws-v-32gb-2x16-ddr4-3200',
      gpu: 'gpu-zotac-rtx-3060-twin-edge-12gb',
      storage: ['sto-wd-black-sn770-1tb'],
      psu: 'psu-msi-mag-a650bn',
      case: 'case-deepcool-ch370',
      cooler: 'cool-deepcool-ak400',
    },
  },
  {
    id: 'editing-balanced',
    purpose: 'editing',
    tier: 'balanced',
    title: { id: 'Editing 4K & Render', en: 'Balanced 4K Editing' },
    desc: {
      id: 'Ryzen 9 7900 + RTX 4070 12GB | 32GB + 3TB NVMe',
      en: 'Ryzen 9 7900 + RTX 4070 12GB | 32GB + 3TB NVMe',
    },
    highlight: {
      id: '12-core efisien dengan 2 SSD NVMe terpisah untuk OS & proyek.',
      en: '12 efficient cores with dual NVMe drives for OS and active projects.',
    },
    build: {
      cpu: 'cpu-amd-ryzen-9-7900',
      motherboard: 'mb-gigabyte-b650-eagle-ax',
      ram: 'ram-adata-xpg-lancer-blade-32gb-2x16-ddr5-6000',
      gpu: 'gpu-asus-dual-rtx-4070-12gb',
      storage: ['sto-samsung-990-pro-1tb', 'sto-lexar-nm790-2tb'],
      psu: 'psu-msi-mag-a750gl-pcie5',
      case: 'case-corsair-4000d-airflow',
      cooler: 'cool-thermalright-phantom-spirit-120-se',
    },
  },
  {
    id: 'editing-high',
    purpose: 'editing',
    tier: 'high',
    title: { id: 'Studio Produksi Pro', en: 'Pro Production Studio' },
    desc: {
      id: 'Core i7-14700K + RTX 4000 Ada 20GB | 64GB + 3TB NVMe',
      en: 'Core i7-14700K + RTX 4000 Ada 20GB | 64GB + 3TB NVMe',
    },
    highlight: {
      id: '20-core, RAM 64GB, dan GPU workstation 20GB ECC untuk 3D & color grading berat.',
      en: '20 cores, 64GB RAM, and 20GB ECC workstation GPU for heavy 3D and color work.',
    },
    build: {
      cpu: 'cpu-intel-core-i7-14700k',
      motherboard: 'mb-gigabyte-z790-aorus-elite-ax',
      ram: 'ram-gskill-trident-z5-neo-64gb-2x32-ddr5-6000',
      gpu: 'gpu-leadtek-rtx-4000-ada-20gb',
      storage: ['sto-samsung-990-pro-1tb', 'sto-crucial-p3-plus-2tb'],
      psu: 'psu-corsair-rm850e',
      case: 'case-lian-li-lancool-216',
      cooler: 'cool-arctic-liquid-freezer-iii-240',
    },
  },

  // ==================== WORK (3) ====================
  {
    id: 'work-budget',
    purpose: 'work',
    tier: 'budget',
    title: { id: 'Kerja & Kantor Hemat', en: 'Budget Office & Study' },
    desc: {
      id: 'Ryzen 5 5600G iGPU | 16GB DDR4 + 1TB NVMe',
      en: 'Ryzen 5 5600G iGPU | 16GB DDR4 + 1TB NVMe',
    },
    highlight: {
      id: 'Grafis bawaan hemat listrik, senyap, dan responsif untuk kerja harian.',
      en: 'Built-in graphics keep power low and quiet for fast daily office work.',
    },
    build: {
      cpu: 'cpu-amd-ryzen-5-5600g',
      motherboard: 'mb-msi-b550m-pro-vdh',
      ram: 'ram-teamgroup-t-create-classic-16gb-2x8-ddr4-3200',
      gpu: null,
      storage: ['sto-lexar-nm620-1tb'],
      psu: 'psu-corsair-cv450',
      case: 'case-tecware-nexus-air-m2',
      cooler: 'cool-id-cooling-se-214-xt',
    },
  },
  {
    id: 'work-balanced',
    purpose: 'work',
    tier: 'balanced',
    title: { id: 'Multitasking & Coding', en: 'Balanced Productivity' },
    desc: {
      id: 'Ryzen 7 7700 iGPU | 32GB DDR5 + 1TB NVMe',
      en: 'Ryzen 7 7700 iGPU | 32GB DDR5 + 1TB NVMe',
    },
    highlight: {
      id: '8-core AM5 + RAM 32GB untuk puluhan tab, coding, dan dokumen besar.',
      en: '8-core AM5 and 32GB RAM for heavy browser tabs, coding, and spreadsheets.',
    },
    build: {
      cpu: 'cpu-amd-ryzen-7-7700',
      motherboard: 'mb-msi-pro-b650m-a-wifi',
      ram: 'ram-kingston-fury-beast-32gb-ddr5-5600',
      gpu: null,
      storage: ['sto-wd-sn580-1tb'],
      psu: 'psu-seasonic-g12-gc-650',
      case: 'case-asus-prime-ap201',
      cooler: 'cool-be-quiet-pure-rock-2',
    },
  },
  {
    id: 'work-high',
    purpose: 'work',
    tier: 'high',
    title: { id: 'Workstation Pro & CAD', en: 'Pro Multitask & CAD' },
    desc: {
      id: 'Core Ultra 7 265K + RTX 4060 | 64GB + 2TB NVMe',
      en: 'Core Ultra 7 265K + RTX 4060 | 64GB + 2TB NVMe',
    },
    highlight: {
      id: '20-core + RAM 64GB + GPU multi-monitor untuk data, kompilasi, dan CAD.',
      en: '20 cores, 64GB RAM, and dedicated GPU for multi-monitor, data, and CAD.',
    },
    build: {
      cpu: 'cpu-intel-core-ultra-7-265k',
      motherboard: 'mb-msi-pro-b860m-a-wifi',
      ram: 'ram-crucial-pro-64gb-2x32-ddr5-5600',
      gpu: 'gpu-msi-rtx-4060-ventus-2x-black',
      storage: ['sto-samsung-990-pro-1tb', 'sto-wd-sn580-1tb'],
      psu: 'psu-be-quiet-pure-power-12-m-750w',
      case: 'case-fractal-design-north',
      cooler: 'cool-deepcool-ak620',
    },
  },
];

/**
 * Mengembalikan 3 preset onboarding sesuai tujuan utama ('gaming' | 'editing' | 'work').
 * @param {string} purpose
 * @returns {Array<object>}
 */
export function getOnboardingPresetsByPurpose(purpose) {
  const safePurpose = ONBOARDING_PURPOSES.includes(purpose) ? purpose : 'gaming';
  return ONBOARDING_PRESETS.filter((item) => item.purpose === safePurpose);
}
