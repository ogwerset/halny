// Geometria skoczni. Prog jest w (0, 0), x rosnie w kierunku lotu, y w gore.
const RAD = Math.PI / 180;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * Zeskok z normy FIS (construction norm 2018): steep i low to nachylenia w P i w L (stopnie), before i after to dlugosci P-K i K-L (m), R: promien u dolu przejscia.
 * P to miejsce przegiecia: wyzej bula jest wypukla, nizej stok wklesly.
 */
function landingZone({ steep, before, low, after, n, h, s, beta, beta0, R }) {
  const top = steep * RAD, end = low * RAD, r1 = before / (top - beta), r2 = after / (beta - end), tan = Math.tan(end);
  const px = n - r1 * (Math.sin(top) - Math.sin(beta)), py = -h + r1 * (Math.cos(beta) - Math.cos(top)), lx = n + r2 * (Math.sin(beta) - Math.sin(end)), ly = -h - r2 * (Math.cos(end) - Math.cos(beta));
  const long = R * tan, m0 = -Math.tan(beta0) * px, m1 = -Math.tan(top) * px;
  const arc = (x, r, x0, y0, a) => { const sin = Math.sin(a) - (x - x0) / r; return y0 - r * (Math.sqrt(1 - sin * sin) - Math.cos(a)); };
  return {
    flatX: lx + long, flatY: ly - (tan * long) / 2, px, lx,
    at(x) {
      if (x < px) { const t = x / px, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * -s + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * py + (t3 - t2) * m1; }
      if (x < n) return arc(x, r1, px, py, top);
      if (x < lx) return arc(x, r2, n, -h, beta);
      const d = x - lx; return ly - tan * (d - (d * d) / (2 * long));
    },
  };
}

export function buildHill(def) {
  const alpha = def.tableAngle * RAD;
  const gamma = def.inrunAngle * RAD;
  const beta0 = def.knollAngle * RAD;
  const beta = def.landingAngle * RAD;
  const { K, HS, tableLength: tl, inrunRadius: r, runoutRadius: R, tableHeight: s } = def;
  const arc = r * (gamma - alpha);

  // u = odleglosc od progu mierzona w gore rozbiegu
  function inrunAt(u) {
    if (u <= tl) return { x: -u * Math.cos(alpha), y: u * Math.sin(alpha), angle: alpha, curved: false };
    const phi = Math.min(gamma, alpha + (u - tl) / r);
    let x = -tl * Math.cos(alpha) - r * (Math.sin(phi) - Math.sin(alpha));
    let y = tl * Math.sin(alpha) + r * (Math.cos(alpha) - Math.cos(phi));
    const rest = u - tl - arc;
    if (rest > 0) {
      x -= rest * Math.cos(gamma);
      y += rest * Math.sin(gamma);
    }
    return { x, y, angle: phi, curved: rest <= 0 };
  }

  // Punkt K: spadek h na dlugosci poziomej n
  const n = K * Math.cos(Math.atan(def.hn));
  // Giganty: bula -> stromy srodek -> lagodna strefa ladowania. Calka z tangensa nachylenia ma postac zamknieta.
  const rampInt = (t) => (t <= 0 ? 0 : t >= 1 ? 0.5 + (t - 1) : t ** 3 - t ** 4 / 2);
  const steep = def.giant && Math.tan(def.steepAngle * RAD);
  const giantDrop = (x) => {
    const a = Math.tan(beta0), b = Math.tan(beta), k = def.knollLength, e = def.easeFrom * n;
    return a * x + (steep - a) * k * rampInt(x / k) + (b - steep) * (n - e) * rampInt((x - e) / (n - e));
  };
  const h = def.giant ? s + giantDrop(n) : n * def.hn;
  const m0 = -Math.tan(beta0) * n;
  const m1 = -Math.tan(beta) * n;
  // Profil wedlug normy FIS: do P parabola szescienna, przez P-K-L luk otwarty ku gorze, z L parabola do plaskiego wybiegu. Dalsze skoki dostaja lagodniejszy stok, a nie od razu dno
  const zone = def.zone && landingZone({ ...def.zone, n, h, s, beta, beta0, R });
  const flatX = zone ? zone.flatX : n + R * Math.sin(beta);
  const flatY = zone ? zone.flatY : -h - R * (1 - Math.cos(beta));
  const endX = flatX + def.outrun;

  function surface(x) {
    if (x <= 0) return -s;
    if (zone) return x < flatX ? zone.at(x) : flatY;
    if (x < n && def.giant) return -s - giantDrop(x);
    if (x < n) {
      const t = x / n, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * -s + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * -h + (t3 - t2) * m1;
    }
    if (x < flatX) {
      const sin = Math.sin(beta) - (x - n) / R;
      return -h - R * (Math.sqrt(1 - sin * sin) - Math.cos(beta));
    }
    return flatY;
  }
  // dodatni kat = stok opada
  const slope = (x) => Math.atan2(surface(x - 0.05) - surface(x + 0.05), 0.1);

  // Tablica odleglosci po luku zeskoku, przeskalowana tak, by punkt K byl rowno w K
  const STEP = 0.25;
  const table = [0];
  for (let x = STEP; x <= endX + STEP; x += STEP) {
    table.push(table.at(-1) + Math.hypot(STEP, surface(x) - surface(x - STEP)));
  }
  const raw = (x) => {
    const i = clamp(x / STEP, 0, table.length - 1.001);
    return lerp(table[Math.floor(i)], table[Math.floor(i) + 1], i % 1);
  };
  const scale = K / raw(n);
  // za wybiegiem teren jest plaski, wiec odleglosc rosnie dalej bez konca
  const last = (table.length - 1) * STEP;
  const distanceAt = (x) => (raw(x) + Math.max(0, x - last)) * scale;
  /** Punkt rozbiegu nad x < 0: potrzebny, gdy wiatr cofnie skoczka za prog. */
  function underU(x) {
    let lo = 0, hi = gateU(def.gates) + 6;
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (inrunAt(mid).x > x) lo = mid; else hi = mid; }
    return lo;
  }
  const inrunUnder = (x) => inrunAt(underU(x));
  /** To, na co mozna spasc: rozbieg za progiem, dalej zeskok i dolina. */
  const floor = (x) => (x < 0 ? inrunUnder(x).y : surface(x));
  const floorSlope = (x) => (x < 0 ? inrunUnder(x).angle : slope(Math.max(x, 1)));
  function xAt(distance) {
    let lo = 0, hi = Math.max(endX, (distance / scale) * 1.05);
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (distanceAt(mid) < distance) lo = mid; else hi = mid;
    }
    return lo;
  }
  const gateU = (gate) => def.baseInrun + (gate - 1) * def.gateStep;

  // linia upadku: za nia skok jest ustany
  const fallLine = def.giant ? Math.min(flatX + 8, xAt(HS) + 90) : flatX + 8;

  return {
    ...def, K, HS, fallLine, floor, floorSlope, underU, n, flatX, flatY, endX, inrunAt, surface, slope, distanceAt, xAt, gateU,
    maxU: gateU(def.gates) + 6, landingAngleRad: beta,
  };
}
