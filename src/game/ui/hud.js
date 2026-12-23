// Nakladka w trakcie skoku. Czyta tylko migawke skoku.
import { $, esc, num, signed } from './dom.js';

const RAD = Math.PI / 180, BEST_ATTACK = 31; // srodek zielonej strefy wskaznika balansu
const TIMING_SPAN = 1.2, TIMING_FROM = 0.22, TIMING_TO = 0.11; // sekundy do progu: caly pasek i zielone pole

const edgeIn = (f) => f.u / Math.max(f.speed, 1); // sekundy do progu

export function createHud(root) {
  let hints = true, onTouch = false;
  function hint(f, training) {
    if (f.phase === 'gate') return onTouch ? 'Dotknij, żeby ruszyć' : training ? 'Spacja lub klik: start.  ← → belka,  V wiatr' : 'Spacja lub klik: start';
    if (!hints) return '';
    if (f.phase === 'inrun') return !f.pushed && edgeIn(f) < TIMING_SPAN ? 'Wybicie w zielonym polu' : '';
    return f.phase === 'flight' && !f.landing && f.ttg < 1 && f.air > 1 ? 'Ląduj: spacja telemark, X dwie nogi' : '';
  }
  return {
    init(title, sub, { hints: showHints, touch, act }) {
      root.hidden = false; root.className = touch ? 'istouch' : ''; hints = showHints; onTouch = touch;
      root.innerHTML = `<div class="tl"><b>${esc(title)}</b><span id="h-sub">${sub}</span></div><div class="tr"><div class="wind num"><span id="h-wind"></span><i><svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path id="h-arrow" d="M9 0H-8M-3 -5L-8 0L-3 5"/></svg></i></div><span id="h-cam"></span></div>
        <div class="hint" id="h-hint"></div><div class="timing" id="h-timing" hidden><div class="zone"></div><div class="now"></div></div>
        <div class="gauge" id="h-gauge" hidden><div class="ok"></div><div class="pin"></div><span>tył</span><span>przód</span></div>
        <div class="live num"><strong id="h-main"></strong><span id="h-side"></span></div>
        <div class="touch"><button data-t="main">Telemark</button><button data-t="parallel">Dwie nogi</button></div>`;
      root.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); act(b.dataset.t); }));
    },
    hide() { root.hidden = true; },
    update(f, { camera, paused, training }) {
      if (root.hidden) return;
      const w = f.wind, kmh = f.speed * 3.6, inrun = f.phase === 'inrun', flight = f.phase === 'flight';
      $('#h-wind').textContent = `${signed(w)} m/s`;
      $('#h-arrow').setAttribute('transform', `rotate(${w >= 0 ? 30 : 210}) scale(${Math.min(1.15, 0.45 + Math.abs(w) * 0.25)})`);
      $('#h-arrow').style.stroke = w >= 0 ? 'var(--good)' : 'var(--bad)';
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
      const gauge = $('#h-gauge');
      gauge.hidden = !hints || !flight;
      // zielona strefa = +-6 stopni od najlepszego kata natarcia
      if (!gauge.hidden) $('.pin', gauge).style.top = `${Math.max(1, Math.min(99, 50 - ((f.attack / RAD - BEST_ATTACK) / 6) * 11))}%`;
    },
  };
}
