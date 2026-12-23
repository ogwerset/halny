// Edytor wiatru z podgladem na przekroju zeskoku.
import { WIND_PRESETS, createCustomWind } from '../../core/wind.js';
import { $, num, signed, slider } from './dom.js';

export const showWind = (screen, save, hill, change, back) => {
  let raf = 0;
  const w = save.wind, marks = ['Próg', '¼ zeskoku', 'Połowa', '¾ zeskoku', 'Przy HS'];
  screen.show(`<section class="sheet"><div><h2>Edytor wiatru</h2><p class="dim">Plus wieje pod narty i niesie, minus wieje w plecy. Działa w treningu i w konkursie, puchar ma własną pogodę.</p></div>
    <canvas id="windview" aria-label="Podgląd wiatru wzdłuż zeskoku"></canvas>
    <div class="row">${Object.keys(WIND_PRESETS).map((k) => `<button data-do="preset" data-v="${k}">${k}</button>`).join('')}</div>
    <div>${slider('base', 'Siła i kierunek', -4, 4, 0.1, w.base)}${slider('gust', 'Podmuchy', 0, 3, 0.1, w.gust)}${slider('tempo', 'Zmienność', 0.2, 3, 0.1, w.tempo)}</div>
    <div><h3>Rozkład wzdłuż zeskoku</h3>${marks.map((m, i) => slider(`p${i}`, m, -3, 3, 0.1, w.profile[i])).join('')}</div>
    <div class="row"><button data-do="toggle" aria-pressed="${w.on}">Używaj mojego wiatru</button><button class="primary" data-do="back">Gotowe</button></div></section>`,
  {
    back,
    toggle: (_, b) => { w.on = !w.on; b.setAttribute('aria-pressed', w.on); change(); },
    preset: (name) => { Object.assign(w, structuredClone(WIND_PRESETS[name]), { on: true }); $('[data-do=toggle]').setAttribute('aria-pressed', true); sync(); change(); },
  }, back, () => cancelAnimationFrame(raf));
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
};
