// Belka z rywalem w trakcie konkursu: kto skacze, ile leci i co mu to dalo. Oprawa graficzna dochodzi w zadaniu 21.
import { esc, num } from './dom.js';

export function createTv(root) {
  const box = document.createElement('div');
  box.className = 'tvbar'; box.hidden = true;
  root.after(box);
  let live = null, done = false;
  return {
    jumper(entry, { hill, round, gate, goal }) {
      done = false; box.hidden = false;
      box.innerHTML = `<div class="who"><b class="num">${entry.bib}</b><span>${esc(entry.name)}</span><small>${entry.club}</small></div>
        <div class="live num"></div><p>${hill.name}, seria ${round}, belka ${gate}${goal === null ? '' : `. Do prowadzenia: ${num(goal)} m`}</p><p class="dim"><kbd>Spacja</kbd> następny, przytrzymaj: do Twojej kolejki</p>`;
      live = box.querySelector('.live');
    },
    update(f) {
      if (box.hidden || done) return;
      live.textContent = f.phase === 'inrun' ? `${num(f.speed * 3.6, 0)} km/h` : f.phase === 'gate' ? '' : `${num(f.distance)} m`;
    },
    result(r, { place, total }) {
      done = true;
      live.innerHTML = `${num(r.distance)} m <em>${r.fall ? 'upadek, ' : ''}${num(total)} pkt</em> <strong>${place}. miejsce</strong>`;
    },
    event() {},
    hide() { box.hidden = true; },
  };
}
