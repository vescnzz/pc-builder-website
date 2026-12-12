import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  encodeBuild,
  decodeBuild,
  buildToHash,
  extractBuildFromHash,
} from "../js/share/buildCodec.js";
import {
  STORAGE_KEY,
  saveBuild,
  loadBuilds,
  deleteBuild,
} from "../js/share/storage.js";

const FIXTURE_COMPONENTS = [
  {
    id: "cpu-amd-ryzen-5-5600",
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
      memory_types: ["DDR4"],
    },
  },
  {
    id: "cpu-intel-i5-12400f",
    category: "cpu",
    brand: "Intel",
    name: "Core i5-12400F",
    price_idr: 1750000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      socket: "LGA1700",
      cores: 6,
      threads: 12,
      tdp_w: 65,
      has_igpu: false,
      memory_types: ["DDR4", "DDR5"],
    },
  },
  {
    id: "mb-msi-b550m-pro-vdh",
    category: "motherboard",
    brand: "MSI",
    name: "B550M PRO-VDH",
    price_idr: 1650000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      socket: "AM4",
      chipset: "B550",
      form_factor: "mATX",
      memory_type: "DDR4",
      memory_slots: 4,
      max_memory_gb: 128,
      m2_slots: 2,
    },
  },
  {
    id: "ram-corsair-16gb-ddr4",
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
      speed_mhz: 3200,
    },
  },
  {
    id: "gpu-rtx-4060-8gb",
    category: "gpu",
    brand: "MSI",
    name: "GeForce RTX 4060 Ventus 2X 8GB",
    price_idr: 4850000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      chipset: "RTX 4060",
      vram_gb: 8,
      tgp_w: 115,
      length_mm: 199,
    },
  },
  {
    id: "sto-wd-sn580-1tb",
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
      capacity_gb: 1000,
    },
  },
  {
    id: "sto-samsung-870-evo-1tb",
    category: "storage",
    brand: "Samsung",
    name: "870 EVO 1TB SATA SSD",
    price_idr: 1250000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "SATA SSD",
      interface: "SATA",
      capacity_gb: 1000,
    },
  },
  {
    id: "sto-seagate-barracuda-2tb",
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
      capacity_gb: 2000,
    },
  },
  {
    id: "sto-kingston-nv2-500gb",
    category: "storage",
    brand: "Kingston",
    name: "NV2 500GB NVMe",
    price_idr: 620000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "NVMe",
      interface: "M.2",
      capacity_gb: 500,
    },
  },
  {
    id: "psu-corsair-cx650",
    category: "psu",
    brand: "Corsair",
    name: "CX650 650W 80+ Bronze",
    price_idr: 920000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      wattage: 650,
      efficiency: "80+ Bronze",
      form_factor: "ATX",
    },
  },
  {
    id: "case-montech-air-100",
    category: "case",
    brand: "Montech",
    name: "AIR 100 ARGB mATX",
    price_idr: 780000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      form_factors_supported: ["mATX", "ITX"],
      max_gpu_length_mm: 330,
      max_cooler_height_mm: 161,
    },
  },
  {
    id: "cool-deepcool-ak400",
    category: "cooler",
    brand: "DeepCool",
    name: "AK400 Air Cooler",
    price_idr: 420000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      type: "air",
      sockets_supported: ["AM4", "AM5", "LGA1700"],
      height_mm: 155,
    },
  },
  {
    id: "mon-msi-qd-oled-27",
    category: "monitor",
    brand: "MSI",
    name: "MAG 271QPX QD-OLED E2",
    price_idr: 10490000,
    buy_url: null,
    image: null,
    data_status: "sample",
    specs: {
      size_inch: 27,
      resolution: "1440p",
      resolution_px: "2560x1440",
      refresh_hz: 240,
      panel_type: "QD-OLED",
      response_ms: 0.03,
      aspect_ratio: "16:9",
      color_gamut: "99% DCI-P3",
      purpose: "gaming",
    },
  },
];

const FIXTURE_DB = {
  schema_version: 1,
  currency: "IDR",
  note: "Fixture pengujian unit @share",
  components: FIXTURE_COMPONENTS,
};

function emptyBuild() {
  return {
    cpu: null,
    motherboard: null,
    ram: null,
    gpu: null,
    storage: [],
    psu: null,
    case: null,
    cooler: null,
  };
}

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
    _dump() {
      return Object.fromEntries(store.entries());
    },
  };
}

