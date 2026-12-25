// Gdzie stoja drzewa. Czyste liczenie bez grafiki: polozenia, wielkosci i przecinki, przez ktore kamery widza skoczka.
import { CAMERAS } from '../../cameras.js';

/** Ile drzew ma las skoczni dlugiej jak Krucza Gran i jaka ich czesc rysuje kazda jakosc. */
export const COUNT = 8000, SHARE = { low: 0.33, medium: 0.65, high: 1, ultra: 1 };
const USUAL = 830; // m lasu, na ktore przypada COUNT
const EDGE = 5; // m od bandy do pierwszych drzew
const TALL = [0, 1], YOUNG = [2, 3, 4];
const FREE = 1.4, FRAME = 3.4; // m wolnego miejsca wokol linii od kamery do skoczka; w kamerze TV przy skoczku musi byc wolny caly kadr

/** Linie od kazdej kamery do skoczka przez caly zwykly skok: [[x, y, z, x, y, z, ile m wolnego przy skoczku], ...]. */
export function sightLines(hill, anchors) {
  const gap = Math.max(4, hill.n / 80), lines = [], add = (f) => {
    for (const c of CAMERAS) {
      const { pos, track } = c.view(f, hill, anchors, { x: f.x, y: f.y + 1, z: 0 });
      if (Math.hypot(pos.x - f.x, pos.z) > 4) lines.push([pos.x, pos.y, pos.z, f.x, f.y + 0.8, 0, track ? FRAME : FREE]);
    }
  };
  for (let u = hill.maxU; u >= 0; u -= 4) { const p = hill.inrunAt(u); add({ phase: 'inrun', x: p.x, y: p.y, vx: 20, vy: -12, height: 0 }); }
  // zwykly lot i wysoki, jaki zdarza sie na wiekszych skoczniach
  for (const high of new Set([5, Math.max(5, hill.HS * 0.045)])) for (let x = 2; x < hill.n * 1.15; x += gap) { const y = hill.surface(x) + high * Math.sin(Math.PI * Math.min(1, x / hill.n)); add({ phase: 'flight', x, y, vx: 24, vy: -14, height: 3 }); }
  for (let x = hill.n * 0.7; x < hill.endX; x += gap) add({ phase: 'outrun', x, y: hill.surface(x), vx: 22, vy: -3, height: 0 });
  return lines;
}

/** Czy drzewo o tej wysokosci i szerokosci zaslania ktoras linie. y: grunt pod drzewem. */
export function blocks(lines, x, y, z, high, wide) {
  for (const [ax, ay, az, bx, by, bz, free] of lines) {
    const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const reach = wide / 2 + FREE + (free - FREE) * t;
    if (Math.abs(ax + dx * t - x) > reach || Math.abs(az + dz * t - z) > reach) continue;
    if (Math.hypot(ax + dx * t - x, az + dz * t - z) < reach && ay + (by - ay) * t < y + high + FREE) return true;
  }
  return false;
}

