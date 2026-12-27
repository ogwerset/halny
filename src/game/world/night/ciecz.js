// Gesta ciecz z czastek: ruch (lepkosprezysta relaksacja gestosci, Clavet i in. 2005) i gladka powierzchnia rozpieta na czastkach (surface nets). Same tablice, bez rysowania i bez losowania.

/** Kapsula: [ax, ay, az, bx, by, bz, promien]. -> [odleglosc od osi, polozenie na osi 0-1, nx, ny, nz] */
function toCapsule(c, x, y, z, out) {
  const ux = c[3] - c[0], uy = c[4] - c[1], uz = c[5] - c[2], k = Math.min(1, Math.max(0, ((x - c[0]) * ux + (y - c[1]) * uy + (z - c[2]) * uz) / (ux * ux + uy * uy + uz * uz || 1))), dx = x - c[0] - ux * k, dy = y - c[1] - uy * k, dz = z - c[2] - uz * k, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
  out[0] = d; out[1] = k; out[2] = dx / d; out[3] = dy / d; out[4] = dz / d; return out;
}

/**
 * spots i speeds: polozenia i predkosci na starcie (po trzy liczby), h: zasieg sasiedztwa (m), body: kapsuly ciala, floor: wysokosc sniegu.
 * thick: lepkosc, stick: ile predkosci wzdluz ciala znika na sekunde. step(dt) przesuwa wszystko, on[i]: ktorej kapsuly trzyma sie czastka (-1: zadnej, -2: lezy na sniegu).
 */
