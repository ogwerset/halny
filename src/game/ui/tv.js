// Zegary: grafika transmisji z sezonu 2001/02 nad scena. Czyta migawke skoku i wynik, niczego sie w niej nie klika.
import { CLUBS } from '../clubs.js';
import { $, esc, num, signed } from './dom.js';
import { createWindArrow } from './wind-arrow.js';

const SPEED_TIME = 2.5; // s, tyle po progu stoi predkosc
const STEPS = [0, 0.5, 1.5]; // s od konca skoku: odleglosc, noty, miejsce
const JUDGES = 'ABCDE';
const READ = 0.25; // s miedzy odczytami liczby, zeby cyfry nie migotaly
const UPDRAFT = 0.5; // m/s wiatru w pionie, od ktorego go pokazujemy

/** Znak Halnego: dwie kreski stoku, szpiczaste na koncach. */
export const MARK = '<svg class="znak" viewBox="0 0 36 24" aria-hidden="true"><path d="M1 3C15 3 17 17 35 22C15 21 12 8 1 3Z"/><path d="M9 2C20 3 21 14 35 18C20 16 18 6 9 2Z"/></svg>';
/** Skrot i barwy klubu obok siebie. */
export const club = (name) => { const c = CLUBS[name]; return `<span class="klub"><b>${name.slice(0, 3).toUpperCase()}</b><i style="--g:${c.suit};--d:${c.trim}"></i></span>`; };

/** Profil skoczni od belki do konca zeskoku w polu 100 x 62, y w dol. tower: ile punktow to najazd. */
export function hillPoints(hill) {
  const from = hill.inrunAt(hill.baseInrun), to = hill.n * 1.35, points = [], low = hill.surface(to);
  for (let i = 0; i <= 12; i++) { const p = hill.inrunAt(hill.baseInrun * (1 - i / 12)); points.push([p.x, p.y]); }
  const edge = points.length;
  for (let i = 0; i <= 24; i++) { const x = (to * i) / 24; points.push([x, hill.surface(x)]); }
  const k = 100 / (to - from.x), rise = 62 / (from.y - low), all = points.map(([x, y]) => [(x - from.x) * k, (from.y - y) * rise]);
  return Object.assign(all, { tower: edge });
}
export function hillProfile(hill) {
  const all = hillPoints(hill), text = (list) => list.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
  return { line: `M${text(all)}`, mass: `M${text(all)}V62H0Z` };
}

