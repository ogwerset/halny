// Wiatr wzdluz stoku: + pod narty (niesie), - w plecy. Zmienia sie w czasie i wzdluz zeskoku.
import { createRng } from './rng.js';

/**
 * Zawirowania w poprzek wiatru: up w pionie, side na boki (+ w prawo od skoczka), m/s. Skoczek przelatuje przez nie z predkoscia 25 m/s, wiec o tym, co czuje, decyduje polozenie wiru, a nie czas.
 * size: podmuchy skoczni (m/s). Losowane po falach glownego wiatru, dlatego ten sam numer daje ten sam wiatr wzdluz stoku co zawsze.
 */
function createEddies(rng, size) {
  const waves = (list) => list.map(([amp, hz, metres]) => ({ amp: amp * size, f: 6.283 * hz * rng.range(0.8, 1.2), k: (6.283 / metres) * rng.range(0.8, 1.2), p: rng.range(0, 6.28) }));
  const rise = waves([[0.34, 0.11, 47], [0.24, 0.3, 21], [0.12, 0.7, 11]]), slip = waves([[0.6, 0.07, 90], [0.4, 0.23, 33], [0.18, 0.6, 14]]);
  const sum = (list, t, x) => list.reduce((v, w) => v + w.amp * Math.sin(w.f * t + w.k * x + w.p), 0);
  const free = (h) => Math.min(1, 0.25 + h / 4); // przy samym sniegu powietrze nie ma dokad uciec w gore ani w dol
  return { up: (t, x = 0, h = 4) => free(h) * sum(rise, t, x), side: (t, x = 0) => sum(slip, t, x) };
}

export function createWind(hill, seed, strength = 1) {
  const rng = createRng(seed);
  const mean = (hill.windBase + rng.gauss() * 0.45) * strength;
  const waves = [0.19, 0.47, 1.1, 2.3].map((f, i) => ({
    f: f * rng.range(0.8, 1.2), phase: rng.range(0, 6.28), k: rng.range(0.01, 0.04), amp: [0.55, 0.4, 0.22, 0.12][i],
  }));
  return {
    mean, ...createEddies(rng, hill.gust * strength),
    at(t, x = 0) {
      let g = 0;
      for (const w of waves) g += w.amp * Math.sin(6.283 * w.f * t + w.phase + x * w.k);
      return mean + g * hill.gust * strength;
    },
  };
}
/**
 * Wiatr w ciagu zawodow powoli sie zmienia, bo po zachodzie slonca albo za chmura stok wieje inaczej. Zwraca wiatr na jeden skok, ktory zaczyna sie w chwili time (s od poczatku konkursu).
 * Same podmuchy zostaja takie, jak w wind.
 */
