// Trwaly zapis w przegladarce; brak localStorage nie psuje gry.
import { DEFAULT_WIND, DEFAULT_WILD, cleanWind } from '../core/wind.js';
import { BASE_ASSIST } from '../core/tuning.js';
const KEY = 'halny-save-v1';
const VERSION = 2, OLD_ASSIST = 0.35;
const BASE = { v: VERSION, name: 'Ty', suit: '#ff6a3d', trim: '#16324f', assist: BASE_ASSIST, control: 'simple', physics: 'normal', hints: true, quality: 'auto', step: null, camera: 0, zoom: {}, hill: 'krucza-gran', best: {}, cup: null, wind: { on: false, ...DEFAULT_WIND, wild: DEFAULT_WILD }, windSets: [] };

/** Rekordy z chorym wiatrem, w fizyce arcade i w trudnym sterowaniu trzymamy osobno, zwyklych nic nie rusza. */
export const recordKey = (hillId, wild, { pro = false, arcade = false } = {}) => `${hillId}${wild ? ':chory' : ''}${arcade ? ':arcade' : ''}${pro ? ':trudny' : ''}`;
/** Jak gra ten gracz: dwie niezalezne decyzje z menu. */
export const modeOf = (save) => ({ pro: save.control === 'hard', arcade: save.physics === 'arcade' });

/** Stare zapisy: kto nie ruszal suwaka asysty, dostaje nowa wartosc domyslna. */
export function upgrade(s) {
  if (s.v === VERSION) return s;
  const { assist, ...rest } = s;
  return { ...rest, ...(assist === undefined || assist === OLD_ASSIST ? {} : { assist }), v: VERSION };
}
export function read(json) {
  const base = structuredClone(BASE);
  try {
    const s = upgrade(JSON.parse(json) ?? {});
    return { ...base, ...s, wind: { on: !!s.wind?.on, ...cleanWind(s.wind) }, windSets: (s.windSets ?? []).map((w) => ({ name: String(w.name), wind: cleanWind(w.wind) })) };
  } catch { return base; }
}
export function load() { try { return read(localStorage.getItem(KEY)); } catch { return read(null); } }
export function save(data) { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* tryb prywatny */ } }
