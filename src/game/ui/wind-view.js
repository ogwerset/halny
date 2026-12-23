// Podglad wiatru na przekroju skoczni: strzalki, kominy, dociski i przewidywany lot dobrego skoczka.
import { chooseGate, createPilot, settled } from '../../core/pilot.js';
import { createCustomWind } from '../../core/wind.js';
import { step } from '../../core/physics.js';

const GOOD = '#53d8a1', BAD = '#ff6f7d', PATH = '#f7d94c';
const PATH_DELAY = 200; // ms od ostatniej zmiany do przeliczenia lotu
const SEED = 7;

/** Tor lotu pilota przy tych ustawieniach. -> { points: [[x, y]], jump } */
export function flyPath(hill, wind) {
  const w = createCustomWind(hill, wind, SEED), pilot = createPilot(hill, w, { gate: chooseGate(hill, w.gateMean ?? w.mean), skill: 0.95 }), s = pilot.jump, points = [];
  for (let i = 0; i < 48000 && !settled(s) && s.phase !== 'outrun'; i++) {
    step(s, pilot.lean());
    if (s.phase !== 'inrun' && i % 12 === 0) points.push([s.x, s.y]);
  }
  points.push([s.x, s.y]);
  return { points, jump: s };
}

/** model: { wind, selected }; pick(i) i move(i, at) obsluguja przeciaganie kominow. */
export function createWindView(canvas, hill, model, { pick, move, path: onPath }) {
  const k = canvas.getContext('2d'), end = hill.xAt(hill.HS);
  let raf = 0, timer = 0, path = null, drag = -1, X = (x) => x, unX = (px) => px;
  const recount = () => { clearTimeout(timer); timer = setTimeout(() => { path = flyPath(hill, model.wind); onPath(path.jump); }, PATH_DELAY); };

  function draw() {
    raf = requestAnimationFrame(draw);
    const r = devicePixelRatio, W = canvas.clientWidth, H = canvas.clientHeight, t = performance.now() / 1000;
    if (!W) return;
    if (canvas.width !== Math.round(W * r) || canvas.height !== Math.round(H * r)) { canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); }
    k.setTransform(r, 0, 0, r, 0, 0); k.clearRect(0, 0, W, H);
    const wind = createCustomWind(hill, model.wind, SEED), { wild } = model.wind, spots = wild.on ? wild.spots : [];
    const xs = path?.points.map((p) => p[0]) ?? [], ys = path?.points.map((p) => p[1]) ?? [];
    const x0 = Math.min(-end * 0.08, ...xs) - 2, x1 = Math.max(end * 1.12, ...xs) + 4;
    const top = Math.max(hill.K * 0.22, ...ys) + 4, low = hill.floor(x1) - 6;
    X = (x) => ((x - x0) / (x1 - x0)) * W; unX = (px) => x0 + (px / W) * (x1 - x0);
    const Y = (y) => H - ((y - low) / (top - low)) * H;

    spots.forEach((s, i) => {
      const x = s.at * end, a = X(x - s.width), b = X(x + s.width), g = k.createLinearGradient(a, 0, b, 0), c = s.power >= 0 ? '83,216,161' : '255,111,125';
      const force = 0.18 + 0.4 * Math.abs(s.power) / 30;
      g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(0.5, `rgba(${c},${force})`); g.addColorStop(1, `rgba(${c},0)`);
      k.fillStyle = g; k.fillRect(a, Y(hill.surface(x) + s.reach), b - a, H);
      if (i === model.selected) { k.strokeStyle = '#fff'; k.lineWidth = 1.5; k.setLineDash([4, 4]); k.beginPath(); k.moveTo(X(x), 0); k.lineTo(X(x), H); k.stroke(); k.setLineDash([]); }
    });
    k.beginPath(); k.moveTo(0, H);
    for (let i = 0; i <= 100; i++) { const x = x0 + ((x1 - x0) * i) / 100; k.lineTo(X(x), Y(hill.floor(x))); }
    k.lineTo(W, H); k.fillStyle = '#dfe9ee'; k.fill();

    const arrows = [];
    for (const h of wild.on ? [8, hill.HS * 0.14, hill.HS * 0.32] : [8]) for (let i = 0; i <= 14; i++) {
      const x = (i / 14) * end * 1.1, a = hill.slope(Math.max(x, 1)), along = wind.at(t, x, h), up = wind.up?.(t, x, h) ?? 0;
      arrows.push([x, hill.surface(x) + h, -along * Math.cos(a), along * Math.sin(a) + up, up ? up : along]);
    }
    const peak = Math.max(2.5, ...arrows.map(([, , vx, vy]) => Math.hypot(vx, vy)));
    k.lineWidth = 2.5;
    for (const [x, y, vx, vy, sign] of arrows) {
      const cx = X(x), cy = Y(y), ex = cx + (vx / peak) * 30, ey = cy - (vy / peak) * 30;
      k.strokeStyle = k.fillStyle = sign >= 0 ? GOOD : BAD;
      k.beginPath(); k.moveTo(cx, cy); k.lineTo(ex, ey); k.stroke();
      k.beginPath(); k.arc(ex, ey, 3, 0, 7); k.fill();
    }
    if (path) {
      k.strokeStyle = PATH; k.lineWidth = 2; k.beginPath();
      path.points.forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); k.stroke();
      const [x, y] = path.points.at(-1);
      k.fillStyle = path.jump.fall ? BAD : PATH; k.beginPath(); k.arc(X(x), Y(y), 5, 0, 7); k.fill();
    }
  }
  const at = (e) => unX(e.clientX - canvas.getBoundingClientRect().left) / end;
  const down = (e) => {
    const { spots, on } = model.wind.wild, a = at(e);
    if (!on || !spots.length) return;
    drag = spots.reduce((best, s, i) => (Math.abs(s.at - a) < Math.abs(spots[best].at - a) ? i : best), 0);
    canvas.setPointerCapture(e.pointerId); pick(drag);
  };
  const slide = (e) => { if (drag >= 0) move(drag, Math.max(0, Math.min(1.3, at(e)))); };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', slide);
  canvas.addEventListener('pointerup', () => { drag = -1; });
  recount(); draw();
  return { changed: recount, stop() { cancelAnimationFrame(raf); clearTimeout(timer); } };
}
