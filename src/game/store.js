// Trwaly zapis w przegladarce; brak localStorage nie psuje gry.
import { DEFAULT_WIND } from '../core/wind.js';
import { BASE_ASSIST } from '../core/tuning.js';
const KEY = 'halny-save-v1';
const VERSION = 2, OLD_ASSIST = 0.35;
const BASE = { v: VERSION, name: 'Ty', suit: '#ff6a3d', trim: '#16324f', assist: BASE_ASSIST, hints: true, camera: 0, hill: 'krucza-gran', best: {}, cup: null, wind: { on: false, ...DEFAULT_WIND } };
/** Stare zapisy: kto nie ruszal suwaka asysty, dostaje nowa wartosc domyslna. */
export function upgrade(s) {
  if (s.v === VERSION) return s;
  const { assist, ...rest } = s;
  return { ...rest, ...(assist === undefined || assist === OLD_ASSIST ? {} : { assist }), v: VERSION };
}
export function load() {
  try { const s = upgrade(JSON.parse(localStorage.getItem(KEY)) ?? {}); return { ...structuredClone(BASE), ...s, wind: { ...structuredClone(BASE.wind), ...s.wind } }; }
  catch { return structuredClone(BASE); }
}
export function save(data) { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* tryb prywatny */ } }
