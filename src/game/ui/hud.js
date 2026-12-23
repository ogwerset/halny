// Interfejs gry w trakcie skoku: podpowiedzi, pasek wybicia, wskaznik rownowagi, przyciski dotykowe.
// Predkosc, wiatr i odleglosc pokazuja zegary (tv.js).
import { TUNING, takeoffQuality } from '../../core/physics.js';
import { ZOOM } from '../cameras.js';
import { $, key } from './dom.js';

const TIMING_SPAN = 1.2; // tyle sekund do progu miesci pasek wybicia
// zielone pole: wybicie warte co najmniej 90%
const GOOD = Array.from({ length: 120 }, (_, i) => i / 100).filter((tau) => takeoffQuality(tau) >= 0.9), TIMING_FROM = GOOD.at(-1), TIMING_TO = GOOD[0];
const SLAM = 8; // m/s wiatru z gory, od ktorego telemark przestaje trzymac
const WARN = 0.45, DANGER = 0.7; // wychylenie, od ktorego wskaznik ostrzega
const TAKEOFF_NOTE = 1.6; // s po progu, tyle wisi ocena wybicia

const edgeIn = (f) => f.u / Math.max(f.speed, 1); // sekundy do progu

export function createHud(root) {
  let hints = true, onTouch = false, wild = false, training = false, watching = false, note = '', noteLeft = 0, shown = null;
  function hint(f) {
    if (watching) return onTouch ? 'Dotknij: następny. Przytrzymaj: Twoja kolejka' : `${key('Spacja')} następny ${key('Przytrzymaj')} Twoja kolejka`;
    if (f.phase === 'gate') return onTouch ? 'Dotknij, żeby ruszyć' : `${key('Spacja')} start ${training ? `<span class="para">${key('←')}${key('→')}</span> belka ${key('V')} wiatr` : ''}`;
    if (!hints || f.fall) return '';
    if (f.phase === 'inrun') return !f.pushed && edgeIn(f) < TIMING_SPAN ? (onTouch ? 'Dotknij w zielonym polu' : `${key('Spacja')} w zielonym polu`) : '';
    if (f.phase === 'outrun') return !f.safe && f.landedT < 1.5 ? 'Trzymaj równowagę do linii' : '';
    if (noteLeft > 0) return note;
    if (f.landing || f.air < 1) return '';
    if (f.ttg < 1.2 && wild && f.windUp < -SLAM) return onTouch ? 'Docisk! Ląduj na dwie nogi' : `Docisk! ${key('X')} na dwie nogi`;
    if (f.ttg < 1) return onTouch ? 'Ląduj' : `${key('Spacja')} telemark ${key('X')} dwie nogi`;
    return Math.abs(f.balance) < WARN ? '' : f.balance > 0 ? `${onTouch ? '' : key('↑')} do przodu` : `${onTouch ? '' : key('↓')} do tyłu`;
  }
  const say = (html) => { if (html !== shown) { shown = html; const el = $('#h-hint'); el.innerHTML = html; el.hidden = !html; } };
  return {
    init({ hints: showHints, touch, act, wild: sick = false, training: alone = false, watching: rival = false }) {
      root.hidden = false; root.className = `gra ${touch ? 'istouch' : ''} ${rival ? 'rywal' : ''}`; hints = showHints; onTouch = touch; wild = sick; training = alone; watching = rival; noteLeft = 0; shown = null;
      root.innerHTML = `${wild ? '<em class="wild">Chory wiatr</em>' : ''}<div class="hint" id="h-hint" hidden></div>
        <div class="timing" id="h-timing" hidden><div class="zone"></div><div class="now"></div></div>
        <div class="gauge" id="h-gauge" hidden><div class="rail"><div class="ok"></div></div><div class="pin"></div><span>tył</span><span>przód</span></div>
        <div class="touch"><button data-t="main">Telemark</button><button data-t="parallel">Dwie nogi</button></div><div class="zoom"><button data-zoom="1" aria-label="Przybliż">+</button><button data-zoom="-1" aria-label="Oddal">−</button></div>`;
      root.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); act('zoom', ZOOM.step ** (2 * b.dataset.zoom)); }));
      root.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); act(b.dataset.t); }));
    },
    hide() { root.hidden = true; },
    /** Zaraz po progu: o ile ms wybicie bylo obok. */
    takeoff({ tau, takeoff }) {
      const off = tau === null ? null : tau - TUNING.pushIdeal;
      note = off === null ? 'Bez wybicia' : takeoff > 0.93 ? 'Idealne wybicie' : `Wybicie ${Math.round(Math.abs(off) * 1000)} ms za ${off > 0 ? 'wcześnie' : 'późno'}`;
      noteLeft = TAKEOFF_NOTE;
    },
    update(dt, f, { paused }) {
      if (root.hidden) return;
      noteLeft -= dt;
      say(paused ? '' : hint(f));
      const flight = f.phase === 'flight'; root.classList.toggle('lot', flight && !watching);
      const toEdge = f.phase === 'inrun' ? edgeIn(f) : 9, timing = $('#h-timing');
      timing.hidden = watching || !hints || toEdge > TIMING_SPAN || f.pushed;
      if (!timing.hidden) {
        const at = (t) => (1 - t / TIMING_SPAN) * 100, zone = $('.zone', timing);
        $('.now', timing).style.left = `${at(toEdge)}%`; zone.style.left = `${at(TIMING_FROM)}%`; zone.style.width = `${at(TIMING_TO) - at(TIMING_FROM)}%`;
      }
      const gauge = $('#h-gauge'), off = Math.abs(f.balance);
      // gora i dol paska to upadek: na plecy i przez dzioby
      gauge.hidden = watching || !hints || !(flight || (f.phase === 'outrun' && !f.safe)) || !!f.fall;
      if (!gauge.hidden) {
        $('.pin', gauge).style.top = `${Math.max(1, Math.min(99, 50 - f.balance * 50))}%`;
        gauge.dataset.state = off > DANGER ? 'danger' : off > WARN ? 'warn' : '';
      }
    },
  };
}
