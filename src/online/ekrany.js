// Ekrany multiplayera: wejscie, zaproszenie z linku, poczekalnia i pytanie o wyjscie. Wyglad jak w menu (ui/plakat.css), napisy w teksty.js.
import { CODE, MODES, ROOM_HILLS, SEATS, cleanCode, together } from '../core/room.js';
import { HILLS, hillById } from '../core/hills.js';
import { FLAGI, flaga } from '../game/flagi.js';
import { $, esc, field, flagRow, goButton, key, num, option, signed, redraw, strip, windClass } from '../game/ui/dom.js';
import { NAPIS } from '../game/ui/znak.js';
import { peek } from './polaczenie.js';
import { T } from './teksty.js';

const FLAGS = Object.entries(FLAGI).map(([c, [name]]) => [c, name, flaga(c)]);
const logo = `<header class="szczyt"><h1 class="logo spon">${NAPIS}</h1></header>`, wroc = `<button class="cichy wroc" data-do="back"><i>‹</i>${key('Esc')}<span>${T.back}</span></button>`;
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const BY = { key: icon('<rect x="2.5" y="6.5" width="19" height="11" rx="1.6"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.500 10h.01M7.500 14h9"/>'), mouse: icon('<rect x="7" y="3" width="10" height="18" rx="5"/><path d="M12 7v3.500"/>'), touch: icon('<rect x="7" y="2.500" width="10" height="19" rx="2"/><path d="M11 18.500h2"/>') };
export const deviceIcon = (by) => `<span class="sprzet" title="${T.by[by] ?? ''}">${BY[by] ?? BY.key}</span>`;

/** Reakcje: trabka, brawa i okrzyk. */
export const CHEER_ICONS = { trabka: icon('<path d="M4 10.500v3l4 .6 11 4.400V5.500L8 9.900l-4 .6zM8 14.100l1.200 5h2.600l-1-4"/>'), brawa: icon('<path d="M7 12.500 12.500 7M9.500 15 15.500 9M12 17.500l5-5M5.500 14c-1 2.500 1 6 4 6.500 4 .7 9-3.500 9.500-8M5 5l1.500 1.500M9 3v2.200M3 9h2.200"/>'), ooo: icon('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="15" r="2.700"/><path d="M8.700 9h.01M15.300 9h.01"/>') };
/** Imie i kraj na gorze wejscia. Domyslne „Ty” nic nie mowi innym, wiec pole jest wtedy puste. */
const nameOf = (save) => (save.name === 'Ty' ? '' : save.name);
const about = (save) => `<label class="wiersz"><span>${T.name}</span><input type="text" id="imie" maxlength="16" spellcheck="false" autocomplete="nickname" placeholder="${T.namePlace}" value="${esc(nameOf(save))}"></label>${flagRow('country', T.country, FLAGS, save.country)}`;
/** Obsluga tych dwoch wierszy. */
function person(screen, save, change) {
  $('#imie', screen.root).addEventListener('input', (e) => { save.name = e.target.value.trim() || 'Ty'; change(); });
  return (id, to, way) => { const at = FLAGS.findIndex(([c]) => c === save.country); if (!to && !way) return; save.country = to ?? FLAGS[(at + way + FLAGS.length) % FLAGS.length][0]; redraw($('[data-do=country]', screen.root), flagRow('country', T.country, FLAGS, save.country)); change(); };
}
const sides = (dye) => { const side = (way) => (el) => (el?.dataset.do === 'country' ? dye('country', null, way) : false); return { ArrowLeft: side(-1), ArrowRight: side(1) }; };

/** Wejscie do multiplayera. on: { create(), join(kod), back(), change() } */
export function showEntry(screen, save, { why = '', code = '' } = {}, on) {
  let dye = null; const root = () => screen.root, bad = (text) => { $('.blad', root()).textContent = text; }, go = () => { const c = cleanCode($('#kod', root()).value); if (!c) { bad(T.why.kod); return screen.pick($('#kod', root())); } on.join(c); };
  screen.show(`<main class="plakat panel wejscie strona gra">${logo}<section class="lewa"><h2 class="nazwa">${T.title}</h2><p class="opis">${T.about}</p><div class="lista">${about(save)}</div>${goButton('create', T.create, nameOf(save) ? 'autofocus' : '')}
    <div class="kodem"><h3>${T.haveCode}</h3><p><input type="text" id="kod" maxlength="${CODE + 2}" spellcheck="false" autocomplete="off" autocapitalize="characters" aria-label="${T.code}" placeholder="${T.codePlace}" value="${esc(code)}"><button class="dolacz" data-do="join">${T.join}</button></p></div><p class="blad" role="status">${esc(why)}</p>${wroc}</section></main>`,
  { create: on.create, join: go, back: on.back, country: (v, el, to) => dye('country', to) }, on.back, null, { ...sides((...a) => dye(...a)), Enter: (el) => (el?.id === 'kod' ? go() : el?.id === 'imie' ? on.create() : false) });
  dye = person(screen, save, on.change); if (!nameOf(save)) screen.pick($('#imie', root()));
}

