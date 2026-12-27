// Gdzie stoja drzewa. Czyste liczenie bez grafiki: polozenia, wielkosci i przecinki, przez ktore kamery widza skoczka.
import { CAMERAS } from '../../cameras.js';
import { taken } from '../../okolice.js';
import { siteOf } from '../../sites.js';

/** Ile drzew ma las skoczni dlugiej jak Krucza Gran i jaka ich czesc rysuje kazda jakosc. */
export const COUNT = 8000, SHARE = { low: 0.33, medium: 0.65, high: 1, ultra: 1 };
const USUAL = 830; // m lasu, na ktore przypada COUNT
const TALL = [0, 1], YOUNG = [2, 3, 4];
const FRAME = 3.4, SPARE = 0.6; // m wolnego miejsca przy skoczku w kamerze TV, zeby wolny byl caly kadr, i zapas na skok inny niz wzorcowy
export const CROWN = 0.42, HOLD = 1.2, SEEN = 2.6; // polowa korony, luz wokol linii i luz przy skoczku: ta sama miara, wedlug ktorej sprites.js chowa drzewo z ujecia: w zwyklym skoku zadne nie moze zniknac na oczach gracza

/** Linie od kazdej kamery do skoczka przez caly zwykly skok: [[x, y, z, x, y, z, ile m wolnego przy skoczku], ...]. */
export function sightLines(hill, anchors) {
  const gap = Math.max(4, hill.n / 80), lines = [], add = (f) => {
    const from = lines.length; // jadace za skoczkiem trzymaja sie przecinki, wiec licza sie tylko kamery, ktore stoja; Rezyser bierze te same miejsca, wystarcza jedna linia
    for (const c of CAMERAS) {
      const { pos, track, fixed } = c.view(f, hill, anchors, { x: f.x, y: f.y + 1, z: 0 });
      if (fixed && !lines.some((l, i) => i >= from && l[0] === pos.x && l[2] === pos.z)) lines.push([pos.x, pos.y, pos.z, f.x, f.y + 0.8, 0, track ? FRAME : SEEN]);
    }
  };
  for (let u = hill.maxU; u >= 0; u -= 4) { const p = hill.inrunAt(u); add({ phase: 'inrun', x: p.x, y: p.y, vx: 20, vy: -12, height: 0 }); }
  // liczy sie lot najnizszy: z tego samego miejsca wyzszy tor widac nad tymi samymi drzewami. Osobno chwila, w ktorej skoczka przejmuje nastepna wieza
  const spots = anchors.tv.slice(1).map((c) => c.from + 0.5); for (let x = 2; x < hill.n * 1.15; x += gap) spots.push(x);
  for (const x of spots) add({ phase: 'flight', x, y: hill.surface(x) + 2 * Math.sin(Math.PI * Math.min(1, x / hill.n)), vx: 24, vy: -14, height: 2 });
  for (let x = hill.n * 0.7; x < hill.endX; x += gap) add({ phase: 'outrun', x, y: hill.surface(x), vx: 22, vy: -3, height: 0 });
  return lines;
}

/** Czy drzewo o tej wysokosci i szerokosci zaslania ktoras linie. y: grunt pod drzewem. */
function blocks(lines, x, y, z, high, wide) {
  const crown = wide * CROWN + HOLD + SPARE, own = wide * 0.25 + SPARE; // own: kamera nie stoi tez w srodku korony, ktora ma za plecami
  for (const [ax, ay, az, bx, by, bz, free] of lines) {
    const dx = bx - ax, dz = bz - az, along = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), t = Math.min(1, Math.max(0, along)), reach = along < 0 ? own : crown + free * t;
    if (Math.abs(ax + dx * t - x) > reach || Math.abs(az + dz * t - z) > reach) continue;
    if (Math.hypot(ax + dx * t - x, az + dz * t - z) < reach && ay + (by - ay) * t - free * t < y + high + HOLD) return true;
  }
  return false;
}

/** sizes: { width, height } kolejnych drzew z atlasu. -> spots i kinds po cztery liczby na drzewo. */
export function plant({ hill, anchors, ground, rng, masts, sizes, look = { dense: 1, tone: 1 } }) {
  const left = hill.inrunAt(hill.maxU).x - 75, right = hill.endX + 420, spots = [], kinds = [], lines = sightLines(hill, anchors);
  const add = (x, y, z, t, scale, tone) => { spots.push(x, y, z, rng.range(0, 6.283)); kinds.push(t, scale, rng.next() < 0.5 ? -1 : 1, tone); };

  const { raw } = siteOf(hill), clear = (x, z) => {
    if (raw && (x < hill.endX + 60 || Math.abs(z) < 70)) return false; // na golym zboczu nad fiordem nic nie rosnie, pare niskich swierkow stoi dopiero przy brzegu
    if (taken(hill, x, z)) return false; // stoja tu domy, drogi i wyciagi
    const side = Math.abs(z), half = ground.slopeHalfWidth(hill, x);
    if (x < 2) return side > ground.woodsFrom(hill, x, z) || x < left + 25; // rozbieg stoi na przecince
    if (x > hill.flatX - 40 && x < hill.endX + 26) return side > half + 34; // trybuny i plac za bandami
    if (x > hill.endX + 170) return true; // doline za wybiegiem zamyka las, blizej laduje sie z chorym wiatrem
    if (x > hill.endX + 26) return side > 30 + (x - hill.endX) * 0.12;
    return side > ground.woodsFrom(hill, x, z);
  };
  // najpierw obwodka lasu, najblizej swiatla, potem reszta coraz rzadziej w glab
  const long = Math.min(1.75, Math.max(0.8, (right - left) / USUAL)), all = Math.round(COUNT * long * look.dense);
  for (let i = 0; spots.length / 4 < all && i < all * 6; i++) {
    const near = !raw && i < 1500 * long, x = rng.range(left, near ? hill.endX + 60 : right), s = rng.next() < 0.5 ? -1 : 1;
    const half = ground.slopeHalfWidth(hill, x), z = s * (x > hill.endX + 170 ? rng.next() * 150 : near ? half + 5 + rng.next() ** 1.4 * 16 : half + 14 + rng.next() ** 1.35 * 190);
    if (!clear(x, z)) continue;
    if (z < 0 && Math.abs(x - hill.xAt(hill.K * 0.86)) < 9 && z > -36) continue; // wieza sedziowska potrzebuje wolnego widoku
    if (Math.abs(ground.groundHeight(hill, x, z + 1) - ground.groundHeight(hill, x, z - 1)) > 2.1) continue; // na scianie nic nie rosnie
    if (masts.list.some((m) => Math.hypot(m.at.x - x, m.at.z - z) < 2.5)) continue;
    const young = rng.next() < (near ? 0.62 : raw ? 1 : 0.4), y = ground.groundHeight(hill, x, z), t = young ? YOUNG[rng.int(0, 2)] : TALL[rng.int(0, 1)], scale = rng.range(0.75, 1.2) * (young ? rng.range(0.7, 1.25) : 1), tone = rng.range(0.28, 0.48) * look.tone;
    if (z > 0 && x < hill.flatX && z < ground.woodsFrom(hill, x) - ground.CLEAR + 0.3 * sizes[t].width * scale) continue; // brzegiem przecinki jedzie kamera
    if (!blocks(lines, x, y, z, sizes[t].height * scale, sizes[t].width * scale)) add(x, y, z, t, scale, tone);
  }
  return { spots, kinds, lines };
}
