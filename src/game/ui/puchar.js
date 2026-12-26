// Puchar w menu: u gory konkursy w swojej kolejnosci, pod nimi skocznie, ktore mozna dolozyc. Dolozona idzie na koniec, a zlapana przestawia sie strzalkami, przyciskami albo mysza.
import { BY_SIZE, CUP_CLASSIC, CUP_MIN, cupHills } from '../../core/hills.js';

const many = (n, few, lots) => `${n} ${n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? few : lots}`;
const ids = (test) => BY_SIZE.filter(test).map((h) => h.id);
export const SETS = [['klasyk', 'Klasyczny', CUP_CLASSIC], ['loty', 'Loty', ids((h) => h.K >= 180)], ['wszystkie', 'Wszystkie', ids(() => true)]];
export const setOf = (list) => SETS.find(([, , of]) => of.join() === list.join())?.[0] ?? null;
export const enough = (list) => list.length >= CUP_MIN;
/** Przestawia skocznie na miejsce to (od zera), reszta sie przesuwa. */
export const moved = (list, id, to) => { const rest = list.filter((x) => x !== id); rest.splice(Math.max(0, Math.min(rest.length, to)), 0, id); return rest; };
export const howMany = (list) => many(list.length, 'konkursy', list.length === 1 ? 'konkurs' : 'konkursów');
/** Trwajacy puchar: { hills, round, next }; next to skocznia najblizszego konkursu, null po ostatnim. */
export const running = (cup) => { const hills = cupHills(cup); return { hills, round: cup.round, next: hills[cup.round] ?? null }; };

const face = (h, photo) => `<span class="zdjecie" style="background-image:url(${photo(h.id)})"></span>`, label = (h) => `<i>${h.name}<small>K ${h.K}</small></i>`;
/** Uklad pucharu. list: numery skoczni po kolei, held: skocznia, ktora gracz zlapal, cup: trwajacy puchar (wtedy nic sie nie zmienia), touch: gra palcem. */
export function board({ list, held, cup, photo, touch }) {
  const hills = list.map((id) => BY_SIZE.find((h) => h.id === id)), rest = BY_SIZE.filter((h) => !list.includes(h.id)), at = list.indexOf(held);
  if (cup) return `<section class="trasa trwa"><div class="glowa"><h3>Kalendarz</h3></div><div class="rzad">${hills.map((h, i) => `<div class="kon ${i < cup.round ? 'byla' : i === cup.round ? 'teraz' : ''}"><div class="sk" data-v="${h.id}">${face(h, photo)}<em>${i + 1}</em>${label(h)}</div></div>`).join('')}</div></section>`;
  const tools = at < 0 ? `<p>${list.length ? (touch ? 'Dotknij skoczni, żeby ją przestawić' : 'Przeciągnij, żeby zmienić kolejność') : 'Dodaj skocznie z dolnego rzędu'}</p>`
    : `<button data-do="wczesniej" ${at ? '' : 'disabled'}>Wcześniej</button><button data-do="pozniej" ${at < list.length - 1 ? '' : 'disabled'}>Później</button><button data-do="zdejmij" data-v="${held}">Usuń</button>`;
  return `<section class="trasa"><div class="glowa"><h3>Twój puchar</h3>${tools}</div><div class="rzad">${hills.map((h, i) => `<div class="kon"><button class="sk" data-do="kon" data-v="${h.id}" aria-pressed="${h.id === held}" aria-label="${i + 1}. ${h.name}, K ${h.K}">${face(h, photo)}<em>${i + 1}</em>${label(h)}</button><button class="zdejmij" data-quiet tabindex="-1" data-do="zdejmij" data-v="${h.id}" aria-label="Usuń z pucharu: ${h.name}">×</button></div>`).join('')}</div></section>
    <section class="dodaj"><div class="glowa"><h3>Dodaj do pucharu</h3>${rest.length ? '' : '<p>Wszystkie skocznie już są</p>'}</div><div class="rzad">${rest.map((h) => `<button class="sk" data-do="dodaj" data-v="${h.id}" aria-label="Dodaj: ${h.name}, K ${h.K}">${face(h, photo)}<em>+</em>${label(h)}</button>`).join('')}</div></section>`;
}