/** Zaproszenie z linku. on: { enter(), practice(), back(), change() } */
export function showInvite(screen, save, code, on) {
  let dye = null; const { root } = screen;
  screen.show(`<main class="plakat panel wejscie zaproszenie strona gra">${logo}<section class="lewa"><h2 class="nazwa">${T.invites()}</h2><p class="opis">${T.asking}</p><div class="lista">${about(save)}</div>${on.first ? `${goButton('practice', T.practice, nameOf(save) ? 'autofocus' : '')}<button class="cichy" data-do="enter">${T.enter}</button>` : `${goButton('enter', T.enter, nameOf(save) ? 'autofocus' : '')}<button class="cichy" data-do="practice">${T.practice}</button>`}<p class="blad" role="status"></p>${wroc}</section></main>`,
    { enter: on.enter, practice: on.practice, back: on.back, country: (v, el, to) => dye('country', to) }, on.back, null, { ...sides((...a) => dye(...a)), Enter: (el) => (el?.id === 'imie' ? on.enter() : false) });
  dye = person(screen, save, on.change); if (!nameOf(save)) screen.pick($('#imie', root));
  const page = $('.zaproszenie', root); peek(code).then((card) => {
    if (!page.isConnected) return; if (card.why) return on.bad(card.why);
    $('.nazwa', page).textContent = T.invites(card.host); $('.opis', page).textContent = card.stage && card.stage !== 'lobby' ? T.inviteRuns(hillById(card.hill).name) : T.inviteAbout(hillById(card.hill).name, card.people, card.seats);
  });
}

/** Czekamy na serwer. */
export const showJoining = (screen, on) => screen.show(`<main class="plakat panel wejscie strona gra">${logo}<section class="lewa"><h2 class="nazwa">${T.joining}</h2>${wroc}</section></main>`, { back: on.back }, on.back);

const seat = (p, room, me) => `<li class="${p.id === me ? 'ja' : ''} ${p.on ? '' : 'nieobecny'}">${flaga(p.country)}<b>${esc(p.name)}</b>${p.id === me ? `<i>${T.you}</i>` : ''}${p.id === room.host ? `<i>${T.host}</i>` : ''}<span class="stan ${p.on && p.ready ? 'gotowy' : ''}">${T.state[!p.on ? 'off' : p.ready ? 'ready' : 'loading']}</span>${deviceIcon(p.by)}</li>`;
const seats = (room, me) => room.people.map((p) => seat(p, room, me)).join('') + Array.from({ length: Math.max(0, room.seats - room.people.length) }, () => `<li class="wolne"><span class="flaga"></span><b>${T.computer}</b></li>`).join('');
const COUNTS = Array.from({ length: SEATS.max - SEATS.min + 1 }, (_, i) => i + SEATS.min);
const ROWS = {
  mode: (room) => ['set-mode', T.mode, MODES.map((v) => [v, T.modes[v], T.hints.mode[v]]), room.mode ?? 'turns'],
  hill: (room) => ['set-hill', T.hill, ROOM_HILLS.map((h) => [h.id, h.name, `K ${h.K}, HS ${h.HS}. ${T.hints.hill}`]), room.hill],
  seats: (room) => ['set-seats', T.seats, COUNTS.map((n) => [n, String(n), T.hints.seats]), room.seats],
  control: (room) => ['set-control', T.control, ['simple', 'hard'].map((v) => [v, T.controls[v], T.hints.control[v]]), room.control],
  wind: (room) => ['set-wind', T.wind, ['auto', 'own'].map((v) => [v, T.winds[v], T.hints.wind[v]]), room.wind ? 'own' : 'auto'],
};
const plain = ([, name, options, value], force) => { const label = options.find(([v]) => String(v) === String(value))[1]; return `<div class="wiersz stoi"><span>${name}</span><em>${force ? `<span class="${windClass(force)}">${label}</span>` : label}</em></div>`; };
const conditions = (room, info) => Object.values(ROWS).map((row) => (info.host ? option(...row(room)) : plain(row(room), row === ROWS.wind && info.force))).join('') + (info.host && room.wind ? strip('editor', T.setWind, { value: `<span class="${windClass(info.force)}">${T.winds.own}</span>`, more: T.hints.setWind }) : '');

