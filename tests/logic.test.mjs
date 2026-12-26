import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  BASE_SYSTEM_WATTS,
  CATEGORIES,
  CATEGORY_META,
  MAX_STORAGE_ITEMS,
  PERIPHERAL_CATEGORIES,
  PSU_HEADROOM_MULTIPLIER,
  SETUP_CATEGORIES,
  STANDARD_PSU_WATTAGES,
  WIZARD_ORDER,
  createEmptyBuild
} from "../js/logic/constants.js";
import { estimatePower } from "../js/logic/power.js";
import {
  checkCompatibility,
  filterCompatibleOptions
} from "../js/logic/compatibility.js";
import {
  FPS_GAMES,
  FPS_QUALITIES,
  FPS_RESOLUTIONS,
  canCalculateFps,
  estimateFps,
  getGpuScore,
  getCpuScore
} from "../js/logic/fps.js";
import {
  AIRFLOW_RATINGS,
  calculateCaseVolumeLiters,
  estimateAirflow
} from "../js/logic/airflow.js";
import {
  VALUE_CATEGORIES,
  getPerformanceTier,
  getComponentPerformanceScore,
  computeRawValueIndex,
  evaluateCategoryValue,
  getComponentValueInfo
} from "../js/logic/value.js";
import { mergeCatalogDatabases } from "../js/data/catalogLoader.js";

/**
 * Fixture data mandiri (tidak bergantung pada data/parts-core.json)
 * mencakup seluruh skenario lulus dan gagal untuk 10 aturan kompatibilitas & estimasi daya.
 */
const FIXTURE_COMPONENTS = [
  // CPU
  {
    id: "cpu-am4-no-igpu",
    category: "cpu",
    brand: "AMD",
    name: "Ryzen 5 5600",
    price_idr: 1850000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      socket: "AM4",
      cores: 6,
      threads: 12,
      tdp_w: 65,
      has_igpu: false,
      memory_types: ["DDR4"]
    }
  },
  {
    id: "cpu-am4-igpu",
    category: "cpu",
    brand: "AMD",
    name: "Ryzen 5 5600G",
    price_idr: 1950000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      socket: "AM4",
      cores: 6,
      threads: 12,
      tdp_w: 65,
      has_igpu: true,
      memory_types: ["DDR4"]
    }
  },
  {
    id: "cpu-am5-high",
    category: "cpu",
    brand: "AMD",
    name: "Ryzen 7 7800X3D",
    price_idr: 6200000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      socket: "AM5",
      cores: 8,
      threads: 16,
      tdp_w: 120,
      has_igpu: true,
      memory_types: ["DDR5"]
    }
  },
  {
    id: "cpu-lga1700-extreme",
    category: "cpu",
    brand: "Intel",
    name: "Core i9-14900K",
    price_idr: 9200000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      socket: "LGA1700",
      cores: 24,
      threads: 32,
      tdp_w: 350,
      has_igpu: true,
      memory_types: ["DDR4", "DDR5"]
    }
  },

  // Motherboard
  {
    id: "mb-am4-matx-2slot-1m2",
    category: "motherboard",
    brand: "MSI",
    name: "A520M-A PRO",
    price_idr: 1050000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      socket: "AM4",
      chipset: "A520",
      form_factor: "mATX",
      memory_type: "DDR4",
      memory_slots: 2,
      max_memory_gb: 64,
      m2_slots: 1
    }
  },
  {
    id: "mb-am4-atx-4slot-2m2",
    category: "motherboard",
    brand: "ASUS",
    name: "TUF Gaming B550-PLUS",
    price_idr: 2350000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      socket: "AM4",
      chipset: "B550",
      form_factor: "ATX",
      memory_type: "DDR4",
      memory_slots: 4,
      max_memory_gb: 128,
      m2_slots: 2
    }
  },
  {
    id: "mb-am5-atx-ddr5",
    category: "motherboard",
    brand: "Gigabyte",
    name: "B650 Gaming X AX",
    price_idr: 3200000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      socket: "AM5",
      chipset: "B650",
      form_factor: "ATX",
      memory_type: "DDR5",
      memory_slots: 4,
      max_memory_gb: 192,
      m2_slots: 3
    }
  },

  // RAM
  {
    id: "ram-ddr4-16-2stick",
    category: "ram",
    brand: "Corsair",
    name: "Vengeance LPX 16GB (2x8GB) DDR4-3200",
    price_idr: 650000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "DDR4",
      capacity_gb: 16,
      modules: 2,
      speed_mhz: 3200
    }
  },
  {
    id: "ram-ddr4-32-4stick",
    category: "ram",
    brand: "G.Skill",
    name: "Ripjaws V 32GB (4x8GB) DDR4-3200",
    price_idr: 1350000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "DDR4",
      capacity_gb: 32,
      modules: 4,
      speed_mhz: 3200
    }
  },
  {
    id: "ram-ddr4-128-2stick",
    category: "ram",
    brand: "Kingston",
    name: "FURY Beast 128GB (2x64GB) DDR4-3200",
    price_idr: 4800000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "DDR4",
      capacity_gb: 128,
      modules: 2,
      speed_mhz: 3200
    }
  },
  {
    id: "ram-ddr4-128-4stick",
    category: "ram",
    brand: "TeamGroup",
    name: "T-Force 128GB (4x32GB) DDR4-3600",
    price_idr: 4950000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "DDR4",
      capacity_gb: 128,
      modules: 4,
      speed_mhz: 3600
    }
  },
  {
    id: "ram-ddr5-32-2stick",
    category: "ram",
    brand: "Kingston",
    name: "FURY Beast 32GB (2x16GB) DDR5-6000",
    price_idr: 1850000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "DDR5",
      capacity_gb: 32,
      modules: 2,
      speed_mhz: 6000
    }
  },

  // GPU
  {
    id: "gpu-compact-115w",
    category: "gpu",
    brand: "ASUS",
    name: "Dual GeForce RTX 4060 8GB",
    price_idr: 4850000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      chipset: "RTX 4060",
      vram_gb: 8,
      tgp_w: 115,
      length_mm: 227
    }
  },
  {
    id: "gpu-long-320w",
    category: "gpu",
    brand: "MSI",
    name: "Gaming X Trio RTX 4080 Super",
    price_idr: 17500000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      chipset: "RTX 4080 Super",
      vram_gb: 16,
      tgp_w: 320,
      length_mm: 337
    }
  },
  {
    id: "gpu-extreme-550w",
    category: "gpu",
    brand: "NVIDIA",
    name: "Workstation Ultra 550W",
    price_idr: 32000000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      chipset: "Ultra",
      vram_gb: 24,
      tgp_w: 550,
      length_mm: 310
    }
  },

  // Storage
  {
    id: "sto-m2-1tb-a",
    category: "storage",
    brand: "WD",
    name: "Blue SN580 1TB NVMe",
    price_idr: 1050000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "NVMe",
      interface: "M.2",
      capacity_gb: 1000
    }
  },
  {
    id: "sto-m2-1tb-b",
    category: "storage",
    brand: "Samsung",
    name: "980 Pro 1TB NVMe",
    price_idr: 1550000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "NVMe",
      interface: "M.2",
      capacity_gb: 1000
    }
  },
  {
    id: "sto-sata-ssd-1tb",
    category: "storage",
    brand: "Crucial",
    name: "MX500 1TB SATA SSD",
    price_idr: 1150000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "SATA SSD",
      interface: "SATA",
      capacity_gb: 1000
    }
  },
  {
    id: "sto-hdd-2tb",
    category: "storage",
    brand: "Seagate",
    name: "Barracuda 2TB HDD",
    price_idr: 950000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "HDD",
      interface: "SATA",
      capacity_gb: 2000
    }
  },

  // PSU
  {
    id: "psu-450w",
    category: "psu",
    brand: "FSP",
    name: "HV Pro 450W",
    price_idr: 650000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      wattage: 450,
      efficiency: "80+ Bronze",
      form_factor: "ATX"
    }
  },
  {
    id: "psu-550w",
    category: "psu",
    brand: "MSI",
    name: "MAG A550BN 550W",
    price_idr: 780000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      wattage: 550,
      efficiency: "80+ Bronze",
      form_factor: "ATX"
    }
  },
  {
    id: "psu-750w",
    category: "psu",
    brand: "Seasonic",
    name: "Focus GX-750 750W",
    price_idr: 1850000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      wattage: 750,
      efficiency: "80+ Gold",
      form_factor: "ATX"
    }
  },
  {
    id: "psu-850w",
    category: "psu",
    brand: "Corsair",
    name: "RM850e 850W",
    price_idr: 2150000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      wattage: 850,
      efficiency: "80+ Gold",
      form_factor: "ATX"
    }
  },

  // Case
  {
    id: "case-compact-matx",
    category: "case",
    brand: "Tecware",
    name: "Forge M2 mATX",
    price_idr: 650000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      form_factors_supported: ["mATX", "ITX"],
      max_gpu_length_mm: 300,
      max_cooler_height_mm: 158
    }
  },
  {
    id: "case-full-atx",
    category: "case",
    brand: "Lian Li",
    name: "Lancool 216 ATX",
    price_idr: 1650000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      form_factors_supported: ["ATX", "mATX", "ITX"],
      max_gpu_length_mm: 392,
      max_cooler_height_mm: 180
    }
  },

  // Cooler
  {
    id: "cool-air-low-am4-only",
    category: "cooler",
    brand: "ID-Cooling",
    name: "SE-214-XT Compact",
    price_idr: 260000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "air",
      sockets_supported: ["AM4"],
      height_mm: 150
    }
  },
  {
    id: "cool-air-tall-universal",
    category: "cooler",
    brand: "DeepCool",
    name: "AK620 Tower",
    price_idr: 950000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "air",
      sockets_supported: ["AM4", "AM5", "LGA1700"],
      height_mm: 165
    }
  },
  {
    id: "cool-aio-universal",
    category: "cooler",
    brand: "Arctic",
    name: "Liquid Freezer II 240",
    price_idr: 1450000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "aio",
      sockets_supported: ["AM4", "AM5", "LGA1700"],
      height_mm: null
    }
  }
];

const FIXTURE_DB = {
  schema_version: 1,
  currency: "IDR",
  note: "Data fixture pengujian unit",
  components: FIXTURE_COMPONENTS
};

