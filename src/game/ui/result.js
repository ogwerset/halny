// Interfejs po skoku: co wyszlo, co poprawic i co dalej. Wynik pokazuja zegary (tv.js).
import { TUNING } from '../../core/physics.js';
import { esc, key, num, signed, termsSay, windClass } from './dom.js';
import { figuresOf } from './figury.js';
import { T } from '../../online/teksty.js';

const ms = (s) => `${Math.round(s * 1000)} ms`;
const takeoff = (r) => {
  if (r.tau === null) return 'brak';
  if (r.takeoff > 0.93) return 'idealne';
  const off = r.tau - TUNING.pushIdeal;
  return `${ms(Math.abs(off))} za ${off > 0 ? 'wcześnie' : 'późno'}`;
};
/** Co sie stalo i co zrobic inaczej nastepnym razem. t: gracz steruje palcem. */
/** t(palec, mysz, klawisze): slowa dla tego, czym gracz wlasnie skakal. */
const FALLS = {
  tumble: (r, t) => ['Przewrót przez dzioby', r.airTime < 1.3 && r.tau !== null && r.takeoff < 0.7 ? 'Spóźnione wybicie rzuciło Cię do przodu już za progiem. Wybij się wcześniej, w zielonym polu.' : `Skoczek stracił równowagę i poszedł na głowę. Gdy poprzeczka zbliża się do górnego czerwonego pola, stawiaj go ${t('palcem w dół', 'myszą w dół', 'strzałką ↓')}.`],
  early: (r, t) => ['Spalony skok, 0 punktów', `Wybicie jeszcze na najeździe, ${num(r.tau, 1)} s przed progiem. ${t('Puść palec', 'Klikaj', 'Puść spację')} dopiero, gdy znacznik na pasku wejdzie w zielone pole.`],
  stall: (r, t) => ['Zerwanie na plecy', `Za długo na hamulcu. Gdy poprzeczka dotyka dolnego czerwonego pola, połóż go ${t('palcem w górę', 'myszą w górę', 'strzałką ↑')}.`],
  unprepared: (r, t) => ['Lądowanie bez przygotowania', `${t('Dotknij Telemark albo Dwie nogi', 'Kliknij lewy albo oba', 'Wciśnij spację albo X')}, ${t('gdy przyciski zaświecą na zielono', 'gdy znacznik na pasku lądowania wejdzie w zielone pole', 'gdy znacznik na pasku lądowania wejdzie w zielone pole')}.`],
  impact: (r, t) => ['Nieustane lądowanie', r.landT < 0.3 ? `Przygotowanie zaczęte ${ms(r.landT)} przed ziemią to za późno. Celuj w pół sekundy.` : `Uderzenie jak przy zeskoku z ${num(r.impact)} m. ${r.landing === 'telemark' ? `Daleko za HS ląduj na dwie nogi${t('', ' (oba przyciski)', ' (X)')}.` : 'Głęboki przysiad ratuje tylko tego, kto leci równo i zaczął lądować pół sekundy przed ziemią. Może też pomóc niższa belka.'}`],
  balance: (r, t) => ['Upadek na odjeździe', `Po lądowaniu balansujesz dalej. Kontruj ${t('palcem w górę i w dół', 'myszą w górę i w dół', '↑ i ↓')} małymi ruchami aż za linię na dole.`],
  side: (r, t) => ['Upadek na bok', r.pro ? `Podmuch z boku przechylił Cię za mocno. Kontruj ${t('palcem w bok', 'myszą w bok', '← i →')} od razu, małymi ruchami.` : 'Takiego wiatru z boku nikt nie utrzyma. W trudnym sterowaniu możesz go chociaż kontrować.'],
  trick: () => ['Nie dokręcone', 'Zabrakło wysokości na pełny obrót. Zacznij figurę wyżej albo najpierw odpal podmuch.'],
  blown: () => ['Zdmuchnięcie za próg', 'Wiatr wygrał jeszcze przed bulą. Zejdź z siłą w edytorze, jeśli chcesz dolecieć niżej.'],
};
const flight = (shaky) => (shaky < 0.8 ? 'spokojny' : shaky < 2 ? 'lekko chwiejny' : 'chwiejny'); // punkty stylu stracone w locie

