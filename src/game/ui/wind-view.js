// Obraz edytora wiatru: przekroj skoczni, wiatr plynacy w powietrzu, piec masztow do ustawiania, kominy i lot dobrego skoczka.
import { createPilot, settled, trainingGate } from '../../core/pilot.js';
import { createCustomWind, createWind } from '../../core/wind.js';
import { step } from '../../core/physics.js';
import { signed } from './dom.js';

const ZWYKLE = { sky: [[20, 14, 120], [46, 88, 188]], storm: [[30, 14, 96], [84, 74, 170]], snow: ['#fff', '#dfe3ec'], ink: '#120c68', quiet: '#4d5590' }; // niebo z granatu w blekit, snieg jak biala tabliczka: kolory oprawy ze style.css
const SEROWE = { sky: [[62, 20, 4], [150, 74, 12]], storm: [[60, 8, 6], [142, 40, 14]], snow: ['#ffd968', '#f0ac1c'], ink: '#3b1503', quiet: '#6a3608' }; // to samo dla ser.css
const FERMOWE = { sky: [[0, 52, 36], [40, 122, 92]], storm: [[44, 20, 40], [120, 44, 78]], snow: ['#fff', '#e6eeea'], ink: '#00573a', quiet: '#46705f' }; // i dla pig.css
const BUDOWLANE = { sky: [[34, 38, 46], [118, 124, 132]], storm: [[26, 24, 24], [96, 74, 50]], snow: ['#fff', '#ece8de'], ink: '#161718', quiet: '#6a6250' }; // i dla dzo.css
const barwy = () => { const { classList } = document.documentElement; return classList.contains('ser') ? SEROWE : classList.contains('pig') ? FERMOWE : classList.contains('dzo') ? BUDOWLANE : ZWYKLE; };
const FOR = '#8df2ac', AGAINST = '#ff9c8c', STILL = '#e6edff', PICKED = '#f6e81c'; // pod narty i w gore, w plecy i w dol, bez wiatru, zaznaczenie
const PATH_DELAY = 200; // ms od ostatniej zmiany do przeliczenia lotu
const SEED = 7;
const FLAKES = 240, TAIL = 0.34, STEPS = 7; // platki, ile s drogi ciagna za soba i z ilu kawalkow jest ten slad
const STRETCH = 1.45, SQUASH = 1.25; // o ile wolno rozciagnac przekroj w poziomie i w pionie, zeby wypelnil miejsce
const sideways = (v) => Math.sign(v) * Math.max(0, Math.abs(v) - 2); // zwykle podmuchy z boku nie mieszaja w obrazie
const LEFT = 20; // m przed progiem na lewym brzegu, na gigantach wiecej
const PER_MS = 1.15; // o ile em wydluza strzalke kazdy m/s

/** Wiatr, ktory naprawde bedzie w skoku: moj albo zwykla pogoda tej skoczni. */
const blowing = (hill, wind) => (wind.on ? createCustomWind(hill, wind, SEED) : createWind(hill, SEED));

/** Lot dobrego skoczka w tym wietrze. -> { points: [[x, y], ...] co 0,05 s, jump } */
function flyPath(hill, wind, arcade = false) {
  const w = blowing(hill, wind), pilot = createPilot(hill, w, { gate: trainingGate(hill, w), skill: 0.95, arcade }), s = pilot.jump, points = [];
  for (let i = 0; i < 48000 && !settled(s) && s.phase !== 'outrun'; i++) {
    step(s, pilot.lean());
    if (s.phase !== 'inrun' && i % 12 === 0) points.push([s.x, s.y]);
  }
  points.push([s.x, s.y]);
  return { points, jump: s };
}

/**
 * model: { wind, selected (komin) }, masts: pieciu suwakow, ktore widok ustawia nad masztami.
 * on: path(jump), mast(i, v): przeciagniety maszt, pick(i) i move(i, at): zaznaczony i przesuniety komin
 */
