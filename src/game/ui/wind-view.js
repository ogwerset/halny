// Obraz edytora wiatru: przekroj skoczni, wiatr plynacy w powietrzu, piec masztow do ustawiania, kominy i lot dobrego skoczka.
// Rysuje go jak telegazeta: wszystko poza napisami powstaje na malym plotnie, gdzie jeden piksel to klocek (pol znaku na jedna trzecia wiersza), i zostaje w nim osiem kolorow.
import { chooseGate, createPilot, settled } from '../../core/pilot.js';
import { createCustomWind, createWind } from '../../core/wind.js';
import { step } from '../../core/physics.js';
import { signed } from './dom.js';

const SNOW = '#0ff', EDGE = '#fff', FOR = '#0f0', AGAINST = '#f00', STILL = '#fff', PICKED = '#ff0'; // skocznia, jej krawedz, pod narty i w gore, w plecy i w dol, bez wiatru, zaznaczenie
const CELL = [0.2, 0.862 / 3], WIDE = 1.39; // klocek w em; o tyle strona telegazety jest rozciagnieta w poziomie
const PATH_DELAY = 200; // ms od ostatniej zmiany do przeliczenia lotu
const SEED = 7;
const FLAKES = 120, TAIL = 0.3, STEPS = 4; // platki, ile s drogi ciagna za soba i z ilu kawalkow jest ten slad
const STRETCH = 1.45, SQUASH = 1.25; // o ile wolno rozciagnac przekroj w poziomie i w pionie, zeby wypelnil miejsce
const LEFT = 20; // m przed progiem na lewym brzegu, na gigantach wiecej
const PER_MS = 1.15; // o ile em wydluza strzalke kazdy m/s

/** Wiatr, ktory naprawde bedzie w skoku: moj albo zwykla pogoda tej skoczni. */
const blowing = (hill, wind) => (wind.on ? createCustomWind(hill, wind, SEED) : createWind(hill, SEED));

