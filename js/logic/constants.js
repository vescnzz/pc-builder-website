/**
 * Konstanta dan metadata kategori untuk Website PC Builder Indonesia (v1).
 * Modul murni ES module tanpa ketergantungan DOM atau lingkungan browser.
 */

export const CATEGORIES = [
  "cpu",
  "motherboard",
  "ram",
  "gpu",
  "storage",
  "psu",
  "case",
  "cooler"
];

export const PERIPHERAL_CATEGORIES = ["monitor"];

export const SETUP_CATEGORIES = [...CATEGORIES, ...PERIPHERAL_CATEGORIES];

export const WIZARD_ORDER = [...CATEGORIES];

export const MAX_STORAGE_ITEMS = 3;

export const BASE_SYSTEM_WATTS = 100;
export const PSU_HEADROOM_MULTIPLIER = 1.4;
export const STANDARD_PSU_WATTAGES = [450, 550, 650, 750, 850, 1000, 1200];

export const CATEGORY_META = {
  cpu: {
    label: "Prosesor",
    shortLabel: "CPU",
    multiple: false,
    requiredForBoot: true,
    guideDescription:
      "Otak utama komputer yang menentukan performa kerja, gaming, dan jenis motherboard yang bisa dipakai."
  },
  motherboard: {
    label: "Motherboard",
    shortLabel: "Motherboard",
    multiple: false,
    requiredForBoot: true,
    guideDescription:
      "Papan induk tempat semua komponen terhubung. Pastikan soketnya cocok dengan CPU serta mendukung tipe dan jumlah keping RAM pilihanmu."
  },
  ram: {
    label: "Memori RAM",
    shortLabel: "RAM",
    multiple: false,
    requiredForBoot: true,
    guideDescription:
      "Memori sementara untuk menjalankan aplikasi dan game dengan lancar. Tipe DDR4 atau DDR5, jumlah keping, dan kapasitasnya harus sesuai dengan motherboard."
  },
  gpu: {
    label: "Kartu Grafis",
    shortLabel: "GPU",
    multiple: false,
    requiredForBoot: false,
    guideDescription:
      "Pengolah tampilan visual untuk gaming, desain, dan edit video. Wajib dipilih jika prosesormu tidak memiliki grafis bawaan."
  },
  storage: {
    label: "Penyimpanan",
    shortLabel: "Storage",
    multiple: true,
    requiredForBoot: true,
    guideDescription:
      "Tempat menyimpan sistem operasi, game, dan data. Kamu bisa memasang hingga 3 penyimpanan sesuai jumlah slot di motherboard."
  },
  psu: {
    label: "Power Supply",
    shortLabel: "PSU",
    multiple: false,
    requiredForBoot: true,
    guideDescription:
      "Pemasok listrik untuk seluruh komponen PC. Pilih kapasitas watt yang cukup dengan ruang cadangan agar sistem aman dan stabil."
  },
  case: {
    label: "Casing PC",
    shortLabel: "Casing",
    multiple: false,
    requiredForBoot: false,
    guideDescription:
      "Rumah pelindung seluruh komponen dan pengatur aliran udara. Pastikan muat untuk ukuran motherboard, panjang GPU, dan tinggi air cooler."
  },
  cooler: {
    label: "Pendingin CPU",
    shortLabel: "Cooler",
    multiple: false,
    requiredForBoot: false,
    guideDescription:
      "Menjaga suhu prosesor tetap dingin saat bekerja berat. Pastikan mendukung soket CPU dan tingginya muat di dalam casing."
  },
  monitor: {
    label: "Monitor",
    shortLabel: "Monitor",
    multiple: false,
    requiredForBoot: false,
    guideDescription:
      "Layar penampil utama untuk gaming refresh rate tinggi maupun kerja kreatif dan editing warna akurat."
  }
};

/**
 * Membuat objek build kosong baru sesuai kontrak v1.
 * @returns {{
 *   cpu: null,
 *   motherboard: null,
 *   ram: null,
 *   gpu: null,
 *   storage: string[],
 *   psu: null,
 *   case: null,
 *   cooler: null
 * }}
 */
export function createEmptyBuild() {
  return {
    cpu: null,
    motherboard: null,
    ram: null,
    gpu: null,
    storage: [],
    psu: null,
    case: null,
    cooler: null
  };
}