export function createWindView(canvas, hill, model, masts, on) {
  const k = canvas.getContext('2d'), end = hill.xAt(hill.HS), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let raf = 0, timer = 0, path = null, flown = 0, drag = null, last = performance.now(), storm = +model.wind.wild.on, box = null, W = 0, H = 0, em = 16, air = blowing(hill, model.wind), hovered = '';
  let perX = 1, perY = 1, X = (x) => x, Y = (y) => y, unX = (px) => px, unY = (py) => py;
  const flakes = Array.from({ length: FLAKES }, () => ({ x: 0, y: 0, age: 1, life: 0, tail: [] })), handles = [];
  const recount = () => { air = blowing(hill, model.wind); clearTimeout(timer); timer = setTimeout(() => { path = flyPath(hill, model.wind, model.arcade); flown = 0; on.path(path.jump); if (still) settle(); }, PATH_DELAY); };
  const spots = () => (model.wind.on && model.wind.wild.on ? model.wind.wild.spots : []);

  /** Wycinek swiata w kadrze. Gdy skoczek leci dalej albo wyzej, kadr rozszerza sie plynnie. */
  function frame(dt) {
    const xs = path?.points.map((p) => p[0]) ?? [], ys = path?.points.map((p) => p[1]) ?? [];
    const x1 = Math.max(end * 1.1, ...xs) + 6, want = { x0: Math.min(-Math.max(LEFT, end * 0.09), ...xs), x1, top: Math.max(2, ...ys) + 1, low: hill.floor(x1) };
    if (!box) box = want; else { const e = 1 - Math.exp(-5 * dt); for (const i in box) box[i] += (want[i] - box[i]) * e; }
    const room = H - em * 2; let sy = (room - em * 3.4) / (box.top - box.low), sx = Math.min(W / (box.x1 - box.x0), sy * STRETCH);
    sy = Math.min(sy, sx * SQUASH);
    perX = sx; perY = sy; X = (x) => (x - box.x0) * sx; unX = (px) => px / sx + box.x0; Y = (y) => room - (y - box.low) * sy; unY = (py) => box.low + (room - py) / sy;
  }
  const flow = (t, x, h) => { const a = hill.slope(Math.max(x, 1)), along = air.at(t, x, h); return [-along * Math.cos(a), along * Math.sin(a) + (air.up?.(t, x, h) ?? 0)]; };

  // --- wiatr: platki sniegu niesione przez prawdziwe pole wiatru ---
  function born(f) {
    f.x = unX(Math.random() * W); const g = hill.floor(f.x), roof = Math.max(g + 4, unY(0));
    f.y = g + em * 0.2 / perY + (roof - g) * Math.random() ** 1.4; f.age = 0; f.life = 1.2 + Math.random() * 2.6; f.tail = [f.x, f.y];
  }
  function drift(f, dt, t) {
    f.age += dt;
    const h = f.y - hill.floor(f.x);
    if (f.age > f.life || h < 0.1 || X(f.x) < -40 || X(f.x) > W + 40 || Y(f.y) < -60) born(f);
    const [vx, vy] = flow(t, f.x, h), v = Math.hypot(vx, vy), show = v < 0.05 ? 0 : (em * 4.2 * v ** 0.6) / v; // px na sekunde: huragan nie sto razy szybciej niz powiew, zeby oba dalo sie zobaczyc
    // wiatr z boku wieje na widza albo od niego (prawa strona skoczka jest blizej), wiec platki rozchodza sie od srodka obrazu albo do niego zbiegaja
    const aside = sideways(air.side?.(t, f.x, h) ?? 0), away = aside && (Math.sign(aside) * em * 2.6 * Math.abs(aside) ** 0.6) / (W / 2);
    f.x += ((vx * show + (X(f.x) - W * 0.5) * away) * dt) / perX; f.y += ((vy * show - em * 0.2 + (H * 0.4 - Y(f.y)) * away) * dt) / perY;
    f.v = Math.max(v, Math.abs(aside)); f.sign = Math.abs(aside) > v ? null : Math.abs(vy) > Math.abs(vx) ? Math.sign(vy) : -Math.sign(vx);
    f.since = (f.since ?? 0) + dt;
    if (f.since >= TAIL / STEPS) { f.since = 0; f.tail.push(f.x, f.y); if (f.tail.length > STEPS * 2) f.tail.splice(0, 2); }
  }
  const settle = () => { for (const f of flakes) { born(f); f.life = 99; for (let i = 0; i < 24; i++) drift(f, 1 / 60, 1); } };
  function drawAir() {
    const lines = new Map(), dots = new Path2D();
    for (const f of flakes) {
      if (f.tail.length < 2) continue;
      if (f.v < 0.15) { const x = X(f.x), y = Y(f.y); dots.moveTo(x + 1.6, y); dots.arc(x, y, 1.6, 0, 7); continue; }
      const color = f.sign === null ? STILL : f.sign >= 0 ? FOR : AGAINST, fade = Math.min(1, f.age * 4, (f.life - f.age) * 3), n = f.tail.length / 2;
      for (let i = 0; i < n; i++) {
        const [bx, by] = i + 1 < n ? [f.tail[i * 2 + 2], f.tail[i * 2 + 3]] : [f.x, f.y], alpha = Math.ceil(((i + 1) / n) * fade * 4) / 4;
        if (alpha <= 0) continue;
        const id = `${color}${alpha}`; if (!lines.has(id)) lines.set(id, [color, alpha, new Path2D()]);
        const p = lines.get(id)[2]; p.moveTo(X(f.tail[i * 2]), Y(f.tail[i * 2 + 1])); p.lineTo(X(bx), Y(by));
      }
    }
    k.lineCap = 'round'; k.lineWidth = Math.max(1.5, em * 0.11);
    for (const [color, alpha, p] of lines.values()) { k.globalAlpha = alpha * 0.8; k.strokeStyle = color; k.stroke(p); }
    k.globalAlpha = 0.7; k.fillStyle = STILL; k.fill(dots); k.globalAlpha = 1;
  }

  // --- rysunek ---
  /** Ta sama strzalka co w oprawie TV. dx, dy: kierunek na ekranie, len: dlugosc w px */
  function arrow(x, y, dx, dy, len, fat, color) {
    k.save(); k.transform(dx, dy, -dy, dx, x, y); k.fillStyle = color;
    const head = Math.min(len * 0.6, fat * 1.5), neck = len - head;
    k.beginPath(); k.moveTo(0, -fat * 0.36); k.lineTo(neck, -fat * 0.36); k.lineTo(neck, -fat); k.lineTo(len, 0); k.lineTo(neck, fat); k.lineTo(neck, fat * 0.36); k.lineTo(0, fat * 0.36); k.closePath(); k.lineJoin = 'round'; k.strokeStyle = 'rgba(12,8,76,.85)'; k.lineWidth = Math.max(2, em * 0.16); k.stroke(); k.fill(); k.restore(); // granatowy brzeg odcina strzalke od jasnego nieba
  }
  function label(text, x, y, size, color, weight = 700, align = 'center') { k.font = `${weight} semi-condensed ${em * size}px 'Halny Pismo','Arial Narrow',sans-serif`; k.textAlign = align; k.textBaseline = 'alphabetic'; k.fillStyle = color; k.fillText(text, x, y); }

  function drawSpots() {
    spots().forEach((s, i) => {
      const x = s.at * end, a = X(x - s.width * 1.5), b = X(x + s.width * 1.5), ground = Y(hill.surface(x)), roof = Math.max(-10, Y(hill.surface(x) + s.reach)), up = s.power >= 0, g = k.createLinearGradient(a, 0, b, 0), c = up ? '110,240,160' : '255,110,96', force = 0.16 + 0.34 * Math.abs(s.power) / 30;
      for (let n = 0; n <= 10; n++) { const u = n / 10; g.addColorStop(u, `rgba(${c},${(force * Math.exp(-(((u - 0.5) * 3) ** 2)) * (1 - (2 * u - 1) ** 4)).toFixed(3)})`); }
      k.fillStyle = g; k.fillRect(a, roof, b - a, H - roof);
      const len = em * (1.6 + Math.abs(s.power) * 0.09), mid = Math.max(em * 2, Math.min(ground - len * 0.9, (roof + ground) / 2)), way = up ? -1 : 1;
      arrow(X(x), mid - way * len / 2, 0, way, len, em * 0.95, up ? FOR : AGAINST);
      if (i === model.selected) { k.strokeStyle = '#fff'; k.lineWidth = 1.5; k.setLineDash([5, 5]); k.beginPath(); k.moveTo(X(x), Math.max(0, roof)); k.lineTo(X(x), mid - len * 0.75); k.moveTo(X(x), mid + len * 0.75); k.lineTo(X(x), ground); k.stroke(); k.setLineDash([]); }
      label(`${i + 1}`, X(x) + em * 1.5, mid + em * 0.35, 1.1, '#fff');
    });
  }
  function drawHill() {
    k.beginPath(); k.moveTo(0, H);
    for (let px = 0; px <= W; px += 4) k.lineTo(px, Y(hill.floor(unX(px))));
    k.lineTo(W, Y(hill.floor(unX(W)))); k.lineTo(W, H); k.closePath(); { const g = k.createLinearGradient(0, 0, 0, H); g.addColorStop(0, barwy().snow[0]); g.addColorStop(1, barwy().snow[1]); k.fillStyle = g; } k.fill();
  }
  function drawPath(dt) {
    if (!path) return;
    const { points, jump } = path; k.strokeStyle = '#fff'; k.lineWidth = Math.max(1.6, em * 0.12); k.globalAlpha = 0.8; k.beginPath();
    points.forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); k.stroke(); k.globalAlpha = 1;
    // maly skoczek leci w kolko tak dlugo, jak trwa ten lot
    const lasts = points.length * 0.05; flown = still ? lasts * 0.45 : (flown + dt) % (lasts + 1.2);
    const at = Math.min(points.length - 1.001, flown / 0.05), i = Math.floor(at), u = at - i, [ax, ay] = points[i], [bx, by] = points[i + 1], x = X(ax + (bx - ax) * u), y = Y(ay + (by - ay) * u);
    const a = Math.atan2(Y(by) - Y(ay), X(bx) - X(ax)), down = at > points.length - 1.1 && jump.fall;
    k.save(); k.translate(x, y); k.rotate(down ? a + 0.9 : a - 0.12); k.lineCap = 'round'; k.strokeStyle = '#fff';
    k.lineWidth = em * 0.13; k.beginPath(); k.moveTo(-em * 0.95, 0); k.lineTo(em * 1.15, -em * 0.1); k.stroke();
    k.lineWidth = em * 0.27; k.beginPath(); k.moveTo(-em * 0.15, -em * 0.12); k.lineTo(em * 0.62, -em * 0.55); k.stroke();
    k.fillStyle = '#fff'; k.beginPath(); k.arc(em * 0.86, -em * 0.7, em * 0.2, 0, 7); k.fill(); k.restore();
    const [ex, ey] = points.at(-1); k.fillStyle = jump.fall ? AGAINST : '#fff'; k.beginPath(); k.arc(X(ex), Y(ey), em * 0.26, 0, 7); k.fill();
  }
  function drawMasts(t) {
    const small = W < em * 45 || (X(end) - X(0)) / 4 < em * 4.8; handles.length = 0; // gdy maszty stoja gesto, podpisy by sie nakladaly
    masts.forEach((el, i) => {
      const x = Math.max(1.5, (end * i) / (masts.length - 1)), foot = [X(x), Y(hill.surface(x))], a = Math.atan2(Y(hill.surface(x + 1)) - Y(hill.surface(x - 0.4)), X(x + 1) - X(x - 0.4)), dx = -Math.cos(a), dy = -Math.sin(a); // w gore stoku: tam wieje wiatr pod narty
      const v = mean(i), lively = still || !model.wind.on ? 0 : model.wind.gust * 0.16 * Math.sin(t * model.wind.tempo * 2.2 + i), force = Math.abs(v), way = v >= 0 ? 1 : -1, picked = document.activeElement === el;
      const top = foot[1] - em * 3.1, len = em * (0.9 + Math.min(5.2, (force + lively * way * 0.5) * PER_MS)), color = force < 0.05 ? STILL : v > 0 ? FOR : AGAINST;
      k.strokeStyle = picked ? PICKED : '#fff'; k.lineWidth = em * (picked ? 0.2 : 0.1); k.lineCap = 'butt'; k.beginPath(); k.moveTo(foot[0], foot[1]); k.lineTo(foot[0], top); k.stroke();
      if (force < 0.05) { k.fillStyle = color; k.beginPath(); k.arc(foot[0], top, em * 0.34, 0, 7); k.fill(); } else arrow(foot[0] - dx * way * len * 0.25, top - dy * way * len * 0.25, dx * way, dy * way, len, em * 0.62, color);
      // tabliczka na sniegu pod masztem
      const high = small ? 1.5 : 2.7, wide = small ? 3 : 5.2, px = Math.max(em * wide / 2, foot[0]), py = foot[1] + em * 0.55;
      if (picked) { k.fillStyle = PICKED; k.fillRect(px - em * wide / 2, py, em * wide, em * high); }
      if (!small) label(el.dataset.name, px, py + em * 1.05, 0.86, picked ? barwy().ink : barwy().quiet, 600);
      label(signed(v), px, py + em * (small ? 1.1 : 2.25), 1.15, barwy().ink);
      handles.push({ x: foot[0], top: top - em * 1.4, low: py + em * high, dx, dy });
      const put = `translate(${Math.round(px - em * 1.5)}px,${Math.round(top)}px)`; if (el.style.transform !== put) el.style.transform = put;
    });
  }
  /** Wiatr przy maszcie bez podmuchow: to, co ustawia gracz. */
  const mean = (i) => { const w = model.wind; return w.on ? w.base + w.profile[i] + (w.wild.on ? w.wild.along : 0) : hill.windBase; };

  function draw(now) {
    raf = requestAnimationFrame(draw);
    const r = Math.min(2, devicePixelRatio), dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now;
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    em = parseFloat(getComputedStyle(canvas).fontSize);
    if (canvas.width !== Math.round(W * r) || canvas.height !== Math.round(H * r)) { canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); }
    k.setTransform(r, 0, 0, r, 0, 0); frame(dt);
    storm += ((model.wind.on && model.wind.wild.on ? 1 : 0) - storm) * (1 - Math.exp(-6 * dt));
    { const g = k.createLinearGradient(0, 0, 0, H); barwy().sky.forEach((sky, n) => g.addColorStop(n, `rgb(${sky.map((c, i) => Math.round(c + (barwy().storm[n][i] - c) * storm)).join(' ')})`)); k.fillStyle = g; } k.fillRect(0, 0, W, H);
    drawSpots();
    if (!still) for (const f of flakes) drift(f, dt, t);
    drawAir(); drawPath(dt); drawHill(); drawMasts(t);
  }

  // --- mysz i palec ---
  const point = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const near = ([x, y]) => { let best = -1, least = em * 2.4; handles.forEach((h, i) => { const d = Math.abs(h.x - x); if (d < least && y > h.top && y < h.low) { least = d; best = i; } }); return best; };
  function down(e) {
    const at = point(e), i = near(at);
    if (i >= 0) { drag = { mast: i, at, from: model.wind.on ? model.wind.profile[i] : 0, dir: handles[i] }; masts[i].focus({ preventScroll: true }); }
    else if (spots().length) {
      const a = unX(at[0]) / end, n = spots().reduce((best, s, j) => (Math.abs(s.at - a) < Math.abs(spots()[best].at - a) ? j : best), 0);
      drag = { spot: n }; on.pick(n);
    }
    if (drag) { canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; }
  }
  function slide(e) {
    const at = point(e);
    if (!drag) {
      const i = near(at), key = `${e.clientX} ${e.clientY}`; canvas.style.cursor = i >= 0 || spots().length ? 'grab' : '';
      if (i >= 0 && e.pointerType === 'mouse' && key !== hovered && document.activeElement?.type !== 'text') masts[i].focus({ preventScroll: true });
      hovered = key; return;
    }
    if (drag.spot !== undefined) return on.move(drag.spot, Math.max(0, Math.min(1.3, unX(at[0]) / end)));
    const along = ((at[0] - drag.at[0]) * drag.dir.dx + (at[1] - drag.at[1]) * drag.dir.dy) / (em * PER_MS);
    if (Math.abs(along) > 0.05) on.mast(drag.mast, drag.from + along);
  }
  const up = () => { drag = null; canvas.style.cursor = ''; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', slide); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  recount(); raf = requestAnimationFrame(draw);
  return { changed: recount, stop() { cancelAnimationFrame(raf); clearTimeout(timer); } };
}