describe("constants.js", () => {
  it("mengekspor daftar kategori, urutan wizard, dan konstanta daya sesuai kontrak", () => {
    assert.deepEqual(CATEGORIES, [
      "cpu",
      "motherboard",
      "ram",
      "gpu",
      "storage",
      "psu",
      "case",
      "cooler"
    ]);
    assert.deepEqual(WIZARD_ORDER, CATEGORIES);
    assert.equal(MAX_STORAGE_ITEMS, 3);
    assert.equal(BASE_SYSTEM_WATTS, 100);
    assert.equal(PSU_HEADROOM_MULTIPLIER, 1.4);
    assert.deepEqual(
      STANDARD_PSU_WATTAGES,
      [450, 550, 650, 750, 850, 1000, 1200]
    );
  });

  it("menyediakan CATEGORY_META lengkap berbahasa Indonesia untuk seluruh 8 kategori", () => {
    for (const cat of CATEGORIES) {
      const meta = CATEGORY_META[cat];
      assert.ok(meta, `Metadata untuk kategori ${cat} wajib tersedia`);
      assert.equal(typeof meta.label, "string");
      assert.ok(meta.label.length > 0);
      assert.equal(typeof meta.shortLabel, "string");
      assert.ok(meta.shortLabel.length > 0);
      assert.equal(typeof meta.multiple, "boolean");
      assert.equal(typeof meta.requiredForBoot, "boolean");
      assert.equal(typeof meta.guideDescription, "string");
      assert.ok(meta.guideDescription.length > 10);
    }
    assert.equal(CATEGORY_META.storage.multiple, true);
    assert.equal(CATEGORY_META.cpu.multiple, false);
  });

  it("createEmptyBuild menghasilkan objek build kosong segar setiap pemanggilan", () => {
    const a = createEmptyBuild();
    const b = createEmptyBuild();
    assert.deepEqual(a, {
      cpu: null,
      motherboard: null,
      ram: null,
      gpu: null,
      storage: [],
      psu: null,
      case: null,
      cooler: null
    });
    assert.notEqual(a, b);
    assert.notEqual(a.storage, b.storage);
    a.storage.push("sto-m2-1tb-a");
    assert.deepEqual(b.storage, []);
  });
});

describe("estimatePower()", () => {
  it("mengembalikan 0 untuk build kosong", () => {
    const res = estimatePower(createEmptyBuild(), FIXTURE_DB);
    assert.deepEqual(res, {
      estimated_w: 0,
      recommended_psu_w: 0,
      breakdown: {
        cpu_w: 0,
        gpu_w: 0,
        base_system_w: 0
      }
    });
  });

  it("menghitung base_system_w (100W) ketika hanya komponen non-CPU/GPU yang dipilih", () => {
    const build = { ...createEmptyBuild(), motherboard: "mb-am4-matx-2slot-1m2" };
    const res = estimatePower(build, FIXTURE_DB);
    assert.deepEqual(res, {
      estimated_w: 100,
      recommended_psu_w: 450,
      breakdown: {
        cpu_w: 0,
        gpu_w: 0,
        base_system_w: 100
      }
    });
  });

  it("menghitung konsumsi daya & rekomendasi PSU standar dengan benar untuk berbagai kombinasi", () => {
    // 65 + 115 + 100 = 280W -> * 1.4 = 392W -> 450W
    const lowBuild = {
      ...createEmptyBuild(),
      cpu: "cpu-am4-no-igpu",
      gpu: "gpu-compact-115w"
    };
    assert.deepEqual(estimatePower(lowBuild, FIXTURE_DB), {
      estimated_w: 280,
      recommended_psu_w: 450,
      breakdown: { cpu_w: 65, gpu_w: 115, base_system_w: 100 }
    });

    // 120 + 320 + 100 = 540W -> * 1.4 = 756W -> 850W
    const highBuild = {
      ...createEmptyBuild(),
      cpu: "cpu-am5-high",
      gpu: "gpu-long-320w"
    };
    assert.deepEqual(estimatePower(highBuild, FIXTURE_DB), {
      estimated_w: 540,
      recommended_psu_w: 850,
      breakdown: { cpu_w: 120, gpu_w: 320, base_system_w: 100 }
    });
  });

  it("membulatkan ke atas kelipatan 100W jika kebutuhan melebihi 1200W", () => {
    // 350 + 550 + 100 = 1000W -> * 1.4 = 1400W -> 1400W
    const exactHundredBuild = {
      ...createEmptyBuild(),
      cpu: "cpu-lga1700-extreme",
      gpu: "gpu-extreme-550w"
    };
    assert.deepEqual(estimatePower(exactHundredBuild, FIXTURE_DB), {
      estimated_w: 1000,
      recommended_psu_w: 1400,
      breakdown: { cpu_w: 350, gpu_w: 550, base_system_w: 100 }
    });

    // 350 + 555 + 100 = 1005W -> * 1.4 = 1407W -> 1500W
    const customComponents = [
      ...FIXTURE_COMPONENTS,
      {
        id: "gpu-555w",
        category: "gpu",
        brand: "Test",
        name: "GPU 555W",
        price_idr: 1000000,
        buy_url: null,
        image: null,
        data_status: "sample",
        specs: { chipset: "X", vram_gb: 24, tgp_w: 555, length_mm: 300 }
      }
    ];
    const ceilBuild = {
      ...createEmptyBuild(),
      cpu: "cpu-lga1700-extreme",
      gpu: "gpu-555w"
    };
    const res = estimatePower(ceilBuild, customComponents);
    assert.equal(res.estimated_w, 1005);
    assert.equal(res.recommended_psu_w, 1500);
  });

  it("menerima db berbentuk array Component[] langsung dan mengabaikan ID tidak dikenal", () => {
    const build = {
      ...createEmptyBuild(),
      cpu: "cpu-am4-igpu"
    };
    // 65 + 0 + 100 = 165W -> * 1.4 = 231W -> 450W
    const res = estimatePower(build, FIXTURE_COMPONENTS);
    assert.equal(res.estimated_w, 165);
    assert.equal(res.recommended_psu_w, 450);

    const unknownOnly = { ...createEmptyBuild(), cpu: "cpu-tidak-ada" };
    assert.equal(estimatePower(unknownOnly, FIXTURE_COMPONENTS).estimated_w, 0);
  });
});

describe("checkCompatibility() - build kosong, parsial, dan valid penuh", () => {
  it("mengembalikan issues kosong untuk build kosong", () => {
    const { issues } = checkCompatibility(createEmptyBuild(), FIXTURE_DB);
    assert.deepEqual(issues, []);
  });

  it("tidak menimbulkan error saat hanya sebagian komponen dipilih", () => {
    const partialBuilds = [
      { ...createEmptyBuild(), cpu: "cpu-am4-igpu" },
      { ...createEmptyBuild(), motherboard: "mb-am4-matx-2slot-1m2" },
      { ...createEmptyBuild(), ram: "ram-ddr4-128-4stick" },
      { ...createEmptyBuild(), gpu: "gpu-long-320w" },
      { ...createEmptyBuild(), storage: ["sto-m2-1tb-a", "sto-m2-1tb-b"] },
      { ...createEmptyBuild(), psu: "psu-450w" },
      { ...createEmptyBuild(), case: "case-compact-matx" },
      { ...createEmptyBuild(), cooler: "cool-air-tall-universal" }
    ];

    for (const build of partialBuilds) {
      const { issues } = checkCompatibility(build, FIXTURE_DB);
      assert.equal(
        issues.filter((i) => i.severity === "error").length,
        0
      );
    }
  });

  it("lulus tanpa issue pada build lengkap yang sepenuhnya kompatibel", () => {
    const validBuild = {
      cpu: "cpu-am4-no-igpu",
      motherboard: "mb-am4-matx-2slot-1m2",
      ram: "ram-ddr4-16-2stick",
      gpu: "gpu-compact-115w",
      storage: ["sto-m2-1tb-a", "sto-sata-ssd-1tb", "sto-hdd-2tb"],
      psu: "psu-450w",
      case: "case-compact-matx",
      cooler: "cool-air-low-am4-only"
    };
    const { issues } = checkCompatibility(validBuild, FIXTURE_DB);
    assert.deepEqual(issues, []);
  });

  it("menerima db berupa array Component[] langsung", () => {
    const build = {
      ...createEmptyBuild(),
      cpu: "cpu-am5-high",
      motherboard: "mb-am4-matx-2slot-1m2"
    };
    const { issues } = checkCompatibility(build, FIXTURE_COMPONENTS);
    assert.ok(issues.some((i) => i.id === "cpu-motherboard-socket"));
  });
});

