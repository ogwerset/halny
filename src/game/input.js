// Klawiatura, mysz i dotyk daja lean (w przod i w tyl), steer (w bok) i akcje. Klawisz puszczony wraca do zera i w locie tlumaczy go core/hands.js.
// Mysz to drazek: ruch przesuwa go od miejsca, w ktorym jest, a zatrzymany stoi. Palec na sniegu tez, a w locie wskazuje miejsce na pasku pozycji (spot, aside): ruch o centymetr to centymetr na pasku,
// a dotkniecie samego paska stawia znacznik pod palcem. 'let' to puszczenie spacji, przycisku albo palca.
import { clamp } from '../core/hill.js';
import { ZOOM } from './cameras.js';
import { keyLean } from './keys.js';

const FLICK = 0.6; // tyle drazka w bok albo w pionie to juz polecenie
const NEAR = 14; // px wokol paska, ktore licza sie jak pasek
const TWICE = 280; // ms miedzy dwoma stuknieciami w jeden klawisz

/** gauge(): w locie pasek pozycji na ekranie, { rad, side: px na radian i na pelne wychylenie w bok, x, y: px srodka, box: DOMRect, range: [przod, tyl] w rad }, poza lotem null. */
export function createInput(canvas, act, gauge = () => null) {
  const held = new Set();
  let up = 0, device = 'key', y = 0, x = 0, stickY = 0, stickX = 0, pressed = false, finger = null, bar = null, spot = 0, aside = 0, active = () => false; // finger: ktory palec prowadzi, reszta tylko stuka w przyciski
  /** Jedna os steru z dwoch par klawiszy: minus i plus. */
  const axis = (minus, plus) => {
    let key = 0, dir = 0, since = 0;
    return {
      reset() { key = 0; },
      read(dt) {
        const now = (plus.some((k) => held.has(k)) ? 1 : 0) - (minus.some((k) => held.has(k)) ? 1 : 0);
        since = now === dir ? since + dt : 0; dir = now;
        return (key = keyLean(key, dir, since, dt));
      },
    };
  };
  const along = axis(['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS']), across = axis(['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD']);
  /** Pelny ruch drazka od srodka to piata czesc wysokosci okna. */
  const pull = (stick, d) => clamp(stick + d / (innerHeight * 0.2), -1, 1);
  const point = (dy, dx) => { if (bar) { spot = clamp(spot + dy / bar.rad, ...bar.range); aside = clamp(aside + dx / bar.side, -1.05, 1.05); } };
  const moved = (e) => { point(e.clientY - y, e.clientX - x); stickY = pull(stickY, e.clientY - y); stickX = pull(stickX, e.clientX - x); y = e.clientY; x = e.clientX; };
  /** Palec w locie: od tej chwili prowadzi po pasku. Miejsce mierzymy tylko przy dotknieciu, ruch juz niczego nie mierzy. */
  function aim() {
    bar = gauge(); if (!bar) return;
    const { box } = bar; if (x > box.left - NEAR && x < box.right + NEAR && y > box.top - NEAR && y < box.bottom + NEAR) { spot = clamp((y - bar.y) / bar.rad, ...bar.range); aside = clamp((x - bar.x) / bar.side, -1.05, 1.05); }
  }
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
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') { act('tempo', 1); if (e.timeStamp - up < TWICE) act('flip'); up = e.timeStamp; }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') act('tempo', -1);
    else if (e.code === 'KeyC') act('camera');
    else if (/^Digit[1-6]$/.test(e.code)) act('camera', +e.code.at(-1) - 1);
    else if (e.code === 'KeyR') act('restart');
    else if (e.code === 'KeyV') act('wind');
    else if (e.code === 'KeyQ') act('heli', -1);
    else if (e.code === 'KeyE') act('heli', 1);
    else if (e.code === 'KeyF') act('pose');
    else if (e.code === 'KeyM') act('mute');
    else if (e.code === 'KeyP' || e.code === 'Escape') { e.stopImmediatePropagation(); act('pause'); }
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') act('gate', -1, e.repeat);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') act('gate', 1, e.repeat);
  });
  addEventListener('keyup', (e) => { held.delete(e.code); if (e.code === 'Space' || e.code === 'Enter') act('let'); });
  addEventListener('blur', () => { held.clear(); pressed = false; finger = null; act('blur'); });
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, (e) => { if (e.pointerType === 'touch') { if (e.pointerId !== finger) return; finger = null; } if (pressed) act('let'); pressed = false; });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' ? e.pointerId === finger : e.movementY || e.movementX) moved(e); });
  canvas.addEventListener('pointerdown', (e) => {
    if (!active()) return;
    y = e.clientY; x = e.clientX; // dotkniecie w nowym miejscu nie rusza drazka
    if (device === 'key') stickY = stickX = 0; // przejscie z klawiatury na mysz w locie nie moze szarpnac skoczkiem
    device = e.pointerType === 'touch' ? 'touch' : 'mouse'; pressed = e.button !== 2;
    if (device === 'touch') { finger = e.pointerId; aim(); }
    act(e.button === 2 ? 'parallel' : e.pointerType === 'touch' ? 'touch' : 'main');
  });
  // kolko myszy i szczypanie na gladziku; gladzik wysyla drobne kroki, wiec liczy sie dlugosc ruchu
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (active()) act('zoom', ZOOM.step ** clamp(-e.deltaY / (e.deltaMode ? 3 : e.ctrlKey ? 12 : 100), -2, 2)); }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return {
    when(fn) { active = fn; },
    get device() { return device; },
    /** Palec: czy lezy na ekranie i jakie miejsce na pasku wskazuje (rad od wzorcowego kata i -1..1 w bok). */
    get touching() { return finger !== null; }, get spot() { return spot; }, get aside() { return aside; },
    /** Czy gracz trzyma spacje, Enter, przycisk myszy albo palec na ekranie. */
    get holding() { return pressed || held.has('Space') || held.has('Enter'); },
    /** Przewijanie powtorki strzalkami: -1 wstecz, 1 w przod. */
    get winding() { return (held.has('ArrowRight') || held.has('KeyD') ? 1 : 0) - (held.has('ArrowLeft') || held.has('KeyA') ? 1 : 0); },
    /** Ster i mysz od zera: na progu, po figurze i po ladowaniu. */
    center() { stickY = stickX = spot = aside = 0; bar = finger === null ? null : gauge(); along.reset(); across.reset(); },
    /** Mocny ruch myszy albo palca w trakcie figury: tempo (gora i dol) albo gate (na boki), jak strzalka. */
    flick() { if (device === 'key' || Math.max(Math.abs(stickY), Math.abs(stickX)) < FLICK) return; const up = Math.abs(stickY) > Math.abs(stickX), way = up ? -Math.sign(stickY) : Math.sign(stickX); stickY = stickX = 0; act(up ? 'tempo' : 'gate', way); },
    lean(dt) { const key = along.read(dt); return device === 'key' ? key : stickY; },
    /** W bok: -1 lewo, 1 prawo. */
    steer(dt) { const key = across.read(dt); return device === 'key' ? key : stickX; },
  };
}