export function createTv(root) {
  let who = null, step = 0, steps = false, since = 0, speedLeft = 0, long = false, shownHill = null, read = 0;
  const arrow = createWindArrow();
  const set = (name, on) => root.classList.toggle(name, on);

  function frame(hill) {
    if (shownHill === hill) return;
    shownHill = hill;
    const p = hillProfile(hill);
    root.innerHTML = `<div class="wiatr" role="img"><div class="pole"><svg class="profil" viewBox="0 0 100 62" preserveAspectRatio="none"><defs><linearGradient id="srebro" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#fdfdff"/><stop offset=".5" stop-color="#ccd2dd"/><stop offset="1" stop-color="#8e99ad"/></linearGradient></defs><path fill="url(#srebro)" d="${p.mass}"/><path class="kontur" d="${p.line}"/></svg><svg class="strzalka" viewBox="-12 -12 24 24"><path d="M-8 -3.6H0V-8.6L10 0L0 8.6V3.6H-8Z"/></svg><b class="ile"></b></div><b class="pion" hidden></b><b class="klocek"></b></div>
      <div class="predkosc"><b class="klocek">Halny</b><b class="ile"></b><b class="nad" hidden></b></div>
      <ol class="noty"></ol><div class="tvbar"><div class="belka"></div><div class="panel"></div></div>`;
  }
  /** Rozjezdza belke na dole. right: prawa polowa dolnego pasa */
  function bar(left, right) {
    $('.belka', root).innerHTML = `<div class="gora">${MARK}<b class="numer">${who.entry.bib ?? ''}</b><span class="nazwisko">${esc(who.entry.name)}</span>${club(who.entry.club)}</div><div class="dol"><span>${left}</span><span>${right}</span></div>`;
  }
  const panel = (top, bottom, red = '') => { $('.panel', root).innerHTML = top ? `<div class="gora">${top}</div><div class="dol ${red}">${bottom}</div>` : ''; };
  const pair = (name, value) => `${name} <b>${value}</b>`;
  /** Odslania kolejne kroki po skoku: 1 odleglosc, 2 noty, 3 miejsce. */
  function show(n) {
    const { r, info } = who; step = n;
    set('schowana', false);
    bar(`<b class="duza">${num(r.distance)} m</b>`, r.fall || who.fallen ? 'Upadek' : info.record ? 'Nowy rekord' : info.round === 2 && n > 2 ? pair('Nota za skok', num(r.total)) : '');
    $('.noty', root).innerHTML = n > 1 ? r.notes.map((v, i) => `<li class="${r.dropped.includes(i) ? 'skreslona' : ''}"><span>${JUDGES[i]}</span><b>${num(v)}</b></li>`).join('') : '';
    if (n > 2) panel(`<strong>${info.place || 'Nota'}</strong><b class="suma">${num(info.total)}</b>`, `<span>${pair('Wiatr', signed(r.windPts))}</span><span>${pair('Belka', signed(r.gatePts))}</span>${r.trickPts ? `<span>${pair('Figury', signed(r.trickPts))}</span>` : ''}`); else panel('');
  }
  return {
    /** info: { hill, round (brak w treningu), gate, goal, first, best, own, wild, short: rywal pokazany dopiero przed ladowaniem } */
    jumper(entry, info) {
      frame(info.hill);
      who = { entry, info, r: null, fallen: false }; step = 0; steps = false; speedLeft = 0; read = 0; arrow.reset(); long = !!(info.hill.giant || info.wild || info.arcade);
      root.hidden = false; root.className = 'zegar'; $('.noty', root).innerHTML = ''; $('.wiatr .klocek', root).textContent = info.own ? 'Własny wiatr' : 'Halny';
      const { goal, first, best, round, gate } = info;
      bar(goal != null ? pair('Do prowadzenia', `${num(goal)} m`) : round ? 'Otwiera serię' : best ? pair('Rekord', `${num(best)} m`) : 'Jeszcze bez rekordu', `${round ? `${round}. seria` : 'Trening'}, belka <b>${gate}</b>`);
      if (first) panel(`<span class="nazwisko">Prowadzi</span><b class="suma">${num(first.total)}</b>`, `<span>${esc(first.name)}</span>${club(first.club)}`, 'prowadzi'); else panel('');
    },
    event(e) {
      if (!who || root.hidden) return;
      if (e.type === 'release' && !e.quiet) set('schowana', true);
      if (e.type === 'takeoff') { speedLeft = SPEED_TIME; $('.predkosc .ile', root).textContent = `${num(e.speed * 3.6)} km/h`; }
      if (e.type === 'fall') { who.fallen = true; if (step === 1) show(1); }
      if (e.type === 'touchdown') { speedLeft = 0; who.r = { distance: e.distance, notes: [], dropped: [] }; show(1); }
    },
    /** info: { place, total, round, record }. slow: noty i miejsce wchodza po kolei. */
    result(r, info, slow = false) {
      if (!who) return;
      root.hidden = false; who.r = r; who.info = { ...who.info, ...info }; steps = slow; since = 0; speedLeft = 0;
      show(slow ? 1 : 3);
    },
    /** Pokazuje od razu wszystko, co zostalo. -> czy bylo co pokazywac */
    skip() { if (!steps || step >= 3) return false; steps = false; show(3); return true; },
    update(dt, f, { heading, mode, cut }) {
      if (root.hidden) return;
      if (steps && step < 3 && (since += dt) >= STEPS[step]) show(step + 1);
      const flying = f.phase === 'flight' && mode !== 'result', live = flying && long && speedLeft <= 0 && f.air > 1;
      speedLeft -= dt;
      set('wlocie', flying && (speedLeft > 0 || live));
      if (live) {
        $('.predkosc .ile', root).textContent = `${num(f.distance, 0)} m`; $('.predkosc .nad', root).textContent = `${num(Math.max(0, f.height), 0)} m nad zeskokiem`;
      }
      $('.predkosc .nad', root).hidden = !live;
      set('bezwiatru', mode === 'result');
      if (mode === 'result') return;
      const wind = arrow.update(f, heading, dt, cut), box = $('.wiatr', root), up = f.windUp ?? 0;
      box.classList.toggle('odwrocony', wind.side < 0);
      const path = $('.strzalka path', box); path.setAttribute('transform', `matrix(${wind.matrix.map((v) => v.toFixed(3)).join(' ')} 0 0)`); path.style.opacity = wind.alpha.toFixed(2);
      if ((read -= dt) > 0) return;
      read = READ;
      box.dataset.way = wind.label === 'cisza' ? '' : f.wind > 0 ? 'pod' : 'plecy';
      box.ariaLabel = `Wiatr ${wind.label}, ${signed(f.wind)} m/s`;
      $('.ile', box).textContent = `${signed(f.wind)} m/s`;
      const pion = $('.pion', box); pion.hidden = Math.abs(up) < UPDRAFT;
      if (!pion.hidden) pion.textContent = `${up > 0 ? '↑' : '↓'} ${num(Math.abs(up), 0)} m/s`;
    },
    hide() { root.hidden = true; },
  };
}