describe("checkCompatibility() - seluruh 10 aturan kompatibilitas (lulus & gagal)", () => {
  it("Aturan 1: cpu-motherboard-socket (lulus vs gagal)", () => {
    const pass = checkCompatibility(
      {
        ...createEmptyBuild(),
        cpu: "cpu-am4-igpu",
        motherboard: "mb-am4-matx-2slot-1m2"
      },
      FIXTURE_DB
    );
    assert.equal(pass.issues.length, 0);

    const fail = checkCompatibility(
      {
        ...createEmptyBuild(),
        cpu: "cpu-am5-high",
        motherboard: "mb-am4-matx-2slot-1m2"
      },
      FIXTURE_DB
    );
    const issue = fail.issues.find((i) => i.id === "cpu-motherboard-socket");
    assert.ok(issue);
    assert.equal(issue.severity, "error");
    assert.deepEqual(issue.parts, ["cpu-am5-high", "mb-am4-matx-2slot-1m2"]);
    assert.match(issue.message, /AM5/);
    assert.match(issue.message, /AM4/);
  });

  it("Aturan 2: ram-motherboard-type (lulus vs gagal)", () => {
    const pass = checkCompatibility(
      {
        ...createEmptyBuild(),
        motherboard: "mb-am5-atx-ddr5",
        ram: "ram-ddr5-32-2stick"
      },
      FIXTURE_DB
    );
    assert.equal(pass.issues.length, 0);

    const fail = checkCompatibility(
      {
        ...createEmptyBuild(),
        motherboard: "mb-am4-matx-2slot-1m2",
        ram: "ram-ddr5-32-2stick"
      },
      FIXTURE_DB
    );
    const issue = fail.issues.find((i) => i.id === "ram-motherboard-type");
    assert.ok(issue);
    assert.equal(issue.severity, "error");
    assert.deepEqual(issue.parts, [
      "ram-ddr5-32-2stick",
      "mb-am4-matx-2slot-1m2"
    ]);
    assert.match(issue.message, /DDR5/);
    assert.match(issue.message, /DDR4/);
  });

  it("Aturan 3: ram-motherboard-slots & ram-motherboard-capacity (lulus, gagal tunggal, gagal ganda)", () => {
    // Lulus
    const pass = checkCompatibility(
      {
        ...createEmptyBuild(),
        motherboard: "mb-am4-atx-4slot-2m2",
        ram: "ram-ddr4-128-4stick"
      },
      FIXTURE_DB
    );
    assert.equal(pass.issues.length, 0);

    // Gagal slots saja (4 keping pada 2 slot, 32GB <= 64GB)
    const failSlots = checkCompatibility(
      {
        ...createEmptyBuild(),
        motherboard: "mb-am4-matx-2slot-1m2",
        ram: "ram-ddr4-32-4stick"
      },
      FIXTURE_DB
    );
    assert.equal(failSlots.issues.length, 1);
    assert.equal(failSlots.issues[0].id, "ram-motherboard-slots");
    assert.equal(failSlots.issues[0].severity, "error");
    assert.deepEqual(failSlots.issues[0].parts, [
      "ram-ddr4-32-4stick",
      "mb-am4-matx-2slot-1m2"
    ]);

    // Gagal kapasitas saja (2 keping <= 2 slot, 128GB > 64GB)
    const failCap = checkCompatibility(
      {
        ...createEmptyBuild(),
        motherboard: "mb-am4-matx-2slot-1m2",
        ram: "ram-ddr4-128-2stick"
      },
      FIXTURE_DB
    );
    assert.equal(failCap.issues.length, 1);
    assert.equal(failCap.issues[0].id, "ram-motherboard-capacity");
    assert.equal(failCap.issues[0].severity, "error");
    assert.deepEqual(failCap.issues[0].parts, [
      "ram-ddr4-128-2stick",
      "mb-am4-matx-2slot-1m2"
    ]);

    // Gagal keduanya bersamaan (4 keping > 2 slot DAN 128GB > 64GB)
    const failBoth = checkCompatibility(
      {
        ...createEmptyBuild(),
        motherboard: "mb-am4-matx-2slot-1m2",
        ram: "ram-ddr4-128-4stick"
      },
      FIXTURE_DB
    );
    const ids = failBoth.issues.map((i) => i.id).sort();
    assert.deepEqual(ids, [
      "ram-motherboard-capacity",
      "ram-motherboard-slots"
    ]);
  });

  it("Aturan 4: motherboard-case-form-factor (lulus vs gagal)", () => {
    const pass = checkCompatibility(
      {
        ...createEmptyBuild(),
        motherboard: "mb-am4-matx-2slot-1m2",
        case: "case-compact-matx"
      },
      FIXTURE_DB
    );
    assert.equal(pass.issues.length, 0);

    const fail = checkCompatibility(
      {
        ...createEmptyBuild(),
        motherboard: "mb-am4-atx-4slot-2m2",
        case: "case-compact-matx"
      },
      FIXTURE_DB
    );
    const issue = fail.issues.find(
      (i) => i.id === "motherboard-case-form-factor"
    );
    assert.ok(issue);
    assert.equal(issue.severity, "error");
    assert.deepEqual(issue.parts, [
      "mb-am4-atx-4slot-2m2",
      "case-compact-matx"
    ]);
    assert.match(issue.message, /ATX/);
  });

  it("Aturan 5: gpu-case-length (lulus vs gagal)", () => {
    const pass = checkCompatibility(
      {
        ...createEmptyBuild(),
        gpu: "gpu-compact-115w",
        case: "case-compact-matx"
      },
      FIXTURE_DB
    );
    assert.equal(pass.issues.length, 0);

    const fail = checkCompatibility(
      {
        ...createEmptyBuild(),
        gpu: "gpu-long-320w",
        case: "case-compact-matx"
      },
      FIXTURE_DB
    );
    const issue = fail.issues.find((i) => i.id === "gpu-case-length");
    assert.ok(issue);
    assert.equal(issue.severity, "error");
    assert.deepEqual(issue.parts, ["gpu-long-320w", "case-compact-matx"]);
    assert.match(issue.message, /337/);
    assert.match(issue.message, /300/);
  });

  it("Aturan 6: cooler-cpu-socket (lulus vs gagal)", () => {
    const pass = checkCompatibility(
      {
        ...createEmptyBuild(),
        cpu: "cpu-am4-igpu",
        cooler: "cool-air-low-am4-only"
      },
      FIXTURE_DB
    );
    assert.equal(pass.issues.length, 0);

    const fail = checkCompatibility(
      {
        ...createEmptyBuild(),
        cpu: "cpu-am5-high",
        cooler: "cool-air-low-am4-only"
      },
      FIXTURE_DB
    );
    const issue = fail.issues.find((i) => i.id === "cooler-cpu-socket");
    assert.ok(issue);
    assert.equal(issue.severity, "error");
    assert.deepEqual(issue.parts, ["cool-air-low-am4-only", "cpu-am5-high"]);
    assert.match(issue.message, /AM5/);
  });

  it("Aturan 7: cooler-case-height (air cooler lulus, air cooler gagal, AIO tidak terblokir)", () => {
    const passAir = checkCompatibility(
      {
        ...createEmptyBuild(),
        cooler: "cool-air-low-am4-only",
        case: "case-compact-matx"
      },
      FIXTURE_DB
    );
    assert.equal(passAir.issues.length, 0);

    const failAir = checkCompatibility(
      {
        ...createEmptyBuild(),
        cooler: "cool-air-tall-universal",
        case: "case-compact-matx"
      },
      FIXTURE_DB
    );
    const issue = failAir.issues.find((i) => i.id === "cooler-case-height");
    assert.ok(issue);
    assert.equal(issue.severity, "error");
    assert.deepEqual(issue.parts, [
      "cool-air-tall-universal",
      "case-compact-matx"
    ]);
    assert.match(issue.message, /165/);
    assert.match(issue.message, /158/);

    const passAio = checkCompatibility(
      {
        ...createEmptyBuild(),
        cooler: "cool-aio-universal",
        case: "case-compact-matx"
      },
      FIXTURE_DB
    );
    assert.equal(passAio.issues.length, 0);
  });

  it("Aturan 8: storage-motherboard-m2 (lulus, gagal 2 M.2 berbeda, gagal 2 M.2 identik)", () => {
    const pass = checkCompatibility(
      {
        ...createEmptyBuild(),
        motherboard: "mb-am4-matx-2slot-1m2",
        storage: ["sto-m2-1tb-a", "sto-sata-ssd-1tb", "sto-hdd-2tb"]
      },
      FIXTURE_DB
    );
    assert.equal(pass.issues.length, 0);

    const failDistinct = checkCompatibility(
      {
        ...createEmptyBuild(),
        motherboard: "mb-am4-matx-2slot-1m2",
        storage: ["sto-m2-1tb-a", "sto-m2-1tb-b"]
      },
      FIXTURE_DB
    );
    const issue1 = failDistinct.issues.find(
      (i) => i.id === "storage-motherboard-m2"
    );
    assert.ok(issue1);
    assert.equal(issue1.severity, "error");
    assert.deepEqual(issue1.parts, [
      "mb-am4-matx-2slot-1m2",
      "sto-m2-1tb-a",
      "sto-m2-1tb-b"
    ]);

    const failDuplicate = checkCompatibility(
      {
        ...createEmptyBuild(),
        motherboard: "mb-am4-matx-2slot-1m2",
        storage: ["sto-m2-1tb-a", "sto-m2-1tb-a"]
      },
      FIXTURE_DB
    );
    const issue2 = failDuplicate.issues.find(
      (i) => i.id === "storage-motherboard-m2"
    );
    assert.ok(issue2);
    assert.equal(issue2.severity, "error");
    assert.deepEqual(issue2.parts, [
      "mb-am4-matx-2slot-1m2",
      "sto-m2-1tb-a",
      "sto-m2-1tb-a"
    ]);
  });

  it("Aturan 9: psu-wattage-insufficient (error), psu-wattage-low-headroom (warning), dan lulus", () => {
    // cpu-am5-high (120W) + gpu-long-320w (320W) + base (100W) = 540W; recommended = 850W
    const failInsufficient = checkCompatibility(
      {
        ...createEmptyBuild(),
        cpu: "cpu-am5-high",
        gpu: "gpu-long-320w",
        psu: "psu-450w"
      },
      FIXTURE_DB
    );
    const errIssue = failInsufficient.issues.find(
      (i) => i.id === "psu-wattage-insufficient"
    );
    assert.ok(errIssue);
    assert.equal(errIssue.severity, "error");
    assert.deepEqual(errIssue.parts, [
      "psu-450w",
      "cpu-am5-high",
      "gpu-long-320w"
    ]);

    const warnLowHeadroom = checkCompatibility(
      {
        ...createEmptyBuild(),
        cpu: "cpu-am5-high",
        gpu: "gpu-long-320w",
        psu: "psu-750w"
      },
      FIXTURE_DB
    );
    const warnIssue = warnLowHeadroom.issues.find(
      (i) => i.id === "psu-wattage-low-headroom"
    );
    assert.ok(warnIssue);
    assert.equal(warnIssue.severity, "warning");
    assert.deepEqual(warnIssue.parts, [
      "psu-750w",
      "cpu-am5-high",
      "gpu-long-320w"
    ]);

    const pass = checkCompatibility(
      {
        ...createEmptyBuild(),
        cpu: "cpu-am5-high",
        gpu: "gpu-long-320w",
        psu: "psu-850w"
      },
      FIXTURE_DB
    );
    assert.equal(pass.issues.length, 0);
  });

  it("Aturan 10: cpu-no-igpu-no-gpu (warning saat GPU kosong, hilang saat GPU dipilih atau CPU punya iGPU)", () => {
    const warn = checkCompatibility(
      { ...createEmptyBuild(), cpu: "cpu-am4-no-igpu" },
      FIXTURE_DB
    );
    const issue = warn.issues.find((i) => i.id === "cpu-no-igpu-no-gpu");
    assert.ok(issue);
    assert.equal(issue.severity, "warning");
    assert.deepEqual(issue.parts, ["cpu-am4-no-igpu"]);

    const withGpu = checkCompatibility(
      {
        ...createEmptyBuild(),
        cpu: "cpu-am4-no-igpu",
        gpu: "gpu-compact-115w"
      },
      FIXTURE_DB
    );
    assert.equal(withGpu.issues.length, 0);

    const withIgpu = checkCompatibility(
      { ...createEmptyBuild(), cpu: "cpu-am4-igpu" },
      FIXTURE_DB
    );
    assert.equal(withIgpu.issues.length, 0);
  });
});

