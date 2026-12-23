// Interfejs gry w trakcie skoku: podpowiedzi, pasek wybicia, wskaznik rownowagi, przyciski dotykowe.
// Predkosc, wiatr i odleglosc pokazuja zegary (tv.js).
import { ARCADE_TUNING, TUNING, takeoffQuality } from '../../core/physics.js';
import { trickPoints } from '../../core/arcade.js';
import { ZOOM } from '../cameras.js';
import { $, key, num } from './dom.js';
import { FIGURES } from './figury.js';

// jeden jezyk dla wybicia i ladowania: znacznik jedzie w prawo, a dobra chwila to zielone pole. Czasy w s przed progiem albo przed ziemia
const good = Array.from({ length: 120 }, (_, i) => i / 100).filter((tau) => takeoffQuality(tau) >= 0.9);
const TAKEOFF = { span: 1.2, from: good.at(-1), to: good[0] }, LANDING = { span: 1.5, from: 0.75, to: 0.42 };
const SCALE = 45; // % wskaznika na pelne wychylenie dzwigni
const SLAM = 8; // m/s wiatru z gory, od ktorego telemark przestaje trzymac
const WARN = 0.7, DANGER = 0.9; // czesc zapasu do granicy, od ktorej wskaznik ostrzega
const TRICK_NOTE = 0.9;
const TAKEOFF_NOTE = 1.6; // s po progu, tyle wisi ocena wybicia

const edgeIn = (f) => f.u / Math.max(f.speed, 1); // sekundy do progu
/** Jaka czesc zapasu do granicy zajmuje pochylenie: 1 to upadek. */
const use = (f) => (f.lean < 0 ? -f.lean / Math.max(0.05, f.front) : f.lean / Math.max(0.05, f.back));

