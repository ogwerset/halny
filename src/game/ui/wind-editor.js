// Edytor wiatru: na gorze skocznia z masztami, na sniegu pod nia jeden wybor sily, gotowe wiatry, kierunek i kominy.
// Zakladki, wiersze i suwaki sa te same co w ustawieniach (plakat.css). Widac tylko to, co przy tej sile dziala.
import { DEFAULT_WILD, WIND_LIMITS, WILD_LIMITS, MAD_LIMITS, STRENGTHS, cleanWind, joined, readyWinds, strengthOf, windFromCode, windPrint } from '../../core/wind.js';
import { modeOf } from '../store.js';
import { $, esc, goButton, key, num, slide, slider, windClass } from './dom.js';
import { createWindView } from './wind-view.js';

const FALL = { tumble: 'Upadek przez dzioby', stall: 'Upadek na plecy', unprepared: 'Nie zdążył z lądowaniem', impact: 'Za twarde lądowanie', side: 'Upadek na bok', early: 'Upadek na progu', balance: 'Upadek na odjeździe', blown: 'Zdmuchnięty z progu' };
const MASTS = ['Próg', '¼ zeskoku', 'Połowa', '¾ zeskoku', 'HS'];
const MAX_SETS = 12, SNAP = 0.045; // tak blisko zera (ulamek zakresu w jedna strone) ciagniety suwak sam trafia w cisze
const metres = (v) => `${num(v, 0)} m`, force = (v) => `${num(Math.abs(v), Math.abs(v) < 10 ? 1 : 0)} m/s`, still = (v) => (Math.abs(v) < 0.05 ? 'nie wieje' : force(v));
const START = { mocny: { along: 12 }, ultra: { along: -45, up: 10 } }; // po wlaczeniu od razu wieje, bo suwaki na zerze wygladaly jak zepsuty przelacznik. Ultra zaczyna w plecy, bo pod narty zdmuchuje za prog

/** Trzy osie wiatru. [nazwa dla czytnika, lewy koniec, prawy koniec, czy plus jest po lewej]: strzalka na klawiaturze i na suwaku pokazuje, dokad wieje na obrazie. */
const AXES = { along: ['Wzdłuż stoku', 'Pod narty', 'w plecy', true], up: ['Góra i dół', 'W dół', 'w górę'], side: ['Z boku', 'W lewo', 'w prawo'] };
const grot = (deg) => `<svg viewBox="0 0 12 12" aria-hidden="true"><path transform="rotate(${deg} 6 6)" d="M1 4.4H6V1.4L11.4 6L6 10.6V7.6H1Z"/></svg>`;

/** Obrazek wiatru przy nazwie, od progu do HS: strzalki w bok jak na przekroju, w gore i w dol kominy. */
function glyph(w) {
  const { base, profile, wild } = cleanWind(w), at = [0, 0.25, 0.5, 0.75, 1], out = [];
  const mark = (x, v, turn) => out.push(Math.abs(v) < 0.15 ? `<circle cx="${9 + x * 64}" cy="8" r="1.7"/>` : `<path class="${v > 0 ? 'pod' : 'plecy'}" transform="translate(${9 + x * 64} 8) rotate(${turn})" d="${shape(Math.min(7.5, 2.4 + Math.abs(v) * 2.4))}"/>`), shape = (s) => `M${-s * 0.8} ${-s}L${s} 0L${-s * 0.8} ${s}Z`;
  const upright = (x, v) => mark(x, v / 10, v > 0 ? -90 : 90);
  if (wild.on && wild.spots.length) for (const s of wild.spots) upright(Math.min(1, s.at), s.power);
  else if (wild.on && Math.abs(wild.up) > Math.abs(wild.along)) for (const x of at) upright(x, wild.up);
  else at.forEach((x, i) => { const v = base + profile[i] + (wild.on ? wild.along : 0); mark(x, v, v > 0 ? 180 : 0); });
  return `<svg class="znaczek" viewBox="0 0 82 16" aria-hidden="true">${out.join('')}</svg>`;
}