describe("filterCompatibleOptions()", () => {
  it("memfilter motherboard berdasarkan soket CPU terpilih tanpa memutasi build", () => {
    const build = { ...createEmptyBuild(), cpu: "cpu-am4-igpu" };
    const snapshot = JSON.stringify(build);

    const options = filterCompatibleOptions("motherboard", build, FIXTURE_DB);
    assert.equal(JSON.stringify(build), snapshot);

    const byId = new Map(options.map((o) => [o.component.id, o]));
    assert.equal(byId.get("mb-am4-matx-2slot-1m2").compatible, true);
    assert.deepEqual(byId.get("mb-am4-matx-2slot-1m2").reasons, []);

    assert.equal(byId.get("mb-am4-atx-4slot-2m2").compatible, true);
    assert.equal(byId.get("mb-am5-atx-ddr5").compatible, false);
    assert.equal(byId.get("mb-am5-atx-ddr5").reasons.length, 1);
  });

  it("warning TIDAK memblokir pemilihan (PSU low headroom & CPU tanpa iGPU)", () => {
    // 540W estimasi, 850W rekomendasi -> 450W error (blocked), 550W/750W warning (compatible: true), 850W bersih
    const psuBuild = {
      ...createEmptyBuild(),
      cpu: "cpu-am5-high",
      gpu: "gpu-long-320w"
    };
    const psuOptions = filterCompatibleOptions("psu", psuBuild, FIXTURE_DB);
    const psuById = new Map(psuOptions.map((o) => [o.component.id, o]));

    assert.equal(psuById.get("psu-450w").compatible, false);
    assert.equal(psuById.get("psu-450w").reasons.length, 1);

    assert.equal(psuById.get("psu-750w").compatible, true);
    assert.deepEqual(psuById.get("psu-750w").reasons, []);
    assert.equal(psuById.get("psu-750w").warnings.length, 1);

    assert.equal(psuById.get("psu-850w").compatible, true);
    assert.deepEqual(psuById.get("psu-850w").reasons, []);
    assert.deepEqual(psuById.get("psu-850w").warnings, []);

    // CPU tanpa iGPU saat GPU belum dipilih -> tetap compatible: true dengan warning
    const cpuOptions = filterCompatibleOptions(
      "cpu",
      createEmptyBuild(),
      FIXTURE_DB
    );
    const cpuById = new Map(cpuOptions.map((o) => [o.component.id, o]));
    assert.equal(cpuById.get("cpu-am4-no-igpu").compatible, true);
    assert.deepEqual(cpuById.get("cpu-am4-no-igpu").reasons, []);
    assert.equal(cpuById.get("cpu-am4-no-igpu").warnings.length, 1);

    assert.equal(cpuById.get("cpu-am4-igpu").compatible, true);
    assert.deepEqual(cpuById.get("cpu-am4-igpu").warnings, []);
  });

  it("menangani batas slot M.2, batas maksimal 3 storage, dan opsi replaceIndex", () => {
    // Motherboard 1 slot M.2 dengan 1 M.2 sudah terpasang -> M.2 lain diblokir, SATA tetap kompatibel
    const oneM2Build = {
      ...createEmptyBuild(),
      motherboard: "mb-am4-matx-2slot-1m2",
      storage: ["sto-m2-1tb-a"]
    };
    const addOptions = filterCompatibleOptions(
      "storage",
      oneM2Build,
      FIXTURE_DB
    );
    const addById = new Map(addOptions.map((o) => [o.component.id, o]));
    assert.equal(addById.get("sto-m2-1tb-a").compatible, false);
    assert.equal(addById.get("sto-m2-1tb-b").compatible, false);
    assert.equal(addById.get("sto-sata-ssd-1tb").compatible, true);
    assert.equal(addById.get("sto-hdd-2tb").compatible, true);

    // Saat sudah ada 3 storage -> semua opsi storage diblokir saat mode tambah
    const fullStorageBuild = {
      ...createEmptyBuild(),
      motherboard: "mb-am4-matx-2slot-1m2",
      storage: ["sto-m2-1tb-a", "sto-sata-ssd-1tb", "sto-hdd-2tb"]
    };
    const blockedOptions = filterCompatibleOptions(
      "storage",
      fullStorageBuild,
      FIXTURE_DB
    );
    assert.ok(blockedOptions.length > 0);
    for (const opt of blockedOptions) {
      assert.equal(opt.compatible, false);
      assert.equal(opt.reasons.length, 1);
      assert.match(opt.reasons[0], /3/);
    }

    // Dengan replaceIndex: 0 (mengganti M.2 pada indeks 0), M.2 baru menjadi kompatibel kembali
    const replaceM2Options = filterCompatibleOptions(
      "storage",
      fullStorageBuild,
      FIXTURE_DB,
      { replaceIndex: 0 }
    );
    const replaceM2ById = new Map(
      replaceM2Options.map((o) => [o.component.id, o])
    );
    assert.equal(replaceM2ById.get("sto-m2-1tb-b").compatible, true);
    assert.equal(replaceM2ById.get("sto-sata-ssd-1tb").compatible, true);

    // Dengan replaceIndex: 1 (mengganti SATA pada indeks 1 sementara indeks 0 masih M.2), M.2 baru diblokir
    const replaceSataOptions = filterCompatibleOptions(
      "storage",
      fullStorageBuild,
      FIXTURE_DB,
      { replaceIndex: 1 }
    );
    const replaceSataById = new Map(
      replaceSataOptions.map((o) => [o.component.id, o])
    );
    assert.equal(replaceSataById.get("sto-m2-1tb-b").compatible, false);
    assert.equal(replaceSataById.get("sto-sata-ssd-1tb").compatible, true);
  });

  it("error pada kategori lain yang sudah ada di build tidak memblokir kandidat kategori berbeda", () => {
    // Build punya error RAM DDR5 vs Motherboard DDR4, tapi memilih case tetap dievaluasi khusus terhadap case
    const buildWithUnrelatedError = {
      ...createEmptyBuild(),
      motherboard: "mb-am4-matx-2slot-1m2",
      ram: "ram-ddr5-32-2stick"
    };
    const caseOptions = filterCompatibleOptions(
      "case",
      buildWithUnrelatedError,
      FIXTURE_DB
    );
    const caseById = new Map(caseOptions.map((o) => [o.component.id, o]));
    assert.equal(caseById.get("case-compact-matx").compatible, true);
    assert.equal(caseById.get("case-full-atx").compatible, true);
  });
});

/**
 * Fixture khusus tambahan untuk menguji seluruh skenario kalkulator FPS
 * (entry iGPU, mid-range, flagship RTX 5090 + 9800X3D, bottleneck CPU/GPU, dan VRAM warning).
 */
const FPS_EXTRA_COMPONENTS = [
  ...FIXTURE_COMPONENTS,
  {
    id: "cpu-intel-i5-8400",
    category: "cpu",
    brand: "Intel",
    name: "Core i5-8400",
    price_idr: 850000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      socket: "LGA1151",
      cores: 6,
      threads: 6,
      tdp_w: 65,
      has_igpu: true,
      memory_types: ["DDR4"]
    }
  },
  {
    id: "cpu-amd-ryzen-7-9800x3d",
    category: "cpu",
    brand: "AMD",
    name: "Ryzen 7 9800X3D",
    price_idr: 8450000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      socket: "AM5",
      cores: 8,
      threads: 16,
      tdp_w: 120,
      has_igpu: true,
      memory_types: ["DDR5"]
    }
  },
  {
    id: "gpu-entry-gtx1650-4gb",
    category: "gpu",
    brand: "MSI",
    name: "GeForce GTX 1650 Ventus XS 4GB",
    price_idr: 2150000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      chipset: "GTX 1650",
      vram_gb: 4,
      tgp_w: 75,
      length_mm: 179
    }
  },
  {
    id: "gpu-flagship-rtx5090-32gb",
    category: "gpu",
    brand: "ASUS",
    name: "TUF Gaming GeForce RTX 5090 32GB",
    price_idr: 42500000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      chipset: "RTX 5090",
      vram_gb: 32,
      tgp_w: 575,
      length_mm: 348
    }
  }
];

const FPS_TEST_DB = {
  schema_version: 1,
  currency: "IDR",
  note: "Fixture uji FPS",
  components: FPS_EXTRA_COMPONENTS
};