describe("buildCodec - encodeBuild & decodeBuild", () => {
  it("round-trip build penuh dengan seluruh 8 kategori dan multi-storage", () => {
    const fullBuild = {
      cpu: "cpu-amd-ryzen-5-5600",
      motherboard: "mb-msi-b550m-pro-vdh",
      ram: "ram-corsair-16gb-ddr4",
      gpu: "gpu-rtx-4060-8gb",
      storage: ["sto-wd-sn580-1tb", "sto-samsung-870-evo-1tb"],
      psu: "psu-corsair-cx650",
      case: "case-montech-air-100",
      cooler: "cool-deepcool-ak400",
    };

    const encoded = encodeBuild(fullBuild);
    assert.ok(encoded.length > 0);
    assert.equal(encoded.includes("?"), false);
    assert.equal(encoded.includes("#"), false);
    assert.equal(encoded.includes(" "), false);
    assert.equal(
      encoded,
      "cpu:cpu-amd-ryzen-5-5600;mb:mb-msi-b550m-pro-vdh;ram:ram-corsair-16gb-ddr4;gpu:gpu-rtx-4060-8gb;sto:sto-wd-sn580-1tb,sto-samsung-870-evo-1tb;psu:psu-corsair-cx650;case:case-montech-air-100;cool:cool-deepcool-ak400"
    );

    const decoded = decodeBuild(encoded, FIXTURE_DB);
    assert.deepEqual(decoded, fullBuild);
  });

  it("round-trip build parsial", () => {
    const partialBuild = {
      ...emptyBuild(),
      cpu: "cpu-amd-ryzen-5-5600",
      motherboard: "mb-msi-b550m-pro-vdh",
      storage: ["sto-wd-sn580-1tb"],
    };

    const encoded = encodeBuild(partialBuild);
    assert.equal(
      encoded,
      "cpu:cpu-amd-ryzen-5-5600;mb:mb-msi-b550m-pro-vdh;sto:sto-wd-sn580-1tb"
    );
    assert.deepEqual(decodeBuild(encoded, FIXTURE_DB), partialBuild);
  });

  it("mengembalikan string kosong untuk build kosong dan objek kosong untuk decode kosong", () => {
    assert.equal(encodeBuild(emptyBuild()), "");
    assert.equal(encodeBuild({}), "");
    assert.equal(encodeBuild(null), "");
    assert.equal(encodeBuild(undefined), "");
    assert.equal(encodeBuild({ cpu: "   ", storage: ["", null, 123] }), "");

    assert.deepEqual(decodeBuild("", FIXTURE_DB), emptyBuild());
    assert.deepEqual(decodeBuild("   ", FIXTURE_DB), emptyBuild());
  });

  it("mengizinkan ID storage berulang (SSD identik) hingga 3 item", () => {
    const buildWithDupStorage = {
      ...emptyBuild(),
      cpu: "cpu-amd-ryzen-5-5600",
      storage: ["sto-wd-sn580-1tb", "sto-wd-sn580-1tb", "sto-wd-sn580-1tb"],
    };

    const encoded = encodeBuild(buildWithDupStorage);
    assert.equal(
      encoded,
      "cpu:cpu-amd-ryzen-5-5600;sto:sto-wd-sn580-1tb,sto-wd-sn580-1tb,sto-wd-sn580-1tb"
    );
    assert.deepEqual(decodeBuild(encoded, FIXTURE_DB), buildWithDupStorage);
  });

  it("menerima db berbentuk array Component[] maupun objek { components: [...] }", () => {
    const payload = "cpu:cpu-intel-i5-12400f;ram:ram-corsair-16gb-ddr4";
    const expected = {
      ...emptyBuild(),
      cpu: "cpu-intel-i5-12400f",
      ram: "ram-corsair-16gb-ddr4",
    };

    assert.deepEqual(decodeBuild(payload, FIXTURE_DB), expected);
    assert.deepEqual(decodeBuild(payload, FIXTURE_COMPONENTS), expected);
    assert.deepEqual(decodeBuild(payload, null), emptyBuild());
    assert.deepEqual(decodeBuild(payload, {}), emptyBuild());
  });

  it("mengabaikan ID tidak dikenal tanpa error", () => {
    const payload =
      "cpu:cpu-tidak-ada;mb:mb-msi-b550m-pro-vdh;gpu:gpu-fiktif;sto:sto-fiktif,sto-wd-sn580-1tb";
    const decoded = decodeBuild(payload, FIXTURE_DB);

    assert.deepEqual(decoded, {
      ...emptyBuild(),
      motherboard: "mb-msi-b550m-pro-vdh",
      storage: ["sto-wd-sn580-1tb"],
    });
  });

  it("mengabaikan ID dengan kategori yang salah", () => {
    const payload =
      "cpu:gpu-rtx-4060-8gb;mb:cpu-amd-ryzen-5-5600;ram:ram-corsair-16gb-ddr4;sto:cpu-amd-ryzen-5-5600,sto-wd-sn580-1tb,psu-corsair-cx650";
    const decoded = decodeBuild(payload, FIXTURE_DB);

    assert.deepEqual(decoded, {
      ...emptyBuild(),
      ram: "ram-corsair-16gb-ddr4",
      storage: ["sto-wd-sn580-1tb"],
    });
  });

  it("membatasi storage maksimal 3 item valid pada encode maupun decode", () => {
    const overLimitBuild = {
      ...emptyBuild(),
      storage: [
        "sto-wd-sn580-1tb",
        "sto-samsung-870-evo-1tb",
        "sto-seagate-barracuda-2tb",
        "sto-kingston-nv2-500gb",
      ],
    };

    assert.equal(
      encodeBuild(overLimitBuild),
      "sto:sto-wd-sn580-1tb,sto-samsung-870-evo-1tb,sto-seagate-barracuda-2tb"
    );

    const payloadOverLimit =
      "sto:sto-tidak-ada,sto-wd-sn580-1tb,cpu-amd-ryzen-5-5600,sto-samsung-870-evo-1tb,sto-seagate-barracuda-2tb,sto-kingston-nv2-500gb";
    assert.deepEqual(decodeBuild(payloadOverLimit, FIXTURE_DB), {
      ...emptyBuild(),
      storage: [
        "sto-wd-sn580-1tb",
        "sto-samsung-870-evo-1tb",
        "sto-seagate-barracuda-2tb",
      ],
    });

    const multiStoSegments =
      "sto:sto-wd-sn580-1tb,sto-samsung-870-evo-1tb;sto:sto-seagate-barracuda-2tb,sto-kingston-nv2-500gb";
    assert.deepEqual(decodeBuild(multiStoSegments, FIXTURE_DB).storage, [
      "sto-wd-sn580-1tb",
      "sto-samsung-870-evo-1tb",
      "sto-seagate-barracuda-2tb",
    ]);
  });

  it("menerima input #build=..., build=..., URL penuh, dan payload percent-encoded", () => {
    const expected = {
      ...emptyBuild(),
      cpu: "cpu-amd-ryzen-5-5600",
      motherboard: "mb-msi-b550m-pro-vdh",
      storage: ["sto-wd-sn580-1tb", "sto-seagate-barracuda-2tb"],
    };
    const raw =
      "cpu:cpu-amd-ryzen-5-5600;mb:mb-msi-b550m-pro-vdh;sto:sto-wd-sn580-1tb,sto-seagate-barracuda-2tb";

    assert.deepEqual(decodeBuild(`#build=${raw}`, FIXTURE_DB), expected);
    assert.deepEqual(decodeBuild(`build=${raw}`, FIXTURE_DB), expected);
    assert.deepEqual(
      decodeBuild(`https://pcbuilder.example.id/index.html#build=${raw}`, FIXTURE_DB),
      expected
    );
    assert.deepEqual(
      decodeBuild(
        `https://pcbuilder.example.id/?ref=wa#build=${raw}`,
        FIXTURE_DB
      ),
      expected
    );
    assert.deepEqual(
      decodeBuild(`#build=${encodeURIComponent(raw)}`, FIXTURE_DB),
      expected
    );
    assert.deepEqual(
      decodeBuild(
        "#build=cpu:cpu-amd-ryzen-5-5600%3Bmb:mb-msi-b550m-pro-vdh%3Bsto:sto-wd-sn580-1tb%2Csto-seagate-barracuda-2tb",
        FIXTURE_DB
      ),
      expected
    );
    assert.deepEqual(
      decodeBuild(
        "motherboard:mb-msi-b550m-pro-vdh;storage:sto-wd-sn580-1tb;cooler:cool-deepcool-ak400",
        FIXTURE_DB
      ),
      {
        ...emptyBuild(),
        motherboard: "mb-msi-b550m-pro-vdh",
        storage: ["sto-wd-sn580-1tb"],
        cooler: "cool-deepcool-ak400",
      }
    );
  });

  it("menangani hash rusak, bukan string, dan input ekstrem tanpa crash", () => {
    const brokenInputs = [
      null,
      undefined,
      12345,
      {},
      [],
      ";;;:::,,,",
      "tidak-valid-sama-sekali",
      "#",
      "#build=",
      "#other=cpu:cpu-amd-ryzen-5-5600",
      "https://pcbuilder.example.id/#other=123",
      "https://pcbuilder.example.id/?foo=bar",
      "#build=cpu:%E0%A4%A;mb:%ZZ;sto:%",
      "#build=__proto__:cpu-amd-ryzen-5-5600;constructor:mb-msi-b550m-pro-vdh;toString:ram-corsair-16gb-ddr4",
      `#build=${"unknown:abc;".repeat(500)}`,
    ];

    for (const input of brokenInputs) {
      assert.deepEqual(decodeBuild(input, FIXTURE_DB), emptyBuild());
    }

    // Entri valid tidak tertimpa entri rusak/tidak dikenal pada kategori yang sama
    const decoded = decodeBuild(
      "cpu:cpu-amd-ryzen-5-5600;cpu:id-tidak-ada;cpu:gpu-rtx-4060-8gb",
      FIXTURE_DB
    );
    assert.equal(decoded.cpu, "cpu-amd-ryzen-5-5600");
  });
});

