// Ekrany HTML nad scena 3D. Kazdy ekran da sie obsluzyc strzalkami, Enterem i Esc.
import { HILLS } from '../core/hills.js';
import { WIND_PRESETS, createCustomWind, windProfile } from '../core/wind.js';
import { CAMERAS } from './cameras.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const num = (v, d = 1) => v.toFixed(d).replace('.', ',').replace('-', '−');
const signed = (v) => (v > 0 ? '+' : '') + num(v);
const $ = (s, el = document) => el.querySelector(s);
const FALLS = { tumble: 'Przekręcenie do przodu', stall: 'Zerwanie noszenia', unprepared: 'Brak przygotowania do lądowania', impact: 'Za daleko, zbyt mocne uderzenie' };

export function createUi() {
  const screen = $('#screen'), hud = $('#hud'), toastEl = $('#toast');
  let onBack = null, toastT, raf = 0;

  function show(html, handlers = {}, back = null) {
    cancelAnimationFrame(raf);
    screen.innerHTML = html;
    onBack = back;
    screen.querySelectorAll('[data-do]').forEach((b) => b.addEventListener('click', () => handlers[b.dataset.do]?.(b.dataset.v, b)));
    ($('[autofocus]', screen) ?? $('button', screen))?.focus({ preventScroll: true });
    $('[aria-current=true][autofocus]', screen)?.scrollIntoView({ block: 'nearest' });
  }
  addEventListener('keydown', (e) => {
    if (!screen.firstChild) return;
    if (e.code === 'Escape' && onBack) { e.preventDefault(); onBack(); return; }
    const el = document.activeElement, range = el?.type === 'range', text = el?.type === 'text';
    const d = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 1, ArrowLeft: -1 }[e.code];
    if (!d || text || (range && ['ArrowLeft', 'ArrowRight'].includes(e.code))) return;
    const all = [...screen.querySelectorAll('button,input')].filter((x) => x.offsetParent);
    e.preventDefault();
    const next = all[(all.indexOf(el) + d + all.length) % all.length];
    next?.focus(); next?.scrollIntoView({ block: 'nearest' });
  });

  const slider = (id, name, min, max, stepBy, value) =>
    `<label class="f"><span>${name}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${stepBy}" value="${value}"><output for="${id}"></output></label>`;

  return {
    clear() { cancelAnimationFrame(raf); screen.innerHTML = ''; onBack = null; document.activeElement?.blur(); },
    toast(t) { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 1500); },

    menu(save, hill, on, focusHill) {
      const item = (h) => `<button data-do="hill" data-v="${h.id}" aria-current="${h.id === hill.id}" ${focusHill && h.id === hill.id ? 'autofocus' : ''}><span>${h.name}</span><small class="num">K${h.K} / HS${h.HS}</small></button>`;
      const best = save.best[hill.id];
      show(`<nav class="menu"><header><h1>Halny</h1><p>Skoki narciarskie. Reszta to wiatr.</p></header>
        <div class="row"><button class="primary grow" data-do="train" ${focusHill ? '' : 'autofocus'}>Trening</button><button class="grow" data-do="comp">Konkurs</button><button class="grow" data-do="cup">${save.cup ? `Puchar ${save.cup.round + 1}/5` : 'Puchar'}</button></div>
        <div class="hills"><h3>Skocznie</h3>${HILLS.filter((h) => !h.giant).map(item).join('')}<h3>Giganty</h3>${HILLS.filter((h) => h.giant).map(item).join('')}</div>
        <div class="row"><button class="grow" data-do="wind">Edytor wiatru${save.wind.on ? ': włączony' : ''}</button><button class="grow" data-do="settings">Ustawienia</button></div>
        <p class="keys"><kbd>Spacja</kbd> start, wybicie, telemark<br><kbd>↑</kbd> <kbd>↓</kbd> balans &nbsp; <kbd>X</kbd> dwie nogi<br><kbd>C</kbd> kamera &nbsp; <kbd>←</kbd> <kbd>→</kbd> belka &nbsp; <kbd>R</kbd> od nowa<br>Mysz: klik, ruch góra i dół, prawy klik</p></nav>
        <section class="about"><h2>${hill.name}</h2><p>${hill.place}. ${best ? `Twój rekord: <b class="num">${num(best)} m</b>` : 'Jeszcze bez rekordu.'}</p></section>`, on);
    },

    settings(save, change, back) {
      show(`<section class="sheet"><h2>Ustawienia</h2>
        <label class="f"><span>Imię na tablicy</span><input type="text" id="name" maxlength="22" value="${esc(save.name)}"><span></span></label>
        <label class="f"><span>Kombinezon</span><input type="color" id="suit" value="${save.suit}"><span></span></label>
        <label class="f"><span>Kask i dodatki</span><input type="color" id="trim" value="${save.trim}"><span></span></label>
        ${slider('assist', 'Asysta balansu', 0, 1, 0.05, save.assist)}
        <p class="dim">Przy 0% powietrze samo wytrąca narty z równowagi i wszystko jest w Twoich rękach.</p>
        <div class="row"><button data-do="hints" aria-pressed="${save.hints}">Wskaźniki wybicia i balansu</button><button class="primary" data-do="back">Gotowe</button></div></section>`,
      { back, hints: (_, b) => { save.hints = !save.hints; b.setAttribute('aria-pressed', save.hints); change(); } }, back);
      const out = () => { $('output', screen).textContent = `${Math.round(save.assist * 100)}%`; };
      out();
      for (const id of ['name', 'suit', 'trim', 'assist']) $(`#${id}`).addEventListener('input', (e) => { save[id] = id === 'assist' ? +e.target.value : e.target.value || 'Ty'; out(); change(); });
    },

    wind(save, hill, change, back) {
      const w = save.wind, marks = ['Próg', '¼ zeskoku', 'Połowa', '¾ zeskoku', 'Przy HS'];
      show(`<section class="sheet"><div><h2>Edytor wiatru</h2><p class="dim">Plus wieje pod narty i niesie, minus wieje w plecy. Działa w treningu i w konkursie, puchar ma własną pogodę.</p></div>
        <canvas id="windview" aria-label="Podgląd wiatru wzdłuż zeskoku"></canvas>
        <div class="row">${Object.keys(WIND_PRESETS).map((k) => `<button data-do="preset" data-v="${k}">${k}</button>`).join('')}</div>
        <div>${slider('base', 'Siła i kierunek', -4, 4, 0.1, w.base)}${slider('gust', 'Podmuchy', 0, 3, 0.1, w.gust)}${slider('tempo', 'Zmienność', 0.2, 3, 0.1, w.tempo)}</div>
        <div><h3>Rozkład wzdłuż zeskoku</h3>${marks.map((m, i) => slider(`p${i}`, m, -3, 3, 0.1, w.profile[i])).join('')}</div>
        <div class="row"><button data-do="toggle" aria-pressed="${w.on}">Używaj mojego wiatru</button><button class="primary" data-do="back">Gotowe</button></div></section>`,
      {
        back,
        toggle: (_, b) => { w.on = !w.on; b.setAttribute('aria-pressed', w.on); change(); },
        preset: (name) => { Object.assign(w, structuredClone(WIND_PRESETS[name]), { on: true }); $('[data-do=toggle]').setAttribute('aria-pressed', true); sync(); change(); },
      }, back);
      const ids = ['base', 'gust', 'tempo', 'p0', 'p1', 'p2', 'p3', 'p4'];
      const get = (id) => (id[0] === 'p' ? w.profile[+id[1]] : w[id]);
      const label = () => ids.forEach((id) => { $(`output[for=${id}]`).textContent = id === 'tempo' ? `${num(get(id))}×` : id === 'gust' ? `${num(get(id))} m/s` : `${signed(get(id))} m/s`; });
      const sync = () => { ids.forEach((id) => { $(`#${id}`).value = get(id); }); label(); };
      ids.forEach((id) => $(`#${id}`).addEventListener('input', (e) => {
        if (id[0] === 'p') w.profile[+id[1]] = +e.target.value; else w[id] = +e.target.value;
        if (!w.on) { w.on = true; $('[data-do=toggle]').setAttribute('aria-pressed', true); }
        label(); change();
      }));
      label();
      const cv = $('#windview'), k = cv.getContext('2d'), end = hill.xAt(hill.HS);
      const draw = () => {
        const r = devicePixelRatio, W = cv.clientWidth, H = cv.clientHeight;
        if (cv.width !== W * r) { cv.width = W * r; cv.height = H * r; }
        k.setTransform(r, 0, 0, r, 0, 0); k.clearRect(0, 0, W, H);
        const wind = createCustomWind(hill, w, 7), t = performance.now() / 1000, X = (x) => 24 + (x / end) * (W - 48), Y = (x) => 52 + (hill.surface(x) / hill.surface(end)) * (H - 74);
        k.beginPath(); k.moveTo(0, H); for (let i = 0; i <= 80; i++) k.lineTo(X((i / 80) * end), Y((i / 80) * end)); k.lineTo(W, H); k.fillStyle = '#dfe9ee'; k.fill();
        for (let i = 0; i <= 16; i++) {
          const x = (i / 16) * end, v = wind.at(t, x), len = v * 9, a = hill.slope(Math.max(x, 1)), cx = X(x), cy = Y(x) - 26;
          k.strokeStyle = k.fillStyle = v >= 0 ? '#53d8a1' : '#ff6f7d'; k.lineWidth = 2.5; k.beginPath();
          const ex = cx - Math.cos(a) * len, ey = cy - Math.sin(a) * len; k.moveTo(cx, cy); k.lineTo(ex, ey); k.stroke();
          k.beginPath(); k.arc(ex, ey, 3.2, 0, 7); k.fill();
        }
        raf = requestAnimationFrame(draw);
      };
      draw();
    },

    pause(on, canRestart) {
      show(`<section class="sheet" style="width:min(360px,calc(100% - 24px))"><h2>Pauza</h2><button class="primary" data-do="resume" autofocus>Wróć do skoku</button>${canRestart ? '<button data-do="restart">Skacz od nowa</button><button data-do="wind">Edytor wiatru</button>' : ''}<button data-do="menu">Zakończ i wróć do menu</button></section>`, on, on.resume);
    },

    result(r, info, on) {
      const early = r.tau === null ? 'brak wybicia' : r.takeoff > 0.93 ? 'idealne' : r.tau > 0.16 ? `${Math.round((r.tau - 0.16) * 1000)} ms za wcześnie` : `${Math.round((0.16 - r.tau) * 1000)} ms za późno`;
      const landing = r.fall ? FALLS[r.fall] : r.landing === 'telemark' ? 'Telemark' : 'Na dwie nogi';
      show(`<section class="card"><div><p>${info.title}</p><div class="big num">${num(r.distance)} m</div><p style="margin-top:8px;font-weight:600;color:${r.fall ? 'var(--bad)' : 'var(--good)'}">${landing}${info.record ? '. Nowy rekord!' : ''}</p></div>
        <div class="notes">${r.notes.map((n, i) => `<span class="${r.dropped.includes(i) ? 'out' : ''}">${num(n)}</span>`).join('')}</div>
        <dl><dt>Wybicie</dt><dd>${early}</dd><dt>Prędkość na progu</dt><dd>${num(r.speed)} km/h</dd><dt>Odległość</dt><dd>${num(r.distancePts)}</dd><dt>Wiatr (${signed(r.wind)} m/s)</dt><dd>${signed(r.windPts)}</dd>${r.gatePts ? `<dt>Belka</dt><dd>${signed(r.gatePts)}</dd>` : ''}<dt class="sum">Nota</dt><dd class="sum">${num(r.total)}</dd></dl>
        <div class="row"><button class="primary grow" data-do="next" autofocus>${info.next}</button><button data-do="replay">Powtórka</button><button data-do="menu">Menu</button></div></section>`, on, on.menu);
    },

    standings(title, sub, rows, next, on, cut) {
      show(`<section class="sheet"><div><h2>${title}</h2><p class="dim">${sub}</p></div><div class="scroll"><table><thead><tr><th class="r">#</th><th>Zawodnik</th><th>Klub</th><th class="r">Skoki</th><th class="r">Punkty</th></tr></thead><tbody>${rows.map((e, i) => `<tr class="${e.player ? 'me' : ''} ${cut === i + 1 ? 'cut' : ''}"><td class="r">${i + 1}</td><td>${esc(e.name)}</td><td>${e.club}</td><td class="r">${e.detail}</td><td class="r"><b>${e.points}</b></td></tr>`).join('')}</tbody></table></div>
        <div class="row"><button class="primary" data-do="next" autofocus>${next}</button><button data-do="menu">Menu</button></div></section>`, on, on.menu);
      $('tr.me', screen)?.scrollIntoView({ block: 'center' });
    },

    replayBar(slow, on) {
      show(`<div class="card" style="width:auto"><p><b>Powtórka</b> <span class="dim"><kbd>C</kbd> kamera, <kbd>Spacja</kbd> tempo, <kbd>Esc</kbd> koniec</span></p></div>`, on, null);
      document.activeElement?.blur();
    },

    hudInit(title, sub, showHints, touch) {
      hud.hidden = false; hud.className = touch ? 'istouch' : '';
      hud.innerHTML = `<div class="tl"><b>${esc(title)}</b><span id="h-sub">${sub}</span></div><div class="tr"><div class="wind num"><span id="h-wind"></span><i><svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path id="h-arrow" d="M9 0H-8M-3 -5L-8 0L-3 5"/></svg></i></div><span id="h-cam"></span></div>
        <div class="hint" id="h-hint"></div><div class="timing" id="h-timing" hidden><div class="zone"></div><div class="now"></div></div>
        <div class="gauge" id="h-gauge" hidden><div class="ok"></div><div class="pin"></div><span>tył</span><span>przód</span></div>
        <div class="live num"><strong id="h-main"></strong><span id="h-side"></span></div>
        <div class="touch"><button data-t="main">Telemark</button><button data-t="parallel">Dwie nogi</button></div>`;
      hud.dataset.hints = showHints;
    },
    onTouch(fn) { hud.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); fn(b.dataset.t); })); },
    hudSub(t) { $('#h-sub').textContent = t; },
    hudHide() { hud.hidden = true; },
    hudFrame(s, cam, hint) {
      if (hud.hidden) return;
      const hints = hud.dataset.hints === 'true', w = s.windNow;
      $('#h-wind').textContent = `${signed(w)} m/s`;
      $('#h-arrow').setAttribute('transform', `rotate(${w >= 0 ? 30 : 210}) scale(${Math.min(1.15, 0.45 + Math.abs(w) * 0.25)})`);
      $('#h-arrow').style.stroke = w >= 0 ? 'var(--good)' : 'var(--bad)';
      $('#h-cam').textContent = CAMERAS[cam].name;
      $('#h-hint').textContent = hint;
      const v = Math.hypot(s.vx, s.vy) * 3.6, flying = s.phase !== 'gate' && s.phase !== 'inrun';
      $('#h-main').textContent = flying ? `${num(s.distance)} m` : s.phase === 'inrun' ? `${num(v, 0)} km/h` : '';
      $('#h-side').textContent = s.phase === 'flight' ? `${num(v, 0)} km/h, ${num(Math.max(0, s.height), 0)} m nad zeskokiem` : '';
      const ttl = s.phase === 'inrun' ? s.u / Math.max(s.v, 1) : 9, timing = $('#h-timing');
      timing.hidden = !hints || ttl > 1.2 || s.pushT !== null;
      if (!timing.hidden) { const X = (t) => (1 - t / 1.2) * 100; $('.now', timing).style.left = `${X(ttl)}%`; $('.zone', timing).style.left = `${X(0.22)}%`; $('.zone', timing).style.width = `${X(0.11) - X(0.22)}%`; }
      const g = $('#h-gauge');
      g.hidden = !hints || s.phase !== 'flight';
      // zielona strefa = +-6 stopni od najlepszego kata natarcia
      if (!g.hidden) $('.pin', g).style.top = `${Math.max(1, Math.min(99, 50 - ((s.attack * 57.3 - 31) / 6) * 11))}%`;
    },
  };
}
export { windProfile };
