// Punkty zaczepienia: gdzie stoja maszty, wieza, trybuny i kamery. Nikt inny nie liczy tych polozen sam.
// Punkt = { x, y, z, yaw }; yaw 0 patrzy w kierunku skoku (+x), TO_RIGHT w strone +z, TO_LEFT w strone -z.
import { siteOf } from '../sites.js';
import { groundHeight } from './ground.js';

const TO_RIGHT = -Math.PI / 2, TO_LEFT = Math.PI / 2, UPHILL = Math.PI;
const MAST_GAP = 46, TV_SPACING = 85;

/** look: opis z looks.js; bez masztow nie ma ich tez tutaj. */
export function createAnchors(hill, look = null) {
  const on = (x, z, yaw, up = 0) => ({ x, y: groundHeight(hill, x, z) + up, z, yaw });
  const sides = [-1, 1], inward = (side) => (side < 0 ? TO_RIGHT : TO_LEFT);

  const masts = [];
  if (!look || look.masts) for (const side of sides) for (let x = 12; x < hill.endX; x += MAST_GAP) masts.push(on(x, side * 31, inward(side)));

  const from = hill.flatX - 25, to = hill.endX - 8;
  const site = siteOf(hill), stands = sides.map((side, i) => ({ x: (from + to) / 2, y: hill.flatY, z: side * 20, yaw: inward(side), length: to - from, rows: site.stands[i] })).filter((s) => s.rows);

  // Rozbieg i wybicie sprzed samego progu, z boku i troche wyzej (kamera 2 w planie FIS), lot z wiez co ok. 85 m, ladowanie z dolu. from: od ktorego x kamera przejmuje skoczka: nigdy na samym progu,
  // size: ile metrow wysokosci ma kadr przy skoczku, iris: przyslona pod masztami (mniej = ciemniej), edge: przyslona przy samym progu, gdzie siegaja juz lampy zeskoku.
  const lit = !look || look.masts, iris = (v) => (lit ? v : 1), count = Math.max(1, Math.round((hill.n * 0.8) / TV_SPACING)), gap = (hill.n * 0.8) / count;
  const tv = [
    { x: -1, y: 3.1, z: 10.8, yaw: TO_LEFT, from: -Infinity, size: 3.35, iris: iris(1.7), edge: 1 },
    ...Array.from({ length: count }, (_, i) => ({ x: gap * (i + 0.87), y: i ? hill.surface(gap * i) + 12 : 1, z: 52, yaw: TO_LEFT, from: i ? gap * i : 14, size: 3.4, iris: iris(0.58) })),
    { ...on(hill.n * 0.8 + Math.min(hill.n * 0.55, 90), 44, TO_LEFT, 17), from: hill.n * 0.8, size: 5.5, iris: iris(0.8) },
  ];

  for (const c of tv.slice(1)) c.y = Math.max(c.y, groundHeight(hill, c.x, c.z) + 4); // na skoczni w zlebie kamera stoi na zboczu

  const judgesX = hill.xAt(hill.K * 0.86);
  const anchors = {
    gate: { x: 0, y: 0, z: 0, yaw: 0 },
    table: { x: 0, y: 0, z: 0, yaw: 0 },
    judges: { x: judgesX, y: groundHeight(hill, judgesX, -24), z: -26, yaw: TO_RIGHT },
    coach: on(4, 14, UPHILL),
    outrun: { x: hill.flatX + 24, y: hill.flatY, z: 0, yaw: UPHILL },
    masts, stands, tv,
  };
  moveGate(anchors, hill, Math.round(hill.gates / 2));
  return anchors;
}

/** Belka jest jedynym punktem, ktory zmienia miejsce. tilt: pochylenie rozbiegu w tym miejscu (radiany, w dol), off: ile metrow wyzej belka jeszcze stoi, gdy jedzie (zjazd.js). */
export function moveGate(anchors, hill, gate, off = 0) {
  const { x, y, angle } = hill.inrunAt(hill.gateU(gate) + off);
  Object.assign(anchors.gate, { x, y, tilt: angle });
}