describe("fps.js - canCalculateFps() & estimateFps()", () => {
  it("mengekspor konstanta resolusi, kualitas, dan 16 game populer sesuai kontrak", () => {
    assert.deepEqual(FPS_RESOLUTIONS, ["1080p", "1440p", "4k"]);
    assert.deepEqual(FPS_QUALITIES, ["low", "medium", "high", "ultra"]);
    assert.equal(FPS_GAMES.length, 16);
    assert.deepEqual(
      FPS_GAMES.map((g) => g.id),
      [
        "valorant",
        "cs2",
        "fortnite",
        "apex-legends",
        "rainbow-six-siege-x",
        "dota-2",
        "overwatch-2",
        "pubg",
        "gta-v",
        "rdr2",
        "cyberpunk-2077",
        "black-myth-wukong",
        "forza-horizon-5",
        "elden-ring",
        "monster-hunter-wilds",
        "alan-wake-2"
      ]
    );
    assert.equal(
      FPS_GAMES.filter((g) => g.genre === "esports").length,
      8
    );
    assert.equal(
      FPS_GAMES.filter((g) => g.genre === "aaa").length,
      8
    );
    assert.deepEqual(
      FPS_GAMES.find((g) => g.id === "rainbow-six-siege-x"),
      {
        id: "rainbow-six-siege-x",
        title: "Rainbow Six Siege X",
        genre: "esports"
      }
    );
  });

  it("build kosong mengembalikan ready: false pada canCalculateFps & estimateFps", () => {
    const check = canCalculateFps(createEmptyBuild(), FPS_TEST_DB);
    assert.equal(check.ready, false);
    assert.equal(check.mode, null);
    assert.ok(typeof check.reason === "string" && check.reason.length > 0);

    const est = estimateFps(createEmptyBuild(), FPS_TEST_DB);
    assert.equal(est.ready, false);
    assert.equal(est.mode, null);
    assert.equal(est.averageFps, 0);
    assert.deepEqual(est.games, []);
  });

  it("CPU tanpa iGPU dan tanpa GPU mengembalikan ready: false", () => {
    const build = { ...createEmptyBuild(), cpu: "cpu-am4-no-igpu" };
    const check = canCalculateFps(build, FPS_TEST_DB);
    assert.equal(check.ready, false);
    assert.equal(check.mode, null);
    assert.match(check.reason, /iGPU/i);

    const est = estimateFps(build, FPS_TEST_DB);
    assert.equal(est.ready, false);
    assert.equal(est.cpuName, "AMD Ryzen 5 5600");
    assert.equal(est.gpuName, null);
  });

  it("CPU dengan iGPU tanpa GPU mengembalikan ready: true dengan mode 'igpu' dan estimasi realistis", () => {
    const build = { ...createEmptyBuild(), cpu: "cpu-am4-igpu" };
    const check = canCalculateFps(build, FPS_TEST_DB);
    assert.deepEqual(check, { ready: true, reason: null, mode: "igpu" });

    const est = estimateFps(build, FPS_TEST_DB, {
      resolution: "1080p",
      quality: "low"
    });
    assert.equal(est.ready, true);
    assert.equal(est.mode, "igpu");
    assert.ok(est.gpuScore >= 18 && est.gpuScore <= 24);
    assert.equal(est.games.length, 16);
    assert.equal(est.bottleneck, "gpu-bound");

    const valorant = est.games.find((g) => g.id === "valorant");
    const r6x = est.games.find((g) => g.id === "rainbow-six-siege-x");
    const wukong = est.games.find((g) => g.id === "black-myth-wukong");
    assert.ok(valorant.avgFps > wukong.avgFps);
    assert.ok(r6x && r6x.avgFps > wukong.avgFps);
    assert.ok(valorant.low1Fps >= Math.floor(valorant.avgFps * 0.65));
    assert.ok(valorant.low1Fps <= valorant.avgFps);
    for (const g of est.games) {
      assert.ok(g.low1Fps >= 1 && g.low1Fps <= g.avgFps);
    }
  });

  it("rakitan mid-range (Ryzen 5 5600 + RTX 4060) 1080p High menghasilkan baseline seimbang & akurat", () => {
    const build = {
      ...createEmptyBuild(),
      cpu: "cpu-am4-no-igpu",
      gpu: "gpu-compact-115w",
      ram: "ram-ddr4-16-2stick"
    };
    const est = estimateFps(build, FPS_TEST_DB, {
      resolution: "1080p",
      quality: "high"
    });
    assert.equal(est.ready, true);
    assert.equal(est.mode, "gpu");
    assert.equal(est.gpuScore, 100);
    assert.equal(est.cpuScore, 100);
    assert.equal(est.bottleneck, "balanced");
    assert.equal(est.vramWarning, false);
    assert.equal(est.ramSummary, "16GB DDR4-3200");
    assert.equal(est.games.length, 16);

    const cyberpunk = est.games.find((g) => g.id === "cyberpunk-2077");
    const valorant = est.games.find((g) => g.id === "valorant");
    const r6x = est.games.find((g) => g.id === "rainbow-six-siege-x");
    const forza = est.games.find((g) => g.id === "forza-horizon-5");
    const alanWake = est.games.find((g) => g.id === "alan-wake-2");
    assert.ok(cyberpunk.avgFps >= 60 && cyberpunk.avgFps <= 95);
    assert.ok(valorant.avgFps >= 240);
    assert.equal(valorant.rating, "competitive");
    assert.ok(r6x && r6x.avgFps >= 200 && r6x.avgFps <= 260);
    assert.equal(r6x.rating, "ultra-smooth");
    assert.ok(forza && alanWake && forza.avgFps > alanWake.avgFps);
  });

  it("rakitan flagship (Ryzen 7 9800X3D + RTX 5090) 4K Ultra tetap lancar tinggi tanpa vramWarning", () => {
    const build = {
      ...createEmptyBuild(),
      cpu: "cpu-amd-ryzen-7-9800x3d",
      gpu: "gpu-flagship-rtx5090-32gb",
      ram: "ram-ddr5-32-2stick"
    };
    const est = estimateFps(build, FPS_TEST_DB, {
      resolution: "4k",
      quality: "ultra"
    });
    assert.equal(est.ready, true);
    assert.equal(est.gpuScore, 365);
    assert.equal(est.cpuScore, 190);
    assert.equal(est.vramWarning, false);
    assert.equal(est.games.length, 16);
    assert.ok(est.averageFps >= 144);
    assert.equal(est.tierId, "ultra-smooth");

    const r6x = est.games.find((g) => g.id === "rainbow-six-siege-x");
    const wukong = est.games.find((g) => g.id === "black-myth-wukong");
    const alanWake = est.games.find((g) => g.id === "alan-wake-2");
    assert.ok(r6x && r6x.avgFps >= 240);
    assert.ok(wukong.avgFps >= 60);
    assert.ok(alanWake && alanWake.avgFps >= 60);
  });

  it("menjamin monotonisitas ketat: 1080p >= 1440p >= 4k dan low >= medium >= high >= ultra", () => {
    const testBuilds = [
      { ...createEmptyBuild(), cpu: "cpu-am4-igpu" },
      { ...createEmptyBuild(), cpu: "cpu-am4-no-igpu", gpu: "gpu-compact-115w" },
      {
        ...createEmptyBuild(),
        cpu: "cpu-amd-ryzen-7-9800x3d",
        gpu: "gpu-flagship-rtx5090-32gb"
      }
    ];

    for (const build of testBuilds) {
      // Monotonisitas resolusi untuk setiap kualitas
      for (const quality of FPS_QUALITIES) {
        const r1080 = estimateFps(build, FPS_TEST_DB, {
          resolution: "1080p",
          quality
        });
        const r1440 = estimateFps(build, FPS_TEST_DB, {
          resolution: "1440p",
          quality
        });
        const r4k = estimateFps(build, FPS_TEST_DB, {
          resolution: "4k",
          quality
        });

        assert.equal(r1080.games.length, 16);
        assert.ok(r1080.averageFps >= r1440.averageFps);
        assert.ok(r1440.averageFps >= r4k.averageFps);

        for (let i = 0; i < r1080.games.length; i++) {
          assert.ok(r1080.games[i].avgFps >= r1440.games[i].avgFps);
          assert.ok(r1440.games[i].avgFps >= r4k.games[i].avgFps);
          assert.ok(
            r1080.games[i].low1Fps >= 1 &&
              r1080.games[i].low1Fps <= r1080.games[i].avgFps
          );
          assert.ok(
            r4k.games[i].low1Fps >= 1 &&
              r4k.games[i].low1Fps <= r4k.games[i].avgFps
          );
        }
      }

      // Monotonisitas kualitas untuk setiap resolusi
      for (const resolution of FPS_RESOLUTIONS) {
        const qLow = estimateFps(build, FPS_TEST_DB, {
          resolution,
          quality: "low"
        });
        const qMed = estimateFps(build, FPS_TEST_DB, {
          resolution,
          quality: "medium"
        });
        const qHigh = estimateFps(build, FPS_TEST_DB, {
          resolution,
          quality: "high"
        });
        const qUltra = estimateFps(build, FPS_TEST_DB, {
          resolution,
          quality: "ultra"
        });

        assert.equal(qLow.games.length, 16);
        assert.ok(qLow.averageFps >= qMed.averageFps);
        assert.ok(qMed.averageFps >= qHigh.averageFps);
        assert.ok(qHigh.averageFps >= qUltra.averageFps);

        for (let i = 0; i < qLow.games.length; i++) {
          assert.ok(qLow.games[i].avgFps >= qMed.games[i].avgFps);
          assert.ok(qMed.games[i].avgFps >= qHigh.games[i].avgFps);
          assert.ok(qHigh.games[i].avgFps >= qUltra.games[i].avgFps);
        }
      }
    }
  });

  it("mendeteksi bottleneck cpu-bound vs gpu-bound dengan tepat", () => {
    // CPU lawas (i5-8400) + GPU flagship (RTX 5090) di 1080p High -> cpu-bound
    const cpuBoundBuild = {
      ...createEmptyBuild(),
      cpu: "cpu-intel-i5-8400",
      gpu: "gpu-flagship-rtx5090-32gb"
    };
    const cpuBound = estimateFps(cpuBoundBuild, FPS_TEST_DB, {
      resolution: "1080p",
      quality: "high"
    });
    assert.equal(cpuBound.bottleneck, "cpu-bound");

    // CPU flagship (9800X3D) + GPU entry (GTX 1650) di 1080p High -> gpu-bound
    const gpuBoundBuild = {
      ...createEmptyBuild(),
      cpu: "cpu-amd-ryzen-7-9800x3d",
      gpu: "gpu-entry-gtx1650-4gb"
    };
    const gpuBound = estimateFps(gpuBoundBuild, FPS_TEST_DB, {
      resolution: "1080p",
      quality: "high"
    });
    assert.equal(gpuBound.bottleneck, "gpu-bound");
  });

  it("mengaktifkan vramWarning pada 1440p/4K High/Ultra untuk GPU <= 8GB atau iGPU, dan mematikan pada >= 16GB", () => {
    const gpu8gbBuild = {
      ...createEmptyBuild(),
      cpu: "cpu-am4-no-igpu",
      gpu: "gpu-compact-115w"
    };
    assert.equal(
      estimateFps(gpu8gbBuild, FPS_TEST_DB, {
        resolution: "1080p",
        quality: "high"
      }).vramWarning,
      false
    );
    assert.equal(
      estimateFps(gpu8gbBuild, FPS_TEST_DB, {
        resolution: "1440p",
        quality: "medium"
      }).vramWarning,
      false
    );
    assert.equal(
      estimateFps(gpu8gbBuild, FPS_TEST_DB, {
        resolution: "1440p",
        quality: "high"
      }).vramWarning,
      true
    );
    assert.equal(
      estimateFps(gpu8gbBuild, FPS_TEST_DB, {
        resolution: "4k",
        quality: "ultra"
      }).vramWarning,
      true
    );

    const igpuBuild = { ...createEmptyBuild(), cpu: "cpu-am4-igpu" };
    assert.equal(
      estimateFps(igpuBuild, FPS_TEST_DB, {
        resolution: "1440p",
        quality: "high"
      }).vramWarning,
      true
    );

    const gpu16gbBuild = {
      ...createEmptyBuild(),
      cpu: "cpu-am5-high",
      gpu: "gpu-long-320w"
    };
    assert.equal(
      estimateFps(gpu16gbBuild, FPS_TEST_DB, {
        resolution: "4k",
        quality: "ultra"
      }).vramWarning,
      false
    );
  });
});

const CORE_CATALOG_DB = JSON.parse(
  readFileSync(new URL("../data/parts-core.json", import.meta.url), "utf8")
);
const MONITOR_CATALOG_DB = JSON.parse(
  readFileSync(new URL("../data/monitors.json", import.meta.url), "utf8")
);
const CATALOG_DB = mergeCatalogDatabases(CORE_CATALOG_DB, MONITOR_CATALOG_DB);

