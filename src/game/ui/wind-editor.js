// Edytor wiatru: zwykly i chory wiatr, zestawy, kod do wyslania. Obsluga cala z klawiatury.
import { WIND_LIMITS, WIND_PRESETS, WILD_LIMITS, WILD_PRESETS, cleanWind, windCode, windFromCode } from '../../core/wind.js';
import { $, esc, key, num, signed, slider } from './dom.js';
import { createWindView } from './wind-view.js';

const FALL = { tumble: 'przewrót przez dzioby', stall: 'zerwanie na plecy', unprepared: 'lądowanie bez przygotowania', impact: 'nieustane lądowanie', balance: 'upadek na odjeździe', blown: 'zdmuchnięcie za próg' };
const MARKS = ['Próg', '¼ zeskoku', 'Połowa', '¾ zeskoku', 'Przy HS'];
const MAX_SETS = 12;
const speed = (v) => `${signed(v)} m/s`, metres = (v) => `${num(v, 0)} m`;

export const showWind = (screen, toast, save, hill, store, { back, jump }) => {
  const w = save.wind, L = WILD_LIMITS, model = { wind: w, selected: 0 }, end = hill.xAt(hill.HS);
  let view = null;
  const spot = () => w.wild.spots[model.selected];
  // [nazwa, od, do, krok, odczyt, zapis, napis]
  const normal = {
    base: ['Siła i kierunek', ...WIND_LIMITS.base, 0.1, () => w.base, (v) => { w.base = v; }, speed],
    gust: ['Podmuchy', ...WIND_LIMITS.gust, 0.1, () => w.gust, (v) => { w.gust = v; }, (v) => `${num(v)} m/s`],
    tempo: ['Zmienność', ...WIND_LIMITS.tempo, 0.1, () => w.tempo, (v) => { w.tempo = v; }, (v) => `${num(v)}×`],
  };
  const profile = Object.fromEntries(MARKS.map((m, i) => [`p${i}`, [m, ...WIND_LIMITS.point, 0.1, () => w.profile[i], (v) => { w.profile[i] = v; }, speed]]));
  const wild = {
    along: ['Wzdłuż stoku', -L.along, L.along, 1, () => w.wild.along, (v) => { w.wild.along = v; }, speed],
    up: ['Pion wszędzie', -L.up, L.up, 1, () => w.wild.up, (v) => { w.wild.up = v; }, speed],
  };
  const local = {
    at: ['Miejsce', 0, 1.3, 0.01, () => spot().at, (v) => { spot().at = v; }, (v) => metres(hill.distanceAt(v * end))],
    power: ['Siła', -L.power, L.power, 1, () => spot().power, (v) => { spot().power = v; }, speed],
    width: ['Szerokość', ...L.width, 1, () => spot().width, (v) => { spot().width = v; }, metres],
    reach: ['Pułap', ...L.reach, 5, () => spot().reach, (v) => { spot().reach = v; }, metres],
  };
  const sliders = (set) => Object.entries(set).map(([id, [name, lo, hi, by, get]]) => slider(`w-${id}`, name, lo, hi, by, get())).join('');
  const buttons = (act, names) => names.map((n, i) => `<button data-do="${act}" data-v="${act === 'mine' ? i : esc(n)}">${esc(n)}</button>`).join('');
  const name = (s, i) => `${i + 1}. ${s.power >= 0 ? 'Komin' : 'Docisk'} ${speed(s.power)}`;
  const shown = () => ({ ...normal, ...profile, ...(w.wild.on ? { ...wild, ...(spot() ? local : {}) } : {}) });

  /** Kazda zmiana wlacza moj wiatr: nikt nie kreci suwakami po nic. */
  function changed() {
    w.on = true; store(); view.changed();
    $('[data-do=toggle]', screen.root).setAttribute('aria-pressed', true);
    $('#w-code').value = windCode(w);
  }
  function load(next, focus) { Object.assign(w, cleanWind(next), { on: true }); model.selected = 0; store(); render(focus); }
  const labels = () => { for (const [id, [, , , , get, , text]] of Object.entries(shown())) $(`output[for=w-${id}]`).textContent = text(get()); };
  const spotNames = () => screen.root.querySelectorAll('[data-do=spot]').forEach((b, i) => { b.textContent = name(w.wild.spots[i], i); b.setAttribute('aria-pressed', i === model.selected); });

  const on = {
    back, jump,
    toggle: () => { w.on = !w.on; store(); render('[data-do=toggle]'); },
    wild: () => { w.wild.on = !w.wild.on; if (w.wild.on) w.on = true; store(); render('[data-do=wild]'); },
    preset: (n) => load({ ...WIND_PRESETS[n], wild: { ...w.wild, on: false } }, `[data-do=preset][data-v="${n}"]`),
    sick: (n) => load({ base: 0, gust: 0.4, tempo: 1, profile: [0, 0, 0, 0, 0], wild: { ...WILD_PRESETS[n], on: true } }, `[data-do=sick][data-v="${n}"]`),
    add: (power) => { w.wild.spots.push({ at: 0.3, width: 25, power: +power, reach: 120 }); model.selected = w.wild.spots.length - 1; store(); render('#w-at'); },
    drop: () => { w.wild.spots.splice(model.selected, 1); model.selected = Math.max(0, model.selected - 1); store(); render('[data-do=add]'); },
    spot: (i) => { model.selected = +i; render(`[data-do=spot][data-v="${i}"]`); },
    mine: (i) => load(save.windSets[i].wind, `[data-do=mine][data-v="${i}"]`),
    forget: (i) => { save.windSets.splice(i, 1); store(); render('#w-name'); },
    keep: () => {
      const label = $('#w-name').value.trim() || `Zestaw ${save.windSets.length + 1}`, set = { name: label, wind: cleanWind(w) }, i = save.windSets.findIndex((s) => s.name === label);
      if (i >= 0) save.windSets[i] = set; else if (save.windSets.length >= MAX_SETS) return toast(`Najwyżej ${MAX_SETS} zestawów`); else save.windSets.push(set);
      store(); render('[data-do=keep]'); toast(`Zapisane: ${label}`);
    },
    copy: async () => { const f = $('#w-code'); try { await navigator.clipboard.writeText(f.value); toast('Kod skopiowany'); } catch { f.focus(); f.select(); toast('Skopiuj zaznaczony kod'); } },
  };

  function render(focus) {
    const scroll = $('.sheet', screen.root)?.scrollTop ?? 0, { spots } = w.wild;
    screen.show(`<section class="sheet gra windsheet"><div><h2>Edytor wiatru</h2><p class="dim">Plus wieje pod narty i niesie, minus wieje w plecy. Działa w treningu i w konkursie. Puchar ma własną pogodę.</p></div>
      <div class="view"><canvas id="windview" aria-label="Przekrój skoczni z wiatrem i przewidywanym lotem"></canvas><p class="num" id="w-path"></p></div>
      <div class="row"><button data-do="toggle" aria-pressed="${w.on}" ${focus ? '' : 'autofocus'}>Używaj mojego wiatru</button><button data-do="wild" aria-pressed="${w.wild.on}">Chory wiatr</button><button class="primary" data-do="jump">Skocz</button><button data-do="back">Gotowe</button></div>
      ${w.wild.on ? `<div class="wildbox"><p>Tu nic nie jest rozsądne. Komin wyrzuca w niebo, docisk wgniata w zeskok. Ustać da się każdy, w docisku na dwie nogi. Rekordy liczą się osobno.</p>
        <div class="row">${buttons('sick', Object.keys(WILD_PRESETS))}</div>
        <div>${sliders(wild)}</div>
        <div class="row">${spots.map((s, i) => `<button data-do="spot" data-v="${i}" aria-pressed="${i === model.selected}">${name(s, i)}</button>`).join('')}${spots.length < L.spots ? '<button data-do="add" data-v="25">Dodaj komin</button><button data-do="add" data-v="-25">Dodaj docisk</button>' : ''}</div>
        ${spot() ? `<div>${sliders(local)}</div><div class="row"><button data-do="drop">Usuń zaznaczony</button></div>` : ''}</div>` : ''}
      <div class="row">${buttons('preset', Object.keys(WIND_PRESETS))}</div>
      <div>${sliders(normal)}</div>
      <div><h3>Rozkład wzdłuż zeskoku</h3>${sliders(profile)}</div>
      <div><h3>Moje zestawy</h3><div class="row sets">${save.windSets.map((s, i) => `<span><button data-do="mine" data-v="${i}">${esc(s.name)}</button><button data-do="forget" data-v="${i}" aria-label="Usuń zestaw ${esc(s.name)}">×</button></span>`).join('')}</div>
        <div class="row"><input type="text" id="w-name" maxlength="24" placeholder="Nazwa zestawu" aria-label="Nazwa zestawu"><button data-do="keep">Zapisz zestaw</button></div>
        <div class="row"><input type="text" id="w-code" spellcheck="false" aria-label="Kod wiatru" value="${windCode(w)}"><button data-do="copy">Kopiuj kod</button></div><p class="dim">Wklej tu kod od kogoś, żeby wczytać jego wiatr.</p></div>
      <p class="keys"><span class="para">${key('↑')}${key('↓')}</span> wybór <span class="para">${key('←')}${key('→')}</span> wartość <span class="para">${key('PageUp')}${key('PageDown')}</span> duży krok ${key('Enter')} na suwaku: skok ${key('Esc')} gotowe</p></section>`, on, back, () => view?.stop());
    const sheet = $('.sheet', screen.root);
    sheet.scrollTop = scroll;
    if (focus) $(focus, sheet)?.focus({ preventScroll: false });
    for (const [id, [, , , , , set]] of Object.entries(shown())) $(`#w-${id}`).addEventListener('input', (e) => { set(+e.target.value); labels(); if (id === 'power') spotNames(); changed(); });
    sheet.addEventListener('keydown', (e) => { if (e.code === 'Enter' && e.target.type === 'range') { e.preventDefault(); e.stopPropagation(); jump(); } });
    $('#w-code').addEventListener('input', (e) => { const next = windFromCode(e.target.value); if (next) { load(next, '#w-code'); toast('Wiatr wczytany'); } });
    labels();
    view = createWindView($('#windview'), hill, model, {
      pick: (i) => { if (i !== model.selected) { model.selected = i; for (const id in local) $(`#w-${id}`).value = local[id][4](); labels(); spotNames(); } },
      move: (i, at) => { w.wild.spots[i].at = at; $('#w-at').value = at; labels(); changed(); },
      path: (s) => { $('#w-path').textContent = `Dobry skoczek: ${num(s.distance)} m, najwyżej ${num(s.maxHeight, 0)} m nad ziemią${s.fall ? `, ${FALL[s.fall]}` : ''}`; },
    });
  }
  render();
};
