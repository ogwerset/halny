// Ustawienia gracza.
import { $, esc, slider } from './dom.js';
import { CONTROLS } from './menu.js';

export const showSettings = (screen, save, change, back) => {
  screen.show(`<section class="sheet gra ustawienia"><h2>Ustawienia</h2><div class="dwie"><div>
    <label class="f"><span>Imię na tablicy</span><input type="text" id="name" maxlength="22" value="${esc(save.name)}"><span></span></label>
    <label class="f"><span>Kombinezon</span><input type="color" id="suit" value="${save.suit}"><span></span></label>
    <label class="f"><span>Kask i dodatki</span><input type="color" id="trim" value="${save.trim}"><span></span></label>
    ${slider('assist', 'Asysta balansu', 0, 1, 0.05, save.assist)}
    <p class="dim">Przy 0% powietrze samo wytrąca narty z równowagi i wszystko jest w Twoich rękach.</p>
    <div class="row"><button data-do="hints" aria-pressed="${save.hints}">Wskazówki w skoku</button></div></div><div><h3>Sterowanie</h3>${CONTROLS}</div></div>
    <div class="row"><button class="primary" data-do="back">Gotowe</button></div></section>`,
  { back, hints: (_, b) => { save.hints = !save.hints; b.setAttribute('aria-pressed', save.hints); change(); } }, back);
  const out = () => { $('output', screen.root).textContent = `${Math.round(save.assist * 100)}%`; };
  out();
  for (const id of ['name', 'suit', 'trim', 'assist']) $(`#${id}`).addEventListener('input', (e) => { save[id] = id === 'assist' ? +e.target.value : e.target.value || 'Ty'; out(); change(); });
};
