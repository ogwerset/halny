// Trwaly zapis w przegladarce; brak localStorage nie psuje gry.
import { DEFAULT_WIND, DEFAULT_WILD, MAD_PRESETS, cleanWind, wildWind, windCode } from '../core/wind.js';
import { BASE_ASSIST } from '../core/tuning.js';
import { shellOf } from './kolory.js';
const KEY = 'halny-save-v1';
const VERSION = 3, OLD_ASSIST = 0.35, OLD_CAMERAS = ['side', 'tower', 'visor', 'runout', 'side', 'director']; // do wersji 2 zapis trzymal numer; zero to dawna kamera domyslna, wiec dostaje nowa
const SUIT = '#c9401b', TRIM = '#15263d', LOUD = '#ff6a3d', PALE = '#16324f'; // glebsza pomarancz i granat jak na prawdziwych strojach; LOUD i PALE to dawne barwy domyslne
const BASE = { v: VERSION, name: 'Ty', suit: SUIT, trim: TRIM, helmet: SUIT, helmetArt: 'fala', goggles: 'zar', skis: 'r1', assist: BASE_ASSIST, control: 'simple', physics: 'normal', hints: true, streams: true, rivals: 'all', holes: true, breaks: true, damage: true, calm: null, quality: 'auto', step: null, camera: 'side', zoom: {}, hill: 'krucza-gran', best: {}, cup: null, wind: { on: false, ...DEFAULT_WIND, wild: DEFAULT_WILD }, windSets: [] };

/** Rekordy z wlasnym wiatrem, w trybie arcade i w trudnym sterowaniu trzymamy osobno, zwyklych nic nie rusza. */
export const recordKey = (hillId, own, { pro = false, arcade = false } = {}) => `${hillId}${own ? ':wlasny' : ''}${arcade ? ':arcade' : ''}${pro ? ':trudny' : ''}`;
const LONG_AGO = ':chory'; // tak do wersji 2 nazywaly sie rekordy z edytora
/** Dawne rekordy z edytora przechodza pod nowa nazwe, a gdy sa oba, zostaje lepszy. */
function renamed(best) {
  const out = {};
  for (const [k, v] of Object.entries(best ?? {})) { const name = k.replace(LONG_AGO, ':wlasny'); out[name] = Math.max(out[name] ?? 0, v); }
  return out;
}
/** Jak gra ten gracz: dwie niezalezne decyzje z menu. */
export const modeOf = (save) => ({ pro: save.control === 'hard', arcade: save.physics === 'arcade' });

/** Co wolno zniszczyc w skoku tego gracza (RUIN w core/wreck.js). */
export const ruinOf = ({ holes, breaks, damage }) => ({ holes, breaks, damage });

/** Wiatr ponad limit: '' wylaczony, nazwa zestawu albo 'reczny', gdy gracz ustawil go sam w edytorze. */
export function madName({ wind }) {
  if (!wind.on || !wind.wild.on || !wind.wild.mad) return '';
  const now = windCode(wind); return Object.keys(MAD_PRESETS).find((n) => windCode(wildWind(n)) === now) ?? 'reczny';
}
/** Wlacza zestaw ponad limit albo ('') wraca do wiatru, ktory gracz mial przedtem: trzyma go calm. */
export function setMad(save, name) {
  if (!name) { save.wind = save.calm ?? { ...structuredClone(DEFAULT_WIND), on: false, wild: structuredClone(DEFAULT_WILD) }; save.calm = null; return; }
  if (!madName(save)) save.calm = structuredClone(save.wind);
  save.wind = { on: true, ...cleanWind(wildWind(name)) };
}

/** Stare zapisy: kto nie ruszal suwaka asysty albo kamery, dostaje nowa wartosc domyslna. */
export function upgrade(s) {
  if (s.v === VERSION) return s;
  const { assist, camera, ...rest } = s;
  return {
    ...rest, ...(assist === undefined || (s.v !== 2 && assist === OLD_ASSIST) ? {} : { assist }),
    ...(rest.best ? { best: renamed(rest.best) } : {}),
    camera: typeof camera === 'string' ? camera : OLD_CAMERAS[camera] ?? BASE.camera, v: VERSION,
  };
}
export function read(json) {
  const base = structuredClone(BASE);
  try {
    const s = upgrade(JSON.parse(json) ?? {}); if (s.suit === LOUD) s.suit = SUIT; if (s.trim === PALE) s.trim = TRIM;
    s.helmet ??= shellOf(s.suit ?? SUIT, s.trim ?? TRIM); // dawniej kask sam bral barwe ze stroju
    return { ...base, ...s, calm: s.calm ? { on: !!s.calm.on, ...cleanWind(s.calm) } : null, wind: { on: !!s.wind?.on, ...cleanWind(s.wind) }, windSets: (s.windSets ?? []).map((w) => ({ name: String(w.name), wind: cleanWind(w.wind) })) };
  } catch { return base; }
}
/** Aplikacja na Maca (mac/Halny) trzyma zapis u siebie: podaje go w window.__APLIKACJA i odbiera kanalem zapis. */
const app = () => globalThis.window?.__APLIKACJA;
export function load() { try { return read(app() ? app().zapis : localStorage.getItem(KEY)); } catch { return read(null); } }
export function save(data) {
  const json = JSON.stringify(data);
  try { if (app()) window.webkit.messageHandlers.zapis.postMessage(json); else localStorage.setItem(KEY, json); } catch { /* tryb prywatny */ }
}