const AIRFLOW_TEST_COMPONENTS = [
  {
    id: "case-af-mesh-mid",
    category: "case",
    brand: "Test",
    name: "Mesh Mid Tower",
    price_idr: 1500000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      form_factors_supported: ["ATX", "mATX", "ITX"],
      max_gpu_length_mm: 360,
      max_cooler_height_mm: 170,
      height_mm: 490,
      width_mm: 235,
      depth_mm: 480,
      front_panel: "mesh",
      fan_slots: { front: 3, top: 3, rear: 1 },
      style: "mid-tower"
    }
  },
  {
    id: "case-af-glass-cube",
    category: "case",
    brand: "Test",
    name: "Glass Cube",
    price_idr: 1300000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      form_factors_supported: ["ITX"],
      max_gpu_length_mm: 330,
      max_cooler_height_mm: 180,
      height_mm: 460,
      width_mm: 265,
      depth_mm: 265,
      front_panel: "glass",
      fan_slots: { front: 0, top: 1, rear: 1 },
      style: "cube"
    }
  },
  {
    id: "case-af-solid-mini",
    category: "case",
    brand: "Test",
    name: "Solid Mini",
    price_idr: 900000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      form_factors_supported: ["ITX"],
      max_gpu_length_mm: 280,
      max_cooler_height_mm: 140,
      height_mm: 240,
      width_mm: 160,
      depth_mm: 320,
      front_panel: "solid",
      fan_slots: { front: 0, top: 0, rear: 1 },
      style: "mini"
    }
  },
  {
    id: "case-af-aio-top",
    category: "case",
    brand: "Test",
    name: "Solid Mini AIO",
    price_idr: 1900000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      form_factors_supported: ["ITX"],
      max_gpu_length_mm: 320,
      max_cooler_height_mm: 55,
      height_mm: 244,
      width_mm: 140,
      depth_mm: 326,
      front_panel: "solid",
      fan_slots: { front: 0, top: 2, rear: 0 },
      style: "mini"
    }
  },
  {
    id: "case-af-boundary-70",
    category: "case",
    brand: "Test",
    name: "Boundary 70",
    price_idr: 800000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      form_factors_supported: ["mATX", "ITX"],
      max_gpu_length_mm: 360,
      max_cooler_height_mm: 170,
      height_mm: 350,
      width_mm: 220,
      depth_mm: 300,
      front_panel: "mesh",
      fan_slots: { front: 1, top: 1, rear: 1 },
      style: "mini"
    }
  },
  {
    id: "gpu-af-320",
    category: "gpu",
    brand: "Test",
    name: "GPU 320mm",
    price_idr: 5000000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: { chipset: "RTX 4070", vram_gb: 12, tgp_w: 200, length_mm: 320 }
  },
  {
    id: "gpu-af-321",
    category: "gpu",
    brand: "Test",
    name: "GPU 321mm",
    price_idr: 5100000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: { chipset: "RTX 4070", vram_gb: 12, tgp_w: 200, length_mm: 321 }
  },
  {
    id: "gpu-af-341",
    category: "gpu",
    brand: "Test",
    name: "GPU 341mm",
    price_idr: 5200000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: { chipset: "RTX 4080", vram_gb: 16, tgp_w: 320, length_mm: 341 }
  },
  {
    id: "gpu-af-365",
    category: "gpu",
    brand: "Test",
    name: "GPU 365mm",
    price_idr: 5300000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: { chipset: "RTX 5090", vram_gb: 32, tgp_w: 575, length_mm: 365 }
  },
  {
    id: "cool-af-154",
    category: "cooler",
    brand: "Test",
    name: "Air 154mm",
    price_idr: 400000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: { type: "air", sockets_supported: ["AM5"], height_mm: 154 }
  },
  {
    id: "cool-af-155",
    category: "cooler",
    brand: "Test",
    name: "Air 155mm",
    price_idr: 450000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: { type: "air", sockets_supported: ["AM5"], height_mm: 155 }
  },
  {
    id: "cool-af-163",
    category: "cooler",
    brand: "Test",
    name: "Air 163mm",
    price_idr: 650000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: { type: "air", sockets_supported: ["AM5"], height_mm: 163 }
  },
  {
    id: "cool-af-175",
    category: "cooler",
    brand: "Test",
    name: "Air 175mm",
    price_idr: 950000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: { type: "air", sockets_supported: ["AM5"], height_mm: 175 }
  },
  {
    id: "cool-af-aio",
    category: "cooler",
    brand: "Test",
    name: "AIO 240",
    price_idr: 1400000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: { type: "aio", sockets_supported: ["AM5"], height_mm: null }
  }
];

const AIRFLOW_TEST_DB = {
  schema_version: 1,
  currency: "IDR",
  note: "Fixture uji airflow",
  components: AIRFLOW_TEST_COMPONENTS
};

describe("data/parts-core.json + data/monitors.json - spesifikasi fisik, 354 komponen v5.2, monitor, workstation & legacy GPU, airflow 26 casing", () => {
  it("memuat 354 komponen v5.2 (termasuk 22 monitor, 8 GPU workstation, 13 GPU legacy) dan melengkapi seluruh 26 casing dengan dimensi, panel, fan_slots, dan style valid", () => {
    assert.equal(CATALOG_DB.components.length, 354);
    assert.deepEqual(PERIPHERAL_CATEGORIES, ["monitor"]);
    assert.equal(SETUP_CATEGORIES.length, 9);
    const monitors = CATALOG_DB.components.filter((c) => c.category === "monitor");
    assert.equal(monitors.length, 22);
    const wsGpus = CATALOG_DB.components.filter((c) => c.category === "gpu" && c.specs?.workstation === true);
    assert.equal(wsGpus.length, 8);
    const legacyGpus = CATALOG_DB.components.filter((c) => c.category === "gpu" && c.market_tier === "legacy");
    assert.equal(legacyGpus.length, 13);
    const cases = CATALOG_DB.components.filter((c) => c.category === "case");
    assert.equal(cases.length, 26);

    const validPanels = new Set(["mesh", "glass", "solid"]);
    const validStyles = new Set(["mid-tower", "cube", "mini"]);

    for (const c of cases) {
      const sp = c.specs;
      assert.ok(Array.isArray(sp.form_factors_supported) && sp.form_factors_supported.length > 0, c.id);
      assert.ok(Number.isInteger(sp.max_gpu_length_mm) && sp.max_gpu_length_mm > 0, c.id);
      assert.ok(Number.isInteger(sp.max_cooler_height_mm) && sp.max_cooler_height_mm > 0, c.id);

      for (const dimKey of ["height_mm", "width_mm", "depth_mm"]) {
        assert.ok(
          Number.isInteger(sp[dimKey]) && sp[dimKey] > 100 && sp[dimKey] <= 750,
          `${c.id} invalid ${dimKey}`
        );
      }
      assert.ok(validPanels.has(sp.front_panel), `${c.id} invalid front_panel`);
      assert.ok(validStyles.has(sp.style), `${c.id} invalid style`);
      assert.ok(sp.fan_slots && typeof sp.fan_slots === "object", `${c.id} missing fan_slots`);
      for (const zone of ["front", "top", "rear"]) {
        assert.ok(
          Number.isInteger(sp.fan_slots[zone]) && sp.fan_slots[zone] >= 0 && sp.fan_slots[zone] <= 6,
          `${c.id} invalid fan_slots.${zone}`
        );
      }

      const vol = calculateCaseVolumeLiters(c);
      assert.ok(typeof vol === "number" && vol > 5 && vol < 120, `${c.id} volume out of range`);

      const airflow = estimateAirflow({ ...createEmptyBuild(), case: c.id }, CATALOG_DB);
      assert.equal(airflow.hasCase, true);
      assert.ok(Number.isInteger(airflow.score) && airflow.score >= 0 && airflow.score <= 100);
      assert.ok(AIRFLOW_RATINGS.includes(airflow.rating));
    }
  });

  it("memverifikasi dimensi dan profil airflow casing representatif di katalog nyata", () => {
    const lancool = estimateAirflow(
      { ...createEmptyBuild(), case: "case-lian-li-lancool-216" },
      CATALOG_DB
    );
    assert.equal(lancool.volumeLiters, 55.5);
    assert.equal(lancool.frontPanel, "mesh");
    assert.equal(lancool.rating, "great");
    assert.equal(lancool.score, 100);

    const q300l = estimateAirflow(
      { ...createEmptyBuild(), case: "case-cooler-master-masterbox-q300l" },
      CATALOG_DB
    );
    assert.equal(q300l.volumeLiters, 33.9);
    assert.equal(q300l.rating, "great");

    const tower100 = estimateAirflow(
      { ...createEmptyBuild(), case: "case-thermaltake-the-tower-100" },
      CATALOG_DB
    );
    assert.equal(tower100.volumeLiters, 32.8);
    assert.equal(tower100.frontPanel, "glass");
    assert.equal(tower100.rating, "okay");

    const terra = estimateAirflow(
      { ...createEmptyBuild(), case: "case-fractal-design-terra" },
      CATALOG_DB
    );
    assert.equal(terra.volumeLiters, 11.4);
    assert.equal(terra.frontPanel, "solid");
    assert.equal(terra.rating, "tight");
    assert.ok(lancool.score > tower100.score && tower100.score > terra.score);
  });
});