export function windDuring(hill, wind, seed, time) {
  const rng = createRng(seed ^ 0x2f6e), size = hill.giant ? 0.18 : 0.28; // m/s
  let off = 0; for (const [minutes, k] of [[16, 1], [6.5, 0.7]]) { const phase = rng.range(0, 6.28); off += k * size * (Math.sin((6.283 * time) / (minutes * 60) + phase) - Math.sin(phase)); } // jury ustawia belke przed pierwszym skokiem, wiec tam zmiana jest zerowa
  return { ...wind, mean: wind.mean + off, gateMean: wind.gateMean ?? wind.mean, at: (t, x, high) => wind.at(t, x, high) + off };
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
// --- kominy i huragan: czesc edytora, w ktorej wieje mocniej niz na prawdziwej skoczni ---
export const WILD_LIMITS = { along: 40, up: 30, side: 25, spots: 5, power: 30, width: [6, 80], reach: [20, 250] };
/** along: dodatkowo wzdluz stoku, up: pion wszedzie, side: na boki (tylko gdy wieje, + w prawo od skoczka), spots: kominy (power > 0) i dociski (power < 0). at: ulamek drogi do HS. */
export const DEFAULT_WILD = { on: false, along: 0, up: 0, spots: [] };
export const WILD_PRESETS = {
  'Wystrzał z progu': { along: 0, up: 0, spots: [{ at: 0.16, width: 30, power: 30, reach: 200 }] },
  'Walec na zeskoku': { along: 0, up: 0, spots: [{ at: 0.45, width: 25, power: -28, reach: 120 }] },
  'Pralka': { along: 0, up: 0, spots: [{ at: 0.15, width: 16, power: 22, reach: 90 }, { at: 0.4, width: 16, power: -20, reach: 90 }, { at: 0.65, width: 16, power: 24, reach: 90 }, { at: 0.9, width: 16, power: -22, reach: 90 }] },
  'Winda': { along: 0, up: 17, spots: [] },
  'Huragan w twarz': { along: 12, up: 0, spots: [] },
  'Kop w plecy': { along: -14, up: 0, spots: [] },
};
/**
 * Ponad skale: osobny przelacznik (mad), dzieki ktoremu zwykly chory wiatr, stare zapisy i kody H1 zostaja bez zmian.
 * Punkt odniesienia: halny na Kasprowym w 1968 r. mial w porywach okolo 80 m/s. side: na boki, + w prawo od skoczka.
 */
export const MAD_LIMITS = { along: 90, up: 60, side: 50, spots: 5, power: 80, width: [6, 120], reach: [20, 400] };
export const MAD_PRESETS = {
  'Rakieta i młot': { along: 0, up: 0, side: 0, spots: [{ at: 0.2, width: 30, power: 70, reach: 260 }, { at: 0.75, width: 60, power: -75, reach: 400 }] },
  'Kafar': { along: 0, up: 0, side: 0, spots: [{ at: 0.4, width: 70, power: -70, reach: 300 }] },
  'Taran z boku': { along: 0, up: 0, side: 45, spots: [{ at: 0.2, width: 30, power: 35, reach: 120 }] },
  'Orkan w plecy': { along: -60, up: 12, side: -18, spots: [] },
  'Armagedon': { along: 8, up: 0, side: -42, spots: [{ at: 0.12, width: 20, power: 60, reach: 200 }, { at: 0.4, width: 18, power: -55, reach: 250 }, { at: 0.65, width: 18, power: 70, reach: 250 }, { at: 0.95, width: 40, power: -80, reach: 400 }] },
};
/** Gotowy chory wiatr po nazwie, takze ponad skale: same kominy i huragan, bez zwyklego wiatru pod spodem. */
export const wildWind = (name) => ({ base: 0, gust: 0.4, tempo: 1, profile: [0, 0, 0, 0, 0], wild: { ...(WILD_PRESETS[name] ?? { ...MAD_PRESETS[name], mad: true }), on: true } });
export const WIND_LIMITS = { base: [-4, 4], gust: [0, 3], tempo: [0.2, 3], point: [-3, 3] };
const num = (v, lo, hi, def) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def);
/** Trzy sily wlasnego wiatru: [id, nazwa, do ilu m/s wieje wzdluz stoku]. */
export const STRENGTHS = [['zwykly', 'Zwykły', WIND_LIMITS.base[1]], ['mocny', 'Mocny', WILD_LIMITS.along], ['ultra', 'Ultra', MAD_LIMITS.along]];
export const strengthOf = (wind) => (!wind.wild?.on ? 'zwykly' : wind.wild.mad ? 'ultra' : 'mocny');
/** Gotowe wiatry tej sily: [nazwa, ustawienia]. */
export const readyWinds = (strength) => (strength === 'zwykly' ? Object.keys(WIND_PRESETS).map((n) => [n, { ...WIND_PRESETS[n], wild: { ...DEFAULT_WILD } }]) : Object.keys(strength === 'ultra' ? MAD_PRESETS : WILD_PRESETS).map((n) => [n, wildWind(n)]));
/** Doprowadza zapis albo wklejony kod do bezpiecznych wartosci. */
export function cleanWild(w = {}) {
  const mad = !!w.mad, L = mad ? MAD_LIMITS : WILD_LIMITS, side = num(w.side, -L.side, L.side, 0);
  return {
    on: !!w.on, ...(mad && { mad }), ...((mad || side !== 0) && { side }), along: num(w.along, -L.along, L.along, 0), up: num(w.up, -L.up, L.up, 0),
    spots: (Array.isArray(w.spots) ? w.spots : []).slice(0, L.spots).map((s) => ({
      at: num(s?.at, 0, 1.3, 0.5), width: num(s?.width, ...L.width, 20), power: num(s?.power, -L.power, L.power, 15), reach: num(s?.reach, ...L.reach, 100),
    })),
  };
}
/** Kompletne, bezpieczne ustawienia edytora z czegokolwiek: starego zapisu, kodu od kolegi, niczego. */
export function cleanWind(w) {
  const L = WIND_LIMITS, D = DEFAULT_WIND, c = w ?? {};
  return {
    base: num(c.base, ...L.base, D.base), gust: num(c.gust, ...L.gust, D.gust), tempo: num(c.tempo, ...L.tempo, D.tempo),
    profile: D.profile.map((d, i) => num(c.profile?.[i], ...L.point, d)), wild: cleanWild(c.wild ?? {}),
  };
}
/** Wiatr wzdluz stoku jako jedna liczba: przy kominach i huraganie zwykla sila (base) przechodzi do along, wiec nie ma dwoch suwakow od tego samego. */
export function joined(wind) {
  const w = cleanWind(wind); if (!w.wild.on || !w.base) return w;
  return { ...w, base: 0, wild: cleanWild({ ...w.wild, along: w.wild.along + w.base }) };
}
/** Krotki kod do wyslania: same liczby, bez niczego o graczu. */
export function windCode(wind) {
  const w = cleanWind(wind), r = (v) => Math.round(v * 100) / 100;
  const list = [w.base, w.gust, w.tempo, ...w.profile, w.wild.on ? 1 : 0, w.wild.along, w.wild.up, ...('side' in w.wild ? [w.wild.side] : []), ...w.wild.spots.flatMap((s) => [s.at, s.width, s.power, s.reach])];
  return `${w.wild.mad ? 'H2' : 'side' in w.wild ? 'H3' : 'H1'}_${list.map(r).join('_')}`; // H2 (ponad skale) i H3 (zwykla skala) maja jedna liczbe wiecej: wiatr z boku
}
/** Ten sam wiatr daje ten sam napis, chocby byl zapisany inaczej: przy zwyklej sile kominy i huragan sie nie licza. */
export const windPrint = (wind) => { const w = joined(wind); return windCode(w.wild.on ? w : { ...w, wild: DEFAULT_WILD }); };
/** Nazwa wlasnego wiatru do etykiety: gotowy zestaw albo sama sila. */
export function windName(wind) {
  const now = windPrint(wind), strength = strengthOf(wind);
  return readyWinds(strength).find(([, w]) => windPrint(w) === now)?.[0] ?? STRENGTHS.find(([id]) => id === strength)[1];
}
/** Wiatry do wyboru jednym ruchem: pogoda skoczni, to, co teraz ustawione, zapisane zestawy i gotowe wiatry tej samej sily. wind: { on, ...ustawienia }, sets: [{ name, wind }] -> [{ name, wind, now }], wind null: pogoda skoczni */
export function windList(wind, sets = []) {
  const own = windPrint(wind), out = [{ name: 'Pogoda skoczni', wind: null, now: !wind.on }], add = (name, w) => { const print = windPrint(w), had = out.find((x) => x.print === print); if (!had) out.push({ name, wind: w, print, now: !!wind.on && print === own }); };
  for (const s of sets) add(s.name, s.wind);
  for (const [name, w] of readyWinds(strengthOf(wind))) add(name, w);
  if (!out.some((x) => x.print === own)) out.splice(1, 0, { name: 'Twój wiatr', wind: cleanWind(wind), print: own, now: !!wind.on });
  return out;
}
/** Ustawienia z kodu albo null, gdy to nie jest kod wiatru. */
export function windFromCode(code) {
  const [tag, ...rest] = String(code).trim().split('_'), n = rest.map(Number), mad = tag === 'H2', aside = mad || tag === 'H3', first = aside ? 12 : 11;
  if ((tag !== 'H1' && !aside) || n.length < first || (n.length - first) % 4 || rest.some((v) => v === '') || n.some((v) => !Number.isFinite(v))) return null;
  const spots = [];
  for (let i = first; i < n.length; i += 4) spots.push({ at: n[i], width: n[i + 1], power: n[i + 2], reach: n[i + 3] });
  return cleanWind({ base: n[0], gust: n[1], tempo: n[2], profile: n.slice(3, 8), wild: { on: n[8] === 1, along: n[9], up: n[10], spots, ...(mad && { mad }), ...(aside && { side: n[11] }) } });
}
const fade = (v, from, to) => { const t = Math.max(0, Math.min(1, (to - v) / (to - from))); return t * t * (3 - 2 * t); };

