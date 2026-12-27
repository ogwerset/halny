// Klawiatura, mysz i dotyk daja surowy ruch (now) i akcje. Na ster zamienia go core/ride.js, ta sama droga idzie odtworzenie skoku z zapisu.
// Mysz i gladzik jak w DSJ: klik rusza z belki, oba przyciski (albo klik) na progu to wybicie, ruch pochyla, lewy laduje telemarkiem, a oba, prawy albo dwuklik na dwie nogi.
// Mysz to drazek: ruch przesuwa go od miejsca, w ktorym jest, a zatrzymany stoi. Po ladowaniu palec i mysz lapia znacznik rownowagi (runout, odjazd.js). Palec wskazuje miejsce na pasku pozycji (spot, aside): ruch o centymetr to centymetr na pasku,
// a dotkniecie samego paska stawia znacznik pod palcem. 'let' to puszczenie spacji, przycisku albo palca.
import { clamp } from '../core/hill.js';
import { ZOOM } from './cameras.js';
import { steers } from './odjazd.js';
const CHEER = { KeyT: 'trabka', KeyB: 'brawa', KeyO: 'ooo' }; // reakcje przy ogladaniu w pokoju

const TAKES = 0.08; // tyle drazka wystarczy, zeby mysz przejela ster od klawiatury
const FLICK = 0.6; // tyle drazka w bok albo w pionie to juz polecenie
const NEAR = 14; // px wokol paska, ktore licza sie jak pasek
const TWICE = 280; // ms miedzy dwoma stuknieciami w jeden klawisz

