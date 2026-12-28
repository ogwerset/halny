// Interfejs gry w trakcie skoku: podpowiedzi, pasek wybicia, wskaznik rownowagi, przyciski dotykowe.
// Predkosc, wiatr i odleglosc pokazuja zegary (tv.js).
import { clamp } from '../../core/hill.js';
import { ARCADE_TUNING, LAND, TUNING, takeoffQuality } from '../../core/physics.js';
import { trickList } from '../../core/arcade.js';
import { ZOOM } from '../cameras.js';
import { $, esc, key, lay, num, put, shift } from './dom.js';
import { figureName } from './figury.js';
import { createGround } from './ziemia.js';
import { NAMES as LESSON, lessonHint } from './samouczek.js';
import { CHEER_ICONS } from '../../online/ekrany.js';
import { T } from '../../online/teksty.js';

// jeden jezyk dla wybicia i ladowania: znacznik jedzie w prawo, a dobra chwila to zielone pole. Czasy w s przed progiem albo przed ziemia
const good = Array.from({ length: 120 }, (_, i) => i / 100).filter((tau) => takeoffQuality(tau) >= 0.85);
const TAKEOFF = { span: 1.2, from: good.at(-1), to: good[0] }, LANDING = { span: 1.5, from: LAND.best, to: LAND.last };
const SCALE = 45; // % wskaznika na pelne wychylenie na sniegu
const AIR = 100, REST = -0.12; // % na radian w locie i o ile wyzej lezy wzorcowy kat: do przodu jest blizej do krawedzi niz do tylu
const BEST = [0.45, 0.15]; // najlepsze pole: ulamek drogi do przedniej i do tylnej krawedzi
const SLAM = 8; // m/s wiatru z gory, od ktorego telemark przestaje trzymac
const FAR = 0.96; // od tylu HS zeskok jest juz plaski i telemark puszcza
const GREEN = 0.3; // na sniegu: do takiego wychylenia skoczek wraca do pionu sam, dalej juz ucieka
const WARN = 0.72, DANGER = 0.9; // czesc zapasu do granicy, od ktorej wskaznik ostrzega
const FIGURE_NOTE = 2.2; // s, tyle licznik figur stoi po ostatniej
const REACT = 0.12; // s, o tyle wczesniej wchodzi napis, gdy nie ma paska
const FADE = 0.2; // s, tak szybko przyciski na telefonie szarzeja po dobrej chwili
const LOOSE = 0.45; // s lotu bez palca na ekranie, po ktorych gra prosi, zeby go polozyc
const NAMES = 1.8; // s lotu, po ktorych znikaja podpisy przy wskazniku
const TAKEOFF_NOTE = 1.6; // s po progu, tyle wisi ocena wybicia

/** Narty z gory: telemark ma jedna wysunieta, dwie nogi rowno. */
const skis = (step) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 ${5 + step}v${14 - step}M16 5v${14 - step}"/></svg>`, SKIS = { telemark: skis(5), parallel: skis(0) };

/**
 * Wybor przed skokiem: kamera, belka i zoom, a w pokoju duch. Na komputerze to trzy wiersze.
 * Na telefonie stoi sama belka, bo tylko ona zmienia skok, a reszta wysuwa sie po dotknieciu kamery. Dzieki temu podpowiedz jest jedynym napisem, ktory czegos od gracza chce.
 */
