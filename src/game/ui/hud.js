// Nakladka w trakcie skoku. Czyta tylko migawke skoku.
import { takeoffQuality } from '../../core/physics.js';
import { ZOOM } from '../cameras.js';
import { $, esc, num, signed } from './dom.js';

const TIMING_SPAN = 1.2; // tyle sekund do progu miesci pasek wybicia
// zielone pole: wybicie warte co najmniej 90%
const GOOD = Array.from({ length: 120 }, (_, i) => i / 100).filter((tau) => takeoffQuality(tau) >= 0.9), TIMING_FROM = GOOD.at(-1), TIMING_TO = GOOD[0];
const SLAM = 8; // m/s wiatru z gory, od ktorego telemark przestaje trzymac
const WARN = 0.45, DANGER = 0.7; // wychylenie, od ktorego wskaznik ostrzega

const edgeIn = (f) => f.u / Math.max(f.speed, 1); // sekundy do progu

export function createHud(root) {
  let hints = true, onTouch = false, wild = false;
  function hint(f, training) {
    if (f.phase === 'gate') return onTouch ? 'Dotknij, żeby ruszyć' : training ? 'Spacja lub klik: start.  ← → belka,  V wiatr' : 'Spacja lub klik: start';
    if (!hints || f.fall) return '';
    if (f.phase === 'inrun') return !f.pushed && edgeIn(f) < TIMING_SPAN ? 'Wybicie w zielonym polu' : '';
    if (f.phase === 'outrun') return !f.safe && f.landedT < 1.5 ? 'Trzymaj równowagę do linii' : '';
    if (f.landing || f.air < 1) return '';
    if (f.ttg < 1.2 && wild && f.windUp < -SLAM) return onTouch ? 'Docisk! Ląduj na dwie nogi' : 'Docisk! Ląduj na dwie nogi: X';
    if (f.ttg < 1) return 'Ląduj: spacja telemark, X dwie nogi';
    return Math.abs(f.balance) < WARN ? '' : f.balance > 0 ? 'Do przodu' : 'Do tyłu';
  }
  return {
    init(title, sub, { hints: showHints, touch, act, wild: sick = false }) {
      root.hidden = false; root.className = touch ? 'istouch' : ''; hints = showHints; onTouch = touch; wild = sick;
      root.innerHTML = `<div class="tl"><b>${esc(title)}</b><span id="h-sub">${esc(sub)}</span>${wild ? '<em class="wild">Chory wiatr</em>' : ''}</div><div class="tr"><div class="wind num"><span id="h-wind"></span><i><svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path id="h-arrow" d="M9 0H-8M-3 -5L-8 0L-3 5"/></svg></i></div>${wild ? '<div class="num" id="h-up"></div>' : ''}<span id="h-cam"></span></div>
        <div class="hint" id="h-hint"></div><div class="timing" id="h-timing" hidden><div class="zone"></div><div class="now"></div></div>
        <div class="gauge" id="h-gauge" hidden><div class="ok"></div><div class="pin"></div><span>tył</span><span>przód</span></div>
        <div class="live num"><strong id="h-main"></strong><span id="h-side"></span></div>
        <div class="touch"><button data-t="main">Telemark</button><button data-t="parallel">Dwie nogi</button></div><div class="zoom"><button data-zoom="1" aria-label="Przybliż">+</button><button data-zoom="-1" aria-label="Oddal">−</button></div>`;
      root.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); act('zoom', ZOOM.step ** (2 * b.dataset.zoom)); }));
      root.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); act(b.dataset.t); }));
    },
    hide() { root.hidden = true; },
    update(f, { camera, paused, training }) {
      if (root.hidden) return;
      const w = f.wind, kmh = f.speed * 3.6, inrun = f.phase === 'inrun', flight = f.phase === 'flight';
      $('#h-wind').textContent = `${signed(w)} m/s`;
      $('#h-arrow').setAttribute('transform', `rotate(${w >= 0 ? 30 : 210}) scale(${Math.min(1.15, 0.45 + Math.abs(w) * 0.25)})`);
      $('#h-arrow').style.stroke = w >= 0 ? 'var(--good)' : 'var(--bad)';
      if (wild) $('#h-up').textContent = !flight || Math.abs(f.windUp) < 0.5 ? '' : `${num(Math.abs(f.windUp), 0)} m/s ${f.windUp > 0 ? 'w górę' : 'w dół'}`;
      $('#h-cam').textContent = camera;
      $('#h-hint').textContent = paused ? '' : hint(f, training);
      $('#h-main').textContent = inrun ? `${num(kmh, 0)} km/h` : f.phase === 'gate' ? '' : `${num(f.distance)} m`;
      $('#h-side').textContent = flight ? `${num(kmh, 0)} km/h, ${num(Math.max(0, f.height), 0)} m nad zeskokiem` : '';
      const toEdge = inrun ? edgeIn(f) : 9, timing = $('#h-timing');
      timing.hidden = !hints || toEdge > TIMING_SPAN || f.pushed;
      if (!timing.hidden) {
        const at = (t) => (1 - t / TIMING_SPAN) * 100, zone = $('.zone', timing);
        $('.now', timing).style.left = `${at(toEdge)}%`; zone.style.left = `${at(TIMING_FROM)}%`; zone.style.width = `${at(TIMING_TO) - at(TIMING_FROM)}%`;
      }
      const gauge = $('#h-gauge'), off = Math.abs(f.balance);
      // gora i dol paska to upadek: na plecy i przez dzioby
      gauge.hidden = !hints || !(flight || (f.phase === 'outrun' && !f.safe)) || !!f.fall;
      if (!gauge.hidden) {
        $('.pin', gauge).style.top = `${Math.max(1, Math.min(99, 50 - f.balance * 50))}%`;
        gauge.dataset.state = off > DANGER ? 'danger' : off > WARN ? 'warn' : '';
      }
    },
  };
}
