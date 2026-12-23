// Klawiatura, mysz i dotyk daja ten sam wynik: lean (-1..1) i akcje.
import { clamp } from '../core/hill.js';
import { ZOOM } from './cameras.js';
import { keyLean } from './keys.js';

export function createInput(canvas, act) {
  const held = new Set();
  let key = 0, dir = 0, since = 0, device = 'key', originY = 0, y = 0, pressed = false, active = () => false;
  const FORWARD = ['ArrowUp', 'KeyW'], BACK = ['ArrowDown', 'KeyS'];
  addEventListener('keydown', (e) => {
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    // zoom sprawdzamy przed sterem: nie zabiera sterowania myszy i dziala przy przytrzymanym klawiszu
    const zoom = { Equal: ZOOM.step, NumpadAdd: ZOOM.step, Minus: 1 / ZOOM.step, NumpadSubtract: 1 / ZOOM.step, Digit0: null, Numpad0: null }[e.code];
    if (zoom !== undefined) { e.preventDefault(); act('zoom', zoom); return; }
    held.add(e.code); device = 'key';
    if (e.repeat && !['ArrowLeft', 'ArrowRight'].includes(e.code)) return;
    if (e.code === 'Space' || e.code === 'Enter') act('main');
    else if (e.code === 'KeyX' || e.code.startsWith('Shift')) act('parallel');
    else if (e.code === 'KeyC') act('camera');
    else if (/^Digit[1-6]$/.test(e.code)) act('camera', +e.code.at(-1) - 1);
    else if (e.code === 'KeyR') act('restart');
    else if (e.code === 'KeyV') act('wind');
    else if (e.code === 'KeyM') act('mute');
    else if (e.code === 'KeyP' || e.code === 'Escape') { e.stopImmediatePropagation(); act('pause'); }
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') act('gate', -1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') act('gate', 1);
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => { held.clear(); pressed = false; act('blur'); });
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { pressed = false; });
  addEventListener('pointermove', (e) => { if (e.movementY || e.pointerType === 'touch') y = e.clientY; });
  canvas.addEventListener('pointerdown', (e) => {
    if (!active()) return;
    y = e.clientY;
    // przejscie z klawiatury na mysz w locie nie moze szarpnac skoczkiem
    if (e.pointerType === 'touch' || device !== 'pointer') originY = y;
    device = 'pointer'; pressed = e.button !== 2;
    act(e.button === 2 ? 'parallel' : e.pointerType === 'touch' ? 'touch' : 'main');
  });
  // kolko myszy i szczypanie na gladziku; gladzik wysyla drobne kroki, wiec liczy sie dlugosc ruchu
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (active()) act('zoom', ZOOM.step ** clamp(-e.deltaY / (e.deltaMode ? 3 : e.ctrlKey ? 12 : 100), -2, 2)); }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return {
    when(fn) { active = fn; },
    get device() { return device; },
    /** Czy gracz trzyma spacje, Enter, przycisk myszy albo palec na ekranie. */
    get holding() { return pressed || held.has('Space') || held.has('Enter'); },
    /** Punkt zerowy myszy ustawiamy w chwili wybicia. */
    center() { originY = y; key = 0; },
    lean(dt) {
      const now = (BACK.some((k) => held.has(k)) ? 1 : 0) - (FORWARD.some((k) => held.has(k)) ? 1 : 0);
      since = now === dir ? since + dt : 0; dir = now;
      key = keyLean(key, dir, since, dt);
      if (device === 'key') return key;
      const d = (y - originY) / (innerHeight * 0.16);
      return clamp(Math.sign(d) * Math.max(0, Math.abs(d) - 0.04), -1, 1);
    },
  };
}