const CAMERA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8.5h3.6L8.4 6h7.2l1.8 2.5H21V19H3Z"/><circle cx="12" cy="13.4" r="3.5"/></svg>';
function picker({ touch, training, ghost, open }) {
  const keys = (...k) => (touch ? '' : k.map(key).join('')), row = (attr, less, now, more, hint, more_ = '') => `<p ${more_}><button data-${attr[0]}="${attr[1]}" aria-label="${less[1]}">${less[0]}</button><b class="${now}"></b><button data-${attr[0]}="${attr[2]}" aria-label="${more[1]}">${more[0]}</button>${hint}</p>`;
  const camera = row(['camera', -1, 1], ['‹', 'Poprzednia kamera'], 'kamera', ['›', 'Następna kamera'], keys('C')), zoom = row(['zoom', -1, 1], ['−', 'Oddal'], 'skala', ['+', 'Przybliż'], '');
  const gate = training ? row(['gate', 1, -1], ['−', 'Niższa belka'], 'belki', ['+', 'Wyższa belka'], keys('←', '→')) : '', rival = ghost ? row(['ghost', -1, 1], ['‹', 'Poprzedni duch'], 'duchem', ['›', 'Następny duch'], keys('G'), `class="duch" title="${T.ghost}"`) : '';
  return touch ? `<div class="ujecie maly">${gate && `<div class="pudlo">${gate}</div>`}<button class="oko" data-wiecej aria-expanded="${open}" aria-label="Kamera i zoom">${CAMERA}</button><div class="pudlo wiecej" ${open ? '' : 'hidden'}>${camera}${zoom}${rival}</div></div>` : `<div class="ujecie">${camera}${gate}${zoom}${rival}</div>`;
}

const CHEER_KEYS = { trabka: 'T', brawa: 'B', ooo: 'O' };
const edgeIn = (f) => f.u / Math.max(f.speed, 1); // sekundy do progu

