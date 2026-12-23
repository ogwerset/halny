// Karta po skoku i pasek powtorki.
import { esc, num, signed } from './dom.js';

const FALLS = { tumble: 'Przekręcenie do przodu', stall: 'Zerwanie noszenia', unprepared: 'Brak przygotowania do lądowania', impact: 'Za daleko, zbyt mocne uderzenie', balance: 'Utrata równowagi po lądowaniu' };

export const showResult = (screen, r, info, on) => {
  const early = r.tau === null ? 'brak wybicia' : r.takeoff > 0.93 ? 'idealne' : r.tau > 0.16 ? `${Math.round((r.tau - 0.16) * 1000)} ms za wcześnie` : `${Math.round((0.16 - r.tau) * 1000)} ms za późno`;
  const landing = r.fall ? FALLS[r.fall] : r.landing === 'telemark' ? 'Telemark' : 'Na dwie nogi';
  screen.show(`<section class="card"><div><p>${esc(info.title)}</p><div class="big num">${num(r.distance)} m</div><p style="margin-top:8px;font-weight:600;color:${r.fall ? 'var(--bad)' : 'var(--good)'}">${landing}${info.record ? '. Nowy rekord!' : ''}</p></div>
    <div class="notes">${r.notes.map((n, i) => `<span class="${r.dropped.includes(i) ? 'out' : ''}">${num(n)}</span>`).join('')}</div>
    <dl><dt>Wybicie</dt><dd>${early}</dd><dt>Prędkość na progu</dt><dd>${num(r.speed)} km/h</dd><dt>Odległość</dt><dd>${num(r.distancePts)}</dd><dt>Wiatr (${signed(r.wind)} m/s)</dt><dd>${signed(r.windPts)}</dd>${r.gatePts ? `<dt>Belka</dt><dd>${signed(r.gatePts)}</dd>` : ''}<dt class="sum">Nota</dt><dd class="sum">${num(r.total)}</dd></dl>
    <div class="row"><button class="primary grow" data-do="next" autofocus>${info.next}</button><button data-do="replay">Powtórka</button><button data-do="menu">Menu</button></div></section>`, on, on.menu);
};

export const showReplayBar = (screen) => {
  screen.show(`<div class="card" style="width:auto"><p><b>Powtórka</b> <span class="dim"><kbd>C</kbd> kamera, <kbd>Spacja</kbd> tempo, <kbd>Esc</kbd> koniec</span></p></div>`);
  document.activeElement?.blur();
};