/** Wiatr z edytora. custom: tryb "wlasny wiatr" z osobnymi rekordami; wild: do tego kominy albo huragan, wiec lagodniejsze zasady ladowania. */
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
  const eddies = createEddies(rng, cfg.gust);
  if (!cfg.wild?.on) return { custom: true, mean: usual, ...eddies, at: (t, x = 0) => usualAt(t, x) };

  const wild = cleanWild(cfg.wild), { mad } = wild, tilt = !!(mad || wild.side), ceiling = mad ? 160 + hill.HS * 0.6 : 80 + hill.HS * 0.4;
  const spots = wild.spots.map((s) => ({ ...s, x: s.at * end }));
  return {
    custom: true, wild: true, ...(mad && { mad }), ...(tilt && { tilt }), // tilt: wiatr z boku jest dosc mocny, zeby przechylic takze skoczka bez steru na boki
    side: tilt ? (t, x = 0, h = 0) => eddies.side(t, x) + wild.side * (0.78 + 0.22 * Math.sin(1.9 * t + x * 0.021 + waves[0].phase)) * fade(h, ceiling * 0.5, ceiling) : eddies.side,
    mean: usual + wild.along,
    gateMean: usual, // jury ustawia belke tak, jakby kominow i huraganu nie bylo
    at: (t, x = 0, h = 0) => usualAt(t, x) + wild.along * (0.25 + 0.75 * fade(h, ceiling * 0.5, ceiling)),
    // za skocznia i nad pulapem prady gasna, wiec skoczek zawsze wraca na ziemie
    up(t, x, h) {
      let v = wild.up * fade(x, end * 1.3, end * 1.8) * fade(h, ceiling * 0.5, ceiling);
      for (const s of spots) v += s.power * Math.exp(-(((x - s.x) / s.width) ** 2)) * fade(h, s.reach * 0.6, s.reach);
      return v;
    },
  };
}