const rulesOf = (room) => (together(room) ? T.rulesAll : T.rules).map((r) => `<li>${r}</li>`).join('');
let now = null; // { room, info, on }: poczekalnia odswieza sie na miejscu, a zaznaczenie stoi tam, gdzie stalo
const redrawRules = (el, html) => { if (el.dataset.was !== html) el.innerHTML = el.dataset.was = html; };
/** Poczekalnia. fresh: ekran od nowa, bez tego tylko nowe dane. on: { set, own, start, leave, editor } */
export function showRoom(screen, room, info, fresh, on, toast) {
  const { root } = screen, page = $('.pokoj', root), whole = fresh || !page || now?.info.host !== info.host; now = { room, info, on };
  const link = `${/^https?:\/\/(?!localhost|127\.)/.test(location.origin) ? location.origin + location.pathname : 'https://halny.smakuwa.com/'}?pokoj=${room.code}`;
  const wait = () => (now.info.host ? '' : T.waitHost(esc(now.room.people.find((p) => p.id === now.room.host)?.name ?? '')) || T.waiting);
  if (!whole) {
    $('.osoby', page).innerHTML = seats(room, info.me); $('.zawodnicy', page).textContent = `${room.people.length}/${room.seats}`; $('.czeka', page)?.replaceChildren(wait());
    const box = $('.warunki', page), was = document.activeElement?.dataset?.do; box.innerHTML = conditions(room, info); redrawRules($('.zasady', page), rulesOf(room)); if (was && !document.activeElement?.closest?.('.pokoj')) screen.pick($(`[data-do="${was}"]`, box)); return;
  }
  /** Nastepna albo poprzednia wartosc wiersza; bez kierunku klik idzie do przodu. */
  function turn(what, way = 1) {
    const [, , options, value] = ROWS[what](now.room), step = +way; if (!step) return; const values = options.map(([v]) => v); let next = values[(values.indexOf(value) + step + values.length) % values.length];
    if (what === 'seats') next = Math.max(next, now.room.people.length);
    if (what === 'wind') return next === 'own' ? on.own() : on.set({ wind: null }); on.set({ [what]: next });
  }
  const side = (way) => (el) => (el?.dataset.do?.startsWith('set-') ? turn(el.dataset.do.slice(4), way) : false);
  const copy = async () => { try { if (matchMedia('(pointer: coarse)').matches && navigator.share) return void await navigator.share({ title: 'Halny', text: T.invite(room.code), url: link }); await navigator.clipboard.writeText(link); toast(T.copied); } catch (e) { if (e?.name !== 'AbortError') toast(T.copyFail(link), 8); } };
  screen.show(`<main class="plakat panel pokoj strona gra">${logo}<section class="lewa"><p class="nad">${T.room}</p><div class="kod"><h2 class="nazwa">${room.code}</h2><button class="zapros" data-do="copy">${matchMedia('(pointer: coarse)').matches && navigator.share ? T.send : T.copy}</button></div>
    <h3>${T.people}<small class="zawodnicy">${room.people.length}/${room.seats}</small></h3><ol class="osoby">${seats(room, info.me)}</ol><button class="cichy wroc" data-do="leave"><i>‹</i>${key('Esc')}<span>${T.leave}</span></button></section>
    <section class="prawa"><h3>${T.terms}</h3><div class="lista warunki">${conditions(room, info)}</div><p class="podpis"></p><button class="cichy tabele" data-do="records">${T.recordsOpen}<i>›</i></button><ul class="zasady">${rulesOf(room)}</ul>${info.host ? goButton('start', T.start, 'autofocus') : `<p class="czeka">${wait()}</p>`}</section></main>`,
  { copy, leave: on.leave, start: () => on.start(), editor: on.editor, records: () => on.records(now.room.control), ...Object.fromEntries(Object.keys(ROWS).map((what) => [`set-${what}`, (v, el, way) => turn(what, way)])) }, on.leave, null, { ArrowLeft: side(-1), ArrowRight: side(1) });
}

