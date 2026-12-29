export type GfxPreset = "low" | "high" | "extreme" | "realistic";
export type GfxMode = "auto" | GfxPreset;

export interface GfxProfile {
  id: GfxPreset;
  label: string;
  desc: string;
  prMax: number;
  prMin: number;
  postLevel: 0 | 1 | 2;
  samples: 0 | 2 | 4;
  shadows: boolean;
  shadowSize: 512 | 1024 | 2048 | 4096;
  shadowTrees: boolean;
  shadowEvery: number;
  chunkRadius: number;
  treeRadius: number;
  grassMax: number;
  grassRadius: number;
  grassStep: number;
  grassShadow: boolean;
  farSimple: boolean;
  wallBump: boolean;
  hiTexSize: 256 | 512 | 1024;
  loTexSize: 128 | 256 | 512;
  anisotropy: 1 | 2 | 4 | 8;
  maxAgents: number;
  exposure: number;
  fogScale: number;
  alphaToCoverage: boolean;
  bloomBoost: number;
  satBoost: number;
}

export const GFX_PROFILES: Record<GfxPreset, GfxProfile> = {
  low: {
    id: "low",
    label: "Rendah",
    desc: "Paling ringan dan mulus untuk HP kentang / RAM kecil",
    prMax: 0.9,
    prMin: 0.55,
    postLevel: 0,
    samples: 0,
    shadows: false,
    shadowSize: 512,
    shadowTrees: false,
    shadowEvery: 0,
    chunkRadius: 2.5,
    treeRadius: 1.5,
    grassMax: 850,
    grassRadius: 13,
    grassStep: 0.9,
    grassShadow: false,
    farSimple: true,
    wallBump: false,
    hiTexSize: 256,
    loTexSize: 128,
    anisotropy: 1,
    maxAgents: 18,
    exposure: 1.0,
    fogScale: 1.32,
    alphaToCoverage: false,
    bloomBoost: 0,
    satBoost: 1.05,
  },
  high: {
    id: "high",
    label: "Tinggi",
    desc: "Seimbang: tajam, bayangan halus, hemat baterai",
    prMax: 1.25,
    prMin: 0.72,
    postLevel: 1,
    samples: 0,
    shadows: true,
    shadowSize: 1024,
    shadowTrees: false,
    shadowEvery: 2,
    chunkRadius: 3.6,
    treeRadius: 2.2,
    grassMax: 2200,
    grassRadius: 18,
    grassStep: 0.7,
    grassShadow: false,
    farSimple: true,
    wallBump: true,
    hiTexSize: 512,
    loTexSize: 256,
    anisotropy: 2,
    maxAgents: 34,
    exposure: 0.94,
    fogScale: 1.05,
    alphaToCoverage: false,
    bloomBoost: 0.08,
    satBoost: 1.08,
  },
  extreme: {
    id: "extreme",
    label: "Ekstrem",
    desc: "Jarak pandang luas, rumput lebat, bayangan & MSAA",
    prMax: 1.75,
    prMin: 0.95,
    postLevel: 2,
    samples: 2,
    shadows: true,
    shadowSize: 2048,
    shadowTrees: true,
    shadowEvery: 1,
    chunkRadius: 4.8,
    treeRadius: 3.0,
    grassMax: 4200,
    grassRadius: 24,
    grassStep: 0.56,
    grassShadow: true,
    farSimple: false,
    wallBump: true,
    hiTexSize: 1024,
    loTexSize: 256,
    anisotropy: 4,
    maxAgents: 50,
    exposure: 0.94,
    fogScale: 0.92,
    alphaToCoverage: true,
    bloomBoost: 0.1,
    satBoost: 1.11,
  },
  realistic: {
    id: "realistic",
    label: "Realistis",
    desc: "Kualitas sinematik: HDR penuh, AO, sinar matahari & bayangan 4K",
    prMax: 2.0,
    prMin: 1.0,
    postLevel: 2,
    samples: 4,
    shadows: true,
    shadowSize: 4096,
    shadowTrees: true,
    shadowEvery: 1,
    chunkRadius: 5.6,
    treeRadius: 3.6,
    grassMax: 5200,
    grassRadius: 27,
    grassStep: 0.52,
    grassShadow: true,
    farSimple: false,
    wallBump: true,
    hiTexSize: 1024,
    loTexSize: 512,
    anisotropy: 8,
    maxAgents: 64,
    exposure: 1.0,
    fogScale: 0.8,
    alphaToCoverage: true,
    bloomBoost: 0.14,
    satBoost: 1.15,
  },
};

export const GFX_OPTIONS: [GfxMode, string][] = [
  ["auto", "Otomatis"],
  ["low", "Rendah"],
  ["high", "Tinggi"],
  ["extreme", "Ekstrem"],
  ["realistic", "Realistis"],
];

export const GFX_SAVE_KEY = "kuta-selatan-gfx-v1";

export function resolveAutoPreset(opts: {
  mobile: boolean;
  isSoftwareGl: boolean;
  deviceMemory?: number;
  cores?: number;
}): GfxPreset {
  if (opts.isSoftwareGl) return "low";
  const mem = opts.deviceMemory ?? 0;
  const cores = opts.cores ?? 0;
  if (opts.mobile) {
    if ((mem > 0 && mem <= 4) || (cores > 0 && cores <= 6)) return "low";
    return "high";
  }
  if (mem > 0 && mem <= 4) return "high";
  return "extreme";
}

export function getActiveProfile(
  mode: GfxMode,
  env: { mobile: boolean; isSoftwareGl: boolean; deviceMemory?: number; cores?: number }
): GfxProfile {
  const preset = mode === "auto" ? resolveAutoPreset(env) : mode;
  return GFX_PROFILES[preset];
}

export function stepDynamicRatio(
  current: number,
  fps: number,
  profile: GfxProfile,
  dpr: number
): number {
  const hi = Math.min(Math.max(dpr, 1), profile.prMax);
  const lo = Math.min(hi, profile.prMin);
  if (fps < 32 && current > lo) return Math.max(lo, current * 0.88);
  if (fps > 55 && current < hi) return Math.min(hi, current * 1.06);
  return current;
}

export function loadGfxMode(): GfxMode {
  try {
    const v = localStorage.getItem(GFX_SAVE_KEY);
    if (v === "auto" || v === "low" || v === "high" || v === "extreme" || v === "realistic") return v;
  } catch { /* penyimpanan tidak tersedia */ }
  return "auto";
}

export function saveGfxMode(mode: GfxMode) {
  try {
    localStorage.setItem(GFX_SAVE_KEY, mode);
  } catch { /* mode privat */ }
}
