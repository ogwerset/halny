// Slowa i karty samouczka: trzy skoki, kazdy z jednym zdaniem o tym, co poszlo nie tak i ile kosztowalo. Rachunek jest w core/lesson.js.
import { TUNING } from '../../core/physics.js';
import { key, num } from './dom.js';

export const NAMES = ['Wybicie', 'Lot', 'Lądowanie'];
const SPACE = key('Spacja');

/** Podpowiedz w trakcie skoku. by(palec, mysz, klawisze); known: gra wie juz, czym gracz skacze. */
export function lessonHint(number, f, { by, known, grip, touching, zone }) {
  if (f.phase === 'gate') return known ? by('Trzymaj palec, puść na końcu progu', 'Kliknij i kliknij znowu na końcu progu', `Trzymaj ${SPACE} puść na końcu progu`) : `Trzymaj ${SPACE} puść na końcu progu. Mysz: klik i klik`;
  if (f.fall) return f.fall.t > 0.4 ? by('Dotknij: dalej', 'Klik: dalej', `${SPACE} dalej`) : '';
  if (f.phase === 'inrun') return f.pushed || !zone ? '' : grip ? by('Puść w zielonym polu', 'Puść w zielonym polu', `Puść ${SPACE} w zielonym polu`) : by('Dotknij w zielonym polu', 'Klik w zielonym polu', `Wciśnij ${SPACE} w zielonym polu`);
  if (f.phase === 'outrun') return f.landedT > 0.4 && (number < 3 || f.safe || Math.abs(f.balance) < 0.3) ? by('Dotknij: dalej', 'Klik: dalej', `${SPACE} dalej`) : f.landedT > 0.4 ? by('Palcem trzymaj równowagę', 'Myszą trzymaj równowagę', `${key('↑')}${key('↓')} trzymaj równowagę`) : '';
  if (number === 1) return 'Dalej prowadzi komputer';
  if (f.landing) return number === 2 ? 'Ląduje komputer' : '';
  if (number === 3 && f.ttg < 1.5 && f.air > 0.8) return by('Ląduj w zielonym polu', 'Klik w zielonym polu: telemark', `${SPACE} w zielonym polu: telemark`);
  return touching === false ? 'Połóż palec i prowadź znacznik' : by('Prowadź znacznik w zielonym polu', 'Ruchem myszy trzymaj znacznik w zielonym polu', `${key('↑')}${key('↓')} trzymaj znacznik w zielonym polu`);
}

const metres = (v) => `to kosztowało ${num(v.metres, v.metres < 10 ? 1 : 0)} m`, points = (v) => `to kosztowało ${v.points} pkt`;
/** Jedno zdanie po skoku. v: lessonVerdict(), by jak wyzej. */
export function lessonSay(number, v, by) {
  const start = number > 1 ? 'Wybicie ' : '', off = (ms) => (Math.abs(ms) < 1000 ? `${Math.abs(ms)} ms` : `${num(Math.abs(ms) / 1000)} s`), lower = by('Palec w górę kładzie na narty', 'Mysz w górę kładzie na narty', `${key('↑')} kładzie na narty`), raise = by('Palec w dół podnosi', 'Mysz w dół podnosi', `${key('↓')} podnosi`);
  switch (v.what) {
    case 'za-wczesnie': return `Wybicie ${off(v.ms)} za wcześnie i 0 punktów. Czekaj na zielone pole.`;
    case 'bez': return `Bez wybicia, ${metres(v)}. ${by('Puść palec', 'Kliknij', `Puść ${SPACE}`)} w zielonym polu.`;
    case 'wybicie': return `${start}${off(v.ms)} za ${v.ms > 0 ? 'wcześnie' : 'późno'}, ${metres(v)}. Jeszcze raz?`;
    case 'upadek': return v.fall === 'stall' ? `Za wysoko nad nartami i upadek na plecy, ${metres(v)}. ${lower}.` : `Za nisko na nartach i przewrót, ${metres(v)}. ${raise}.`;
    case 'lot': return v.high ? `Za wysoko nad nartami, ${metres(v)}. ${lower}.` : `Za nisko na nartach, ${metres(v)}. ${raise}.`;
    case 'ladowanie': {
      if (v.fall === 'balance') return `Upadek na odjeździe, ${points(v)}. Trzymaj równowagę aż za linię na dole.`;
      if (v.landMs === null) return `Bez przygotowania do lądowania, ${points(v)}. ${by('Dotknij Telemark', 'Kliknij', `Wciśnij ${SPACE}`)} w zielonym polu.`;
      if (v.landMs < TUNING.telemarkPrep * 1000) return `Lądowanie ${v.landMs} ms przed ziemią to za późno, ${points(v)}. Celuj w zielone pole.`;
      return v.fall ? `Nieustane lądowanie, ${points(v)}. Leć równo aż do ziemi.` : v.landing === 'parallel' ? `Dwie nogi zamiast telemarku, ${points(v)}. Jeszcze raz?` : `Twarde lądowanie, ${points(v)}. Jeszcze raz?`;
    }
  }
  const far = `${num(v.distance)} m`;
  return [v.best ? `Idealne wybicie, ${far}. Teraz dochodzi lot.` : `Dobre wybicie, ${far}. Teraz dochodzi lot.`, `Równy lot, ${far}. Teraz cały skok jest Twój.`, `${far} i cały skok Twój, od belki do mety.`][number - 1];
}

/** Karta po skoku samouczka. on: { next, again, skip }, last: dokad prowadzi trzeci skok. */
export const showLesson = (screen, number, v, { by, last }, on) => {
  const good = !v.what, on3 = number === 3, next = on3 ? last : `Dalej: ${NAMES[number].toLowerCase()}`, buttons = [`<button data-do="again" ${good ? '' : 'class="primary" autofocus'}>Jeszcze raz</button>`, `<button data-do="next" ${good ? 'class="primary" autofocus' : ''}>${next}</button>`];
  screen.show(`<section class="card gra skrot lekcja"><h2>${number} z 3: ${NAMES[number - 1]}</h2><div class="srodek"><p>${lessonSay(number, v, by)}</p>${on3 ? `<p class="stan">${by('Dotknij not, wiatru albo belki', 'Kliknij noty, wiatr albo belkę', 'Kliknij noty, wiatr albo belkę')}, a gra powie, skąd te punkty.</p>` : ''}</div></section>
    <div class="dalej gra">${(good ? buttons.reverse() : buttons).join('')}${on3 ? '' : '<button data-do="skip">Pomiń samouczek</button>'}</div>`, on, on.skip);
};
