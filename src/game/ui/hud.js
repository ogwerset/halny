// Interfejs gry w trakcie skoku: podpowiedzi, pasek wybicia, wskaznik rownowagi, przyciski dotykowe.
// Predkosc, wiatr i odleglosc pokazuja zegary (tv.js).
import { ARCADE_TUNING, PRO_TUNING, TUNING, takeoffQuality } from '../../core/physics.js';
import { trickPoints } from '../../core/arcade.js';
import { ZOOM } from '../cameras.js';
import { $, key, num } from './dom.js';
import { FIGURES } from './figury.js';

const TIMING_SPAN = 1.2; // tyle sekund do progu miesci pasek wybicia
// zielone pole: wybicie warte co najmniej 90%
const zoneFor = (sharp) => { const good = Array.from({ length: 120 }, (_, i) => i / 100).filter((tau) => takeoffQuality(tau) ** sharp >= 0.9); return [good.at(-1), good[0]]; };
const ZONE = zoneFor(1), PRO_ZONE = zoneFor(PRO_TUNING.sharp);
// w trudnym sterowaniu pasek jest dluzszy, a przed zielonym polem stoi drugie: tu wcisnij, zeby na progu nogi mialy pelna sile
const PRO_SPAN = 2.2, PRESS = [TUNING.pushIdeal + PRO_TUNING.loadTired, TUNING.pushIdeal + PRO_TUNING.loadFull];
const SLAM = 8; // m/s wiatru z gory, od ktorego telemark przestaje trzymac
const WARN = 0.45, DANGER = 0.7; // wychylenie, od ktorego wskaznik ostrzega
const TRICK_NOTE = 0.9;
const TAKEOFF_NOTE = 1.6; // s po progu, tyle wisi ocena wybicia

const edgeIn = (f) => f.u / Math.max(f.speed, 1); // sekundy do progu

