// Edytor wiatru: na gorze skocznia z masztami, na sniegu pod nia gotowe wiatry i strojenie. Obsluga cala z klawiatury.
import { DEFAULT_WILD, WIND_LIMITS, WIND_PRESETS, MAD_LIMITS, MAD_PRESETS, WILD_LIMITS, WILD_PRESETS, cleanWild, cleanWind, wildWind as sick, windCode, windFromCode } from '../../core/wind.js';
import { modeOf } from '../store.js';
import { $, esc, key, num } from './dom.js';
import { createWindView } from './wind-view.js';

const FALL = { tumble: 'przewrót przez dzioby', stall: 'zerwanie na plecy', unprepared: 'lądowanie bez przygotowania', impact: 'nieustane lądowanie', side: 'upadek na bok', early: 'upadek z progu', balance: 'upadek na odjeździe', blown: 'zdmuchnięcie za próg' };
const MASTS = ['Próg', '¼ zeskoku', 'Połowa', '¾ zeskoku', 'HS'];
const MAX_SETS = 12;
const metres = (v) => `${num(v, 0)} m`, force = (v) => `${num(Math.abs(v))} m/s`;
const along = (v) => (Math.abs(v) < 0.05 ? 'cisza' : `${force(v)} ${v > 0 ? 'pod narty' : 'w plecy'}`), upward = (v) => (Math.abs(v) < 0.05 ? 'brak' : `${force(v)} ${v > 0 ? 'w górę' : 'w dół'}`), across = (v) => (Math.abs(v) < 0.05 ? 'brak' : `${force(v)} ${v > 0 ? 'w prawo' : 'w lewo'}`);

