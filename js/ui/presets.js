/**
 * 4 Starter Presets 1-Klik dengan ID terverifikasi dari data/components.json.
 * Seluruh preset kompatibel 100% dan langsung memperbarui build sheet + telemetri.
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
