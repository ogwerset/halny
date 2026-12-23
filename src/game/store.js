// Trwaly zapis w przegladarce; brak localStorage nie psuje gry.
import { DEFAULT_WIND } from '../core/wind.js';
const KEY = 'halny-save-v1';
const BASE = { name: 'Ty', suit: '#ff6a3d', trim: '#16324f', assist: 0.35, hints: true, camera: 0, hill: 'krucza-gran', best: {}, cup: null, wind: { on: false, ...DEFAULT_WIND } };
export function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)) ?? {}; return { ...structuredClone(BASE), ...s, wind: { ...structuredClone(BASE.wind), ...s.wind } }; }
  catch { return structuredClone(BASE); }
}
export function save(data) { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* tryb prywatny */ } }