export const showResult = (screen, r, info, on) => {
  const [head, advice] = info.online && T.voids[r.void] ? (info.online === 'all' && T.voids[`${r.void}All`]) || T.voids[r.void] : r.void === 'late' ? ['Czas minął, 0 punktów', 'Zielone świeci 10 sekund. Rusz, zanim zgaśnie.'] : r.fall ? FALLS[r.fall]({ ...r, pro: info.pro }, (touch, mouse, keys) => (info.touch ? touch : info.mouse ? mouse : keys)) : ['', ''], why = info.mad && r.fall && ['tumble', 'stall', 'side', 'impact', 'balance'].includes(r.fall) ? 'Przy takim wietrze nie utrzyma się nikt. O to tu chodzi.' : advice; // rada na wiatr ponad skale bylaby kpina
  // po upadku liczy sie jedno zdanie: co poszlo nie tak. Po dobrym skoku wystarczy jeden wiersz nad przyciskami
  const rows = r.void ? [] : [...(r.fall ? [] : [['Wybicie', takeoff(r)]]), ...(r.trickPts ? [['Figury', `${figuresOf(r.tricks)}, ${signed(r.trickPts)}`]] : []), ...(r.fall ? [] : [['Lot', flight(info.shaky)], ['Lądowanie', `${r.landing === 'telemark' ? 'telemark' : 'na dwie nogi'}, ${r.squat > 0.25 ? 'w głębokim przysiadzie' : info.hard ? 'twardo' : 'miękko'}`]]), ...(info.wild || info.arcade ? [['Najwyżej', `${num(r.height, 0)} m nad zeskokiem`]] : [])];
  screen.show(`<section class="card gra ${r.fall || r.void ? 'upadek' : 'skrot'}">${head ? `<h2>${head}</h2>` : ''}<div class="srodek">${why ? `<p>${why}</p>` : ''}${info.force && !info.world ? `<p><span class="${windClass(info.force)}">Własny wiatr</span>, osobny rekord</p>` : ''}${info.note ? `<p class="stan">${esc(info.note)}</p>` : ''}${info.world === undefined || info.online ? '' : `<p class="swiat" ${info.world ? '' : 'hidden'}>${info.world}</p>`}${rows.length ? `<dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}</div></section>
    <div class="dalej gra">${info.next ? `<button class="primary" data-do="next" autofocus>${info.next}</button>` : ''}${info.still ? '' : '<button data-do="replay">Powtórka</button>'}${info.kept ? '' : '<button data-do="keep">Zapisz</button>'}<button data-do="menu" ${info.next ? '' : 'data-quiet'}>${info.online ? T.leave : 'Menu'}</button></div>`, { ...on, keep: (v, el) => { if (on.keep()) { el.textContent = 'Zapisany'; el.disabled = true; screen.pick(screen.root.querySelector('[data-do=next]')); } } }, on.menu);
};

const icon = (d) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
const IDLE = 3200; // ms bez ruchu, po ktorych pasek powtorki znika i zostaje sam obraz
const PLAY = icon('M4 2 14 8 4 14Z'), PAUSE = icon('M3 2H7V14H3ZM9 2H13V14H9Z'), BACK = icon('M8 2V14L1 8ZM15 2V14L8 8Z'), ON = icon('M8 2V14L15 8ZM1 2V14L8 8Z'), START = icon('M2 2H4V14H2ZM14 2V14L5 8Z');
const speedName = (v) => `${String(v).replace('.', ',')}×`;

const STIR = ['pointermove', 'pointerdown', 'keydown'];
/** Pasek powtorki. replay: createReplay(), on: { wind(way), end(), act(co, ile), keep(), film() }, kept: skok jest juz na liscie, film: da sie go nagrac -> { show(frame) }: os z progiem i ladowaniem, przyciski, tempa i odczyt. */
export const showReplayBar = (screen, replay, on, { kept = true, film = false, terms = null } = {}) => {
  const { marks } = replay, quiet = 'data-quiet tabindex="-1"', mark = (at, name) => (at === null ? '' : `<i class="chwila" style="left:${at * 100}%"><span>${name}</span></i>`);
  screen.show(`<section class="powtorka gra" aria-label="Powtórka">${terms ? `<p class="war">${termsSay(terms)}</p>` : ''}<div class="os" role="slider" aria-label="Miejsce w powtórce" aria-valuemin="0" aria-valuemax="100"><b class="gotowe"></b>${mark(marks.takeoff, 'Próg')}${mark(marks.touchdown, 'Lądowanie')}<b class="glowka"></b></div>
    <div class="pulpit"><div class="tasma"><button ${quiet} data-do="rewind" aria-label="Od początku">${START}</button><button ${quiet} data-way="-1" aria-label="Przewijaj wstecz">${BACK}</button><button ${quiet} class="graj" data-do="toggle" aria-label="Odtwarzaj albo zatrzymaj"></button><button ${quiet} data-way="1" aria-label="Przewijaj w przód">${ON}</button></div>
      <div class="tempa" role="group" aria-label="Tempo"><button ${quiet} data-do="tv" aria-label="Tempo z transmisji">TV</button>${replay.rates.map((v, n) => `<button ${quiet} data-do="tempo" data-v="${n}">${speedName(v)}</button>`).join('')}</div>
      <p class="odczyt"><span></span><span></span><span></span></p>
      <div class="reszta"><span class="lupa"><button ${quiet} data-do="zoom" data-v="1.25" aria-label="Przybliż">+</button><button ${quiet} data-do="zoom" data-v="0.8" aria-label="Oddal">−</button></span><button ${quiet} data-do="camera">Kamera</button>${kept ? '' : `<button ${quiet} data-do="keep">Zapisz</button>`}${film ? `<button ${quiet} data-do="film">Pobierz film</button>` : ''}<button ${quiet} data-do="end">Koniec</button></div></div>
    <p class="keys">${key('Spacja')} stop i start <span class="para">${key('←')}${key('→')}</span> przewijanie, w pauzie co klatkę <span class="para">${key('↑')}${key('↓')}</span> tempo ${key('R')} od początku ${key('C')} kamera ${key('Esc')} koniec</p></section>`,
  { rewind: () => replay.rewind(), toggle: () => replay.toggle(), tempo: (n) => replay.pick(+n), tv: () => replay.broadcast(), zoom: (v) => on.act('zoom', +v), camera: () => on.act('camera'), keep: on.keep, film: on.film, end: on.end }, null, () => { STIR.forEach((k) => removeEventListener(k, stir)); removeEventListener('pointerup', let_); removeEventListener('pointercancel', let_); on.wind(0); });
  const root = screen.root, axis = root.querySelector('.os'), done = root.querySelector('.gotowe'), head = root.querySelector('.glowka'), play = root.querySelector('.graj'), rates = [...root.querySelectorAll('.tempa button')], out = [...root.querySelectorAll('.odczyt span')];
  let drag = false, was = false, state = '', stirred = performance.now();
  function stir() { stirred = performance.now(); } STIR.forEach((k) => addEventListener(k, stir));
  function let_() { on.wind(0); if (drag) { drag = false; if (!was) replay.toggle(); } }
  const seek = (e) => { const r = axis.getBoundingClientRect(); replay.seek(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); };
  // zlapana os trzyma obraz w miejscu, a puszczona wraca do tego, co bylo: gralo albo stalo
  axis.addEventListener('pointerdown', (e) => { e.preventDefault(); axis.setPointerCapture(e.pointerId); drag = true; was = replay.paused; replay.pause(); seek(e); });
  axis.addEventListener('pointermove', (e) => { if (drag) seek(e); });
  root.querySelectorAll('[data-way]').forEach((b) => b.addEventListener('pointerdown', () => on.wind(+b.dataset.way)));
  addEventListener('pointerup', let_); addEventListener('pointercancel', let_);
  return {
    show(f) {
      const at = `${(replay.place * 100).toFixed(2)}%`; done.style.width = head.style.left = at; axis.ariaValueNow = Math.round(replay.place * 100);
      root.firstElementChild.classList.toggle('stoi', replay.paused); root.firstElementChild.classList.toggle('cicho', !replay.paused && !drag && performance.now() - stirred > IDLE);
      const now = `${replay.paused}${replay.tv ? -1 : replay.step}`;
      if (now !== state) { state = now; play.innerHTML = replay.paused ? PLAY : PAUSE; rates.forEach((b, n) => b.setAttribute('aria-pressed', n === (replay.tv ? 0 : replay.step + 1))); }
      const say = [`${num(replay.time, 2)} s`, f.phase === 'inrun' ? 'rozbieg' : `${num(f.distance)} m`, `${num(f.speed * 3.6, 0)} km/h`]; say.forEach((t, n) => { if (out[n].textContent !== t) out[n].textContent = t; });
    },
  };
};

/** Nagrywanie filmu z powtorki: cienki pasek postepu i jeden przycisk. -> { show(0-1) } */
export const showFilm = (screen, { stop }) => {
  screen.show(`<section class="film gra"><i class="rec"></i><span>Nagrywam film</span><b class="droga"><i></i></b><button data-do="stop" data-quiet>Przerwij</button></section>`, { stop }, stop); const bar = screen.root.querySelector('.droga i');
  return { show(at) { bar.style.transform = `scaleX(${at.toFixed(3)})`; } };
};
/** Film gotowy. share: na telefonie okno udostepniania, gdzie indziej plik juz sie pobral. */
export const showFilmDone = (screen, { blob, name }, { share, save, back }) => screen.show(`<section class="film gotowy gra"><p><b>${share ? 'Film gotowy' : 'Film pobrany'}</b><span>${esc(name)}, ${num(blob.size / 1e6)} MB</span></p>${share ? '<button data-do="share" autofocus>Udostępnij</button>' : ''}<button data-do="save">${share ? 'Pobierz' : 'Pobierz jeszcze raz'}</button><button data-do="back" ${share ? '' : 'autofocus'}>Wróć do powtórki</button></section>`, { share, save, back }, back);
