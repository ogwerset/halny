// Ustawienia gracza. Kazda zmiana dziala od razu, nie ma czego zatwierdzac.
import { CHOICES } from '../quality.js';
import { $, choice, esc, press, slider } from './dom.js';
import { modeOf } from '../store.js';
import { controls } from './menu.js';

/** picture: { changed(), measure() }: zmiana jakosci obrazu i pomiar plynnosci. */
export const showSettings = (screen, save, change, back, picture) => {
  screen.show(`<section class="sheet gra ustawienia"><h2>Ustawienia</h2><div class="dwie"><div>
    ${choice('quality', 'Jakość obrazu', CHOICES, save.quality)}
    <p class="dim">Automatyczna sama dobiera wygląd. Przy pozostałych gra zmienia tylko ostrość, gdy brakuje klatek.</p>
    ${choice('control', 'Sterowanie', [['simple', 'Proste'], ['hard', 'Trudne']], save.control)}
    ${choice('physics', 'Fizyka', [['normal', 'Normalna'], ['arcade', 'Arcade']], save.physics)}
    <p class="dim" id="jak"></p>
    ${choice('hints', 'Wskazówki w skoku', [[true, 'Włączone'], [false, 'Wyłączone']], save.hints)}
    ${slider('assist', 'Asysta balansu', 0, 1, 0.05, save.assist)}
    <p class="dim">Przy 0% powietrze samo wytrąca narty z równowagi i wszystko jest w Twoich rękach.</p>
    <label class="f"><span>Imię na tablicy</span><input type="text" id="name" maxlength="22" value="${esc(save.name)}"></label>
    <label class="f"><span>Kombinezon</span><input type="color" id="suit" value="${save.suit}"></label>
    <label class="f"><span>Kask i dodatki</span><input type="color" id="trim" value="${save.trim}"></label></div>
    <div><h3>Klawisze</h3><div id="klawisze"></div></div></div>
    <div class="row"><button class="primary" data-do="back">Gotowe</button><button data-do="measure">Zmierz płynność</button><span class="dim">Trwa około minuty, wynik skopiujesz jednym przyciskiem.</span></div></section>`,
  {
    back, measure: picture.measure,
    quality: (v) => { save.quality = v; press(screen.root, 'quality', v); change(); picture.changed(); },
    control: (v) => { save.control = v; press(screen.root, 'control', v); how(); change(); },
    physics: (v) => { save.physics = v; press(screen.root, 'physics', v); how(); change(); },
    hints: (v) => { save.hints = v === 'true'; press(screen.root, 'hints', v); change(); },
  }, back);
  screen.pick($('[data-do=quality][aria-pressed=true]', screen.root));
  const HOW = { simple: 'Proste: wybicie i pochylenie.', hard: 'Trudne: dochodzą boki, krótsze wybicie bez paska i ciaśniejsze granice.', normal: 'Normalna: jak na prawdziwej skoczni.', arcade: 'Arcade: wyżej, salta zamiast upadków w locie i podmuch na spację.' };
  function how() { $('#jak', screen.root).textContent = `${HOW[save.control]} ${HOW[save.physics]}`; $('#klawisze', screen.root).innerHTML = controls(modeOf(save)); }
  how();
  const out = () => { $('output', screen.root).textContent = `${Math.round(save.assist * 100)}%`; };
  out();
  for (const id of ['name', 'suit', 'trim', 'assist']) $(`#${id}`).addEventListener('input', (e) => { save[id] = id === 'assist' ? +e.target.value : e.target.value || 'Ty'; out(); change(); });
};