/** gauge(): w locie i na odjezdzie pasek pozycji na ekranie, { rad, side: px na radian i na pelne wychylenie w bok, x, y: px srodka, box: DOMRect, range: [przod, tyl] w rad }, na belce i na rozbiegu null. */
export function createInput(canvas, act, gauge = () => null) {
  const held = new Set();
  let up = 0, device = 'key', y = 0, x = 0, stickY = 0, stickX = 0, pressed = false, finger = null, bar = null, spot = 0, aside = 0, direct = false, active = () => false; // finger: ktory palec prowadzi, reszta tylko stuka w przyciski
  let steered = false, clicked = 0, tapped = -Infinity, caught = false; // steered: gracz prowadzi strzalkami, clicked: kiedy byl ostatni lewy klik, tapped: kiedy palec dotknal ekranu, caught: kursor schowany na czas skoku
  let queue = null, stamp = 0; // queue: w uczciwych warunkach zdarzenie czeka na swoj krok skoku, stamp: kiedy przyszlo to, ktore wlasnie dziala
  /** Chwila zdarzenia wedlug przegladarki, a nie klatki, w ktorej gra je zauwazyla. Starsze przegladarki podaja date zamiast czasu od otwarcia strony. */
  const when = (e) => { const now = performance.now(); return Math.abs((e?.timeStamp ?? 0) - now) < 1000 ? e.timeStamp : now; };
  /** Ruch gracza: od razu albo, w uczciwych warunkach, w kroku, ktory trwal w chwili zdarzenia. */
  const later = (e, run) => { if (queue) return void queue.push([when(e), run]); stamp = when(e); run(); };
  const pair = (minus, plus) => (plus.some((k) => held.has(k)) ? 1 : 0) - (minus.some((k) => held.has(k)) ? 1 : 0);
  /** Pelny ruch drazka od srodka to piata czesc wysokosci okna. */
  const pull = (stick, d) => clamp(stick + d / (innerHeight * 0.2), -1, 1);
  const point = (dy, dx) => { if (bar) { spot = clamp(spot + dy / bar.rad, ...bar.range); aside = clamp(aside + dx / bar.side, -1.05, 1.05); } };
  const moved = (e) => { point(e.clientY - y, e.clientX - x); stickY = pull(stickY, e.clientY - y); stickX = pull(stickX, e.clientX - x); y = e.clientY; x = e.clientX; };
  /** Ruch myszy albo palca po gladziku. Kto ruszyl spacja, a strzalek nie dotyka, temu mysz przejmuje ster sama. */
  function slid(dy, dx) { if (finger !== null) return; stickY = pull(stickY, dy); stickX = pull(stickX, dx); if (device === 'key' && !steered && active() && Math.max(Math.abs(stickY), Math.abs(stickX)) > TAKES) device = 'mouse'; }
  /** Palec w locie: od tej chwili prowadzi po pasku. Miejsce mierzymy tylko przy dotknieciu, ruch juz niczego nie mierzy. */
  function aim() {
    bar = gauge(); direct = false; if (!bar) return; if (bar.snow) spot = aside = 0;
    const { box } = bar; if (x > box.left - NEAR && x < box.right + NEAR && y > box.top - NEAR && y < box.bottom + NEAR) { direct = true; spot = clamp((y - bar.y) / bar.rad, ...bar.range); aside = clamp((x - bar.x) / bar.side, -1.05, 1.05); }
  }
  addEventListener('keydown', (e) => {
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    // zoom sprawdzamy przed sterem: nie zabiera sterowania myszy i dziala przy przytrzymanym klawiszu
    const zoom = { Equal: ZOOM.step, NumpadAdd: ZOOM.step, Minus: 1 / ZOOM.step, NumpadSubtract: 1 / ZOOM.step, Digit0: null, Numpad0: null }[e.code];
    if (zoom !== undefined) { e.preventDefault(); act('zoom', zoom); return; }
    if (e.code === 'KeyP' || e.code === 'Escape') e.stopImmediatePropagation();
    const { code, repeat, timeStamp } = e; later(e, () => typed({ code, repeat, timeStamp }));
  });
  /** Klawisz juz w swojej chwili. */
  function typed(e) {
    held.add(e.code); if (/^(Arrow|Key[WASD]$)/.test(e.code)) { steered = true; if (device === 'mouse') stickY = stickX = 0; } device = 'key';
    if (e.repeat && !['ArrowLeft', 'ArrowRight'].includes(e.code)) return;
    if (e.code === 'Space' || e.code === 'Enter') act('main');
    else if (e.code === 'KeyX' || e.code.startsWith('Shift')) act('parallel');
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') { act('tempo', 1); if (e.timeStamp - up < TWICE) act('flip'); up = e.timeStamp; }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') act('tempo', -1);
    else if (e.code === 'KeyC') act('camera');
    else if (/^Digit[1-6]$/.test(e.code)) act('camera', +e.code.at(-1) - 1);
    else if (e.code === 'KeyR') act('restart');
    else if (e.code === 'KeyG' && !e.repeat) act('ghost');
    else if (Object.hasOwn(CHEER, e.code) && !e.repeat) act('cheer', CHEER[e.code]);
    else if (e.code === 'KeyV') act('wind');
    else if (e.code === 'KeyQ') act('heli', -1);
    else if (e.code === 'KeyE') act('heli', 1);
    else if (e.code === 'KeyF') act('pose');
    else if (e.code === 'KeyM') act('mute');
    else if (e.code === 'KeyP' || e.code === 'Escape') act('pause');
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') act('gate', -1, e.repeat);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') act('gate', 1, e.repeat);
  }
  addEventListener('keyup', (e) => later(e, () => { held.delete(e.code); if (e.code === 'Space' || e.code === 'Enter') act('let'); }));
  addEventListener('blur', (e) => later(e, () => { held.clear(); pressed = false; finger = null; act('blur'); }));
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, (e) => { if (e.pointerType === 'touch') later(e, () => { if (e.pointerId !== finger) return; finger = null; if (pressed) act('let'); pressed = false; }); });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') later(e, () => { if (e.pointerId === finger) moved(e); }); });
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { tapped = performance.now(); if (active()) later(e, () => pointed(e)); } });
  // Mysz slucha zdarzen myszy, a nie pointer: drugi przycisk przy wcisnietym pierwszym nie daje pointerdown, a Safari nie podaje w pointermove, o ile przesunal sie kursor.
  // Po dotknieciu przegladarka dosyla jeszcze falszywa mysz, wiec przez chwile jej nie sluchamy
  const real = () => performance.now() - tapped > 1000, mine = { y: 0, x: 0 };
  addEventListener('mousemove', (e) => {
    const [dy, dx] = caught ? [e.movementY, e.movementX] : [e.clientY - mine.y, e.clientX - mine.x]; mine.y = e.clientY; mine.x = e.clientX; if (real() && (dy || dx)) later(e, () => slid(dy, dx));
  });
  canvas.addEventListener('mousedown', (e) => {
    if (!real() || !active() || (e.button !== 0 && e.button !== 2)) return; const { timeStamp } = e, left = e.button === 0 && !e.ctrlKey, twice = left && timeStamp - clicked < TWICE, two = !left || twice || (e.buttons & 3) === 3; clicked = left && !twice ? timeStamp : 0;
    later(e, () => { if (device === 'key') stickY = stickX = 0; device = 'mouse'; pressed = true; act(two ? 'two' : 'click'); });
  });
  addEventListener('mouseup', (e) => { if (real() && !(e.buttons & 3)) later(e, () => { pressed = false; }); });
  /** Esc przy schowanym kursorze dostaje przegladarka, a nie gra, wiec pauze robi samo oddanie kursora. */
  document.addEventListener('pointerlockchange', () => { const now = document.pointerLockElement === canvas; if (caught && !now && !document.pointerLockElement && caught !== 'let') later(null, () => act('pause')); caught = now; });
  function pointed(e) {
    if (e.pointerType === 'touch' && finger !== null && e.pointerId !== finger) return void act('touch', true); // drugi palec stuka, ale steru nie zabiera
    y = e.clientY; x = e.clientX; // dotkniecie w nowym miejscu nie rusza drazka
    if (device === 'key') stickY = stickX = 0; // przejscie z klawiatury w locie nie moze szarpnac skoczkiem
    device = 'touch'; pressed = true; finger = e.pointerId; aim(); act('touch');
  }
  // kolko myszy i szczypanie na gladziku; gladzik wysyla drobne kroki, wiec liczy sie dlugosc ruchu
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (active()) later(e, () => act('zoom', ZOOM.step ** clamp(-e.deltaY / (e.deltaMode ? 3 : e.ctrlKey ? 12 : 100), -2, 2))); }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return {
    when(fn) { active = fn; },
    get device() { return device; },
    /** Palec: czy lezy na ekranie i jakie miejsce na pasku wskazuje (rad od wzorcowego kata i -1..1 w bok). */
    get touching() { return finger !== null; }, get spot() { return spot; }, get aside() { return aside; },
    /** Czy gracz trzyma spacje, Enter, przycisk myszy albo palec na ekranie. */
    get holding() { return pressed || held.has('Space') || held.has('Enter'); },
    /** Czy wybicie to puszczenie. Mysz wybija kliknieciem, wiec jej to nie dotyczy. */
    get gripping() { return (pressed && device === 'touch') || held.has('Space') || held.has('Enter'); },
    /** Na czas skoku mysza kursor znika, zeby ruch nie konczyl sie na krawedzi okna. Gdy przegladarka odmowi, ster dziala dalej. */
    capture() { if (device !== 'mouse' || caught) return; try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* podglad w ramce */ } },
    free() { if (caught === true) { caught = 'let'; document.exitPointerLock(); } },
    /** Przewijanie powtorki strzalkami: -1 wstecz, 1 w przod. */
    get winding() { return pair(['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD']); },
    /** Ster i mysz od zera: na progu, po figurze i po ladowaniu. */
    center() { steered = pair(['ArrowUp', 'KeyW', 'ArrowLeft', 'KeyA'], []) + pair([], ['ArrowDown', 'KeyS', 'ArrowRight', 'KeyD']) !== 0; stickY = stickX = spot = aside = 0; direct = false; bar = finger === null ? null : gauge(); },
    /** Mocny ruch myszy albo palca w trakcie figury: tempo (gora i dol) albo gate (na boki), jak strzalka. */
    flick() { if (device === 'key' || Math.max(Math.abs(stickY), Math.abs(stickX)) < FLICK) return; const up = Math.abs(stickY) > Math.abs(stickX), way = up ? -Math.sign(stickY) : Math.sign(stickX); stickY = stickX = 0; act(up ? 'tempo' : 'gate', way); },
    /** Surowy ruch dla core/ride.js i dla zapisu skoku. */
    get now() { return { by: device, ky: pair(['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS']), kx: pair(['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD']), y: stickY, x: stickX, spot, aside, down: finger !== null }; },
    /** To, czym gracz prowadzi znacznik po ladowaniu, dla odjazd.js. */
    get runout() { return device === 'touch' ? { y: spot, x: aside, held: finger !== null && !!bar, direct } : { y: stickY, x: stickX, held: device === 'mouse' && steers(stickY, stickX), direct: false }; },
    /** Kiedy przyszlo zdarzenie, ktore wlasnie dziala (ms, zegar performance.now). */
    get stamp() { return stamp; },
    /** Uczciwe warunki: od teraz zdarzenia czekaja na swoj krok, az zawola je due(). */
    hold(on) { if (on) queue ??= []; else if (queue) { const left = queue; queue = null; for (const [at, run] of left) { stamp = at; run(); } } },
    /** Zdarzenia, ktore zaszly do chwili at (ms). */
    due(at) { while (queue?.length && queue[0][0] <= at) { const [t, run] = queue.shift(); stamp = t; run(); } },
    later,
  };
}