export function createHud(root) {
  let hints = true, onTouch = false, wild = false, training = false, watching = false, pro = false, arcade = false, note = '', noteLeft = 0, shown = null;
  function hint(f) {
    if (watching) return onTouch ? 'Dotknij: następny. Przytrzymaj: Twoja kolejka' : `${key('Spacja')} następny ${key('Przytrzymaj')} Twoja kolejka`;
    if (f.phase === 'gate') return onTouch ? 'Przytrzymaj palec' : `Przytrzymaj ${key('Spacja')} ${training ? `<span class="para">${key('←')}${key('→')}</span> belka ${key('V')} wiatr` : ''}`;
    if (!hints || f.fall) return '';
    if (f.phase === 'inrun') {
      if (f.pushed) return '';
      if (f.held === null) return onTouch ? 'Przytrzymaj palec' : `Przytrzymaj ${key('Spacja')}`;
      return edgeIn(f) < TAKEOFF.span + 0.6 ? `Puść ${onTouch ? '' : key('Spacja')} ${pro ? 'na progu' : 'w zielonym polu'}` : '';
    }
    if (f.phase === 'outrun') return f.safe || Math.abs(f.balance) < 0.3 ? '' : f.balance > 0 ? `${onTouch ? 'W przód' : `${key('↑')} w przód`}` : `${onTouch ? 'W tył' : `${key('↓')} w tył`}`;
    if (noteLeft > 0) return note;
    if (f.landing) return '';
    if (f.ttg < LANDING.span && wild && f.windUp < -SLAM) return onTouch ? 'Docisk! Ląduj na dwie nogi' : `Docisk! ${key('X')} na dwie nogi`;
    if (f.ttg < LANDING.span && f.air > 0.8) return onTouch ? 'Ląduj w zielonym polu' : `${key('Spacja')} telemark ${key('X')} dwie nogi`;
    if (arcade && !f.trick && f.gusts >= 1 && f.boost === 0 && f.ttg > 1 && f.ttg < 3) return onTouch ? 'Dotknij: podmuch' : `${key('Spacja')} podmuch`;
    if (arcade && !f.trick && f.tricks === 0 && f.ttg > 2) return onTouch ? '' : `Trzymaj ${key('↓')} salto`;
    if (pro && Math.abs(f.side) > 0.45) return f.side > 0 ? `${onTouch ? '' : key('←')} w lewo` : `${onTouch ? '' : key('→')} w prawo`;
    if (use(f) > DANGER) return f.lean < 0 ? `${onTouch ? '' : key('↓')} odpuść` : `${onTouch ? '' : key('↑')} w przód`;
    return use(f) < 0.3 && f.lean > -0.2 ? (onTouch ? 'Palec w górę: dalej' : `${key('↑')} dalej`) : '';
  }
  const say = (html) => { if (html !== shown) { shown = html; const el = $('#h-hint'); el.innerHTML = html; el.hidden = !html; } };
  return {
    init({ hints: showHints, touch, act, wild: sick = false, training: alone = false, watching: rival = false, pro: hard = false, arcade: loose = false }) {
      root.hidden = false; root.className = `gra ${touch ? 'istouch' : ''} ${rival ? 'rywal' : ''}`; hints = showHints; onTouch = touch; wild = sick; training = alone; watching = rival; pro = hard && !rival; arcade = loose; noteLeft = 0; shown = null;
      root.innerHTML = `${wild ? '<em class="wild">Chory wiatr</em>' : ''}<div class="hint" id="h-hint" hidden></div>
        <div class="timing" id="h-timing" hidden><div class="zone"></div><div class="now"></div></div>
        <div class="gauge ${pro ? 'pole' : ''}" id="h-gauge" hidden><div class="rail"><i class="gora"></i><i class="dol"></i></div><div class="pin"></div><span>przód</span><span>tył</span></div>
        ${arcade && !watching ? `<div class="podmuchy" id="h-gusts" hidden>${'<i></i>'.repeat(ARCADE_TUNING.gusts)}<b>Podmuch</b></div>` : ''}
        <div class="touch">${arcade && !pro ? '<button data-t="roll">Beczka</button>' : ''}<button data-t="main">Telemark</button><button data-t="parallel">Dwie nogi</button></div><div class="zoom"><button data-zoom="1" aria-label="Przybliż">+</button><button data-zoom="-1" aria-label="Oddal">−</button></div>`;
      root.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); act('zoom', ZOOM.step ** (2 * b.dataset.zoom)); }));
      root.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (b.dataset.t === 'roll') act('gate', 1); else act(b.dataset.t === 'main' ? 'telemark' : b.dataset.t); }));
    },
    hide() { root.hidden = true; },
    /** Zaraz po progu: o ile ms wybicie bylo obok. */
    takeoff({ tau, takeoff, gusts }) {
      const off = tau === null ? null : tau - TUNING.pushIdeal;
      note = off === null ? 'Bez wybicia' : takeoff > 0.93 ? `Idealne wybicie${gusts ? ', masz podmuch' : ''}` : `Wybicie ${Math.round(Math.abs(off) * 1000)} ms za ${off > 0 ? 'wcześnie' : 'późno'}`;
      noteLeft = TAKEOFF_NOTE;
    },
    /** Arcade: skonczona figura i ile jest warta. */
    trick({ tricks }) {
      note = `${FIGURES[tricks.at(-1)]} <b class="plus">+${num(trickPoints(tricks) - trickPoints(tricks.slice(0, -1)), 0)}</b>`;
      noteLeft = TRICK_NOTE;
    },
    update(dt, f, { paused }) {
      if (root.hidden) return;
      noteLeft -= dt;
      say(paused ? '' : hint(f));
      const flight = f.phase === 'flight'; root.classList.toggle('lot', flight && !watching);
      const bar = f.phase === 'inrun' && !f.pushed ? TAKEOFF : flight && !f.landing && !f.trick && f.air > 0.8 ? LANDING : null, left = bar === TAKEOFF ? edgeIn(f) : f.ttg, timing = $('#h-timing');
      // w trudnym sterowaniu chwile trzeba wyczuc samemu
      timing.hidden = watching || pro || !hints || !bar || !!f.fall || left > bar.span;
      if (!timing.hidden) {
        const at = (t) => (1 - t / bar.span) * 100, zone = $('.zone', timing);
        $('.now', timing).style.left = `${at(Math.max(0, left))}%`; zone.style.left = `${at(bar.from)}%`; zone.style.width = `${at(bar.to) - at(bar.from)}%`;
      }
      const gusts = $('#h-gusts');
      if (gusts) { gusts.hidden = !flight || !!f.fall; [...gusts.children].forEach((el, i) => el.classList.toggle('pelny', i < f.gusts)); }
      const gauge = $('#h-gauge'), snow = f.phase === 'outrun';
      gauge.hidden = watching || !hints || !!f.fall || !!f.trick || !(flight || (snow && !f.safe && f.landedT > 0.2 && (pro || Math.abs(f.balance) > 0.2)));
      if (gauge.hidden) return;
      // w locie poprzeczka to dzwignia gracza, a czerwone pola przesuwa wiatr; na sniegu poprzeczka to cialo, granice stoja
      const pin = $('.pin', gauge), [at, front, back] = snow ? [f.balance, 1, 1] : [f.lean, f.front, f.back], off = snow ? Math.abs(f.balance) : use(f), red = (v) => `${Math.max(0, 50 - SCALE * v)}%`;
      $('.gora', gauge).style.height = red(front); $('.dol', gauge).style.height = red(back);
      pin.style.top = `${50 + SCALE * Math.max(-1.05, Math.min(1.05, at))}%`; if (pro) pin.style.left = `${50 + SCALE * Math.max(-1.05, Math.min(1.05, f.side))}%`;
      const worst = Math.max(off, pro ? Math.abs(f.side) : 0); gauge.dataset.state = worst > DANGER ? 'danger' : worst > WARN ? 'warn' : '';
    },
  };
}
