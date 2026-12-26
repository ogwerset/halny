// Snieg, ktory przyjmuje ksztalt tego, co w niego uderzylo: siatka wysokosci w kafelkach, ktore powstaja dopiero tam, gdzie cos go dotknelo.
// Kazdy odcisk obniza wezly pod soba i wypycha wal na boki. Bez Three.js, same tablice; rysuje je crater.js.
const N = 32, W = N + 1, NODES = W * W; // oczek w kafelku i wezlow z brzegiem wspolnym dla sasiadow
const DUG = -0.012;  // m: od takiej glebokosci siatka zeskoku musi zniknac
const STEEP = 2.1;   // tangens: stromszy brzeg sie osypuje
const REST = 1.4;    // s, przez ktore swiezy brzeg jeszcze sie sypie
/** Nierownosc sniegu, 0-1, powtarza sie co 64 wezly: grudki po dwa, trzy oczka i drobniejsze. */
const ROUGH = (() => { const s = 64, raw = Float32Array.from({ length: s * s }, (_, i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }), out = new Float32Array(s * s), at = (x, z) => raw[((z + s) % s) * s + ((x + s) % s)];
  for (let z = 0; z < s; z++) for (let x = 0; x < s; x++) { const bx = x >> 2, bz = z >> 2, fx = (x & 3) / 4, fz = (z & 3) / 4, q = s >> 2, big = (i, j) => raw[(((bz + j) % q) * q + ((bx + i) % q)) * 7 % (s * s)], u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); out[z * s + x] = 0.62 * ((big(0, 0) * (1 - u) + big(1, 0) * u) * (1 - v) + (big(0, 1) * (1 - u) + big(1, 1) * u) * v) + 0.38 * (0.5 * at(x, z) + 0.125 * (at(x + 1, z) + at(x - 1, z) + at(x, z + 1) + at(x, z - 1))); }
  return out; })();