/** Lot dobrego skoczka w tym wietrze. -> { points: [[x, y], ...] co 0,05 s, jump } */
export function flyPath(hill, wind, arcade = false) {
  const w = blowing(hill, wind), pilot = createPilot(hill, w, { gate: chooseGate(hill, w.gateMean ?? w.mean), skill: 0.95, arcade }), s = pilot.jump, points = [];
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
  const face = canvas.getContext('2d'), low = document.createElement('canvas'), k = low.getContext('2d', { willReadFrequently: true }), words = [], end = hill.xAt(hill.HS), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let raf = 0, timer = 0, path = null, flown = 0, drag = null, last = performance.now(), box = null, W = 0, H = 0, em = 16, air = blowing(hill, model.wind), hovered = '';
  let cell = [4, 6], perX = 1, perY = 1, X = (x) => x, Y = (y) => y, unX = (px) => px, unY = (py) => py;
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
    f.x += (vx * show * dt) / perX; f.y += ((vy * show - em * 0.2) * dt) / perY;
    f.v = v; f.sign = Math.abs(vy) > Math.abs(vx) ? Math.sign(vy) : -Math.sign(vx);
    f.since = (f.since ?? 0) + dt;
    if (f.since >= TAIL / STEPS) { f.since = 0; f.tail.push(f.x, f.y); if (f.tail.length > STEPS * 2) f.tail.splice(0, 2); }
  }
  const settle = () => { for (const f of flakes) { born(f); f.life = 99; for (let i = 0; i < 24; i++) drift(f, 1 / 60, 1); } };
  function drawAir() {
    const lines = { [FOR]: new Path2D(), [AGAINST]: new Path2D() }; k.fillStyle = STILL;
    for (const f of flakes) {
      if (f.tail.length < 2) continue;
      if (f.v < 0.15) { k.fillRect(X(f.x), Y(f.y), cell[0], cell[1]); continue; }
      const p = lines[f.sign >= 0 ? FOR : AGAINST]; p.moveTo(X(f.tail[0]), Y(f.tail[1])); for (let i = 2; i < f.tail.length; i += 2) p.lineTo(X(f.tail[i]), Y(f.tail[i + 1])); p.lineTo(X(f.x), Y(f.y));
    }
    k.lineCap = 'butt'; k.lineWidth = cell[1] * 0.95; for (const color in lines) { k.strokeStyle = color; k.stroke(lines[color]); }
  }

  // --- rysunek ---
  /** Strzalka z klockow. dx, dy: kierunek na ekranie, len: dlugosc w px */
  function arrow(x, y, dx, dy, len, fat, color) {
    k.save(); k.transform(dx, dy, -dy, dx, x, y); k.fillStyle = color;
    const head = Math.min(len * 0.6, fat * 1.5), neck = len - head;
    k.beginPath(); k.moveTo(0, -fat * 0.36); k.lineTo(neck, -fat * 0.36); k.lineTo(neck, -fat); k.lineTo(len, 0); k.lineTo(neck, fat); k.lineTo(neck, fat * 0.36); k.lineTo(0, fat * 0.36); k.closePath(); k.strokeStyle = '#000'; k.lineWidth = cell[1] * 2.4; k.stroke(); k.fill(); k.restore(); // czarny brzeg odcina strzalke od smug wiatru
  }
  /** Strzalka masztu, prosto z klockow i zawsze pozioma: obrocona i mala zamienia sie w kleks. x, y: srodek, way: 1 w prawo, n: dlugosc trzonu w klockach */
  function flag(x, y, way, n, color) {
    const [w, h] = cell, col = Math.round(x / w) + way * Math.round((n + 4) / 2), row = Math.round(y / h);
    for (const [edge, paint] of [[1, '#000'], [0, color]]) { k.fillStyle = paint; for (let i = -edge; i < n + 4 + edge; i++) { const tall = (i < 0 ? 0 : i < 4 ? i : 1) + edge; k.fillRect((col - way * i - (way < 0 ? 0 : 1)) * w, (row - tall) * h, w, (tall * 2 + 1) * h); } }
  }
  /** Napis w siatce znakow; trafia na duze plotno dopiero po klockach, wiec zostaje ostry. */
  const label = (text, x, y, color, back = null) => words.push([text, x, y, color, back]);

  function drawSpots() {
    spots().forEach((s, i) => {
      const x = s.at * end, a = X(x - s.width), b = X(x + s.width), ground = Y(hill.surface(x)), roof = Math.max(-10, Y(hill.surface(x) + s.reach)), up = s.power >= 0, thin = Math.abs(s.power) > 18 ? 3 : 4; k.fillStyle = up ? FOR : AGAINST;
      for (let n = Math.floor(a / cell[0]); n * cell[0] < b; n++) for (let m = Math.max(0, Math.floor(roof / cell[1])); m * cell[1] < H; m++) if ((n + m * 2) % thin === 0) k.fillRect(n * cell[0], m * cell[1], cell[0], cell[1]);
      const len = em * (2 + Math.abs(s.power) * 0.09), mid = Math.max(em * 2, Math.min(ground - len * 0.9, (roof + ground) / 2)), way = up ? -1 : 1;
      k.fillStyle = '#000'; k.fillRect(X(x) - em * 1.2, mid - len * 0.62, em * 2.4, len * 1.24); arrow(X(x), mid - way * len / 2, 0, way, len, em * 0.95, i === model.selected ? PICKED : up ? FOR : AGAINST);
      label(`${i + 1}`, X(x) + em * 1.45, mid, i === model.selected ? PICKED : '#fff', '#000');
    });
  }
  function drawHill() {
    const top = new Path2D(), mass = new Path2D(); mass.moveTo(-em, H + em);
    for (let px = -em; px <= W + em; px += 4) { const y = Y(hill.floor(unX(px))); top[px === -em ? 'moveTo' : 'lineTo'](px, y); mass.lineTo(px, y); }
    mass.lineTo(W + em, H + em); mass.closePath(); k.fillStyle = SNOW; k.fill(mass); k.strokeStyle = EDGE; k.lineWidth = cell[1] * 2; k.stroke(top);
  }
  function drawPath(dt) {
    if (!path) return;
    const { points, jump } = path; let dot = -Infinity; k.fillStyle = '#fff'; for (const [x, y] of points) if (X(x) - dot > cell[0] * 3.5) { dot = X(x); k.fillRect(Math.floor(dot / cell[0]) * cell[0], Math.floor(Y(y) / cell[1]) * cell[1], cell[0], cell[1]); }
    // maly skoczek leci w kolko tak dlugo, jak trwa ten lot
    const lasts = points.length * 0.05; flown = still ? lasts * 0.45 : (flown + dt) % (lasts + 1.2);
    const at = Math.min(points.length - 1.001, flown / 0.05), i = Math.floor(at), u = at - i, [ax, ay] = points[i], [bx, by] = points[i + 1], x = X(ax + (bx - ax) * u), y = Y(ay + (by - ay) * u);
    const a = Math.atan2(Y(by) - Y(ay), X(bx) - X(ax)), down = at > points.length - 1.1 && jump.fall;
    k.save(); k.translate(x, y); k.rotate(down ? a + 0.9 : a - 0.12); k.lineCap = 'butt'; k.strokeStyle = PICKED;
    k.lineWidth = cell[1] * 1.1; k.beginPath(); k.moveTo(-em * 0.95, 0); k.lineTo(em * 1.15, -em * 0.1); k.stroke();
    k.strokeStyle = '#fff'; k.lineWidth = cell[1] * 1.6; k.beginPath(); k.moveTo(-em * 0.15, -em * 0.35); k.lineTo(em * 0.62, -em * 0.8); k.stroke(); k.fillStyle = '#fff'; k.fillRect(em * 0.62, -em * 1.2, cell[0] * 2, cell[1] * 1.6); k.restore();
    const [ex, ey] = points.at(-1); k.fillStyle = jump.fall ? AGAINST : '#fff'; k.fillRect(X(ex) - cell[0], Y(ey) - cell[1], cell[0] * 2, cell[1] * 2);
  }
  function drawMasts(t) {
    const small = W < em * 26; handles.length = 0;
    masts.forEach((el, i) => {
      const x = Math.max(1.5, (end * i) / (masts.length - 1)), foot = [X(x), Y(hill.surface(x))], a = Math.atan2(Y(hill.surface(x + 1)) - Y(hill.surface(x - 0.4)), X(x + 1) - X(x - 0.4)), dx = -Math.cos(a), dy = -Math.sin(a); // w gore stoku: tam wieje wiatr pod narty
      const v = mean(i), lively = still || !model.wind.on ? 0 : model.wind.gust * 0.16 * Math.sin(t * model.wind.tempo * 2.2 + i), force = Math.abs(v), way = v >= 0 ? 1 : -1, picked = document.activeElement === el;
      const top = foot[1] - em * 3.1, len = em * (0.9 + Math.min(5.2, (force + lively * way * 0.5) * PER_MS)), color = force < 0.05 ? STILL : v > 0 ? FOR : AGAINST;
      k.strokeStyle = picked ? PICKED : '#fff'; k.lineWidth = cell[0] * (picked ? 2.2 : 1.2); k.lineCap = 'butt'; k.beginPath(); k.moveTo(foot[0], foot[1]); k.lineTo(foot[0], top); k.stroke();
      if (force < 0.05) { k.fillStyle = color; k.fillRect(foot[0] - cell[0] * 1.5, top - cell[1], cell[0] * 3, cell[1] * 2); } else flag(foot[0], top - cell[1] * 3, dx * way < 0 ? -1 : 1, Math.round(len / cell[0] / 2.2), color);
      // tabliczka na sniegu pod masztem
      const high = small ? 1 : 2, wide = small ? 2.4 : 4.4, px = Math.max(em * wide / 2, Math.min(W - em * wide / 2, foot[0])), py = foot[1] + em * 1.1, back = picked ? PICKED : SNOW;
      if (!small) label(el.dataset.name, px, py, '#000', back);
      label(signed(v), px, py + (small ? 0 : em * 0.862), '#000', back);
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
    if (canvas.width !== Math.round(W * r * WIDE) || canvas.height !== Math.round(H * r)) { canvas.width = Math.round(W * r * WIDE); canvas.height = Math.round(H * r); }
    cell = [em * CELL[0], em * CELL[1]]; const w = Math.ceil(W / cell[0]), h = Math.ceil(H / cell[1]); if (low.width !== w || low.height !== h) { low.width = w; low.height = h; }
    k.setTransform(1 / cell[0], 0, 0, 1 / cell[1], 0, 0); frame(dt); words.length = 0;
    k.fillStyle = '#000'; k.fillRect(0, 0, W + em, H + em);
    drawSpots();
    if (!still) for (const f of flakes) drift(f, dt, t);
    drawAir(); drawHill(); drawPath(dt); drawMasts(t);
    // osiem kolorow: kazda skladowa jest wlaczona albo nie
    const image = k.getImageData(0, 0, w, h), d = image.data; for (let i = 0; i < d.length; i++) d[i] = d[i] > 127 ? 255 : 0;
    k.putImageData(image, 0, 0);
    face.setTransform(r * WIDE, 0, 0, r, 0, 0); face.imageSmoothingEnabled = false; face.drawImage(low, 0, 0, w * cell[0], h * cell[1]);
    face.font = `${em}px 'Halny Telegazeta',monospace`; face.textAlign = 'left'; face.textBaseline = 'middle';
    for (const [text, x, y, color, back] of words) {
      const long = text.length * em * 0.4, line = em * 0.862, left = Math.round((x - long / 2) / cell[0]) * cell[0]; // napis stoi w siatce, a jego pole ma po znaku zapasu
      if (back) { face.fillStyle = back; face.fillRect(left - em * 0.2, y - line / 2, long + em * 0.4, line + 0.5); }
      face.fillStyle = color; face.fillText(text, left, y + em * 0.03);
    }
  }

  // --- mysz i palec ---
  const point = (e) => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) * (W / b.width), e.clientY - b.top]; };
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
