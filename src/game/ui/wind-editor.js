// Edytor wiatru: na gorze skocznia z masztami, na sniegu pod nia jeden przelacznik sily, gotowe wiatry, trzy osie kierunku i miejsca na stoku.
// Kazda wielkosc ma jedno miejsce i ten sam uklad przy kazdej sile: sila zmienia tylko zakres osi i to, ktore z nich dzialaja. Obsluga cala z klawiatury.
import { DEFAULT_WILD, WIND_LIMITS, WILD_LIMITS, MAD_LIMITS, STRENGTHS, cleanWind, joined, readyWinds, strengthOf, windFromCode, windPrint } from '../../core/wind.js';
import { modeOf } from '../store.js';
import { $, esc, key, num } from './dom.js';
import { createWindView } from './wind-view.js';

const FALL = { tumble: 'przewrót przez dzioby', stall: 'zerwanie na plecy', unprepared: 'lądowanie bez przygotowania', impact: 'nieustane lądowanie', side: 'upadek na bok', early: 'upadek z progu', balance: 'upadek na odjeździe', blown: 'zdmuchnięcie za próg' };
const MASTS = ['Próg', '¼ zeskoku', 'Połowa', '¾ zeskoku', 'HS'];
const MAX_SETS = 12, SNAP = 0.045; // tak blisko zera (ulamek zakresu w jedna strone) ciagniety suwak sam trafia w cisze
const metres = (v) => `${num(v, 0)} m`, force = (v) => `${num(Math.abs(v), Math.abs(v) < 10 ? 1 : 0)} m/s`;
const way = (none, plus, minus) => (v) => (Math.abs(v) < 0.05 ? none : `${force(v)} ${v > 0 ? plus : minus}`);
const START = { mocny: { along: 12 }, ultra: { along: -45, up: 10 } }; // po wlaczeniu od razu wieje, bo suwaki na zerze wygladaly jak zepsuty przelacznik. Ultra zaczyna w plecy, bo pod narty zdmuchuje za prog

/** Trzy osie wiatru. [nazwa, lewy koniec, prawy koniec, czy plus jest po lewej]: strzalka na klawiaturze i na suwaku pokazuje, dokad wieje na obrazie. */
const AXES = { along: ['Wzdłuż stoku', 'pod narty', 'w plecy', true], up: ['Góra i dół', 'w dół', 'w górę'], side: ['Z boku', 'w lewo', 'w prawo'] };
const TURN = { along: [180, 0], up: [90, 270], side: [180, 0] }, FROM = { up: 'mocny', side: 'mocny' };
const grot = (deg) => `<svg viewBox="0 0 12 12" aria-hidden="true"><path transform="rotate(${deg} 6 6)" d="M1 4.4H6V1.4L11.4 6L6 10.6V7.6H1Z"/></svg>`;