/** Ten sam wiatr? Wylaczone kominy i huragan sie nie licza. */
const print = (w) => { const c = cleanWind(w); return windCode(c.wild.on ? c : { ...c, wild: DEFAULT_WILD }); };
const usual = (name) => ({ ...WIND_PRESETS[name], wild: { on: false } });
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
  const w = save.wind, mad = () => !!w.wild.mad, L = new Proxy({}, { get: (o, k) => (mad() ? MAD_LIMITS : WILD_LIMITS)[k] }), model = { wind: w, selected: 0, arcade: modeOf(save).arcade }, end = hill.xAt(hill.HS), spot = () => w.wild.spots[model.selected];
  let view = null;
  // [nazwa, od, do, krok, odczyt, zapis, napis, w lewo rosnie: strzalka na klawiaturze pokazuje wtedy, dokad wieje]
  const table = () => ({
    base: ['Siła i kierunek', ...WIND_LIMITS.base, 0.1, () => w.base, (v) => { w.base = v; }, along, true],
    gust: ['Podmuchy', ...WIND_LIMITS.gust, 0.1, () => w.gust, (v) => { w.gust = v; }, (v) => (v < 0.05 ? 'brak' : force(v))],
    tempo: ['Zmienność', ...WIND_LIMITS.tempo, 0.1, () => w.tempo, (v) => { w.tempo = v; }, (v) => (v < 0.65 ? 'leniwa' : v < 1.35 ? 'zwykła' : v < 2.2 ? 'szybka' : 'nerwowa')],
    along: ['Huragan', -L.along, L.along, 1, () => w.wild.along, (v) => { w.wild.along = v; }, along, true],
    up: ['Winda', -L.up, L.up, 1, () => w.wild.up, (v) => { w.wild.up = v; }, upward],
    side: ['Z boku', -MAD_LIMITS.side, MAD_LIMITS.side, 1, () => w.wild.side ?? 0, (v) => { w.wild.side = v; }, across],
    at: ['Miejsce', 0, 1.3, 0.01, () => spot().at, (v) => { spot().at = v; }, (v) => metres(hill.distanceAt(v * end))],
    power: ['Siła', -L.power, L.power, 1, () => spot().power, (v) => { spot().power = v; }, upward],
    width: ['Szerokość', ...L.width, 1, () => spot().width, (v) => { spot().width = v; }, metres],
    reach: ['Pułap', ...L.reach, 5, () => spot().reach, (v) => { spot().reach = v; }, metres],
  });
  let set = table(); // ponad limitem suwaki siegaja dalej
  const WHOLE = ['base', 'gust', 'tempo'], WILD = () => (mad() ? ['along', 'side', 'up'] : ['along', 'up']), LOCAL = ['at', 'power', 'width', 'reach'];
  /** W lewo i w prawo suwak zmienia wartosc, wiec do sasiada obok prowadza strzalki w gore i w dol, po kolei. */
  const slide = (id, i, all) => { const [name, lo, hi, by, get, , , left] = set[id], step = [['gora', all[i - 1]], ['dol', all[i + 1]]].map(([way, to]) => (to ? `data-${way}="#w-${to}"` : '')).join(' '); return `<label class="s ${id}"><span>${name}</span><output for="w-${id}"></output><input type="range" id="w-${id}" min="${lo}" max="${hi}" step="${by}" value="${get()}" ${left ? 'dir="rtl"' : ''} ${step}></label>`; };
  const shown = () => [...WHOLE, ...(w.wild.on ? [...WILD(), ...(spot() ? LOCAL : [])] : [])];
  const row = (act, v, label, wind, on) => `<button data-do="${act}" data-v="${esc(v)}" aria-pressed="${on}"><span>${esc(label)}</span>${wind ? glyph(wind) : ''}</button>`;
  const title = (s, i) => `${i + 1}. ${s.power >= 0 ? 'Komin' : 'Docisk'}`;

  function lists() {
    const now = print(w), like = (x) => w.on && print(x) === now, known = [...Object.keys(WIND_PRESETS).map(usual), ...Object.keys(WILD_PRESETS).map(sick), ...Object.keys(MAD_PRESETS).map(sick), ...save.windSets.map((s) => s.wind)], ready = (sets) => Object.keys(sets).map((n) => row('sick', n, n, sick(n), like(sick(n)))).join('');
    $('#w-zwykle').innerHTML = `<button data-do="toggle" aria-pressed="${!w.on}"><span>Pogoda skoczni</span><small>losowa</small></button>${Object.keys(WIND_PRESETS).map((n) => row('preset', n, n, usual(n), like(usual(n)))).join('')}<button data-do="own" aria-pressed="${w.on && !known.some(like)}"><span>Ustawiony ręcznie</span></button>
      ${save.windSets.map((s, i) => `<span class="moj">${row('mine', i, s.name, s.wind, like(s.wind))}<button data-do="forget" data-v="${i}" aria-label="Usuń zestaw ${esc(s.name)}">×</button></span>`).join('')}`;
    $('#w-chore').innerHTML = `<button data-do="wild" aria-pressed="${over(false)}"><span>Kominy i huragan</span></button>${mad() ? '' : ready(WILD_PRESETS)}<button data-do="mad" aria-pressed="${over(true)}"><span>Ultra mocny</span><small>do ${MAD_LIMITS.along} m/s</small></button>${mad() ? ready(MAD_PRESETS) : ''}`; // rozwiniete sa tylko zestawy tej skali, ktora teraz wieje
  }
  function labels() {
    for (const id of shown()) $(`output[for=w-${id}]`).textContent = set[id][6](set[id][4]());
    screen.root.querySelectorAll('[data-do=spot]').forEach((b, i) => { const s = w.wild.spots[i]; b.className = s.power >= 0 ? 'komin' : 'docisk'; b.ariaLabel = title(s, i); b.setAttribute('aria-pressed', i === model.selected); });
  }
  /** Po zmianie suwakiem albo masztem: listy odswiezaja sie, gdy zmienilo sie, co jest wybrane. */
  let picture = '';
  function fresh() { const now = `${w.on}${print(w)}${save.windSets.length}`; if (now !== picture) { picture = now; const at = document.activeElement?.closest('.lista') ? document.activeElement : null; if (!at) lists(); } }
  /** Kazda zmiana wlacza moj wiatr: nikt nie kreci suwakami po nic. */
  function changed() { w.on = true; store(); view.changed(); fresh(); $('#w-code').value = windCode(w); }
  function load(next, focus) { Object.assign(w, cleanWind(next), { on: true }); model.selected = 0; refresh(focus); }

  function refresh(focus) {
    const { spots } = w.wild, big = mad() ? 60 : 25; store(); set = table();
    lists(); picture = `${w.on}${print(w)}${save.windSets.length}`;
    $('#w-stroje').innerHTML = `<div class="zakres" role="group" aria-label="Jak mocno może wiać">${RANGES.map(([v, name, top]) => `<button data-do="range" data-v="${v}" aria-pressed="${range() === v}"><span>${name}</span><small>do ${top} m/s</small></button>`).join('')}</div>` + [...WHOLE, ...(w.wild.on ? WILD() : [])].map(slide).join('');
    $('#w-kominy').innerHTML = w.wild.on ? `<div class="row">${spots.map((s, i) => `<button data-do="spot" data-v="${i}" class="${s.power >= 0 ? 'komin' : 'docisk'}" aria-label="${title(s, i)}" aria-pressed="${i === model.selected}">${i + 1}</button>`).join('')}</div>${spot() ? LOCAL.map(slide).join('') : '<p>Komin wyrzuca w niebo, docisk wgniata w zeskok. Postaw je, gdzie chcesz, i przeciągnij na obrazie.</p>'}
      <div class="row">${spots.length < L.spots ? `<button data-do="add" data-v="${big}">+ Komin</button><button data-do="add" data-v="${-big}">+ Docisk</button>` : ''}${spot() ? '<button data-do="drop">Usuń</button>' : ''}</div>`
      : '<p>Złap strzałkę na stoku i pociągnij. W górę stoku wieje pod narty i niesie, w dół wieje w plecy.</p><p>Własny wiatr działa w treningu i w konkursie, a rekordy ma osobne. Puchar ma własną pogodę.</p>';
    // suwak bierze strzalki w bok dla siebie, wiec z kolumny strojenia do kominow schodzi sie w dol, a wraca w gore
    const last = $('#w-up'), first = $('#w-kominy button'); if (last && first) { last.dataset.dol = '#w-kominy button'; $('#w-kominy').querySelectorAll('.row:first-child button').forEach((b) => { b.dataset.gora = '#w-up'; }); }
    for (const id of shown()) $(`#w-${id}`).addEventListener('input', (e) => { set[id][5](+e.target.value); labels(); changed(); });
    masts.forEach((m, i) => { m.value = w.profile[i]; });
    $('#w-code').value = windCode(w); labels(); view?.changed();
    if (focus) screen.pick($(focus, screen.root));
  }

  const over = (big) => w.on && w.wild.on && mad() === big, RANGES = [['zwykly', 'Zwykły', WIND_LIMITS.base[1]], ['mocny', 'Mocny', WILD_LIMITS.along], ['ultra', 'Ultra', MAD_LIMITS.along]], START = { mocny: { along: 12 }, ultra: { along: -45, up: 10 } }; // START: wieje od razu po wlaczeniu, bo suwaki na zerze wygladaly jak zepsuty przelacznik. Ultra zaczyna w plecy, bo pod narty zdmuchuje za prog
  const range = () => (!w.on ? '' : !w.wild.on ? 'zwykly' : mad() ? 'ultra' : 'mocny');
  /** Naglowki dwoch skal chorego wiatru: pierwsze nacisniecie wlacza te skale, drugie gasi. Zejscie ponizej limitu przycina to, co ustawione. */
  function scale(big) { w.wild = cleanWild({ ...w.wild, on: !over(big), mad: big }); w.on = true; model.selected = Math.min(model.selected, Math.max(0, w.wild.spots.length - 1)); refresh(`[data-do=${big ? 'mad' : 'wild'}]`); }

  const on = {
    back, jump,
    toggle: () => { w.on = false; refresh('[data-do=toggle]'); },
    own: () => { w.on = true; refresh('[data-do=own]'); },
    wild: () => scale(false), mad: () => scale(true),
    range: (v) => {
      const { along: now, up, side, spots } = w.wild, empty = !now && !up && !side && !spots.length; w.on = true;
      w.wild = v === 'zwykly' ? { ...w.wild, on: false } : cleanWild({ ...w.wild, ...(empty && START[v]), on: true, mad: v === 'ultra' });
      model.selected = Math.min(model.selected, Math.max(0, w.wild.spots.length - 1)); refresh(`[data-do=range][data-v=${v}]`);
    },
    preset: (n) => load({ ...usual(n), wild: { ...w.wild, on: false } }, `[data-do=preset][data-v="${n}"]`),
    sick: (n) => load(sick(n), `[data-do=sick][data-v="${n}"]`),
    add: (power) => { w.on = true; w.wild.spots.push({ at: 0.3, width: 25, power: +power, reach: 120 }); model.selected = w.wild.spots.length - 1; refresh('#w-at'); },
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
      ${MASTS.map((m, i) => `<input type="range" class="maszt" id="w-p${i}" data-name="${m}" aria-label="Wiatr: ${m}" min="${WIND_LIMITS.point[0]}" max="${WIND_LIMITS.point[1]}" step="0.1" dir="rtl" value="${w.profile[i]}" ${i ? `data-gora="#w-p${i - 1}"` : ''} ${i < 4 ? `data-dol="#w-p${i + 1}"` : ''}>`).join('')}</div>
    <div class="snieg"><div class="lista" id="w-zwykle"></div><div class="lista" id="w-chore"></div><div class="stroje" id="w-stroje"></div><div class="stroje" id="w-kominy"></div></div>
    <footer><div class="row"><input type="text" id="w-name" data-dol="[data-do=keep]" maxlength="24" placeholder="Nazwa zestawu" aria-label="Nazwa zestawu"><button data-do="keep">Zapisz</button></div><div class="row"><input type="text" id="w-code" data-dol="[data-do=copy]" spellcheck="false" aria-label="Kod wiatru, wklej tu kod od kogoś"><button data-do="copy" data-prawo="[data-do=back]">Kopiuj kod</button></div>
      <p class="keys"><span class="para">${key('↑')}${key('↓')}</span> wybór <span class="para">${key('←')}${key('→')}</span> wiatr</p><div class="row koniec"><button data-do="back">Gotowe</button><button data-do="jump">Skocz</button></div></footer></section>`, on, back, () => view?.stop());
  const masts = [...screen.root.querySelectorAll('.maszt')];
  masts.forEach((m, i) => m.addEventListener('input', () => { w.profile[i] = +m.value; changed(); }));
  $('.pogoda', screen.root).addEventListener('keydown', (e) => { if (e.code === 'Enter' && e.target.type === 'range') { e.preventDefault(); e.stopPropagation(); jump(); } });
  $('#w-code').addEventListener('input', (e) => { const next = windFromCode(e.target.value); if (next) { load(next); toast('Wiatr wczytany'); } });
  view = createWindView($('#windview'), hill, model, masts, {
    path: (s) => { $('#w-path').textContent = `Dobry skoczek ${num(s.distance)} m`; $('#w-more').textContent = s.fall ? `${FALL[s.fall]}, najwyżej ${num(s.maxHeight, 0)} m nad ziemią` : `najwyżej ${num(s.maxHeight, 0)} m nad ziemią`; },
    mast: (i, v) => { const [lo, hi] = WIND_LIMITS.point; w.profile[i] = Math.max(lo, Math.min(hi, Math.round(v * 10) / 10)); masts[i].value = w.profile[i]; changed(); },
    pick: (i) => { if (i !== model.selected) { model.selected = i; refresh(`[data-do=spot][data-v="${i}"]`); } },
    move: (i, at) => { w.wild.spots[i].at = at; $('#w-at').value = at; labels(); changed(); },
  });
  refresh('.lista [aria-pressed=true]');
};