describe("buildCodec - buildToHash & extractBuildFromHash", () => {
  it("menghasilkan hash #build=... dan mengekstrak kembali dengan akurat", () => {
    const build = {
      ...emptyBuild(),
      cpu: "cpu-amd-ryzen-5-5600",
      gpu: "gpu-rtx-4060-8gb",
    };

    const hash = buildToHash(build);
    assert.equal(hash, "#build=cpu:cpu-amd-ryzen-5-5600;gpu:gpu-rtx-4060-8gb");
    assert.equal(extractBuildFromHash(hash), encodeBuild(build));
    assert.equal(
      extractBuildFromHash(`https://example.com/rakit/${hash}`),
      encodeBuild(build)
    );
  });

  it("mengembalikan string kosong untuk build kosong atau hash bukan #build=...", () => {
    assert.equal(buildToHash(emptyBuild()), "");
    assert.equal(buildToHash(null), "");

    assert.equal(extractBuildFromHash(""), "");
    assert.equal(extractBuildFromHash("#"), "");
    assert.equal(extractBuildFromHash("#build="), "");
    assert.equal(extractBuildFromHash("#build=   "), "");
    assert.equal(extractBuildFromHash("#section=cpu"), "");
    assert.equal(extractBuildFromHash("build=cpu:cpu-amd-ryzen-5-5600"), "");
    assert.equal(extractBuildFromHash("cpu:cpu-amd-ryzen-5-5600"), "");
    assert.equal(
      extractBuildFromHash("#other=1#build=cpu:cpu-amd-ryzen-5-5600"),
      ""
    );
    assert.equal(extractBuildFromHash(null), "");
    assert.equal(extractBuildFromHash(undefined), "");
    assert.equal(extractBuildFromHash(42), "");
  });
});