const DAY = { day: 'numeric', month: 'short' };
const recordRow = (r) => `<li class="${r.me ? 'ja' : ''}"><b class="ktory">${r.place}</b>${flaga(Object.hasOwn(FLAGI, r.country) ? r.country : 'POL')}<span class="kto"><b>${esc(r.name)}</b><small>${T.windNow(signed(r.wind))}, ${T.gate(r.gate)}<span class="dnia">, ${new Date(r.at).toLocaleDateString('pl-PL', DAY)}</span></small></span>${deviceIcon(r.by)}<em>${num(r.distance)} m</em></li>`;
/** Rekordy wszystkich graczy na jednej skoczni. on: { table(skocznia, sterowanie) -> tabela albo null, sign(), back() } */
export function showRecords(screen, save, { hill, control }, on) {
  const { root } = screen, el = (s) => $(s, root); let asked = 0;
  const rows = () => option('set-hill', T.hill, HILLS.map((h) => [h.id, h.name]), hill, 'autofocus') + option('set-control', T.control, ['simple', 'hard'].map((v) => [v, T.controls[v]]), control);
  async function load() {
    const n = ++asked, box = el('.rekordzisci'); el('.ile').textContent = ''; box.innerHTML = `<li class="pusto">${T.loading}</li>`;
    const t = await on.table(hill, control); if (n !== asked || !box.isConnected) return; const far = t?.mine && t.mine.place > t.rows.length;
    el('.ile').textContent = t ? T.players(t.count) : ''; box.innerHTML = !t ? `<li class="pusto">${on.soon?.() ? T.tableSoon : T.noTable}</li>` : t.rows.length ? t.rows.map(recordRow).join('') + (far ? recordRow({ ...t.mine, me: true }) : '') : `<li class="pusto">${T.empty}</li>`; el('.podpisz').hidden = !(t?.mine && save.name === 'Ty'); box.scrollTop = 0;
  }
  function turn(what, way = 1) {
    if (!+way) return; const at = HILLS.findIndex((h) => h.id === hill); if (what === 'hill') hill = HILLS[(at + +way + HILLS.length) % HILLS.length].id; else control = control === 'hard' ? 'simple' : 'hard';
    el('.nazwa span').textContent = hillById(hill).name; el('.warunki').innerHTML = rows(); screen.pick(el(`[data-do=set-${what}]`)); load();
  }
  const side = (way) => (b) => (b?.dataset.do?.startsWith('set-') ? turn(b.dataset.do.slice(4), way) : false);
  screen.show(`<main class="plakat panel rekordy strona gra">${logo}<section class="lewa"><p class="nad">${T.recordsOpen}</p><h2 class="nazwa"><span>${hillById(hill).name}</span></h2><div class="lista warunki">${rows()}</div><div class="podpisz" hidden>${field(T.sign, `<input type="text" id="imie" maxlength="16" spellcheck="false" autocomplete="nickname" placeholder="${T.namePlace}">`)}<p class="opis">${T.signHint}</p></div><p class="opis zasada">${T.recordsRule}</p>${wroc}</section><section class="prawa"><h3>${T.records}<small class="ile"></small></h3><ol class="rekordzisci" tabindex="-1"></ol></section></main>`,
    { back: on.back, 'set-hill': (v, b, way) => turn('hill', way), 'set-control': (v, b, way) => turn('control', way) }, on.back, null, { ArrowLeft: side(-1), ArrowRight: side(1) });
  el('#imie').addEventListener('change', (e) => { const name = e.target.value.trim(); if (!name) return; save.name = name; Promise.resolve(on.sign()).then(load); });
  load();
}

/** Pytanie o wyjscie w trakcie konkursu. on: { stay, go } */
export const showLeave = (screen, on) => screen.show(`<div class="scena pytanie gra"><section class="plakat okno"><h2 class="nazwa">${T.ask}</h2><p class="opis">${T.askSub}</p><p class="wybor2">${goButton('stay', T.stay, 'autofocus')}<button class="cichy" data-do="go">${T.go}</button></p></section></div>`, on, on.stay);

/** Karta mojego skoku, zanim serwer odpowie. */
export const showCounting = (screen, offline) => screen.show(`<section class="card gra skrot liczy"><h2>${offline ? T.offline : T.counting}</h2><div class="srodek"><p>${offline ? T.offlineSub : T.countingSub}</p></div></section>`);

/** Mala tabela w trakcie ogladania. info: { title, rows: [{ place, name, country, total, now, me, off }], foot } albo null */
export function drawStanding(root, info) {
  root.hidden = !info; if (!info) return; root.classList.toggle('szeroka', !!info.wide);
  const html = `<h3>${info.title}</h3><ol>${info.rows.map((e) => `<li class="${e.now ? 'teraz' : ''} ${e.me ? 'gracz' : ''} ${e.off ? 'poza' : ''}"><b class="ktory">${e.place}</b>${flaga(e.country)}<span class="nazwisko">${esc(e.name)}</span>${e.cheer ? `<i class="wola" title="${T.cheers[e.cheer]}">${CHEER_ICONS[e.cheer]}</i>` : ''}${info.wide ? `<b class="m">${e.far}</b>` : ''}<b class="ile">${e.total}</b></li>`).join('')}</ol><p class="${info.soon ? 'zaraz' : ''}">${esc(info.foot)}</p>`;
  if (root.dataset.was !== html) root.innerHTML = root.dataset.was = html;
}