describe("airflow.js - calculateCaseVolumeLiters() & estimateAirflow()", () => {
  it("mengekspor AIRFLOW_RATINGS beku dan menghitung volume liter 1 desimal dengan aman", () => {
    assert.deepEqual(AIRFLOW_RATINGS, ["great", "okay", "tight"]);
    assert.equal(Object.isFrozen(AIRFLOW_RATINGS), true);

    assert.equal(
      calculateCaseVolumeLiters({
        specs: { height_mm: 381, width_mm: 230, depth_mm: 387 }
      }),
      33.9
    );
    assert.equal(
      calculateCaseVolumeLiters({
        specs: { height_mm: 350, width_mm: 205, depth_mm: 460 }
      }),
      33
    );
    assert.equal(calculateCaseVolumeLiters(null), null);
    assert.equal(calculateCaseVolumeLiters(undefined), null);
    assert.equal(calculateCaseVolumeLiters({}), null);
    assert.equal(
      calculateCaseVolumeLiters({
        specs: { height_mm: 0, width_mm: 200, depth_mm: 400 }
      }),
      null
    );
    assert.equal(
      calculateCaseVolumeLiters({
        specs: { height_mm: -10, width_mm: 200, depth_mm: 400 }
      }),
      null
    );
    assert.equal(
      calculateCaseVolumeLiters({
        specs: { height_mm: Number.NaN, width_mm: 200, depth_mm: 400 }
      }),
      null
    );
  });

  it("mengembalikan hasil kosong standar saat casing tidak dipilih, tidak dikenal, atau salah kategori", () => {
    const expectedEmpty = {
      hasCase: false,
      score: null,
      rating: null,
      frontPanel: null,
      fanSlots: null,
      totalFanSlots: 0,
      volumeLiters: null,
      gpuMarginMm: null,
      coolerMarginMm: null,
      factors: {
        panelScore: 0,
        fanScore: 0,
        volumeScore: 0,
        clearancePenalty: 0
      }
    };

    assert.deepEqual(estimateAirflow(createEmptyBuild(), AIRFLOW_TEST_DB), expectedEmpty);
    assert.deepEqual(estimateAirflow(null, AIRFLOW_TEST_DB), expectedEmpty);
    assert.deepEqual(
      estimateAirflow({ ...createEmptyBuild(), case: "case-tidak-ada" }, AIRFLOW_TEST_DB),
      expectedEmpty
    );
    assert.deepEqual(
      estimateAirflow({ ...createEmptyBuild(), case: "gpu-af-320" }, AIRFLOW_TEST_DB),
      expectedEmpty
    );
  });

  it("memberi rating 'great' untuk mesh mid-tower lapang dan lebih rendah untuk casing kaca/solid ringkas", () => {
    const meshMid = estimateAirflow(
      { ...createEmptyBuild(), case: "case-af-mesh-mid" },
      AIRFLOW_TEST_DB
    );
    assert.deepEqual(meshMid, {
      hasCase: true,
      score: 100,
      rating: "great",
      frontPanel: "mesh",
      fanSlots: { front: 3, top: 3, rear: 1 },
      totalFanSlots: 7,
      volumeLiters: 55.3,
      gpuMarginMm: null,
      coolerMarginMm: null,
      factors: {
        panelScore: 42,
        fanScore: 34,
        volumeScore: 24,
        clearancePenalty: 0
      }
    });

    const glassCube = estimateAirflow(
      { ...createEmptyBuild(), case: "case-af-glass-cube" },
      AIRFLOW_TEST_DB
    );
    assert.equal(glassCube.rating, "okay");
    assert.equal(glassCube.score, 53);
    assert.deepEqual(glassCube.factors, {
      panelScore: 24,
      fanScore: 10,
      volumeScore: 19,
      clearancePenalty: 0
    });

    const solidMini = estimateAirflow(
      { ...createEmptyBuild(), case: "case-af-solid-mini" },
      AIRFLOW_TEST_DB
    );
    assert.equal(solidMini.rating, "tight");
    assert.equal(solidMini.score, 28);
    assert.deepEqual(solidMini.factors, {
      panelScore: 16,
      fanScore: 5,
      volumeScore: 7,
      clearancePenalty: 0
    });
  });

  it("menurunkan skor secara terukur saat margin GPU dan air cooler makin sempit, serta membatasi skor di 0..100", () => {
    // Margin GPU >= 40mm -> penalti 0
    const gpuComfort = estimateAirflow(
      { ...createEmptyBuild(), case: "case-af-mesh-mid", gpu: "gpu-af-320" },
      AIRFLOW_TEST_DB
    );
    assert.equal(gpuComfort.gpuMarginMm, 40);
    assert.equal(gpuComfort.factors.clearancePenalty, 0);
    assert.equal(gpuComfort.score, 100);

    // Margin GPU 39mm (< 40) -> penalti +6
    const gpuMedium = estimateAirflow(
      { ...createEmptyBuild(), case: "case-af-mesh-mid", gpu: "gpu-af-321" },
      AIRFLOW_TEST_DB
    );
    assert.equal(gpuMedium.gpuMarginMm, 39);
    assert.equal(gpuMedium.factors.clearancePenalty, 6);
    assert.equal(gpuMedium.score, 94);

    // Margin GPU 19mm (< 20) -> penalti +12
    const gpuTight = estimateAirflow(
      { ...createEmptyBuild(), case: "case-af-mesh-mid", gpu: "gpu-af-341" },
      AIRFLOW_TEST_DB
    );
    assert.equal(gpuTight.gpuMarginMm, 19);
    assert.equal(gpuTight.factors.clearancePenalty, 12);
    assert.equal(gpuTight.score, 88);

    // Margin GPU -5mm (< 0) -> penalti +18
    const gpuOver = estimateAirflow(
      { ...createEmptyBuild(), case: "case-af-mesh-mid", gpu: "gpu-af-365" },
      AIRFLOW_TEST_DB
    );
    assert.equal(gpuOver.gpuMarginMm, -5);
    assert.equal(gpuOver.factors.clearancePenalty, 18);
    assert.equal(gpuOver.score, 82);

    assert.ok(
      gpuComfort.score > gpuMedium.score &&
        gpuMedium.score > gpuTight.score &&
        gpuTight.score > gpuOver.score
    );

    // Air cooler margin: 16mm -> 0, 15mm -> +4, 7mm -> +9, -5mm -> +14
    const coolComfort = estimateAirflow(
      { ...createEmptyBuild(), case: "case-af-boundary-70", cooler: "cool-af-154" },
      AIRFLOW_TEST_DB
    );
    assert.equal(coolComfort.coolerMarginMm, 16);
    assert.equal(coolComfort.score, 70);
    assert.equal(coolComfort.rating, "great");

    const coolMild = estimateAirflow(
      { ...createEmptyBuild(), case: "case-af-boundary-70", cooler: "cool-af-155" },
      AIRFLOW_TEST_DB
    );
    assert.equal(coolMild.coolerMarginMm, 15);
    assert.equal(coolMild.factors.clearancePenalty, 4);
    assert.equal(coolMild.score, 66);
    assert.equal(coolMild.rating, "okay");

    const coolTight = estimateAirflow(
      { ...createEmptyBuild(), case: "case-af-boundary-70", cooler: "cool-af-163" },
      AIRFLOW_TEST_DB
    );
    assert.equal(coolTight.coolerMarginMm, 7);
    assert.equal(coolTight.factors.clearancePenalty, 9);
    assert.equal(coolTight.score, 61);

    const coolOver = estimateAirflow(
      { ...createEmptyBuild(), case: "case-af-boundary-70", cooler: "cool-af-175" },
      AIRFLOW_TEST_DB
    );
    assert.equal(coolOver.coolerMarginMm, -5);
    assert.equal(coolOver.factors.clearancePenalty, 14);
    assert.equal(coolOver.score, 56);

    // Penalti ekstrem menumpuk pada casing solid mini (28 - 18 - 14 = -4 -> clamp ke 0)
    const clampedZero = estimateAirflow(
      {
        ...createEmptyBuild(),
        case: "case-af-solid-mini",
        gpu: "gpu-af-365",
        cooler: "cool-af-175"
      },
      AIRFLOW_TEST_DB
    );
    assert.equal(clampedZero.factors.clearancePenalty, 32);
    assert.equal(clampedZero.score, 0);
    assert.equal(clampedZero.rating, "tight");
  });

  it("menangani AIO cooler (coolerMarginMm: null + penalti bila top < 2 && front < 2) dan menerima db array maupun objek", () => {
    const aioCramped = estimateAirflow(
      { ...createEmptyBuild(), case: "case-af-solid-mini", cooler: "cool-af-aio" },
      AIRFLOW_TEST_DB
    );
    assert.equal(aioCramped.coolerMarginMm, null);
    assert.equal(aioCramped.factors.clearancePenalty, 6);
    assert.equal(aioCramped.score, 22);

    const aioSupported = estimateAirflow(
      { ...createEmptyBuild(), case: "case-af-aio-top", cooler: "cool-af-aio" },
      AIRFLOW_TEST_DB
    );
    assert.equal(aioSupported.coolerMarginMm, null);
    assert.equal(aioSupported.factors.clearancePenalty, 0);
    assert.equal(aioSupported.score, 33);

    // Paritas input db objek { components } vs array Component[] tanpa memutasi build
    const build = {
      ...createEmptyBuild(),
      case: "case-af-mesh-mid",
      gpu: "gpu-af-341",
      cooler: "cool-af-163"
    };
    const snapshot = JSON.stringify(build);
    const fromObj = estimateAirflow(build, AIRFLOW_TEST_DB);
    const fromArr = estimateAirflow(build, AIRFLOW_TEST_COMPONENTS);
    assert.deepEqual(fromArr, fromObj);
    assert.equal(JSON.stringify(build), snapshot);
    assert.equal(fromObj.factors.clearancePenalty, 21);
    assert.equal(fromObj.score, 79);
    assert.equal(fromObj.rating, "great");
  });
});

