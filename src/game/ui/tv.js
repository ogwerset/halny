// Zegary: grafika transmisji z sezonu 2001/02 nad scena. Czyta migawke skoku i wynik, niczego sie w niej nie klika.
import { flaga } from '../flagi.js';
import { $, esc, lay, num, put, signed, VOID, windClass } from './dom.js';
import { createWindArrow, sideways } from './wind-arrow.js';
import { why } from './wyjasnienia.js';
import { judgesOf, LOGO } from './znak.js';

const SPEED_TIME = 2.5; // s, tyle po progu stoi predkosc. Potem znika, a w dlugim locie zmienia sie w odleglosc na zywo. Po ladowaniu wraca na pas
const STEPS = [0, 0.5, 1.5]; // s od konca skoku: odleglosc, noty, miejsce
const JUDGES = 'ABCDE';
const READ = 0.25; // s miedzy odczytami liczby, zeby cyfry nie migotaly
const UPDRAFT = [1.5, 0.8]; // m/s wiatru w pionie, od ktorego go pokazujemy i przy ktorym znika. Odstep trzyma tabliczke w jednej szerokosci

/** Skrot kraju i flaga obok siebie, jak w transmisji. */
export const nation = (code) => `<span class="kraj"><b>${code}</b>${flaga(code)}</span>`;

const LIGHTS = { red: 'czerwone', yellow: 'żółte', green: 'zielone' };