export function createHud(root) {
  let hints = true, onTouch = false, wild = false, training = false, watching = false, pro = false, arcade = false, pressed = null, note = '', noteLeft = 0, shown = null;
  function hint(f) {
    if (watching) return onTouch ? 'Dotknij: następny. Przytrzymaj: Twoja kolejka' : `${key('Spacja')} następny ${key('Przytrzymaj')} Twoja kolejka`;
    if (f.phase === 'gate') return onTouch ? 'Dotknij, żeby ruszyć' : `${key('Spacja')} start ${training ? `<span class="para">${key('←')}${key('→')}</span> belka ${key('V')} wiatr` : ''}`;
    if (!hints || f.fall) return '';
    if (f.phase === 'inrun' && pro) {
      if (f.pushed) return '';
      if (f.held !== null) return onTouch ? 'Puść w zielonym polu' : `Puść ${key('Spacja')} w zielonym polu`;
      return edgeIn(f) < PRESS[0] + 0.35 ? (onTouch ? 'Przytrzymaj palec' : `Przytrzymaj ${key('Spacja')}`) : f.t < 3.2 ? `${onTouch ? '' : `<span class="para">${key('↑')}${key('↓')}${key('←')}${key('→')}</span>`} Trzymaj kropkę w środku` : '';
    }
    if (f.phase === 'inrun') return !f.pushed && edgeIn(f) < TIMING_SPAN ? (onTouch ? 'Dotknij w zielonym polu' : `${key('Spacja')} w zielonym polu`) : '';
    if (f.phase === 'outrun') return !f.safe && f.landedT < 1.5 ? 'Trzymaj równowagę do linii' : '';
    if (noteLeft > 0) return note;
    if (f.landing || f.air < 1) return '';
    if (arcade && !f.trick && f.gusts >= 1 && f.boost === 0 && f.ttg > 1 && f.ttg < 3) return onTouch ? 'Dotknij: podmuch' : `${key('Spacja')} podmuch`;
    if (arcade && !f.trick && f.tricks === 0 && f.ttg > 2) return onTouch ? '' : `Trzymaj ${key('↓')} salto`;
    if (f.ttg < 1.2 && wild && f.windUp < -SLAM) return onTouch ? 'Docisk! Ląduj na dwie nogi' : `Docisk! ${key('X')} na dwie nogi`;
    if (f.ttg < 1) return onTouch ? 'Ląduj' : `${key('Spacja')} telemark ${key('X')} dwie nogi`;
    if (pro && Math.abs(f.side) > Math.max(WARN, Math.abs(f.balance))) return f.side > 0 ? `${onTouch ? '' : key('←')} w lewo` : `${onTouch ? '' : key('→')} w prawo`;
    return Math.abs(f.balance) < WARN ? '' : f.balance > 0 ? `${onTouch ? '' : key('↑')} do przodu` : `${onTouch ? '' : key('↓')} do tyłu`;
  }
  const say = (html) => { if (html !== shown) { shown = html; const el = $('#h-hint'); el.innerHTML = html; el.hidden = !html; } };
  return {
    init({ hints: showHints, touch, act, wild: sick = false, training: alone = false, watching: rival = false, pro: hard = false, arcade: loose = false }) {
      root.hidden = false; root.className = `gra ${touch ? 'istouch' : ''} ${rival ? 'rywal' : ''}`; hints = showHints; onTouch = touch; wild = sick; training = alone; watching = rival; pro = hard && !rival; arcade = loose; pressed = null; noteLeft = 0; shown = null;
      root.innerHTML = `${wild ? '<em class="wild">Chory wiatr</em>' : ''}<div class="hint" id="h-hint" hidden></div>
        <div class="timing ${pro ? 'dlugi' : ''}" id="h-timing" hidden>${pro ? '<div class="trzymaj"></div><div class="sila"></div>' : ''}<div class="zone"></div><div class="now"></div></div>
        ${pro ? '<div class="gauge kolo" id="h-gauge" hidden><div class="ok"></div><div class="pin"></div></div>' : '<div class="gauge" id="h-gauge" hidden><div class="rail"><div class="ok"></div></div><div class="pin"></div><span>tył</span><span>przód</span></div>'}
        ${arcade && !watching ? `<div class="podmuchy" id="h-gusts" hidden>${'<i></i>'.repeat(ARCADE_TUNING.gusts)}<b>Podmuch</b></div>` : ''}
        <div class="touch">${arcade && !pro ? '<button data-t="roll">Beczka</button>' : ''}<button data-t="main">Telemark</button><button data-t="parallel">Dwie nogi</button></div><div class="zoom"><button data-zoom="1" aria-label="Przybliż">+</button><button data-zoom="-1" aria-label="Oddal">−</button></div>`;
      root.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); act('zoom', ZOOM.step ** (2 * b.dataset.zoom)); }));
      root.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (b.dataset.t === 'roll') act('gate', 1); else act(b.dataset.t === 'main' ? 'telemark' : b.dataset.t); }));
    },
    hide() { root.hidden = true; },
    /** Zaraz po progu: o ile ms wybicie bylo obok. */
    takeoff({ tau, takeoff, power, gusts }) {
      const off = tau === null ? null : tau - TUNING.pushIdeal;
      note = off !== null && power < 0.8 && Math.abs(off) < 0.12 ? (pressed === null || pressed < PRO_TUNING.loadFull ? 'Słabe wybicie, przytrzymaj dłużej' : 'Zmęczone nogi, przytrzymaj później') : off === null ? 'Bez wybicia' : takeoff > 0.93 ? `Idealne wybicie${gusts ? ', masz podmuch' : ''}` : `Wybicie ${Math.round(Math.abs(off) * 1000)} ms za ${off > 0 ? 'wcześnie' : 'późno'}`;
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
      const toEdge = f.phase === 'inrun' ? edgeIn(f) : 9, timing = $('#h-timing');
      const span = pro ? PRO_SPAN : TIMING_SPAN, [from, to] = pro ? PRO_ZONE : ZONE;
      timing.hidden = watching || !hints || toEdge > span || f.pushed;
      if (pro && f.phase === 'inrun' && !f.pushed) pressed = f.held;
      if (!timing.hidden) {
        const at = (t) => (1 - t / span) * 100, zone = $('.zone', timing);
        $('.now', timing).style.left = `${at(toEdge)}%`; zone.style.left = `${at(from)}%`; zone.style.width = `${at(to) - at(from)}%`;
        if (pro) {
          const press = $('.trzymaj', timing), force = $('.sila', timing), since = Math.min(100, at(toEdge + (f.held ?? 0)));
          press.style.left = `${at(PRESS[0])}%`; press.style.width = `${at(PRESS[1]) - at(PRESS[0])}%`;
          force.hidden = f.held === null; force.style.left = `${since}%`; force.style.width = `${at(toEdge) - since}%`; force.dataset.state = f.held < PRO_TUNING.loadFull ? 'malo' : f.held > PRO_TUNING.loadTired ? 'dlugo' : '';
        }
      }
      const gusts = $('#h-gusts');
      if (gusts) { gusts.hidden = !flight || !!f.fall; [...gusts.children].forEach((el, i) => el.classList.toggle('pelny', i < f.gusts)); }
      const gauge = $('#h-gauge'), off = pro ? Math.hypot(f.balance, f.side) : Math.abs(f.balance), riding = pro && f.phase === 'inrun' && f.t > 0.4 && !f.pushed;
      // gora i dol paska to upadek: na plecy i przez dzioby
      gauge.hidden = watching || !hints || !(flight || riding || (f.phase === 'outrun' && !f.safe)) || !!f.fall;
      if (!gauge.hidden) {
        const pin = $('.pin', gauge), k = 48 / Math.max(1, off);
        // kolo widac jak z gory: przod na gorze, wiec kropka jedzie w te strone, w ktora naciska gracz
        if (pro) { pin.style.top = `${50 + f.balance * k}%`; pin.style.left = `${50 + f.side * k}%`; } else pin.style.top = `${Math.max(1, Math.min(99, 50 - f.balance * 50))}%`;
        gauge.dataset.state = off > DANGER ? 'danger' : off > WARN ? 'warn' : '';
      }
    },
  };
}