describe("Compatibility v2 - Aturan 11-13 (PSU form factor, AIO radiator, CPU-RAM memory type)", () => {
  it("Aturan 11: psu-case-form-factor memblokir PSU ATX di casing SFX-only dan meloloskan SFX & dual-support", () => {
    for (const sfxCase of ["case-fractal-design-terra", "case-lian-li-a4-h2o", "case-nzxt-h1-v2"]) {
      const fail = checkCompatibility(
        { ...createEmptyBuild(), psu: "psu-msi-mag-a750gl-pcie5", case: sfxCase },
        CATALOG_DB
      );
      const issue = fail.issues.find((i) => i.id === "psu-case-form-factor");
      assert.ok(issue, `ATX PSU harus error di ${sfxCase}`);
      assert.equal(issue.severity, "error");
      assert.deepEqual(issue.parts, ["psu-msi-mag-a750gl-pcie5", sfxCase]);

      const pass = checkCompatibility(
        { ...createEmptyBuild(), psu: "psu-corsair-sf750-platinum", case: sfxCase },
        CATALOG_DB
      );
      assert.equal(pass.issues.some((i) => i.id === "psu-case-form-factor"), false);
    }

    const dualPass = checkCompatibility(
      { ...createEmptyBuild(), psu: "psu-msi-mag-a750gl-pcie5", case: "case-asus-prime-ap201" },
      CATALOG_DB
    );
    assert.equal(dualPass.issues.length, 0);

    const psuOpts = filterCompatibleOptions(
      "psu",
      { ...createEmptyBuild(), case: "case-fractal-design-terra" },
      CATALOG_DB
    );
    const byId = new Map(psuOpts.map((o) => [o.component.id, o]));
    assert.equal(byId.get("psu-msi-mag-a750gl-pcie5").compatible, false);
    assert.equal(byId.get("psu-corsair-sf750-platinum").compatible, true);
  });

  it("Aturan 12: cooler-case-radiator memeriksa ukuran radiator AIO terhadap top/front casing", () => {
    const tooLarge = checkCompatibility(
      { ...createEmptyBuild(), cooler: "cool-deepcool-lt720-360", case: "case-lian-li-a4-h2o" },
      CATALOG_DB
    );
    const issue360 = tooLarge.issues.find((i) => i.id === "cooler-case-radiator");
    assert.ok(issue360);
    assert.equal(issue360.severity, "error");
    assert.deepEqual(issue360.parts, ["cool-deepcool-lt720-360", "case-lian-li-a4-h2o"]);

    const ok240 = checkCompatibility(
      { ...createEmptyBuild(), cooler: "cool-arctic-liquid-freezer-iii-240", case: "case-lian-li-a4-h2o" },
      CATALOG_DB
    );
    assert.equal(ok240.issues.length, 0);

    const noRadCase = checkCompatibility(
      { ...createEmptyBuild(), cooler: "cool-arctic-liquid-freezer-iii-240", case: "case-fractal-design-terra" },
      CATALOG_DB
    );
    assert.ok(noRadCase.issues.some((i) => i.id === "cooler-case-radiator" && i.severity === "error"));

    const ok360 = checkCompatibility(
      { ...createEmptyBuild(), cooler: "cool-deepcool-lt720-360", case: "case-lian-li-lancool-216" },
      CATALOG_DB
    );
    assert.equal(ok360.issues.length, 0);

    // Air cooler tidak memicu Aturan 12
    const airOk = checkCompatibility(
      { ...createEmptyBuild(), cooler: "cool-noctua-nh-l9a-am4", case: "case-fractal-design-terra" },
      CATALOG_DB
    );
    assert.equal(airOk.issues.length, 0);
  });

  it("Aturan 13: cpu-ram-memory-type memeriksa tipe memori CPU vs RAM bahkan sebelum motherboard dipilih", () => {
    const am5WithDdr4 = checkCompatibility(
      { ...createEmptyBuild(), cpu: "cpu-amd-ryzen-5-7600", ram: "ram-kingston-fury-beast-16gb-ddr4-3200" },
      CATALOG_DB
    );
    const issueAm5 = am5WithDdr4.issues.find((i) => i.id === "cpu-ram-memory-type");
    assert.ok(issueAm5);
    assert.equal(issueAm5.severity, "error");
    assert.deepEqual(issueAm5.parts, ["cpu-amd-ryzen-5-7600", "ram-kingston-fury-beast-16gb-ddr4-3200"]);

    const am4WithDdr5 = checkCompatibility(
      { ...createEmptyBuild(), cpu: "cpu-amd-ryzen-5-5600", ram: "ram-gskill-flare-x5-32gb-ddr5-6000" },
      CATALOG_DB
    );
    assert.ok(am4WithDdr5.issues.some((i) => i.id === "cpu-ram-memory-type" && i.severity === "error"));

    // Intel LGA1700 mendukung DDR4 dan DDR5
    const intelDdr4 = checkCompatibility(
      { ...createEmptyBuild(), cpu: "cpu-intel-core-i5-13400f", ram: "ram-kingston-fury-beast-16gb-ddr4-3200" },
      CATALOG_DB
    );
    const intelDdr5 = checkCompatibility(
      { ...createEmptyBuild(), cpu: "cpu-intel-core-i5-13400f", ram: "ram-gskill-flare-x5-32gb-ddr5-6000" },
      CATALOG_DB
    );
    assert.equal(intelDdr4.issues.some((i) => i.id === "cpu-ram-memory-type"), false);
    assert.equal(intelDdr5.issues.some((i) => i.id === "cpu-ram-memory-type"), false);
  });

  it("melengkapi seluruh 26 casing dan 9 AIO cooler di parts-core.json dengan spesifikasi fisik fit v4.0", () => {
    const cases = CATALOG_DB.components.filter((c) => c.category === "case");
    const aios = CATALOG_DB.components.filter((c) => c.category === "cooler" && c.specs?.type === "aio");
    assert.equal(cases.length, 26);
    assert.equal(aios.length, 9);

    for (const c of cases) {
      assert.ok(
        Array.isArray(c.specs.psu_form_factors_supported) && c.specs.psu_form_factors_supported.length > 0,
        `${c.id} wajib punya psu_form_factors_supported`
      );
      assert.ok(
        c.specs.radiator_support_mm &&
          Array.isArray(c.specs.radiator_support_mm.top) &&
          Array.isArray(c.specs.radiator_support_mm.front),
        `${c.id} wajib punya radiator_support_mm { top, front }`
      );
    }
    for (const aio of aios) {
      assert.ok([240, 280, 360].includes(aio.specs.radiator_mm), `${aio.id} radiator_mm tidak valid`);
    }
  });
});

describe("js/logic/value.js - Performance-per-Rupiah scoring & Best Value flags", () => {
  it("mengekspor VALUE_CATEGORIES beku dan memakai ulang skor benchmark dari fps.js secara monoton", () => {
    assert.deepEqual(VALUE_CATEGORIES, ["cpu", "gpu"]);
    assert.equal(Object.isFrozen(VALUE_CATEGORIES), true);
    assert.equal(getPerformanceTier("gpu", 100), "1080p");
    assert.equal(getPerformanceTier("gpu", 172), "1440p");
    assert.equal(getPerformanceTier("gpu", 260), "4k");
    assert.equal(getPerformanceTier("cpu", 100), "entry");
    assert.equal(getPerformanceTier("cpu", 135), "mid");
    assert.equal(getPerformanceTier("cpu", 172), "high");

    const sampleGpuCheap = {
      id: "gpu-val-cheap",
      category: "gpu",
      brand: "Test",
      name: "RTX 4060 Cheap",
      price_idr: 4500000,
      specs: { chipset: "RTX 4060", vram_gb: 8, tgp_w: 115, length_mm: 240 }
    };
    const sampleGpuPricy = {
      ...sampleGpuCheap,
      id: "gpu-val-pricy",
      name: "RTX 4060 Pricy",
      price_idr: 6000000
    };
    const sampleGpuUnpriced = { ...sampleGpuCheap, id: "gpu-val-null", price_idr: null };

    assert.equal(getComponentPerformanceScore(sampleGpuCheap), getGpuScore(sampleGpuCheap));
    assert.ok(computeRawValueIndex(sampleGpuCheap) > computeRawValueIndex(sampleGpuPricy));
    assert.equal(computeRawValueIndex(sampleGpuUnpriced), null);

    const valMap = evaluateCategoryValue("gpu", [sampleGpuCheap, sampleGpuPricy, sampleGpuUnpriced]);
    assert.equal(valMap.size, 2);
    assert.equal(valMap.get("gpu-val-cheap").valueScore, 100);
    assert.equal(valMap.get("gpu-val-cheap").isBestValue, true);
    assert.equal(valMap.get("gpu-val-pricy").isBestValue, false);
    assert.equal(valMap.has("gpu-val-null"), false);
    assert.equal(evaluateCategoryValue("ram", CATALOG_DB).size, 0);
  });

  it("menghasilkan skor 1..100 dan badge Best Value terkendali pada seluruh CPU & GPU katalog nyata", () => {
    for (const cat of VALUE_CATEGORIES) {
      const map = evaluateCategoryValue(cat, CATALOG_DB);
      const pricedItems = CATALOG_DB.components.filter(
        (c) => c.category === cat && typeof c.price_idr === "number" && c.price_idr > 0
      );
      assert.equal(map.size, pricedItems.length);

      let maxScore = 0;
      let bestCount = 0;
      for (const info of map.values()) {
        assert.ok(Number.isInteger(info.valueScore) && info.valueScore >= 1 && info.valueScore <= 100);
        if (info.valueScore > maxScore) maxScore = info.valueScore;
        if (info.isBestValue) bestCount += 1;
      }
      assert.equal(maxScore, 100);
      assert.ok(bestCount >= 2 && bestCount <= 6, `${cat} bestCount=${bestCount} harus selektif (2..6)`);
    }

    // Workstation GPU tidak boleh mendapat badge gaming Best Value
    const gpuMap = evaluateCategoryValue("gpu", CATALOG_DB);
    const wsGpus = CATALOG_DB.components.filter((c) => c.category === "gpu" && c.specs?.workstation === true);
    for (const ws of wsGpus) {
      const info = gpuMap.get(ws.id);
      assert.ok(info, `${ws.id} tetap punya valueScore`);
      assert.equal(info.isBestValue, false, `${ws.id} workstation tidak boleh diberi badge gaming Best Value`);
    }

    const r5600 = CATALOG_DB.components.find((c) => c.id === "cpu-amd-ryzen-5-5600");
    const singleInfo = getComponentValueInfo(r5600, CATALOG_DB);
    assert.ok(singleInfo && singleInfo.perfScore === getCpuScore(r5600));
  });
});

describe("checkCompatibility() & filterCompatibleOptions() - dukungan pesan dwibahasa ID/EN (v4.3)", () => {
  it("mengembalikan pesan Bahasa Inggris yang jelas saat lang='en' tanpa mengubah default Bahasa Indonesia", () => {
    const badBuild = {
      ...createEmptyBuild(),
      cpu: "cpu-am5-high",
      motherboard: "mb-am4-atx-4slot-2m2",
      ram: "ram-ddr4-16-2stick",
      gpu: "gpu-long-320w",
      case: "case-compact-matx",
      psu: "psu-450w",
    };

    const resId = checkCompatibility(badBuild, FIXTURE_DB);
    const resEn = checkCompatibility(badBuild, FIXTURE_DB, { lang: "en" });

    assert.equal(resEn.issues.length, resId.issues.length);
    assert.ok(resEn.issues.length >= 4);

    const socketEn = resEn.issues.find((i) => i.id === "cpu-motherboard-socket");
    assert.ok(socketEn && /does not match motherboard/i.test(socketEn.message));

    const psuEn = resEn.issues.find((i) => i.id === "psu-wattage-insufficient");
    assert.ok(psuEn && /below the estimated/i.test(psuEn.message));

    const storageFull = {
      ...createEmptyBuild(),
      storage: ["sto-sata-ssd-1tb", "sto-sata-ssd-1tb", "sto-sata-ssd-1tb"],
    };
    const stoOptsEn = filterCompatibleOptions("storage", storageFull, FIXTURE_DB, { lang: "en" });
    assert.equal(stoOptsEn[0].compatible, false);
    assert.ok(/maximum of 3 drives/i.test(stoOptsEn[0].reasons[0]));

    const sfxEn = checkCompatibility(
      { ...createEmptyBuild(), psu: "psu-msi-mag-a750gl-pcie5", case: "case-fractal-design-terra" },
      CATALOG_DB,
      { lang: "en" }
    );
    assert.ok(sfxEn.issues.some((i) => i.id === "psu-case-form-factor" && /does not fit case/i.test(i.message)));
  });
});