/** height(x, z): powierzchnia sniegu przed uderzeniem, cell: bok oczka w m, most: ile najwyzej kafelkow. */
export function createField({ height, cell, most }) {
  const count = most * NODES, h = new Float32Array(count), base = new Float32Array(count), low = new Float32Array(count), seen = new Uint8Array(count), quads = new Uint8Array(most * N * N);
  const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), deep = new Float32Array(count * 3), // deep: ile m pod sniegiem, ile nad nim, spadek stoku
    lid = new Float32Array(count * 3), pitIndex = new Uint32Array(most * N * N * 6), lidIndex = new Uint32Array(most * N * N * 6);
  const slots = new Map(), tiles = []; let pits = 0, lids = 0; const dirty = new Set(), side = cell * N;
  const keyOf = (i, j) => i * 65536 + j + 32768;
  function tile(i, j, make = true) {
    const key = keyOf(i, j); let t = slots.get(key); if (t || !make || tiles.length >= most) return t ?? null;
    t = { i, j, slot: tiles.length, fresh: 0 }; slots.set(key, t); tiles.push(t); const o = t.slot * NODES;
    for (let b = 0; b < W; b++) for (let a = 0; a < W; a++) { const k = o + b * W + a, x = (i * N + a) * cell, z = (j * N + b) * cell, y = height(x, z); base[k] = y; position[k * 3] = lid[k * 3] = x; position[k * 3 + 2] = lid[k * 3 + 2] = z; position[k * 3 + 1] = y; lid[k * 3 + 1] = y + 0.012; deep[k * 3 + 2] = (height(x - 0.5, z) - height(x + 0.5, z)); }
    dirty.add(t); return t;
  }
  /** Woła each(k, x, z) dla kazdego wezla w prostokacie; wezly wspolne ida do wszystkich kafelkow, w ktorych leza. */
  function over(x0, x1, z0, z1, each, rough) {
    const a0 = Math.ceil(x0 / cell), a1 = Math.floor(x1 / cell), b0 = Math.ceil(z0 / cell), b1 = Math.floor(z1 / cell);
    for (let i = Math.floor((a0 - 1) / N); i * N <= a1; i++) for (let j = Math.floor((b0 - 1) / N); j * N <= b1; j++) {
      const from = Math.max(a0, i * N), to = Math.min(a1, i * N + N), up = Math.max(b0, j * N), down = Math.min(b1, j * N + N); if (from > to || up > down) continue; const t = tile(i, j); if (!t) continue;
      let hit = false; const o = t.slot * NODES;
      for (let b = up; b <= down; b++) for (let a = from; a <= to; a++) if (each(o + (b - j * N) * W + a - i * N, a * cell, b * cell, ROUGH[(b & 63) * 64 + (a & 63)])) hit = true;
      if (hit) { t.fresh = REST; dirty.add(t); list(t, Math.max(0, from - i * N - 1), Math.min(N - 1, to - i * N), Math.max(0, up - j * N - 1), Math.min(N - 1, down - j * N)); }
    }
  }
  /** Dopisuje oczka, ktore wlasnie sie zmienily. Listy tylko rosna, wiec karta dostaje sam koniec. */
  function list(t, a0, a1, b0, b1) {
    const o = t.slot * NODES, q = t.slot * N * N;
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) {
      const k = o + b * W + a, n = q + b * N + a, had = quads[n]; if (had === 7) continue; const r = k + 1, d = k + W, e = d + 1;
      if (!(had & 1) && (seen[k] || seen[r] || seen[d] || seen[e])) { quads[n] |= 1; pitIndex.set([k, d, r, r, d, e], pits); pits += 6; }
      // tarcza osobno na kazdy trojkat: tam, gdzie jej nie ma, brzeg moze sie kruszyc (crater.js), bo pod spodem jest zwykly snieg
      if (!(had & 2) && Math.min(h[k], h[r], h[d]) < DUG) { quads[n] |= 2; lidIndex.set([k, d, r], lids); lids += 3; }
      if (!(had & 4) && Math.min(h[e], h[r], h[d]) < DUG) { quads[n] |= 4; lidIndex.set([r, d, e], lids); lids += 3; }
    }
  }
  const field = {
    cell, position, normal, deep, lid, pitIndex, lidIndex, NODES, tiles, dirty,
    get pits() { return pits; }, get lids() { return lids; },
    /** Ile m nad powierzchnia (minus: ponizej) jest teraz snieg w wezle najblizszym (x, z). */
    at(x, z) { const a = Math.round(x / cell), b = Math.round(z / cell), t = tile(Math.floor(a / N), Math.floor(b / N), false); return t ? h[t.slot * NODES + (b - t.j * N) * W + a - t.i * N] : 0; },
    clear() { h.fill(0, 0, tiles.length * NODES); low.fill(0, 0, tiles.length * NODES); seen.fill(0, 0, tiles.length * NODES); quads.fill(0, 0, tiles.length * N * N); slots.clear(); tiles.length = 0; dirty.clear(); pits = lids = 0; },
    /**
     * Odcisk walca z zaokraglonymi koncami od A do B, o promieniu r. mx, mz: w ktora strone jedzie (m/s), tam snieg wypycha sie najmocniej. flat: plaski spod (narta).
     * Zwraca, ile m najglebiej wszedl.
     */
    press(ax, ay, az, bx, by, bz, r, mx = 0, mz = 0, flat = false) {
      const dx = bx - ax, dz = bz - az, long = dx * dx + dz * dz, tall = by - ay, stands = long < r * r, foot = Math.min(ay, by), wide = 0.09 + 0.95 * r, R = r + wide, v = Math.hypot(mx, mz), go = Math.min(1, v / 6); let most = 0; if (v > 0.1) { mx /= v; mz /= v; }
      const mid = foot - (flat ? 0.012 : r) - height((ax + bx) / 2, (az + bz) / 2); if (mid > 0.5 + 0.8 * Math.abs(dx)) return 0; // daleko nad sniegiem
      over(Math.min(ax, bx) - R, Math.max(ax, bx) + R, Math.min(az, bz) - R, Math.max(az, bz) + R, (k, x, z, rough) => {
        const s = stands ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / long)), y = stands ? foot : ay + tall * s, px = x - ax - dx * s, pz = z - az - dz * s, d = Math.sqrt(px * px + pz * pz); if (d >= R) return false;
        const sink = base[k] - (y - (flat ? 0.012 : r)); if (sink <= 0.004) return false;
        if (d < r) { const to = (flat ? y - 0.012 : y - Math.sqrt(r * r - d * d)) - base[k] - 0.05 * Math.min(1, sink * 6) * rough * (flat ? 0.3 : 1); if (to < h[k]) { h[k] = to; seen[k] = 1; most = Math.max(most, -to); return true; } return false; }
        if (h[k] < DUG) return false; // juz wykopane
        const u = (d - r) / wide, ahead = d > 1e-4 ? (px * mx + pz * mz) / d : 0, pile = Math.min(0.2, 0.5 * sink) * Math.min(1, 0.35 + u * 5) * (1 - u) ** 1.6 * (0.5 + 1.1 * rough) * (1 + go * (0.35 * (1 - Math.abs(ahead)) + 0.5 * Math.max(0, ahead))), to = d < r + 1.6 * cell ? Math.max(0.016, pile) : pile;
        if (to < 0.006 || to <= h[k]) return false; h[k] = to; seen[k] = 1; return true;
      });
      return most;
    },
    /** Dowolny ksztalt: shape(x, z, rough) -> m nad powierzchnia (minus: ponizej) albo 0, gdy go tu nie ma. */
    carve(x0, x1, z0, z1, shape) {
      over(x0, x1, z0, z1, (k, x, z, rough) => { const to = shape(x, z, rough); if (!to || (to > 0 ? h[k] < DUG || to <= h[k] : to >= h[k])) return false; h[k] = to; seen[k] = 1; return true; });
    },
    /** Swieze brzegi osypuja sie, dopoki nie sa dosc lagodne. */
    settle(dt) {
      const live = tiles.filter((t) => t.fresh > 0); if (!live.length || dt <= 0) return; const limit = STEEP * cell, k = Math.min(0.4, 9 * dt);
      for (const t of live) {
        t.fresh -= dt; const o = t.slot * NODES; let moved = false;
        for (let b = 0; b < W; b++) for (let a = 0; a < W; a++) {
          const i = o + b * W + a; if (!seen[i]) continue;
          for (let way = 0; way < 2; way++) {
            if (way ? b === N : a === N) continue; const n = i + (way ? W : 1), d = h[i] - h[n], over_ = Math.abs(d) - limit; if (over_ <= 0.004) continue;
            const m = Math.sign(d) * over_ * 0.5 * k; h[i] -= m; h[n] += m; seen[n] = 1; moved = true;
          }
        }
        if (moved) { t.moved = true; dirty.add(t); }
      }
      for (const t of live) if (t.moved) { join(t); }
      for (const t of live) if (t.moved) { t.moved = false; list(t, 0, N - 1, 0, N - 1); }
    },
    /** Przelicza wierzcholki i normalne zmienionych kafelkow. each(slot) dla kazdego z nich. */
    flush(each) {
      for (const t of dirty) {
        const o = t.slot * NODES, [w, e, n, s] = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([i, j]) => tile(t.i + i, t.j + j, false));
        const y = (k) => base[k] + h[k];
        for (let b = 0; b < W; b++) for (let a = 0; a < W; a++) {
          const k = o + b * W + a; position[k * 3 + 1] = base[k] + h[k]; deep[k * 3] = Math.max(0, -h[k]); deep[k * 3 + 1] = Math.max(0, h[k]);
          const l = a > 0 ? y(k - 1) : w ? y(w.slot * NODES + b * W + N - 1) : 2 * y(k) - y(k + 1), r = a < N ? y(k + 1) : e ? y(e.slot * NODES + b * W + 1) : 2 * y(k) - y(k - 1), u = b > 0 ? y(k - W) : n ? y(n.slot * NODES + (N - 1) * W + a) : 2 * y(k) - y(k + W), d = b < N ? y(k + W) : s ? y(s.slot * NODES + W + a) : 2 * y(k) - y(k - W);
          const nx = (l - r) / (2 * cell), nz = (u - d) / (2 * cell), len = Math.sqrt(nx * nx + 1 + nz * nz); normal[k * 3] = nx / len; normal[k * 3 + 1] = 1 / len; normal[k * 3 + 2] = nz / len;
        }
        each?.(t.slot);
      }
      dirty.clear();
    },
  };
  /** Wspolny brzeg dwoch kafelkow musi miec jedna wysokosc: po osypaniu bierze srednia. Najpierw w poprzek, potem wzdluz, wiec narozniki tez sie zgadzaja. */
  function join(t) {
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = tile(t.i + i, t.j + j, false); if (!n) continue; const [p, q] = i + j > 0 ? [t, n] : [n, t], a = p.slot * NODES, b = q.slot * NODES; let any = false;
      for (let m = 0; m < W; m++) { const k = i ? a + m * W + N : a + N * W + m, l = i ? b + m * W : b + m; if (h[k] !== h[l] || seen[k] !== seen[l]) { h[k] = h[l] = (h[k] + h[l]) / 2; seen[k] = seen[l] = 1; any = true; } }
      if (any) { dirty.add(n); n.fresh = Math.max(n.fresh, 0.2); list(n, 0, N - 1, 0, N - 1); }
    }
  }
  return field;
}