/** explain(text): dotknieta liczba na planszy wyniku mowi, skad sie wziela. */
export function createTv(root, explain = () => {}) {
  let who = null, step = 0, steps = false, since = 0, speedLeft = 0, long = false, judges = [], read = 0, turned = '';
  const arrow = createWindArrow(), mould = document.createElement('template');
  const set = (name, on) => root.classList.toggle(name, on);
  root.innerHTML = `<div class="wiatr" role="img"><div class="spon"></div><div class="pole"><svg class="strzalka" viewBox="-12 -12 24 24"><path d="M-9 -3.4H1V-8.6L11 0L1 8.6V3.4H-9Z"/></svg><span class="ile"></span><span class="pion" hidden></span></div><div class="pod" hidden><span class="cel">Prowadzenie</span><b></b></div></div>
    <div class="predkosc">${LOGO}<div class="pole"><span class="ile"></span></div><div class="pod" hidden></div></div>
    <ol class="czolowka"></ol><ol class="noty"></ol><div class="tvbar">${LOGO}<div class="gora"><div class="belka"></div><div class="panel"></div><div class="dol"></div></div></div>`;

  root.addEventListener('pointerdown', (e) => { const what = e.target.closest?.('[data-co]')?.dataset.co, text = what && who?.r?.notes?.length && why(what, who.r); if (text) { e.preventDefault(); e.stopPropagation(); explain(text); } });
  const pair = (name, value) => `<span>${name} ${value}</span>`;
  /** Drugi wiersz pasa: po lewej pod nazwiskiem, po prawej drobniej. */
  const second = (left, right = '') => fill($('.dol', root), `${left}${right ? `<em>${right}</em>` : ''}`);
  const panel = (html) => fill($('.panel', root), html);
  /** Zmienia tylko te kawalki, ktore maja inna tresc: nowe wchodza w ruchu (tv.css), a stare stoja. */
  function fill(box, html) {
    mould.innerHTML = html; const next = [...mould.content.childNodes], now = [...box.childNodes];
    next.forEach((n, i) => { if (!now[i]) box.append(n); else if (now[i].dataset?.was !== n.outerHTML) now[i].replaceWith(n); else return; if (n.dataset) n.dataset.was = n.outerHTML; });
    now.slice(next.length).forEach((n) => n.remove());
  }
  /** Imie osobno, bo na waskim ekranie zostaje samo nazwisko. */
  const surname = (name) => { const at = name.indexOf(' ') + 1; return at ? `<span class="imie">${esc(name.slice(0, at))}</span>${esc(name.slice(at))}` : esc(name); };
  /** Skok na pasie: odleglosc i miejsce, jakie daje w swojej serii. */
  const leap = ({ distance, void: why, place }) => (why ? `<span>${VOID[why]}</span>` : `<span>${num(distance)} m<small>${place}.</small></span>`);
  /** Trzech najlepszych po tym skoku, ten, kto wlasnie skoczyl, i gracz, jesli sa dalej. */
  const table = (rows) => { $('.czolowka', root).innerHTML = rows.map((e) => `<li class="${e.now ? 'teraz' : e.me ? 'gracz' : ''}"><b class="ktory">${e.place}</b><span class="nazwisko">${surname(e.name)}</span>${nation(e.country)}<b class="ile">${num(e.total)}</b></li>`).join(''); };
  /** Odslania kolejne kroki po skoku: 1 odleglosc, 2 noty, 3 miejsce. */
  function show(n) {
    const { r, info } = who; step = n;
    set('schowana', false);
    const speed = who.speed ? pair('Próg', `${num(who.speed)} km/h`) : '', fell = r.fall || who.fallen;
    // rekompensaty i predkosc na progu mieszcza sie tylko na szerokim ekranie; punkty za skok i miejsce sa zawsze
    if (n > 2) second(info.leaps ? info.leaps.map(leap).join('') : r.void ? `<span>${VOID[r.void]}</span><span>0 pkt</span>` : `<span>${num(r.distance)} m</span><span>${num(r.total)} pkt</span>`, `${r.void ? '' : `${fell ? '<span>Upadek</span>' : ''}<span data-co="wiatr">Wiatr ${signed(r.windPts)}</span><span data-co="belka">Belka ${signed(r.gatePts)}</span>${r.trickPts ? pair('Figury', signed(r.trickPts)) : ''}`}`);
    else second(`<span>${num(r.distance)} m</span>`, fell ? '<span>Upadek</span>' : speed);
    if (n > 2 && info.top) table(info.top);
    const notes = $('.noty', root), was = notes.childElementCount; if (n < 2 || !was || !steps) notes.innerHTML = n > 1 && !r.void ? r.notes.map((v, i) => `<li data-co="noty" class="${r.dropped.includes(i) ? 'skreslona' : ''}">${flaga(judges[i])}<span>${JUDGES[i]}</span><b>${num(v)}</b></li>`).join('') : '';
    if (n > 2 && info.place) panel(`<strong class="miejsce">${info.place}</strong><b>${num(info.total)}</b>`);
    else if (n > 2 && info.record) panel('<b>Nowy rekord</b>');
    else if (!info.round && info.best) panel(`<span>Rekord</span><b>${num(info.best)}<span class="szeroko"> m</span></b>`);
    else panel(`<span>Belka</span><b>${info.gate}</b>`);
  }
  /** Swiatlo startowe na koncu pasa: trzy lampy i sekundy zielonego. W treningu nic nie odlicza, wiec stoi tam belka. */
  function lights({ on, left }) {
    const box = $('.swiatla', root); if (!box) return;
    if (box.dataset.on !== on) { box.dataset.on = on; box.ariaLabel = `Światło ${LIGHTS[on]}`; }
    const text = left ?? (who.info.round ? (on === 'green' ? 'Start' : on === 'red' ? 'Stop' : 'Czekaj') : null), out = $('.czas', root);
    if (out && text !== null && out.textContent !== `${text}`) { out.textContent = text; out.classList.toggle('szeroko', left === null); }
  }
  return {
    /** info: { hill, round (brak w treningu), gate, goal, first, before: pierwszy skok, season: { place, points } w pucharze, best, force: sila wlasnego wiatru, wild, short: rywal pokazany dopiero przed ladowaniem } */
    jumper(entry, info) {
      who = { entry, info, r: null, fallen: false, speed: 0 }; judges = judgesOf(info.hill); step = 0; steps = false; speedLeft = 0; read = 0; arrow.reset(); long = !!(info.hill.giant || info.wild || info.arcade);
      root.hidden = false; root.className = 'zegar wjazd'; $('.noty', root).innerHTML = $('.czolowka', root).innerHTML = $('.dol', root).innerHTML = $('.panel', root).innerHTML = ''; { const label = $('.wiatr .spon', root); label.textContent = info.force ? 'Własny wiatr' : 'Wiatr'; label.className = `spon ${windClass(info.force)}`; }
      $('.belka', root).innerHTML = `<b class="numer${entry.yellow ? ' lider' : ''}">${entry.bib ?? ''}</b><span class="nazwisko">${entry.player || !entry.name ? esc(entry.name) : surname(entry.name)}</span>${nation(entry.country)}`;
      const { goal, first, best, round, gate, before, season } = info;
      // ile trzeba do prowadzenia, wisi pod wiatrem przez caly skok: tam patrzy sie w locie, gdy pas z nazwiskiem juz zjechal
      { const need = $('.wiatr .pod', root); need.hidden = goal == null; if (goal != null) put($('b', need), `${num(goal)} m`); }
      second(before ? leap(before) : season?.points ? `<span>Puchar<small>${season.place}.</small></span><span>${season.points} pkt</span>` : round ? `<span>${first || info.together ? `${round}. seria` : 'Otwiera serię'}</span>` : best ? pair('Rekord', `${num(best)} m`) : '<span>Jeszcze bez rekordu</span>',
        `${first && !info.short ? `<span class="szeroko">Prowadzi ${esc(first.name)} ${num(first.total)}</span>` : ''}${round ? pair('Belka', gate) : `<span class="szeroko">${pair('Belka', gate)}</span>`}`);
      if (info.short) panel(first ? `<span class="nazwisko">${esc(first.name)}</span><b>${num(first.total)}</b>` : `<b>${round}. seria</b>`);
      else panel(`<span class="swiatla" role="img"><i></i><i></i><i></i></span>${round ? '<b class="czas"></b>' : ''}`);
    },
    event(e) {
      if (!who || root.hidden) return;
      if (e.type === 'release' && !e.quiet) set('schowana', true);
      if (e.type === 'takeoff') { speedLeft = SPEED_TIME; who.speed = e.speed * 3.6; $('.predkosc .ile', root).textContent = `${num(who.speed)} km/h`; }
      if (e.type === 'fall') { who.fallen = true; if (step === 1) show(1); }
      if (e.type === 'touchdown') { speedLeft = 0; who.r = { distance: e.distance, notes: [], dropped: [] }; show(1); }
    },
    /** info: { place, total, round, record, top: czolowka, mine: skok gracza, wiec obok stoi karta }. slow: noty i miejsce wchodza po kolei. */
    result(r, info, slow = false) {
      if (!who) return;
      root.hidden = false; who.r = r; who.info = { ...who.info, ...info }; set('moja', !!info.mine); steps = slow; since = 0; speedLeft = 0;
      show(slow ? 1 : 3);
    },
    /** Pokazuje od razu wszystko, co zostalo. -> czy bylo co pokazywac */
    skip() { if (!steps || step >= 3) return false; steps = false; show(3); return true; },
    update(dt, f, { heading, mode, cut, light }) {
      if (root.hidden) return;
      if (light && f.phase === 'gate') lights(light);
      if (steps && step < 3 && (since += dt) >= STEPS[step]) show(step + 1);
      const flying = f.phase === 'flight' && mode !== 'result' && !!who?.speed, live = flying && long && speedLeft <= 0 && f.air > 1, under = $('.predkosc .pod', root);
      speedLeft -= dt;
      set('wlocie', flying && (speedLeft > 0 || live)); under.hidden = !live;
      if (live) { put($('.predkosc .ile', root), `${num(f.distance, 0)} m`); put(under, `${num(Math.max(0, f.height), 0)} m nad zeskokiem`); }
      set('bezwiatru', mode === 'result' || !!who?.r);
      if (mode === 'result') return;
      const wind = arrow.update(f, heading, dt, cut), box = $('.wiatr', root), up = f.windUp ?? 0;
      const path = $('.strzalka path', box); const turn = `matrix(${wind.matrix.map((v) => v.toFixed(2)).join(' ')} 0 0)`; if (turn !== turned) path.setAttribute('transform', turned = turn); lay(path, 'opacity', String(Math.round(wind.alpha * 100) / 100));
      if ((read -= dt) > 0) return;
      read = READ;
      box.dataset.way = wind.label === 'cisza' ? '' : f.wind > 0 ? 'pod' : 'plecy';
      box.ariaLabel = `Wiatr ${wind.label}, ${signed(f.wind)} m/s`;
      put($('.ile', box), `${signed(f.wind)} m/s`);
      const pion = $('.pion', box), slip = sideways(f), aside = Math.abs(slip) > Math.abs(up); pion.hidden = !slip && Math.abs(up) < UPDRAFT[pion.hidden ? 0 : 1];
      if (!pion.hidden) put(pion, aside ? `${num(Math.abs(f.windSide), 0)} m/s ${slip > 0 ? 'w prawo' : 'w lewo'}` : `${num(Math.abs(up), 0)} m/s ${up > 0 ? 'w górę' : 'w dół'}`);
    },
    hide() { root.hidden = true; },
  };
}
