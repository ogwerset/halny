// Trwaly zapis w przegladarce; brak localStorage nie psuje gry.
import { DEFAULT_WIND, DEFAULT_WILD, cleanWind } from '../core/wind.js';
import { BASE_ASSIST } from '../core/tuning.js';
import { CUP_CLASSIC, cupIds } from '../core/hills.js';
import { FLAGI } from './flagi.js';
import { shellOf } from './kolory.js';
const KEY = 'halny-save-v1';
const VERSION = 5, OLD_ASSIST = 0.35, OLD_CAMERAS = ['side', 'tower', 'visor', 'runout', 'side', 'director']; // do wersji 2 zapis trzymal numer; zero to dawna kamera domyslna, wiec dostaje nowa
const SUIT = '#c9401b', TRIM = '#15263d', LOUD = '#ff6a3d', PALE = '#16324f'; // glebsza pomarancz i granat jak na prawdziwych strojach; LOUD i PALE to dawne barwy domyslne
const BASE = { v: VERSION, name: 'Ty', country: 'POL', suit: SUIT, suitArt: 'gladki', trim: TRIM, helmet: SUIT, helmetArt: 'fala', goggles: 'zar', skis: 'r1', assist: BASE_ASSIST, control: 'simple', physics: 'normal', hints: true, bars: true, streams: false, rivals: 'all', holes: true, breaks: true, damage: true, quality: 'auto', step: null, camera: 'side', zoom: {}, ghost: false, others: 'all', lesson: false, hill: 'krucza-gran', best: {}, cup: null, cupHills: CUP_CLASSIC, wind: { on: false, ...DEFAULT_WIND, wild: DEFAULT_WILD }, windSets: [] };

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

/** Stare zapisy: kto nie ruszal suwaka asysty albo kamery, dostaje nowa wartosc domyslna. */
export function upgrade(s) {
  if (s.v === VERSION) return s;
  if (s.v === 4) { const { assist, ...rest } = s; return { ...rest, v: VERSION }; } // do wersji 4 suwak pomocy chodzil co 5%, wiec kto go raz ruszyl, nie mogl wrocic na zwykle 12%, a tylko z nimi skok wchodzi do tabeli graczy. Wszyscy zaczynaja od zwyklych
  const { streams, ...old } = s; // do wersji 3 linie wiatru wlaczaly sie same i kazdy zapis je mial, wiec nie wiadomo, kto ich chcial: wszyscy zaczynaja bez nich
  if (s.v === 3) return upgrade({ ...old, v: 4 });
  const { assist, camera, ...rest } = old;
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
    if (!Object.hasOwn(FLAGI, s.country ?? '')) delete s.country;
    s.bars ??= s.hints ?? true; // dawniej opisy i paski mialy jeden wspolny przelacznik
    delete s.calm; // dawniej ultra wiatr wlaczalo sie tez w zniszczeniach i tu czekal wiatr sprzed wlaczenia
    return { ...base, ...s, cupHills: cupIds(s.cupHills), wind: { on: !!s.wind?.on, ...cleanWind(s.wind) }, windSets: (s.windSets ?? []).map((w) => ({ name: String(w.name), wind: cleanWind(w.wind) })) };
  } catch { return base; }
}
/** Aplikacja na Maca (mac/Halny) trzyma zapis u siebie: podaje go w window.__APLIKACJA i odbiera kanalem zapis. */
export const app = () => globalThis.window?.__APLIKACJA;
export function load() { try { return read(app() ? app().zapis : localStorage.getItem(KEY)); } catch { return read(null); } }
export function save(data) {
  const json = JSON.stringify(data);
  try { if (app()) window.webkit.messageHandlers.zapis.postMessage(json); else localStorage.setItem(KEY, json); } catch { /* tryb prywatny */ }
}