/** Obrazek wiatru przy nazwie, od progu do HS: strzalki w bok jak na przekroju, w gore i w dol kominy i dociski. */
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
    const L = limits(), one = (name, lo, hi, by, get, put, say) => ({ name, lo, hi, by, get, put, say }), out = {
      along: strong() ? one('', -L.along, L.along, 1, () => w.wild.along, (v) => { w.wild.along = v; }, way('cisza', 'pod narty', 'w plecy')) : one('', ...WIND_LIMITS.base, 0.1, () => w.base, (v) => { w.base = v; }, way('cisza', 'pod narty', 'w plecy')),
      up: one('', -L.up, L.up, 1, () => (strong() ? w.wild.up : 0), (v) => { w.wild.up = v; }, way('brak', 'w górę', 'w dół')),
      side: one('', -L.side, L.side, 1, () => (strong() ? w.wild.side ?? 0 : 0), (v) => { w.wild.side = v; }, way('brak', 'w prawo', 'w lewo')),
      gust: one('Podmuchy', ...WIND_LIMITS.gust, 0.1, () => w.gust, (v) => { w.gust = v; }, (v) => (v < 0.05 ? 'brak' : force(v))),
      tempo: one('Zmienność', ...WIND_LIMITS.tempo, 0.1, () => w.tempo, (v) => { w.tempo = v; }, (v) => (v < 0.65 ? 'leniwa' : v < 1.35 ? 'zwykła' : v < 2.2 ? 'szybka' : 'nerwowa')),
    };
    // sila miejsca idzie od zera w jedna strone: czy ciagnie w gore, czy w dol, mowi juz sam komin albo docisk
    if (strong() && spot()) Object.assign(out, {
      at: one('Miejsce', 0, 1.3, 0.01, () => spot().at, (v) => { spot().at = v; }, (v) => metres(hill.distanceAt(v * end))),
      power: one('Siła', 1, L.power, 1, () => Math.abs(spot().power), (v) => { spot().power = tall() ? v : -v; }, force),
      width: one('Szerokość', ...L.width, 1, () => spot().width, (v) => { spot().width = v; }, metres),
      reach: one('Pułap', ...L.reach, 5, () => spot().reach, (v) => { spot().reach = v; }, metres),
    });
    return out;
  };
  const track = (id, off = false, left = false) => { const { lo, hi, by, get } = set[id]; return `<input type="range" id="w-${id}" min="${lo}" max="${hi}" step="${by}" value="${get()}" ${left ? 'dir="rtl"' : ''} ${off ? 'disabled' : ''}>`; };
  const axis = (id) => {
    const [name, less, more, left] = AXES[id], off = !!FROM[id] && !strong(), step = strong() ? 1 : 0.5, end = (n, text) => `<button data-quiet tabindex="-1" data-do="nudge" data-id="${id}" data-v="${(n ? 1 : -1) * (left ? -1 : 1) * step}" ${off ? 'disabled' : ''} aria-label="${name}: ${text}">${n ? `${text}${grot(TURN[id][1])}` : `${grot(TURN[id][0])}${text}`}</button>`;
    return `<div class="kier ${id} ${off ? 'nieczynna' : ''}"><label for="w-${id}">${name}</label><output for="w-${id}"></output>${end(0, less)}${track(id, off, left)}${end(1, more)}</div>`;
  };
  const slide = (id) => `<label class="s ${id}"><span>${set[id].name}</span><output for="w-${id}"></output>${track(id)}</label>`;
  const row = (act, v, label, wind, on) => `<button data-do="${act}" data-v="${esc(v)}" aria-pressed="${on}"><span>${esc(label)}</span>${wind ? glyph(wind) : ''}</button>`;
  const title = (s, i) => `${i + 1}. ${s.power >= 0 ? 'Komin' : 'Docisk'}`;

  function lists() {
    const now = windPrint(w), like = (x) => w.on && windPrint(x) === now;
    $('#w-gotowe').innerHTML = readyWinds(strength()).map(([n, x]) => row('ready', n, n, x, like(x))).join('');
    $('#w-moje').innerHTML = save.windSets.length ? `<h3>Zapisane</h3><div class="lista">${save.windSets.map((s, i) => `<span class="moj">${row('mine', i, s.name, s.wind, like(s.wind))}<button data-do="forget" data-v="${i}" aria-label="Usuń zestaw ${esc(s.name)}">×</button></span>`).join('')}</div>` : '';
  }
  function labels() {
    for (const id in set) {
      const { lo, hi, get, say } = set[id], v = get(), out = $(`output[for=w-${id}]`), box = out.parentElement, off = box.matches('.nieczynna'); if (!out) continue;
      out.textContent = off ? 'od siły Mocny' : !w.on && ['along', 'gust'].includes(id) ? 'losowo' : say(v);
      // tor zapelnia sie od srodka w te strone, w ktora wieje, wiec kierunek widac bez czytania
      if (AXES[id]) { const at = 50 + (AXES[id][3] ? -50 : 50) * (v / hi); box.style.setProperty('--od', `${Math.min(50, at)}%`); box.style.setProperty('--do', `${Math.max(50, at)}%`); box.dataset.way = Math.abs(v) < 0.05 || off || !w.on ? '' : id === 'side' ? 'bok' : v > 0 ? 'pod' : 'plecy'; } else box.style.setProperty('--do', `${((v - lo) / (hi - lo)) * 100}%`);
    }
    screen.root.querySelectorAll('[data-do=spot]').forEach((b, i) => { const s = w.wild.spots[i]; b.className = s.power >= 0 ? 'komin' : 'docisk'; b.ariaLabel = title(s, i); b.setAttribute('aria-pressed', i === model.selected); });
  }
  /** Po zmianie suwakiem albo masztem listy odswiezaja sie, gdy zmienilo sie, co jest wybrane. */
  const picture = () => `${w.on}${windPrint(w)}${save.windSets.length}`;
  function fresh() { const now = picture(); if (now !== seen) { seen = now; if (!document.activeElement?.closest('.lista')) lists(); } }
  /** Kazda zmiana wlacza wlasny wiatr: nikt nie kreci suwakami po nic. */
  function changed() { if (!w.on) { w.on = true; switches(); } labels(); store(); view.changed(); fresh(); $('#w-code').value = windPrint(w); }
  function load(next, focus) { Object.assign(w, joined(next), { on: true }); model.selected = 0; refresh(focus); }

  const switches = () => { const top = $('.wynik h2'); top.className = w.on ? 'wlasny' : 'cichy'; $('.pogoda').classList.toggle('ostry', w.on && strong()); top.textContent = w.on ? 'Własny wiatr' : 'Własny wiatr wyłączony'; $('#w-sila').innerHTML = `<button data-do="off" aria-pressed="${!w.on}"><span>Pogoda skoczni</span><small>losowa, zwykłe rekordy</small></button>${STRENGTHS.map(([id, name, top]) => `<button class="moja ${id === 'zwykly' ? 'lagodny' : 'ostry'}" data-do="range" data-v="${id}" aria-pressed="${w.on && strength() === id}"><span>${name}</span><small>do ${top} m/s</small></button>`).join('')}`; };
  function places() {
    const { spots } = w.wild, big = strength() === 'ultra' ? 60 : 25;
    const add = spots.length < limits().spots ? `<button data-do="add" data-v="${big}">+ Komin</button><button data-do="add" data-v="${-big}">+ Docisk</button>` : '';
    return `<p>Złap strzałkę na stoku i pociągnij: tylko w tym miejscu powieje inaczej.</p>${!strong() ? '<p>Kominy, które wyrzucają w niebo, i dociski, które wgniatają w zeskok, dochodzą od siły Mocny.</p>'
      : `<div class="row">${spots.map((s, i) => `<button data-do="spot" data-v="${i}">${i + 1}</button>`).join('')}${add}</div>${spot() ? `<div class="miejsce"><b>${title(spot(), model.selected)}</b><button data-do="drop">Usuń</button></div>${['at', 'power', 'width', 'reach'].map(slide).join('')}` : '<p>Komin wyrzuca w niebo, docisk wgniata w zeskok. Postaw je, gdzie chcesz, i przeciągnij na obrazie.</p>'}`}`;
  }
  function refresh(focus) {
    store(); set = table(); switches(); lists(); seen = picture();
    $('#w-osie').innerHTML = Object.keys(AXES).map(axis).join('') + ['gust', 'tempo'].map(slide).join(''); $('#w-miejsca').innerHTML = places();
    // suwak bierze strzalki w bok dla siebie, wiec w gore i w dol idzie sie po kolei przez obie kolumny
    const chain = [...screen.root.querySelectorAll('#w-osie input:not(:disabled)')], first = $('#w-miejsca button'), after = [...screen.root.querySelectorAll('#w-miejsca .s input')];
    chain.forEach((el, i) => { el.dataset.gora = i ? `#${chain[i - 1].id}` : '#w-sila [aria-pressed=true]'; if (chain[i + 1]) el.dataset.dol = `#${chain[i + 1].id}`; });
    chain.at(-1).dataset.dol = first ? '#w-miejsca button' : '#w-code'; if (first) { screen.root.querySelectorAll('#w-miejsca .row button').forEach((b) => { if (b.offsetTop === first.offsetTop) b.dataset.gora = `#${chain.at(-1).id}`; }); }
    after.forEach((el, i) => { el.dataset.gora = i ? `#${after[i - 1].id}` : '[data-do=drop]'; if (after[i + 1]) el.dataset.dol = `#${after[i + 1].id}`; });
    for (const id in set) $(`#w-${id}`).addEventListener('input', (e) => {
      const { hi, put } = set[id]; let v = +e.target.value; if (dragged && AXES[id] && Math.abs(v) < hi * SNAP) e.target.value = v = 0;
      put(v); changed();
    });
    masts.forEach((m, i) => { m.value = w.profile[i]; });
    $('#w-code').value = windPrint(w); labels(); view?.changed();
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

  const on = {
    back, jump, range: blow,
    off: () => { w.on = false; refresh('[data-do=off]'); },
    nudge: (by, b) => { const { id } = b.dataset, { lo, hi, get, put } = set[id]; put(Math.max(lo, Math.min(hi, Math.round((get() + +by) * 10) / 10))); $(`#w-${id}`).value = get(); changed(); screen.pick($(`#w-${id}`)); },
    ready: (n) => load(readyWinds(strength()).find(([name]) => name === n)[1], `[data-do=ready][data-v="${n}"]`),
    add: (power) => { w.on = true; const free = [0.3, 0.6, 0.9, 0.15, 0.45].find((at) => w.wild.spots.every((s) => Math.abs(s.at - at) > 0.1)) ?? 0.3; w.wild.spots.push({ at: free, width: 25, power: +power, reach: 120 }); model.selected = w.wild.spots.length - 1; refresh('#w-at'); },
    drop: () => { w.wild.spots.splice(model.selected, 1); model.selected = Math.max(0, model.selected - 1); refresh('[data-do=add]'); },
    spot: (i) => { model.selected = +i; refresh(`[data-do=spot][data-v="${i}"]`); },
    mine: (i) => load(save.windSets[i].wind, `[data-do=mine][data-v="${i}"]`),
    forget: (i) => { save.windSets.splice(i, 1); refresh('#w-name'); },
    keep: () => {
      const label = $('#w-name').value.trim() || `Zestaw ${save.windSets.length + 1}`, one = { name: label, wind: cleanWind(w) }, i = save.windSets.findIndex((s) => s.name === label);
      if (i >= 0) save.windSets[i] = one; else if (save.windSets.length >= MAX_SETS) return toast(`Najwyżej ${MAX_SETS} zestawów`); else save.windSets.push(one);
      $('#w-name').value = ''; refresh('[data-do=keep]'); toast(`Zapisane: ${label}`);
    },
    copy: async () => { const f = $('#w-code'); try { await navigator.clipboard.writeText(f.value); toast('Kod skopiowany'); } catch { f.focus(); f.select(); toast('Skopiuj zaznaczony kod'); } },
  };

  screen.show(`<section class="gra pogoda" data-pelny><header class="wynik"><h2 class="wlasny">Własny wiatr</h2><p id="w-path"></p><p id="w-more"></p></header><div class="widok"><canvas id="windview" aria-label="Przekrój skoczni z wiatrem i lotem dobrego skoczka"></canvas>
      ${MASTS.map((m, i) => `<input type="range" class="maszt" id="w-p${i}" data-name="${m}" aria-label="Wiatr: ${m}" min="${WIND_LIMITS.point[0]}" max="${WIND_LIMITS.point[1]}" step="0.1" dir="rtl" value="${w.profile[i]}" ${i ? `data-gora="#w-p${i - 1}"` : ''} data-dol="${i < 4 ? `#w-p${i + 1}` : '#w-sila [aria-pressed=true]'}">`).join('')}</div>
    <div class="sila" id="w-sila" role="group" aria-label="Skąd wiatr i jak mocno może wiać"></div>
    <div class="snieg"><div class="kol"><h3>Gotowe wiatry</h3><div class="lista" id="w-gotowe"></div><div id="w-moje"></div></div><div class="kol"><h3>Kierunek i siła</h3><div class="stroje" id="w-osie"></div></div><div class="kol"><h3>Miejsca na stoku</h3><div class="stroje" id="w-miejsca"></div></div></div>
    <footer><div class="row"><input type="text" id="w-name" data-dol="[data-do=keep]" maxlength="24" placeholder="Nazwa zestawu" aria-label="Nazwa zestawu"><button data-do="keep" data-prawo="#w-code">Zapisz</button></div><div class="row"><input type="text" id="w-code" data-dol="[data-do=copy]" spellcheck="false" aria-label="Kod wiatru, wklej tu kod od kogoś"><button data-do="copy" data-prawo="[data-do=back]">Kopiuj kod</button></div>
      <p class="keys"><span class="para">${key('↑')}${key('↓')}</span> wybór <span class="para">${key('←')}${key('→')}</span> wiatr</p><div class="row koniec"><button data-do="back">Gotowe</button><button data-do="jump">Skocz</button></div></footer></section>`, on, back, () => view?.stop());
  const masts = [...screen.root.querySelectorAll('.maszt')], page = $('.pogoda', screen.root);
  masts.forEach((m, i) => m.addEventListener('input', () => { w.profile[i] = +m.value; changed(); }));
  page.addEventListener('keydown', (e) => { dragged = false; if (e.code === 'Enter' && e.target.type === 'range') { e.preventDefault(); e.stopPropagation(); jump(); } }); page.addEventListener('pointerdown', () => { dragged = true; }, true);
  $('#w-code').addEventListener('input', (e) => { const next = windFromCode(e.target.value); if (next) { load(next); toast('Wiatr wczytany'); } });
  view = createWindView($('#windview'), hill, model, masts, {
    path: (s) => { $('#w-path').textContent = `Dobry skoczek ${num(s.distance)} m`; $('#w-more').textContent = s.fall ? `${FALL[s.fall]}, najwyżej ${num(s.maxHeight, 0)} m nad ziemią` : `najwyżej ${num(s.maxHeight, 0)} m nad ziemią`; },
    mast: (i, v) => { const [lo, hi] = WIND_LIMITS.point; w.profile[i] = Math.max(lo, Math.min(hi, Math.round(v * 10) / 10)); masts[i].value = w.profile[i]; changed(); },
    pick: (i) => { if (i !== model.selected) { model.selected = i; refresh(`[data-do=spot][data-v="${i}"]`); } },
    move: (i, at) => { w.wild.spots[i].at = at; $('#w-at').value = at; changed(); },
  });
  refresh('#w-sila [aria-pressed=true]');
};
