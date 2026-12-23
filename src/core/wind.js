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
export function createCustomWind(hill, cfg, seed) {
  const rng = createRng(seed);
  const waves = [0.19, 0.47, 1.1, 2.3].map((f, i) => ({ f: f * cfg.tempo, phase: rng.range(0, 6.28), k: rng.range(0.01, 0.04), amp: [0.55, 0.4, 0.22, 0.12][i] }));
  const end = hill.xAt(hill.HS);
  const mean = cfg.base + cfg.profile.reduce((a, b) => a + b, 0) / cfg.profile.length;
  return {
    mean,
    at(t, x = 0) {
      let g = 0;
      for (const w of waves) g += w.amp * Math.sin(6.283 * w.f * t + w.phase + x * w.k);
      return cfg.base + windProfile(cfg.profile, x / end) + g * cfg.gust;
    },
  };
}