describe("storage - saveBuild, loadBuilds, deleteBuild", () => {
  it("menggunakan STORAGE_KEY sesuai kontrak", () => {
    assert.equal(STORAGE_KEY, "pcbuilder_id_saved_builds_v1");
  });

  it("loadBuilds mengembalikan [] ketika storage kosong", () => {
    const mock = createMemoryStorage();
    assert.deepEqual(loadBuilds(mock), []);
  });

  it("saveBuild menyimpan build, sanitasi data, trim nama, dan dapat dimuat kembali", () => {
    const mock = createMemoryStorage();
    const rawBuild = {
      cpu: "  cpu-amd-ryzen-5-5600  ",
      motherboard: "mb-msi-b550m-pro-vdh",
      storage: [
        "sto-wd-sn580-1tb",
        "",
        null,
        "sto-samsung-870-evo-1tb",
        "sto-seagate-barracuda-2tb",
        "sto-kingston-nv2-500gb",
      ],
      unknownField: "diabaikan",
    };

    const res = saveBuild("  Rakitan Gaming 10 Juta  ", rawBuild, mock);
    assert.equal(res.ok, true);
    assert.equal(res.error, null);
    assert.equal(res.builds.length, 1);
    assert.equal(res.builds[0].name, "Rakitan Gaming 10 Juta");
    assert.ok(typeof res.builds[0].updatedAt === "string" && res.builds[0].updatedAt.length > 0);
    assert.deepEqual(res.builds[0].build, {
      cpu: "cpu-amd-ryzen-5-5600",
      motherboard: "mb-msi-b550m-pro-vdh",
      ram: null,
      gpu: null,
      storage: [
        "sto-wd-sn580-1tb",
        "sto-samsung-870-evo-1tb",
        "sto-seagate-barracuda-2tb",
      ],
      psu: null,
      case: null,
      cooler: null,
    });

    // Mutasi objek sumber tidak memengaruhi data tersimpan
    rawBuild.cpu = "berubah";
    rawBuild.storage.push("extra");

    const loaded = loadBuilds(mock);
    assert.deepEqual(loaded, res.builds);
  });

  it("saveBuild memperbarui entri lama jika nama sudah ada", () => {
    const mock = createMemoryStorage();
    const first = { ...emptyBuild(), cpu: "cpu-amd-ryzen-5-5600" };
    const second = { ...emptyBuild(), cpu: "cpu-intel-i5-12400f" };

    saveBuild("Build Kantor", first, mock);
    saveBuild("Build Gaming", first, mock);
    const updated = saveBuild("  Build Kantor  ", second, mock);

    assert.equal(updated.ok, true);
    assert.equal(updated.builds.length, 2);
    const kantor = updated.builds.find((b) => b.name === "Build Kantor");
    assert.ok(kantor);
    assert.equal(kantor.build.cpu, "cpu-intel-i5-12400f");
  });

  it("saveBuild menolak nama kosong atau bukan string tanpa menghapus data lama", () => {
    const mock = createMemoryStorage();
    saveBuild("Build Awal", { ...emptyBuild(), cpu: "cpu-amd-ryzen-5-5600" }, mock);

    for (const badName of ["", "   ", null, undefined, 123]) {
      const res = saveBuild(badName, emptyBuild(), mock);
      assert.equal(res.ok, false);
      assert.ok(typeof res.error === "string" && res.error.length > 0);
      assert.equal(res.builds.length, 1);
      assert.equal(res.builds[0].name, "Build Awal");
    }
  });

  it("deleteBuild menghapus build berdasarkan nama dan menolak nama kosong / tidak ditemukan", () => {
    const mock = createMemoryStorage();
    saveBuild("Build A", { ...emptyBuild(), cpu: "cpu-amd-ryzen-5-5600" }, mock);
    saveBuild("Build B", { ...emptyBuild(), cpu: "cpu-intel-i5-12400f" }, mock);

    const missing = deleteBuild("Build Tidak Ada", mock);
    assert.equal(missing.ok, false);
    assert.ok(typeof missing.error === "string" && missing.error.length > 0);
    assert.equal(missing.builds.length, 2);

    const emptyName = deleteBuild("   ", mock);
    assert.equal(emptyName.ok, false);
    assert.equal(emptyName.builds.length, 2);

    const deleted = deleteBuild("  Build A ", mock);
    assert.equal(deleted.ok, true);
    assert.equal(deleted.error, null);
    assert.equal(deleted.builds.length, 1);
    assert.equal(deleted.builds[0].name, "Build B");
    assert.equal(loadBuilds(mock).length, 1);
  });

  it("menangani JSON korup dan entri rusak di localStorage tanpa crash", () => {
    const corruptSyntax = createMemoryStorage({
      [STORAGE_KEY]: "{ini bukan json valid",
    });
    assert.deepEqual(loadBuilds(corruptSyntax), []);

    // saveBuild dapat pulih dari JSON korup
    const recovered = saveBuild(
      "Build Baru",
      { ...emptyBuild(), cpu: "cpu-amd-ryzen-5-5600" },
      corruptSyntax
    );
    assert.equal(recovered.ok, true);
    assert.equal(recovered.builds.length, 1);

    const nonArrayJson = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({ bukan: "array" }),
    });
    assert.deepEqual(loadBuilds(nonArrayJson), []);

    const mixedEntries = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify([
        null,
        42,
        { name: "   ", build: {} },
        {
          name: "Valid Build",
          build: {
            cpu: "cpu-amd-ryzen-5-5600",
            storage: ["sto-wd-sn580-1tb", 999, "sto-samsung-870-evo-1tb", "sto-seagate-barracuda-2tb", "sto-kingston-nv2-500gb"],
          },
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        {
          name: "Valid Build",
          build: { cpu: "cpu-intel-i5-12400f" },
          updatedAt: "2026-01-02T00:00:00.000Z",
        },
      ]),
    });
    const loadedMixed = loadBuilds(mixedEntries);
    assert.equal(loadedMixed.length, 1);
    assert.equal(loadedMixed[0].name, "Valid Build");
    assert.deepEqual(loadedMixed[0].build.storage, [
      "sto-wd-sn580-1tb",
      "sto-samsung-870-evo-1tb",
      "sto-seagate-barracuda-2tb",
    ]);
  });

  it("menangani localStorage yang tidak tersedia (null/tidak valid) tanpa crash", () => {
    const throwingGetterStorage = {
      get getItem() {
        throw new Error("Blocked storage getter");
      },
    };

    assert.deepEqual(loadBuilds(null), []);
    assert.deepEqual(loadBuilds({}), []);
    assert.deepEqual(loadBuilds(throwingGetterStorage), []);

    const saveRes = saveBuild("Test", emptyBuild(), null);
    assert.equal(saveRes.ok, false);
    assert.ok(typeof saveRes.error === "string" && saveRes.error.length > 0);
    assert.deepEqual(saveRes.builds, []);

    const delRes = deleteBuild("Test", null);
    assert.equal(delRes.ok, false);
    assert.ok(typeof delRes.error === "string" && delRes.error.length > 0);
    assert.deepEqual(delRes.builds, []);
  });

  it("menangani localStorage yang melempar SecurityError dan QuotaExceededError", () => {
    const blockedStorage = {
      getItem() {
        const err = new Error("Access denied");
        err.name = "SecurityError";
        throw err;
      },
      setItem() {
        const err = new Error("Access denied");
        err.name = "SecurityError";
        throw err;
      },
    };

    assert.deepEqual(loadBuilds(blockedStorage), []);

    const blockedSave = saveBuild("Build Aman", emptyBuild(), blockedStorage);
    assert.equal(blockedSave.ok, false);
    assert.ok(typeof blockedSave.error === "string" && blockedSave.error.length > 0);
    assert.deepEqual(blockedSave.builds, []);

    const blockedDelete = deleteBuild("Build Aman", blockedStorage);
    assert.equal(blockedDelete.ok, false);
    assert.ok(typeof blockedDelete.error === "string" && blockedDelete.error.length > 0);
    assert.deepEqual(blockedDelete.builds, []);

    const quotaStorage = {
      getItem() {
        return JSON.stringify([
          {
            name: "Existing",
            build: emptyBuild(),
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ]);
      },
      setItem() {
        const err = new Error("Quota exceeded");
        err.name = "QuotaExceededError";
        throw err;
      },
    };

    const quotaSave = saveBuild("Penuh", emptyBuild(), quotaStorage);
    assert.equal(quotaSave.ok, false);
    assert.match(quotaSave.error, /penuh/i);
    assert.equal(quotaSave.builds.length, 1);
    assert.equal(quotaSave.builds[0].name, "Existing");

    const quotaDelete = deleteBuild("Existing", quotaStorage);
    assert.equal(quotaDelete.ok, false);
    assert.match(quotaDelete.error, /penuh/i);
    assert.equal(quotaDelete.builds.length, 1);
  });

  it("mendukung round-trip opsional monitor (mon:) di buildCodec dan storage tanpa merusak kompatibilitas 8-key lama", () => {
    const setupWithMonitor = {
      ...emptyBuild(),
      cpu: "cpu-amd-ryzen-5-5600",
      gpu: "gpu-rtx-4060-8gb",
      monitor: "mon-msi-qd-oled-27",
    };

    const encoded = encodeBuild(setupWithMonitor);
    assert.equal(
      encoded,
      "cpu:cpu-amd-ryzen-5-5600;gpu:gpu-rtx-4060-8gb;mon:mon-msi-qd-oled-27"
    );
    assert.deepEqual(decodeBuild(`#build=${encoded}`, FIXTURE_DB), setupWithMonitor);

    const mock = createMemoryStorage();
    const saved = saveBuild("Setup OLED", setupWithMonitor, mock);
    assert.equal(saved.ok, true);
    assert.equal(saved.builds[0].build.monitor, "mon-msi-qd-oled-27");
    assert.equal(loadBuilds(mock)[0].build.monitor, "mon-msi-qd-oled-27");
  });
});