/** sizes: { width, height } kolejnych drzew z atlasu. -> spots i kinds po cztery liczby na drzewo, twigs: ile pierwszych to galazki w zeskoku. */
export function plant({ hill, anchors, ground, rng, masts, sizes, look = { dense: 1, tone: 1 } }) {
  const left = hill.inrunAt(hill.maxU).x - 75, right = hill.endX + 420, spots = [], kinds = [], lines = sightLines(hill, anchors);
  const add = (x, y, z, t, scale, tone) => { spots.push(x, y, z, rng.range(0, 6.283)); kinds.push(t, scale, rng.next() < 0.5 ? -1 : 1, tone); };

  // galazki wedlug przepisow FIS (ICR 417.3 i 417.4): rzad w poprzek co 5 m od 10 m przed punktem P do HS, gesty na HS i na linii upadku. Wyzej co 10 m i przy brzegach, zeby skoczek widzial snieg
  // prawdziwa galazka to czubek swierka: drzewko tak zakopane, ze wystaje 18-36 cm ostatnich okolkow
  const twig = (x, z) => { const t = YOUNG[rng.int(0, 2)], scale = rng.range(0.055, 0.085); add(x, ground.groundHeight(hill, x, z) - sizes[t].height * scale + rng.range(0.18, 0.36), z, t, scale, 0.8); };
  const row = (x, gap, bare = 0) => { const half = ground.slopeHalfWidth(hill, x) - 1.25; for (let z = -half; z <= half; z += gap * rng.range(0.8, 1.2)) if (Math.abs(z) > 3 || rng.next() > bare) twig(x + rng.range(-0.09, 0.09), z); }; // na srodku, gdzie jezdza skoczkowie, czesc jest wyrwana
  const first = Math.ceil((hill.K - 1.3 * (hill.HS - hill.K) - 10) / 5) * 5;
  for (let d = Math.ceil((hill.K * 0.5) / 10) * 10; d < first; d += 10) row(hill.xAt(d), 1.6, 0.8);
  for (let d = first; d < hill.HS - 1.5; d += 5) row(hill.xAt(d), 1.15, 0.65);
  row(hill.xAt(hill.HS), 0.42, 0.25); row(hill.fallLine, 0.5, 0.6);
  for (let x = 6; x < hill.flatX; x += 2.5) for (const s of [-1, 1]) twig(x, s * (ground.slopeHalfWidth(hill, x) - 1.35));
  const twigs = spots.length / 4;

  const clear = (x, z) => {
    const side = Math.abs(z), half = ground.slopeHalfWidth(hill, x);
    if (x < 2) return side > 13 || x < left + 25; // rozbieg stoi na przecince
    if (x > hill.flatX - 40 && x < hill.endX + 26) return side > half + 34; // trybuny i plac za bandami
    if (x > hill.endX + 170) return true; // doline za wybiegiem zamyka las, blizej laduje sie z chorym wiatrem
    if (x > hill.endX + 26) return side > 30 + (x - hill.endX) * 0.12;
    return side > half + EDGE;
  };
  // najpierw obwodka lasu, najblizej swiatla, potem reszta coraz rzadziej w glab
  const long = Math.min(1.75, Math.max(0.8, (right - left) / USUAL)), all = Math.round(COUNT * long * look.dense);
  for (let i = 0; spots.length / 4 < all && i < all * 6; i++) {
    const near = i < 1500 * long, x = rng.range(left, near ? hill.endX + 60 : right), s = rng.next() < 0.5 ? -1 : 1;
    const half = ground.slopeHalfWidth(hill, x), z = s * (x > hill.endX + 170 ? rng.next() * 150 : near ? half + EDGE + rng.next() ** 1.4 * 16 : half + 14 + rng.next() ** 1.35 * 190);
    if (!clear(x, z)) continue;
    if (z < 0 && Math.abs(x - hill.xAt(hill.K * 0.86)) < 9 && z > -36) continue; // wieza sedziowska potrzebuje wolnego widoku
    if (Math.abs(ground.groundHeight(hill, x, z + 1) - ground.groundHeight(hill, x, z - 1)) > 2.1) continue; // na scianie nic nie rosnie
    if (masts.list.some((m) => Math.hypot(m.at.x - x, m.at.z - z) < 2.5)) continue;
    const young = rng.next() < (near ? 0.62 : 0.4), y = ground.groundHeight(hill, x, z), t = young ? YOUNG[rng.int(0, 2)] : TALL[rng.int(0, 1)], scale = rng.range(0.75, 1.2) * (young ? rng.range(0.7, 1.25) : 1), tone = rng.range(0.28, 0.48) * look.tone;
    if (!blocks(lines, x, y, z, sizes[t].height * scale, sizes[t].width * scale)) add(x, y, z, t, scale, tone);
  }
  return { spots, kinds, twigs, lines };
}
