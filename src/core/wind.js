// Wiatr wzdluz stoku: + pod narty (niesie), - w plecy. Zmienia sie w czasie i wzdluz zeskoku.
import { createRng } from './rng.js';

export function createWind(hill, seed, strength = 1) {
  const rng = createRng(seed);
  const mean = (hill.windBase + rng.gauss() * 0.45) * strength;
  const waves = [0.19, 0.47, 1.1, 2.3].map((f, i) => ({
    f: f * rng.range(0.8, 1.2), phase: rng.range(0, 6.28), k: rng.range(0.01, 0.04), amp: [0.55, 0.4, 0.22, 0.12][i],
  }));
  return {
    mean,
    at(t, x = 0) {
      let g = 0;
      for (const w of waves) g += w.amp * Math.sin(6.283 * w.f * t + w.phase + x * w.k);
      return mean + g * hill.gust * strength;
    },
  };
}
export const calm = { mean: 0, at: () => 0 };

/** Ustawienia edytora: base/gust w m/s, tempo = szybkosc zmian, profile = korekta w 5 punktach od progu do HS. */
export const DEFAULT_WIND = { base: 0.5, gust: 0.6, tempo: 1, profile: [0, 0, 0, 0, 0] };
export const WIND_PRESETS = {
  'Cisza': { base: 0, gust: 0, tempo: 1, profile: [0, 0, 0, 0, 0] },
  'Równy pod narty': { base: 1.5, gust: 0.2, tempo: 0.6, profile: [0, 0, 0, 0, 0] },
  'W plecy': { base: -1.4, gust: 0.4, tempo: 0.8, profile: [0, 0, 0, 0, 0] },
  'Halny': { base: 0.8, gust: 1.8, tempo: 1.5, profile: [-0.8, 0.6, 1.2, 0.2, -1] },
  'Komin na dole': { base: 0, gust: 0.4, tempo: 0.8, profile: [-1, -0.5, 0.4, 1.6, 2.2] },
};
export function windProfile(profile, k) {
  const p = Math.max(0, Math.min(1, k)) * (profile.length - 1), i = Math.min(Math.floor(p), profile.length - 2);
  const t = p - i, e = t * t * (3 - 2 * t);
  return profile[i] + (profile[i + 1] - profile[i]) * e;
}
// --- chory wiatr ---
export const WILD_LIMITS = { along: 40, up: 30, spots: 5, power: 30, width: [6, 80], reach: [20, 250] };
/** along: dodatkowo wzdluz stoku, up: pion wszedzie, spots: kominy (power > 0) i dociski (power < 0). at: ulamek drogi do HS. */
export const DEFAULT_WILD = { on: false, along: 0, up: 0, spots: [] };
export const WILD_PRESETS = {
  'Wystrzał z progu': { along: 0, up: 0, spots: [{ at: 0.16, width: 30, power: 30, reach: 200 }] },
  'Walec na zeskoku': { along: 0, up: 0, spots: [{ at: 0.45, width: 25, power: -28, reach: 120 }] },
  'Pralka': { along: 0, up: 0, spots: [{ at: 0.15, width: 16, power: 22, reach: 90 }, { at: 0.4, width: 16, power: -20, reach: 90 }, { at: 0.65, width: 16, power: 24, reach: 90 }, { at: 0.9, width: 16, power: -22, reach: 90 }] },
  'Winda': { along: 0, up: 17, spots: [] },
  'Huragan w twarz': { along: 12, up: 0, spots: [] },
  'Kop w plecy': { along: -14, up: 0, spots: [] },
};
const num = (v, lo, hi, def) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def);
/** Doprowadza zapis albo wklejony kod do bezpiecznych wartosci. */
export function cleanWild(w = {}) {
  const L = WILD_LIMITS;
  return {
    on: !!w.on, along: num(w.along, -L.along, L.along, 0), up: num(w.up, -L.up, L.up, 0),
    spots: (Array.isArray(w.spots) ? w.spots : []).slice(0, L.spots).map((s) => ({
      at: num(s?.at, 0, 1.3, 0.5), width: num(s?.width, ...L.width, 20), power: num(s?.power, -L.power, L.power, 15), reach: num(s?.reach, ...L.reach, 100),
    })),
  };
}
const fade = (v, from, to) => { const t = Math.max(0, Math.min(1, (to - v) / (to - from))); return t * t * (3 - 2 * t); };

export function createCustomWind(hill, cfg, seed) {
  const rng = createRng(seed);
  const waves = [0.19, 0.47, 1.1, 2.3].map((f, i) => ({ f: f * cfg.tempo, phase: rng.range(0, 6.28), k: rng.range(0.01, 0.04), amp: [0.55, 0.4, 0.22, 0.12][i] }));
  const end = hill.xAt(hill.HS);
  const usual = cfg.base + cfg.profile.reduce((a, b) => a + b, 0) / cfg.profile.length;
  const usualAt = (t, x) => {
    let g = 0;
    for (const w of waves) g += w.amp * Math.sin(6.283 * w.f * t + w.phase + x * w.k);
    return cfg.base + windProfile(cfg.profile, x / end) + g * cfg.gust;
  };
  if (!cfg.wild?.on) return { mean: usual, at: (t, x = 0) => usualAt(t, x) };

  const wild = cleanWild(cfg.wild), ceiling = 80 + hill.HS * 0.4;
  const spots = wild.spots.map((s) => ({ ...s, x: s.at * end }));
  return {
    wild: true,
    mean: usual + wild.along,
    gateMean: usual, // jury ustawia belke tak, jakby chorego wiatru nie bylo
    at: (t, x = 0, h = 0) => usualAt(t, x) + wild.along * (0.25 + 0.75 * fade(h, ceiling * 0.5, ceiling)),
    // za skocznia i nad pulapem prady gasna, wiec skoczek zawsze wraca na ziemie
    up(t, x, h) {
      let v = wild.up * fade(x, end * 1.3, end * 1.8) * fade(h, ceiling * 0.5, ceiling);
      for (const s of spots) v += s.power * Math.exp(-(((x - s.x) / s.width) ** 2)) * fade(h, s.reach * 0.6, s.reach);
      return v;
    },
  };
}