export const showWind = (screen, toast, save, hill, store, { back, jump }) => {
  const w = save.wind; Object.assign(w, joined(w)); // dawny zapis mogl miec wiatr wzdluz stoku w dwoch liczbach
  const strength = () => strengthOf(w), strong = () => w.wild.on, limits = () => (strength() === 'ultra' ? MAD_LIMITS : WILD_LIMITS), model = { wind: w, selected: 0, arcade: modeOf(save).arcade }, end = hill.xAt(hill.HS), spot = () => w.wild.spots[model.selected];
  let view = null, set = {}, seen = '', dragged = false; const kept = {}; // kept: kierunek ustawiony przy kazdej sile, zeby przelaczanie niczego nie kasowalo
  const tall = () => spot().power >= 0;
  /** Suwaki: { nazwa, od, do, krok, odczyt, zapis, napis }. Tylko te, ktore teraz dzialaja. */
  const table = () => {
    if (!w.on) return {};
    const L = limits(), one = (name, lo, hi, by, get, put, say) => ({ name, lo, hi, by, get, put, say }), out = {
      along: strong() ? one('', -L.along, L.along, 1, () => w.wild.along, (v) => { w.wild.along = v; }, still) : one('', ...WIND_LIMITS.base, 0.1, () => w.base, (v) => { w.base = v; }, still),
      ...(strong() && { up: one('', -L.up, L.up, 1, () => w.wild.up, (v) => { w.wild.up = v; }, still), side: one('', -L.side, L.side, 1, () => w.wild.side ?? 0, (v) => { w.wild.side = v; }, still) }),
      gust: one('Podmuchy', ...WIND_LIMITS.gust, 0.1, () => w.gust, (v) => { w.gust = v; }, (v) => (v < 0.05 ? 'brak' : force(v))),
      tempo: one('Zmienność', ...WIND_LIMITS.tempo, 0.1, () => w.tempo, (v) => { w.tempo = v; }, (v) => (v < 0.65 ? 'mała' : v < 1.35 ? 'zwykła' : v < 2.2 ? 'duża' : 'ogromna')),
    };
    // sila miejsca idzie od zera w jedna strone: czy ciagnie w gore, czy w dol, mowi juz strzalka przy numerze
    if (strong() && spot()) Object.assign(out, {
      at: one('Gdzie', 0, 1.3, 0.01, () => spot().at, (v) => { spot().at = v; }, (v) => metres(hill.distanceAt(v * end))),
      power: one('Siła', 1, L.power, 1, () => Math.abs(spot().power), (v) => { spot().power = tall() ? v : -v; }, force),
      width: one('Szerokość', ...L.width, 1, () => spot().width, (v) => { spot().width = v; }, metres),
      reach: one('Wysokość', ...L.reach, 5, () => spot().reach, (v) => { spot().reach = v; }, metres),
    });
    return out;
  };
  const track = (id, os = false, left = false) => { const { lo, hi, by, get } = set[id]; return slider(`w-${id}`, { lo, hi, by, value: get(), os, left }); };
  /** Os: dwa kierunki w tej kolejnosci, w ktorej leza na suwaku. Kazdy mozna nacisnac, to jeden krok w te strone. */
  const axis = (id) => {
    const [name, less, more, left] = AXES[id], by = strong() ? 1 : 0.5, side = (n, text) => `<button data-quiet tabindex="-1" data-do="nudge" data-id="${id}" data-v="${(n ? 1 : -1) * (left ? -1 : 1) * by}">${text}</button>`;
    return `<div class="wiersz linia kier ${id}" role="group" aria-label="${name}"><span>${side(0, less)}<i>/</i>${side(1, more)}</span>${track(id, true, left)}</div>`;
  };
  const line = (id) => `<label class="wiersz linia ${id}"><span>${set[id].name}</span>${track(id)}</label>`;
  const row = (act, v, label, wind, on) => `<button data-do="${act}" data-v="${esc(v)}" aria-pressed="${on}"><span>${esc(label)}</span>${wind ? glyph(wind) : ''}</button>`;

  function lists() {
    const now = windPrint(w), like = (x) => w.on && windPrint(x) === now;
    $('#w-gotowe').innerHTML = w.on ? readyWinds(strength()).map(([n, x]) => row('ready', n, n, x, like(x))).join('') : '';
    $('#w-moje').innerHTML = save.windSets.length ? `<h3>Zapisane</h3><div class="lista">${save.windSets.map((s, i) => `<span class="moj">${row('mine', i, s.name, s.wind, like(s.wind))}<button data-do="forget" data-v="${i}" aria-label="Usuń zestaw ${esc(s.name)}">×</button></span>`).join('')}</div>` : '';
  }
  function labels() {
    for (const id in set) {
      const { get, say } = set[id], input = $(`#w-${id}`), v = get(); if (!input) continue;
      slide(input, say(v), v); if (AXES[id]) input.closest('.linia').dataset.way = Math.abs(v) < 0.05 ? '' : id === 'side' ? 'bok' : v > 0 ? 'pod' : 'plecy'; // kolor toru mowi, w ktora strone wieje
    }
    screen.root.querySelectorAll('[data-do=spot]').forEach((b, i) => { const up = w.wild.spots[i].power >= 0; b.className = up ? 'pod' : 'plecy'; b.setAttribute('aria-pressed', i === model.selected); });
  }
  /** Po zmianie suwakiem albo masztem listy odswiezaja sie, gdy zmienilo sie, co jest wybrane. */
  const picture = () => `${w.on}${windPrint(w)}${save.windSets.length}`;
  function fresh() { const now = picture(); if (now !== seen) { seen = now; if (!document.activeElement?.closest('.lista')) lists(); } }
  /** Kazda zmiana wlacza wlasny wiatr: nikt nie kreci suwakami po nic. */
  function changed() { if (!w.on) { w.on = true; const at = document.activeElement?.id; refresh(at ? `#${at}` : null); return; } labels(); store(); view.changed(); fresh(); $('#w-code').value = windPrint(w); }
  function load(next, focus) { Object.assign(w, joined(next), { on: true }); model.selected = 0; refresh(focus); }

  const switches = () => {
    const top = $('.wynik h2'), page = $('.pogoda'); top.className = windClass(w.on && strength()); top.textContent = w.on ? 'Własny wiatr' : 'Pogoda skoczni'; page.classList.toggle('wylaczony', !w.on); $('#w-trzecia').textContent = strong() ? 'Kominy i dociski' : 'Na stoku';
    $('#w-sila').innerHTML = `<button data-do="off" aria-pressed="${!w.on}">Pogoda skoczni</button>${STRENGTHS.map(([id, name]) => `<button data-do="range" data-v="${id}" aria-pressed="${w.on && strength() === id}">${name}</button>`).join('')}`;
  };
  /** Komin ciagnie w gore, docisk wgniata w dol. */
  const plus = (big, more) => `<div class="dodaj"><button data-do="add" data-v="${big}" ${more ? '' : 'disabled'}>${grot(270)}Dodaj komin</button><button data-do="add" data-v="${-big}" ${more ? '' : 'disabled'}>${grot(90)}Dodaj docisk</button></div>`;
  function places() {
    if (!w.on) return '';
    if (!strong()) return `<p>Strzałki na obrazie możesz ciągnąć. Każda zmienia wiatr w jednym miejscu.</p><p class="wyzej"><b>Kominy i dociski</b> to słupy powietrza, które podbijają albo wgniatają skoczka. Działają od siły Mocny.</p><div class="dodaj"><button data-do="stronger">Włącz Mocny i dodaj komin</button></div>`;
    const { spots } = w.wild, big = strength() === 'ultra' ? 60 : 25, more = spots.length < limits().spots;
    return `${plus(big, more)}${spots.length ? `<div class="kominy">${spots.map((s, i) => `<button data-do="spot" data-v="${i}">${grot(s.power >= 0 ? 270 : 90)}<span>${i + 1}. ${s.power >= 0 ? 'Komin' : 'Docisk'}</span></button>`).join('')}</div>` : ''}${spot() ? `${['at', 'power', 'width', 'reach'].map(line).join('')}<button class="cichy" data-do="drop">Usuń ${tall() ? 'komin' : 'docisk'} ${model.selected + 1}</button>` : '<p>Komin podbija skoczka, docisk go wgniata. Dodany możesz przeciągać na obrazie.</p>'}`;
  }
  function refresh(focus) {
    store(); set = table(); switches(); lists(); seen = picture();
    $('#w-osie').innerHTML = Object.keys(set).filter((id) => id in AXES).map(axis).join('') + ['gust', 'tempo'].filter((id) => set[id]).map(line).join(''); $('#w-miejsca').innerHTML = places();
    // suwak bierze strzalki w bok dla siebie, wiec w gore i w dol idzie sie po kolei przez obie kolumny
    const chain = [...screen.root.querySelectorAll('#w-osie input')], first = $('#w-miejsca button:not(:disabled)'), after = [...screen.root.querySelectorAll('#w-miejsca input')];
    chain.forEach((el, i) => { el.dataset.gora = i ? `#${chain[i - 1].id}` : '#w-sila [aria-pressed=true]'; if (chain[i + 1]) el.dataset.dol = `#${chain[i + 1].id}`; });
    if (chain.length) chain.at(-1).dataset.dol = first ? '#w-miejsca button:not(:disabled)' : '[data-do=back]'; if (first) screen.root.querySelectorAll('#w-miejsca button').forEach((b) => { if (b.offsetTop === first.offsetTop) b.dataset.gora = `#${chain.at(-1).id}`; });
    after.forEach((el, i) => { el.dataset.gora = i ? `#${after[i - 1].id}` : '[data-do=spot][aria-pressed=true]'; el.dataset.dol = after[i + 1] ? `#${after[i + 1].id}` : '[data-do=drop]'; }); if (after.length) $('[data-do=drop]').dataset.gora = `#${after.at(-1).id}`;
    for (const id in set) $(`#w-${id}`).addEventListener('input', (e) => {
      const { hi, put } = set[id]; let v = +e.target.value; if (dragged && AXES[id] && Math.abs(v) < hi * SNAP) e.target.value = v = 0;
      put(v); changed();
    });
    masts.forEach((m, i) => { m.value = w.profile[i]; });
    $('#w-code').value = w.on ? windPrint(w) : ''; labels(); view?.changed();
    if (focus) screen.pick($(focus, screen.root));
  }
  /** Zmiana sily. Kierunek ustawiony przy poprzedniej czeka, a przy pierwszym wejsciu przechodzi ten, ktory wieje, przyciety do nowego zakresu. */
  function blow(v) {
    const from = strength(), { along, up = 0, side = 0, spots } = w.wild, now = strong() ? along : w.base;
    if (v !== from) {
      kept[from] = structuredClone({ base: w.base, wild: w.wild });
      const light = !up && !side && !spots.length && (Math.abs(now) <= WIND_LIMITS.base[1] || Math.abs(now) === START.mocny.along), first = { ...DEFAULT_WILD, ...START[v], ...(v === 'mocny' && now < -0.05 && { along: -START.mocny.along }) };
      const next = kept[v] ?? (v === 'zwykly' ? { base: Math.round(now * 10) / 10, wild: DEFAULT_WILD } : { base: 0, wild: { ...(light ? first : { ...w.wild, along: Math.round(now) }), on: true, mad: v === 'ultra' } });
      Object.assign(w, cleanWind({ ...w, ...structuredClone(next) }));
    }
    w.on = true; model.selected = Math.min(model.selected, Math.max(0, w.wild.spots.length - 1)); refresh(`[data-do=range][data-v=${v}]`);
  }

  /** Pole na nazwe albo na kod wychodzi dopiero po nacisnieciu przycisku. */
  const drawer = (id, open) => { const box = $(`#w-${id}`).parentElement; box.hidden = !open; box.previousElementSibling.hidden = open; }, shut = () => { for (const id of ['name', 'code']) drawer(id, false); };
  const on = {
    back, jump, range: blow, pole: (id) => { shut(); drawer(id, true); const f = $(`#w-${id}`); f.focus({ preventScroll: true }); f.select(); },
    off: () => { w.on = false; refresh('[data-do=off]'); },
    nudge: (by, b) => { const { id } = b.dataset, { lo, hi, get, put } = set[id]; put(Math.max(lo, Math.min(hi, Math.round((get() + +by) * 10) / 10))); $(`#w-${id}`).value = get(); changed(); screen.pick($(`#w-${id}`)); },
    ready: (n) => load(readyWinds(strength()).find(([name]) => name === n)[1], `[data-do=ready][data-v="${n}"]`),
    add: (power) => { w.on = true; const free = [0.3, 0.6, 0.9, 0.15, 0.45].find((at) => w.wild.spots.every((s) => Math.abs(s.at - at) > 0.1)) ?? 0.3; w.wild.spots.push({ at: free, width: 25, power: +power, reach: 120 }); model.selected = w.wild.spots.length - 1; refresh('#w-at'); },
    stronger: () => { blow('mocny'); if (!w.wild.spots.length) on.add(25); else refresh('[data-do=spot]'); },
    drop: () => { w.wild.spots.splice(model.selected, 1); model.selected = Math.max(0, model.selected - 1); refresh('[data-do=add]'); },
    spot: (i) => { model.selected = +i; refresh(`[data-do=spot][data-v="${i}"]`); },
    mine: (i) => load(save.windSets[i].wind, `[data-do=mine][data-v="${i}"]`),
    forget: (i) => { save.windSets.splice(i, 1); refresh('#w-name'); },
    keep: () => {
      const label = $('#w-name').value.trim() || `Zestaw ${save.windSets.length + 1}`, one = { name: label, wind: cleanWind(w) }, i = save.windSets.findIndex((s) => s.name === label);
      if (i >= 0) save.windSets[i] = one; else if (save.windSets.length >= MAX_SETS) return toast(`Najwyżej ${MAX_SETS} zestawów`); else save.windSets.push(one);
      $('#w-name').value = ''; shut(); refresh('[data-do=pole][data-v=name]'); toast(`Zapisane: ${label}`);
    },
    copy: async () => { const f = $('#w-code'); try { await navigator.clipboard.writeText(f.value); toast('Kod skopiowany'); } catch { on.pole('code'); toast('Skopiuj zaznaczony kod'); } },
  };

  screen.show(`<section class="gra plakat pogoda" data-pelny><header class="wynik"><h2></h2><p id="w-path"></p><p id="w-more"></p></header><div class="widok"><canvas id="windview" aria-label="Przekrój skoczni z wiatrem i lotem dobrego skoczka"></canvas>
      ${MASTS.map((m, i) => `<input type="range" class="maszt" id="w-p${i}" data-name="${m}" aria-label="Wiatr: ${m}" min="${WIND_LIMITS.point[0]}" max="${WIND_LIMITS.point[1]}" step="0.1" dir="rtl" value="${w.profile[i]}" ${i ? `data-gora="#w-p${i - 1}"` : ''} data-dol="${i < 4 ? `#w-p${i + 1}` : '#w-sila [aria-pressed=true]'}">`).join('')}</div>
    <nav class="zakladki sila" id="w-sila" aria-label="Siła wiatru"></nav>
    <div class="kolumny"><div class="kol gotowe"><h3 class="gdy">Gotowe wiatry</h3><div class="lista" id="w-gotowe"></div><div id="w-moje"></div></div><div class="kol gdy"><h3>Kierunek</h3><div id="w-osie"></div></div><div class="kol gdy"><h3 id="w-trzecia"></h3><div id="w-miejsca"></div></div><p class="cisza">Wieje tak, jak danego dnia na skoczni. Wybierz siłę, żeby ustawić wiatr samemu. Rekordy z własnym wiatrem liczą się osobno.</p></div>
    <footer><button class="cichy wroc" data-do="back"><i>‹</i>${key('Esc')}<span>Wróć</span></button>
      <div class="zapis gdy"><button class="cichy" data-do="pole" data-v="name">Zapisz ten wiatr</button><span class="pole" hidden><input type="text" id="w-name" data-dol="[data-do=keep]" maxlength="24" placeholder="Nazwa" aria-label="Nazwa wiatru"><button class="cichy" data-do="keep">Zapisz</button></span></div>
      <button class="cichy gdy" data-do="copy">Kopiuj kod</button><div class="zapis"><button class="cichy" data-do="pole" data-v="code">Wklej kod</button><span class="pole" hidden><input type="text" id="w-code" data-gora="[data-do=copy]" data-dol="[data-do=jump]" spellcheck="false" placeholder="Wklej kod" aria-label="Kod wiatru, wklej tu kod od kogoś"></span></div>
      ${goButton('jump', 'Skacz')}</footer></section>`, on, back, () => view?.stop());
  const masts = [...screen.root.querySelectorAll('.maszt')], page = $('.pogoda', screen.root);
  masts.forEach((m, i) => m.addEventListener('input', () => { w.profile[i] = +m.value; changed(); }));
  page.addEventListener('keydown', (e) => { dragged = false; if (e.code === 'Enter' && e.target.type === 'range') { e.preventDefault(); e.stopPropagation(); jump(); } }); page.addEventListener('pointerdown', () => { dragged = true; }, true);
  $('#w-code').addEventListener('input', (e) => { const next = windFromCode(e.target.value); if (next) { load(next); toast('Wiatr wczytany'); } });
  view = createWindView($('#windview'), hill, model, masts, {
    path: (s) => { $('#w-path').innerHTML = `Próbny skok <b class="nazwa">${num(s.distance)} m</b>`; $('#w-more').textContent = s.fall ? FALL[s.fall] : `Najwyżej ${num(s.maxHeight, 0)} m nad zeskokiem`; },
    mast: (i, v) => { const [lo, hi] = WIND_LIMITS.point; w.profile[i] = Math.max(lo, Math.min(hi, Math.round(v * 10) / 10)); masts[i].value = w.profile[i]; changed(); },
    pick: (i) => { if (i !== model.selected) { model.selected = i; refresh(`[data-do=spot][data-v="${i}"]`); } },
    move: (i, at) => { w.wild.spots[i].at = at; $('#w-at').value = at; changed(); },
  });
  refresh('#w-sila [aria-pressed=true]');
};