const LATE = 50, HOLD = [380, 110], ENDS = ['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'blur']; // ms do pierwszego powtorzenia i miedzy kolejnymi
export function createHud(root) {
  let lesson = null, known = false, grip = true, hints = true, bars = true, onTouch = false, byMouse = false, wild = false, training = false, watching = false, online = false, pro = false, arcade = false, hs = Infinity, line = 0, unfolded = false, note = '', noteLeft = 0, figureLeft = Infinity, shown = null, near = false, soon = false, ground = createGround(), picked = 0, waits = null, calls = null; // waits: ladowanie, ktore czeka na zielone pole, picked: numer kamery z tej klatki
  const by = (touch, mouse, keys) => (onTouch ? touch : byMouse ? mouse : keys); // ta sama rada dla palca, myszy i klawiatury
  const tap = (what) => `${what} ${by('', '', key('Spacja'))} ${pro ? 'na progu' : 'w zielonym polu'}`;
  const save = (f) => (f.balance < 0 ? by('Palec w dół: do pionu', 'Mysz w dół: do pionu', `${key('↓')} do pionu`) : by('Palec w górę: na narty', 'Mysz w górę: na narty', `${key('↑')} na narty`));
  /** Na belce: w konkursie rusza sie dopiero na zielonym. */
  const gate = ({ on, windy, left }) => {
    if (on === 'green') return `${left !== null && left <= 5 ? `Zostało ${left} s! ` : ''}${by('Przytrzymaj palec', 'Kliknij', `Przytrzymaj ${key('Spacja')}`)}`;
    return windy ? 'Wiatr poza korytarzem, jury czeka' : 'Czekaj na zielone';
  };
  /** Po ladowaniu i w upadku nic juz nie trzeba robic: jedno klikniecie pokazuje noty. */
  const skip = () => by('Dotknij: noty', 'Klik: noty', `${key('Spacja')} noty`);
  /** Od ladowania do linii upadku: co zrobic, zeby znacznik wrocil w zielone, a gdy w nim jest, ile jeszcze zostalo. */
  const steady = (f, touching) => {
    if (f.landedT < 0.2) return ''; const b = f.balance, off = Math.abs(b) > GREEN, left = Math.max(0, Math.ceil(line - f.x));
    if (pro && Math.abs(f.side) > Math.max(GREEN, Math.abs(b))) return f.side > 0 ? by('Palec w lewo', 'Mysz w lewo', `${key('←')} w lewo`) : by('Palec w prawo', 'Mysz w prawo', `${key('→')} w prawo`);
    if (off) return touching === false ? 'Połóż palec i łap równowagę' : b > 0 ? by('Palec w górę', 'Mysz w górę', `${key('↑')} w przód`) : by('Palec w dół', 'Mysz w dół', `${key('↓')} w tył`);
    return `Równowaga: jeszcze ${left} m`;
  };
  function hint(f, light, touching) {
    if (lesson) return noteLeft > 0 && f.phase !== 'gate' ? note : lesson.number > 2 && f.phase === 'outrun' && !f.fall && !f.safe ? steady(f, touching) : lessonHint(lesson.number, f, { by, known: known || onTouch, grip, touching, zone: edgeIn(f) < TAKEOFF.span + 0.6, soon });
    if (online) return ''; // cudzego skoku na zywo nie da sie pominac
    if (watching) return by('Dotknij: następny. Przytrzymaj: Twoja kolejka', 'Klik: następny. Przytrzymaj: Twoja kolejka', `${key('Spacja')} następny ${key('Przytrzymaj')} Twoja kolejka`);
    if (f.phase === 'gate' && calls && !watching) return calls.what === 'start' ? '' : calls.what === 'wait' ? T.callWait(esc(calls.who)) : calls.what === 'late' ? T.callLate : T.callCount;
    if (!hints) return '';
    if (f.phase === 'gate') return !training && light ? gate(light) : by('Przytrzymaj palec', 'Kliknij, żeby ruszyć', `Przytrzymaj ${key('Spacja')} ${training ? `${key('V')} wiatr` : ''}`);
    if (f.fall) return noteLeft > 0 && f.fall.cause === 'early' ? note : f.fall.t > 0.4 ? skip() : ''; // po za wczesnym wybiciu gracz ma wiedziec, czemu lezy
    if (f.phase === 'inrun') {
      if (f.pushed) return '';
      if (noteLeft > 0) return note;
      // bez paska opis jest jedynym znakiem, wiec napis „Pusc” wchodzi tuz przed dobra chwila, z zapasem na reakcje, a „Laduj” razem z nia, bo to okno jest dlugie
      if (!bars && edgeIn(f) > TAKEOFF.from + REACT) return edgeIn(f) < TAKEOFF.span ? 'Zaraz próg' : '';
      return edgeIn(f) < TAKEOFF.span + 0.6 ? tap(grip ? 'Puść' : by('Dotknij', 'Klik', 'Wciśnij')) : '';
    }
    if (f.phase === 'outrun') return f.safe ? (f.landedT > 0.4 ? skip() : '') : steady(f, touching);
    if (touching === false && !waits && f.air > LOOSE && !f.landing && !f.trick && !soon) return 'Połóż palec i prowadź';
    if (!arcade && !f.landing && !soon && Math.abs(f.balance) > WARN) return save(f);
    if (f.landing) return '';
    if (waits) return `${waits === 'parallel' ? 'Dwie nogi' : 'Telemark'}${onTouch ? ' na zielonym' : ' w zielonym polu'}`;
    if (noteLeft > 0 && !(onTouch && soon)) return note; // na telefonie chwila na ladowanie jest krotka, wiec ma pierwszenstwo
    if (!bars && !pro && soon && f.ttg > LANDING.from) return onTouch ? '' : 'Zaraz ziemia'; // na telefonie to samo mowia przyciski, ktore wlasnie wchodza
    if (soon && wild && f.windUp < -SLAM) return by('Docisk! Ląduj na dwie nogi', 'Docisk! Oba przyciski: dwie nogi', `Docisk! ${key('X')} na dwie nogi`);
    if (soon && f.distance > hs * FAR) return by('Daleko! Ląduj na dwie nogi', 'Daleko! Oba przyciski: dwie nogi', `Daleko! ${key('X')} na dwie nogi`);
    if (soon) return by(pro ? 'Ląduj' : 'Ląduj na zielonym', 'Lewy: telemark. Oba: dwie nogi', `${key('Spacja')} telemark ${key('X')} dwie nogi`);
    if (arcade && !f.trick && f.gusts >= 1 && f.boost === 0 && f.ttg > 1 && f.ttg < 3) return by('Dotknij: podmuch', 'Klik: podmuch', `${key('Spacja')} podmuch`);
    if (arcade && !f.trick && f.tricks === 0 && f.ttg > 2) return onTouch ? '' : `Trzymaj ${key('↓')} salto ${key('Q')}${key('E')} helikopter ${key('F')} poza`;
    if (arcade && f.trick && f.tricks < 2 && !f.landing) return onTouch ? 'Machnij palcem: łączysz figury' : `${key('←')}${key('→')}${key('↑')}${key('↓')} łączy figury ${key('Spacja')} chwyt`;
    if (pro && Math.abs(f.side) > 0.45) return f.side > 0 ? `${by('', 'Mysz', key('←'))} w lewo` : `${by('', 'Mysz', key('→'))} w prawo`;
    if (Math.abs(f.balance) > WARN) return save(f);
    return f.balance > BEST[1] ? by('Palec w górę: na narty', 'Mysz w górę: na narty', `${key('↑')} na narty`) : '';
  }
  /** Opis i pasek to dwie osobne rzeczy: bez paskow napis nie mowi o zielonym polu. */
  const say = (text) => { const html = bars ? text : text.replace(/ w zielonym polu| na zielonym/g, ''); if (html !== shown) { shown = html; const el = $('#h-hint'); el.innerHTML = html && `<span>${html}</span>`; el.hidden = !html; } };
  /** Wspolny start: przycisk gospodarza albo duza cyfra odliczania na srodku. Po moim skoku, gdy ogladam reszte: „Gotowe”. */
  function calling(call) {
    const box = $('.wspolnie', root); if (!box || (box.hidden = !call || call.what === 'wait')) return; const count = call.what === 'count', ok = call.what === 'ok'; box.classList.toggle('spokojnie', ok);
    $('b', box).hidden = !count; $('button', box).hidden = $('p', box).hidden = count; if (count) return put($('b', box), `${call.left}`);
    if (ok) { $('p', box).hidden = true; $('button', box).classList.toggle('zrobione', call.done); return put($('button span', box), call.text); }
    const late = call.what === 'late'; put($('button span', box), late ? T.jumpNow : T.start); put($('p', box), late ? T.lateLeft(call.left) : T.callHost(call.left));
  }
  return {
    /** Przelaczniki zmienione w pauzie dzialaja od razu, takze w tym skoku. */
    tune(next) { if (lesson || watching) return; ({ hints, bars } = next); shown = null; },
    init({ hints: showHints, bars: showBars = true, touch, act, wild: sick = false, training: alone = false, watching: rival = false, online: live = false, pro: hard = false, arcade: loose = false, hs: size = Infinity, line: low = 0, ghost = false, lesson: taught = null }) {
      root.hidden = false; root.className = `gra ${touch ? 'istouch' : ''} ${rival ? 'rywal' : ''} ${ghost || live ? 'pokoj' : ''}`; lesson = taught; hints = showHints || !!lesson; bars = showBars || !!lesson; onTouch = touch; wild = sick; training = alone; watching = rival; online = live; pro = hard && !rival; arcade = loose; hs = size; line = low; noteLeft = 0; figureLeft = Infinity; shown = null;
      root.innerHTML = `<div class="hint" id="h-hint" hidden></div>
        <div class="timing" id="h-timing" hidden><div class="zone"></div><div class="now"></div></div>
        <div class="gauge ${pro ? 'pole' : ''}" id="h-gauge" hidden><div class="rail"><b class="dobre"></b><i class="kres"></i><i class="kres"></i></div><div class="bieg"><i class="pin"></i></div><span>przód</span><span>tył</span></div>
        ${arcade && !watching ? `<div class="podmuchy" id="h-gusts" hidden>${'<i></i>'.repeat(ARCADE_TUNING.gusts)}<b>Podmuch</b></div>` : ''}${arcade ? '<div class="kombo" id="h-kombo" hidden></div>' : ''}
        ${ghost || online ? `<div class="wspolnie" hidden><b></b><button data-launch>${touch ? '' : key('Spacja')}<span></span></button><p></p></div>` : ''}
        <div class="touch">${arcade ? `<div class="figury">${pro ? '' : '<button data-t="gate"><span>Beczka</span></button>'}<button data-t="heli"><span>Helikopter</span></button><button data-t="pose"><span>Poza</span></button></div>` : ''}<div class="lady"><button class="lad" data-t="main"><span><i></i>${SKIS.telemark}Telemark</span></button><button class="lad" data-t="parallel"><span><i></i>${SKIS.parallel}Dwie nogi</span></button></div></div>${lesson ? `<div class="ujecie lekcja"><p><b>${lesson.number} z 3: ${LESSON[lesson.number - 1]}</b><button data-skip>pomiń ›</button></p></div>` : ''}${watching || lesson ? '' : picker({ touch, training, ghost, open: unfolded })}${rival && live ? `<div class="reakcje">${Object.entries(CHEER_KEYS).map(([kind, k]) => `<button data-cheer="${kind}" aria-label="${T.cheers[kind]}" title="${T.cheers[kind]}">${CHEER_ICONS[kind]}${touch ? '' : key(k)}</button>`).join('')}</div>` : ''}`;
      const press = (b, run) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); run(e); }); b.addEventListener('mousedown', (e) => e.preventDefault()); }; // bez zaznaczenia, bo spacja ma ruszac z belki, a nie klikac
      const holdOn = (b, now, run) => { // przytrzymany przycisk powtarza sie jak klawisz, az palec sie podniesie albo nie ma juz dokad. now(): ten przycisk teraz, bo nowa belka rysuje je od nowa
        let left = 0; const stop = () => { clearTimeout(left); for (const n of ENDS) { removeEventListener(n, stop, true); b.removeEventListener(n, stop); } }; for (const n of ENDS) { addEventListener(n, stop, true); b.addEventListener(n, stop); } // Safari konczy dotyk na przycisku, ktorego juz nie ma w dokumencie
        let due = 0, gave = false; const wait = (ms) => { due = performance.now() + ms; left = setTimeout(again, ms); };
        // gdy strona sie przyciela, podniesienie palca czeka jeszcze w kolejce: raz dajemy mu dojsc, zamiast przesuwac belke drugi raz
        function again() { const it = now(); if (!it || it.disabled || root.hidden) return stop(); if (!gave && performance.now() - due > LATE) { gave = true; return wait(LATE); } gave = false; run(); wait(HOLD[1]); }
        wait(HOLD[0]);
      };
      const skip = root.querySelector('[data-skip]'); if (skip) press(skip, lesson.skip);
      { const more = $('[data-wiecej]', root); if (more) press(more, () => { const box = $('.wiecej', root); box.hidden = !box.hidden; unfolded = !box.hidden; more.setAttribute('aria-expanded', !box.hidden); }); }
      root.querySelectorAll('[data-camera]').forEach((b) => press(b, (e) => act(e, 'camera', picked + +b.dataset.camera)));
      root.querySelectorAll('[data-zoom]').forEach((b) => press(b, (e) => act(e, 'zoom', ZOOM.step ** (2 * b.dataset.zoom))));
      root.querySelectorAll('[data-launch]').forEach((b) => press(b, (e) => act(e, 'launch')));
      root.querySelectorAll('[data-ghost]').forEach((b) => press(b, (e) => act(e, 'ghost', +b.dataset.ghost)));
      root.querySelectorAll('[data-cheer]').forEach((b) => press(b, (e) => { act(e, 'cheer', b.dataset.cheer); b.animate?.([{ transform: 'scale(.86)' }, { transform: 'none' }], 180); }));
      root.querySelectorAll('[data-gate]').forEach((b) => press(b, (e) => { const way = +b.dataset.gate; act(e, 'gate', way); holdOn(b, () => root.querySelector(`[data-gate="${way}"]`), () => act({ timeStamp: performance.now() }, 'gate', way, true)); }));
      root.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); act(e, b.dataset.t === 'main' ? 'telemark' : b.dataset.t, 1); }));
    },
    hide() { root.hidden = true; },
    /** Wybicie duzo za wczesnie: skoczek stracil rownowage i spada z progu. */
    early() { note = 'Za wcześnie! 0 punktów'; noteLeft = TAKEOFF_NOTE; },
    /** Zaraz po progu: o ile ms wybicie bylo obok. */
    takeoff({ tau, takeoff, gusts }) {
      const off = tau === null ? null : tau - TUNING.pushIdeal;
      note = off === null ? 'Bez wybicia' : takeoff > 0.93 ? `Idealne wybicie${gusts ? ', masz podmuch' : ''}` : `Wybicie ${Math.round(Math.abs(off) * 1000)} ms za ${off > 0 ? 'wcześnie' : 'późno'}`;
      noteLeft = TAKEOFF_NOTE;
    },
    /** Arcade: licznik figur. Pokazuje te, ktora trwa, i wszystkie polaczone przed nia; what to zdarzenie skoku. */
    figure({ tricks, trick }, what) {
      const box = $('#h-kombo'); if (!box || (what === 'fall' && box.hidden)) return;
      const lost = what === 'fall', now = trick && `${trick.linked ? '+' : ''}${trick.kind}${trick.grab ? '*' : ''}`, all = now ? [...tricks, now] : tricks, list = trickList(all); if (!list.length) return;
      const from = list.length - list.at(-1).combo, chain = list.slice(from), { combo, times } = list.at(-1), sum = chain.reduce((n, t) => n + t.points, 0);
      box.innerHTML = `${combo > 1 || lost ? `<h3>${lost ? 'Stracone' : `Kombo <b>×${num(times, times % 0.5 ? 2 : times % 1 ? 1 : 0)}</b>`}</h3>` : ''}<ul>${chain.slice(-4).map((t, i, a) => `<li class="${now && !lost && i === a.length - 1 ? 'teraz' : ''}"><span>${figureName(all[from + chain.length - a.length + i])}</span><b>+${num(t.points, 0)}</b></li>`).join('')}</ul>${combo > 1 ? `<p><span>Razem</span><b>+${num(sum, 0)}</b></p>` : ''}`;
      box.className = `kombo ${lost ? 'stracone' : ''} ${what === 'tricked' ? 'gotowe' : ''}`; box.hidden = false; figureLeft = now && !lost ? Infinity : FIGURE_NOTE;
    },
    /** Pasek pozycji w px: ile na radian i na pelne wychylenie w bok, gdzie lezy srodek i cala ramka. Mierzy uklad, wiec tylko przy dotknieciu. */
    scale(snow = false) {
      const gauge = $('#h-gauge'), was = gauge.hidden; gauge.hidden = false; const box = gauge.getBoundingClientRect(), rail = $('.rail', gauge).getBoundingClientRect(); gauge.hidden = was;
      return { rad: (rail.height * (snow ? SCALE : AIR)) / 100, side: (rail.width * SCALE) / 100, x: rail.left + rail.width / 2, y: rail.top + rail.height * (snow ? 0.5 : 0.5 + (AIR * REST) / 100), box: was ? new DOMRect(-1e4, 0, 0, 0) : box };
    },
    update(dt, f, { paused, grip: holding = true, mouse = false, light = null, touching = null, waiting = null, call = null, sure = false, shot = 0, name = '', zoom = 1, gate: stand = 0, gates = 0, ghost = '' }) {
      if (root.hidden) return;
      noteLeft -= dt; known = sure; waits = waiting; calls = call; calling(f.phase === 'gate' || watching ? call : null); grip = holding; byMouse = mouse && !holding; if (figureLeft < Infinity && (figureLeft -= dt) < 0) { figureLeft = Infinity; const box = $('#h-kombo'); if (box) box.hidden = true; }
      // na telefonie pasek, opis i przyciski ladowania wchodza razem, na kazdej skoczni tyle samo przed ziemia
      const close = ground.update(f, LAND.air); soon = onTouch ? close.near : f.ttg < LANDING.span && f.air > LAND.air;
      say(paused ? '' : hint(f, light, touching));
      picked = shot; if (!watching && !lesson && f.phase === 'gate') { put($('.kamera', root), name); put($('.skala', root), `Zoom ${num(zoom)}×`); if (ghost && $('.duchem', root)) put($('.duchem', root), ghost); if (training) { put($('.belki', root), `Belka ${stand}`); for (const b of root.querySelectorAll('[data-gate]')) b.disabled = stand === (b.dataset.gate > 0 ? 1 : gates); } } root.classList.toggle('jedzie', f.phase !== 'gate'); // kamere i zoom wybiera sie na belce, potem wybierak zjezdza
      const flight = f.phase === 'flight'; if (flight) unfolded = false; root.classList.toggle('lot', flight && !watching); near = soon && flight && !(lesson?.number < 3); root.classList.toggle('wysoko', !near); root.classList.toggle('laduj', near && !pro && !f.landing && f.ttg <= LANDING.from && f.ttg >= LANDING.to);
      // telefon nie ma paska ladowania: przyciski wchodza szare, w dobrej chwili sa zielone, a po niej znowu szare
      if (onTouch && near) { const { from, to } = LANDING, t = f.ttg, look = (!bars || pro ? 0 : t > from ? 0.4 * clamp(1 - (t - from) / Math.max(close.from - from, 1e-3), 0, 1) ** 2 : t >= to ? 1 : clamp(1 - (to - t) / FADE, 0, 1) ** 2).toFixed(2); for (const i of root.querySelectorAll('.lad i')) if (i.style.opacity !== look) i.style.opacity = look; }
      for (const b of root.querySelectorAll('.lad')) b.setAttribute('aria-pressed', (f.landing ?? waiting) === (b.dataset.t === 'main' ? 'telemark' : b.dataset.t)); // przycisk mowi, co gra zapamietala
      const bar = f.phase === 'inrun' && !f.pushed ? TAKEOFF : flight && !(lesson?.number < 3) && !f.landing && !f.trick && soon && !onTouch ? LANDING : null, left = bar === TAKEOFF ? edgeIn(f) : f.ttg, span = bar?.span, timing = $('#h-timing');
      // w trudnym sterowaniu chwile trzeba wyczuc samemu
      timing.hidden = watching || pro || !bars || !bar || !!f.fall || left > span;
      if (!timing.hidden) {
        const at = (t) => (1 - t / span) * 100, zone = $('.zone', timing);
        shift($('.now', timing), at(Math.max(0, left)), 0); lay(zone, 'left', at(bar.from)); lay(zone, 'width', at(bar.to) - at(bar.from));
      }
      const gusts = $('#h-gusts');
      if (gusts) { gusts.hidden = !flight || !!f.fall; [...gusts.children].forEach((el, i) => el.classList.toggle('pelny', i < f.gusts)); }
      const gauge = $('#h-gauge'), snow = f.phase === 'outrun'; gauge.classList.toggle('cicho', !snow && f.air > NAMES); gauge.classList.toggle('snieg', snow);
      gauge.hidden = watching || lesson?.number === 1 || (snow && lesson?.number === 2) || !bars || !!f.fall || !!f.trick || !(flight || (snow && !f.safe));
      if (gauge.hidden) return;
      // poprzeczka to cialo; w locie czerwone pola przesuwa wiatr, na sniegu granice stoja
      const off = Math.abs(f.balance), scale = snow ? SCALE : AIR, red = (v) => Math.max(0, 50 - scale * v);
      const [at, front, back] = snow ? [f.balance, 1, 1] : [f.balance * (f.balance < 0 ? f.front : f.back) + REST, f.front - REST, f.back + REST];
      const [ahead, behind] = gauge.querySelectorAll('.kres'); shift(ahead, 0, red(front) - 100); shift(behind, 0, 100 - red(back));
      const best = $('.dobre', gauge); shift(best, 0, snow ? 50 - SCALE * GREEN : 50 + AIR * (REST - f.front * BEST[0]), (snow ? 2 * SCALE * GREEN : AIR * (f.front * BEST[0] + f.back * BEST[1])) / 100);
      shift($('.bieg', gauge), pro ? SCALE * Math.max(-1.05, Math.min(1.05, f.side)) : 0, Math.max(3, Math.min(97, 50 + scale * at)));
      const worst = Math.max(off, pro ? Math.abs(f.side) : 0); const state = worst > (snow ? 0.7 : DANGER) ? 'danger' : worst > (snow ? GREEN : WARN) ? 'warn' : ''; if (gauge.dataset.state !== state) gauge.dataset.state = state;
    },
  };
}