export function createCiecz({ spots, speeds, h = 0.06, body = [], floor = 0, thick = 9, stick = 16, slip = 0.1 }) {
  const n = spots.length / 3, x = Float32Array.from(spots), v = Float32Array.from(speeds), was = new Float32Array(n * 3), on = new Int8Array(n).fill(-1), cells = new Map(), next = new Int32Array(n), hit = new Float32Array(5), pairs = [], REST = 5.5, G = 9.81, wetted = new Float32Array(n);
  const id = (i) => ((Math.floor(x[i * 3] / h) + 512) * 1048576 + (Math.floor(x[i * 3 + 1] / h) + 512) * 1024 + Math.floor(x[i * 3 + 2] / h) + 512);
  function neighbours() {
    cells.clear(); pairs.length = 0; for (let i = 0; i < n; i++) { const k = id(i); next[i] = cells.get(k) ?? -1; cells.set(k, i); }
    for (let i = 0; i < n; i++) { const k = id(i); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (let j = cells.get(k + a * 1048576 + b * 1024 + c) ?? -1; j >= 0; j = next[j]) if (j < i) { const dx = x[j * 3] - x[i * 3], dy = x[j * 3 + 1] - x[i * 3 + 1], dz = x[j * 3 + 2] - x[i * 3 + 2], d = dx * dx + dy * dy + dz * dz; if (d < h * h) pairs.push(i, j); } }
  }
  const dense = new Float32Array(n), close = new Float32Array(n);
  function step(dt) {
    neighbours();
    for (let p = 0; p < pairs.length; p += 2) { // lepkosc: sasiedzi wyrownuja predkosci
      const i = pairs[p] * 3, j = pairs[p + 1] * 3, dx = x[j] - x[i], dy = x[j + 1] - x[i + 1], dz = x[j + 2] - x[i + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, k = Math.min(0.5, (1 - d / h) * thick * dt * 0.5);
      for (let a = 0; a < 3; a++) { const u = (v[i + a] - v[j + a]) * k; v[i + a] -= u; v[j + a] += u; }
    }
    for (let i = 0; i < n * 3; i += 3) { const s = i / 3, held = on[s] >= 0 ? 0.24 : 1; v[i + 1] -= G * held * dt; if (on[s] === -2) { const k = Math.exp(-dt / slip); v[i] *= k; v[i + 2] *= k; } for (let a = 0; a < 3; a++) { was[i + a] = x[i + a]; x[i + a] += v[i + a] * dt; } }
    dense.fill(0); close.fill(0);
    for (let p = 0; p < pairs.length; p += 2) { const i = pairs[p], j = pairs[p + 1], d = Math.sqrt((x[j * 3] - x[i * 3]) ** 2 + (x[j * 3 + 1] - x[i * 3 + 1]) ** 2 + (x[j * 3 + 2] - x[i * 3 + 2]) ** 2), q = 1 - d / h; if (q > 0) { dense[i] += q * q; dense[j] += q * q; close[i] += q * q * q; close[j] += q * q * q; } }
    for (let p = 0; p < pairs.length; p += 2) {
      const i = pairs[p], j = pairs[p + 1], dx = x[j * 3] - x[i * 3], dy = x[j * 3 + 1] - x[i * 3 + 1], dz = x[j * 3 + 2] - x[i * 3 + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, q = 1 - d / h; if (q <= 0) continue;
      const push = Math.max(-0.0011, Math.min(0.004, dt * dt * (55 * (dense[i] + dense[j] - 2 * REST) * q * 0.5 + 330 * (close[i] + close[j]) * q * q * 0.5) * h)) * 0.5 / d;
      x[i * 3] -= dx * push; x[i * 3 + 1] -= dy * push; x[i * 3 + 2] -= dz * push; x[j * 3] += dx * push; x[j * 3 + 1] += dy * push; x[j * 3 + 2] += dz * push;
    }
    for (let i = 0; i < n; i++) {
      const o = i * 3; let held = -1;
      for (let c = 0; c < body.length; c++) { const cap = body[c]; toCapsule(cap, x[o], x[o + 1], x[o + 2], hit); const deep = cap[6] + 0.012 - hit[0]; if (deep > -0.016) held = c; if (deep > 0) { x[o] += hit[2] * deep; x[o + 1] += hit[3] * deep; x[o + 2] += hit[4] * deep; } }
      if (x[o + 1] < floor + 0.012) { x[o + 1] = floor + 0.012; held = -2; }
      for (let a = 0; a < 3; a++) v[o + a] = Math.max(-14, Math.min(14, (x[o + a] - was[o + a]) / dt));
      if (held >= 0) { wetted[i] += dt; const k = Math.exp(-stick * dt * (0.45 + 0.9 * ((i * 0.618) % 1))); v[o] *= k; v[o + 1] *= k; v[o + 2] *= k; } on[i] = held;
    }
  }
  return { n, x, v, on, step };
}

/** Ciecz wylana z wiadra: walec czastek w jego wnetrzu z predkoscia zamachu. mouth: srodek, way: kierunek lotu (jednostkowy), fast: m/s. */
export function zWiadra({ many, mouth, way, fast, r = 0.145, long = 0.27 }) {
  const spots = [], speeds = [], hash = (k) => { const s = Math.sin(k * 127.1 + 9.3) * 43758.5453; return s - Math.floor(s); }, side = [-way[2], 0, way[0]], l = Math.hypot(side[0], side[2]) || 1; side[0] /= l; side[2] /= l; const up = [way[1] * side[2] - 0, way[2] * side[0] - way[0] * side[2], -way[1] * side[0]];
  for (let i = 0; i < many; i++) {
    const a = i * 2.39996, q = r * Math.sqrt((i + 0.5) / many), z = (hash(i) - 0.5) * long, c = Math.cos(a) * q, s = Math.sin(a) * q, k = 1 + 0.75 * (z / long) + 0.1 * (hash(i + 0.5) - 0.5), fan = 2.6 * (0.5 + z / long) + 0.8;
    for (let n = 0; n < 3; n++) { spots.push(mouth[n] + side[n] * c + up[n] * s + way[n] * z); speeds.push(way[n] * fast * k + side[n] * c * fan * 2.2 + up[n] * s * fan * 1.5 + (hash(i * 3 + n) - 0.5) * 0.5); }
  }
  return { spots, speeds };
}

const pola = new Map(); // te same pola robocze dla wszystkich powierzchni o tym samym pudle: licza sie jedna po drugiej
function pole(X, Y, Z) { const key = `${X}|${Y}|${Z}`; if (!pola.has(key)) pola.set(key, { field: new Float32Array(X * Y * Z), spot: new Int32Array(X * Y * Z).fill(-1), touched: new Int32Array(X * Y * Z), many: 0 }); return pola.get(key); }
/**
 * Powierzchnia rozpieta na kulach. size: [x, y, z] w metrach, cell: oczko siatki, most: ile wierzcholkow najwyzej.
 * build(kule, ile, poczatek, flat, tilt): kule to po cztery liczby [x, y, z, promien], flat: ile razy kazda jest nizsza niz szersza (kaluza), tilt: spadek stoku; siatka jest wtedy pochylona razem z nim, bo na poziomej cienka kaluza robi schodki. -> liczba indeksow; position, normal, index gotowe do karty.
 */
export function createPowierzchnia({ size, cell, most = 24000 }) {
  const [X, Y, Z] = size.map((s) => Math.ceil(s / cell) + 3), work = pole(X, Y, Z), { field, spot, touched } = work, position = new Float32Array(most * 3), normal = new Float32Array(most * 3), index = new Uint32Array(most * 6), SX = 1, SY = X, SZ = X * Y, ISO = 0.32;
  const CORNER = [0, SX, SY, SX + SY, SZ, SX + SZ, SY + SZ, SX + SY + SZ], v = new Float32Array(8); let vertices = 0;
  return {
    position, normal, index, get vertices() { return vertices; },
    build(balls, count, [ox, oy, oz], flat = null, tilt = 0) {
      let many = 0, tri = 0; for (let i = 0; i < work.many; i++) { field[touched[i]] = 0; spot[touched[i]] = -1; } vertices = 0;
      for (let b = 0; b < count; b++) {
        const r = balls[b * 4 + 3]; if (r <= 0) continue; const R = r * 1.9, cx = (balls[b * 4] - ox) / cell, cy = (balls[b * 4 + 1] - oy + tilt * (balls[b * 4] - ox)) / cell, cz = (balls[b * 4 + 2] - oz) / cell, w = R / cell, sq = flat ? flat[b] : 1, lie = sq > 1.01 ? 0 : tilt, tall = w / sq + Math.abs(lie) * w, i0 = Math.ceil(cx - w), i1 = Math.floor(cx + w), j0 = Math.max(1, Math.ceil(cy - tall)), j1 = Math.min(Y - 2, Math.floor(cy + tall)), k0 = Math.ceil(cz - w), k1 = Math.floor(cz + w);
        if (i0 < 1 || i1 > X - 2 || k0 < 1 || k1 > Z - 2) continue; const inv = 1 / (w * w);
        for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) { const far = (k - cz) ** 2; for (let i = i0; i <= i1; i++) { const up = (j - cy - lie * (i - cx)) * sq, q = 1 - ((i - cx) ** 2 + up * up + far) * inv; if (q <= 0) continue; const o = i + j * SY + k * SZ; if (field[o] === 0) touched[many++] = o; field[o] += q * q * q; } }
      }
      const inner = many;
      // wierzcholek w kazdym oczku, przez ktore przechodzi powierzchnia; oczko siega o jeden w dol poza dotkniete punkty
      for (let t = 0; t < inner; t++) for (let c = 0; c < 8; c++) {
        const o = touched[t] - CORNER[c]; if (o < 0 || spot[o] !== -1) continue; let mask = 0; for (let e = 0; e < 8; e++) { v[e] = field[o + CORNER[e]] - ISO; if (v[e] > 0) mask |= 1 << e; } if (field[o] === 0) { field[o] = 1e-20; touched[many++] = o; } if (mask === 0 || mask === 255 || vertices >= most) { spot[o] = -2; continue; }
        let sx = 0, sy = 0, sz = 0, edges = 0; const edge = (a, b, axis) => { if ((v[a] > 0) === (v[b] > 0)) return; const k = v[a] / (v[a] - v[b]); sx += (a & 1) + (axis === 0 ? k : 0); sy += ((a >> 1) & 1) + (axis === 1 ? k : 0); sz += (a >> 2) + (axis === 2 ? k : 0); edges++; };
        edge(0, 1, 0); edge(2, 3, 0); edge(4, 5, 0); edge(6, 7, 0); edge(0, 2, 1); edge(1, 3, 1); edge(4, 6, 1); edge(5, 7, 1); edge(0, 4, 2); edge(1, 5, 2); edge(2, 6, 2); edge(3, 7, 2);
        sx /= edges; sy /= edges; sz /= edges; const k = Math.floor(o / SZ), j = Math.floor((o - k * SZ) / SY), i = o - k * SZ - j * SY, at = vertices * 3; position[at] = ox + (i + sx) * cell; position[at + 1] = oy + (j + sy) * cell - tilt * (i + sx) * cell; position[at + 2] = oz + (k + sz) * cell;
        const l = (a, b, q) => a + (b - a) * q, fx = l(l(v[1] - v[0], v[3] - v[2], sy), l(v[5] - v[4], v[7] - v[6], sy), sz), gy = l(l(v[2] - v[0], v[3] - v[1], sx), l(v[6] - v[4], v[7] - v[5], sx), sz), gz = l(l(v[4] - v[0], v[5] - v[1], sx), l(v[6] - v[2], v[7] - v[3], sx), sy), gx = fx + tilt * gy, len = -(Math.sqrt(gx * gx + gy * gy + gz * gz) || 1); normal[at] = gx / len; normal[at + 1] = gy / len; normal[at + 2] = gz / len; spot[o] = vertices++;
      }
      // czworokat na kazdej krawedzi siatki, ktora przecina powierzchnie
      const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0 || tri + 6 > index.length) return; if (flip) { index[tri] = a; index[tri + 1] = c; index[tri + 2] = b; index[tri + 3] = a; index[tri + 4] = d; index[tri + 5] = c; } else { index[tri] = a; index[tri + 1] = b; index[tri + 2] = c; index[tri + 3] = a; index[tri + 4] = c; index[tri + 5] = d; } tri += 6; };
      for (let t = 0; t < many; t++) {
        const o = touched[t], here = field[o] > ISO; if (o < SY + SZ + 1) continue;
        if (here !== field[o + SX] > ISO) quad(spot[o - SY - SZ], spot[o - SZ], spot[o], spot[o - SY], !here); if (here !== field[o + SY] > ISO) quad(spot[o - SX - SZ], spot[o - SX], spot[o], spot[o - SZ], !here); if (here !== field[o + SZ] > ISO) quad(spot[o - SX - SY], spot[o - SY], spot[o], spot[o - SX], !here);
      }
      work.many = many; return tri;
    },
  };
}
export { toCapsule };
