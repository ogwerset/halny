// Punkty zaczepienia: gdzie stoja maszty, wieza, trybuny i kamery. Nikt inny nie liczy tych polozen sam.
// Punkt = { x, y, z, yaw }; yaw 0 patrzy w kierunku skoku (+x), TO_RIGHT w strone +z, TO_LEFT w strone -z.
import { groundHeight } from './ground.js';

const TO_RIGHT = -Math.PI / 2, TO_LEFT = Math.PI / 2, UPHILL = Math.PI;
const MAST_GAP = 46, TV_SPACING = 170, TV_HEIGHT = 13;

/** look: rodzaj sceny z themes.js; nocna ma kamery TV ustawione jak w transmisji. */
export function createAnchors(hill, look = null) {
  const on = (x, z, yaw, up = 0) => ({ x, y: groundHeight(hill, x, z) + up, z, yaw });
  const sides = [-1, 1], inward = (side) => (side < 0 ? TO_RIGHT : TO_LEFT);

  const masts = [];
  for (const side of sides) for (let x = 12; x < hill.endX; x += MAST_GAP) masts.push(on(x, side * 31, inward(side)));

  const from = hill.flatX - 25, to = hill.endX - 8;
  const stands = sides.map((side) => ({ x: (from + to) / 2, y: hill.flatY, z: side * 20, yaw: inward(side), length: to - from }));

  // na gigantach stoi kilka wiez, realizator przelacza na najblizsza
  const count = Math.max(1, Math.round(hill.n / TV_SPACING)), gap = hill.n / count;
  const tv = Array.from({ length: count }, (_, i) => on(gap * (i + 0.55), 40, TO_LEFT, TV_HEIGHT));
  // pierwsza oglada tez rozbieg: podnosi sie, az stok przestanie go zaslaniac
  for (let i = 0; i < 40 && hidden(hill, tv[0]); i++) tv[0].y += 2;

  if (look === 'night') {
    // rozbieg z bliska znad schodow, lot z wysokiej wiezy przy buli, ladowanie z dolu. size: ile metrow wysokosci ma kadr przy skoczku, iris: przyslona (mniej = ciemniej), edge: przyslona przy samym progu, gdzie siegaja juz lampy zeskoku
    const p = hill.inrunAt(31.5);
    tv.splice(0, tv.length,
      { x: p.x, y: p.y + 11, z: -11, yaw: TO_RIGHT, from: -Infinity, size: 3.35, iris: 1.7, edge: 1 },
      { x: hill.n * 0.7, y: 1, z: 52, yaw: TO_LEFT, from: 0, size: 3.4, iris: 0.58 },
      { ...on(hill.n * 1.35, 44, TO_LEFT, 17), from: hill.n * 0.8, size: 5.5, iris: 0.8 });
  }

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

/** Czy z punktu c teren zaslania ktorys kawalek rozbiegu. */
function hidden(hill, c) {
  for (let u = 0; u <= hill.maxU; u += 4) {
    const p = hill.inrunAt(u);
    for (let t = 0.05; t < 0.98; t += 0.02) if (groundHeight(hill, c.x + (p.x - c.x) * t, c.z * (1 - t)) > c.y + (p.y + 0.7 - c.y) * t) return true;
  }
  return false;
}

/** Belka jest jedynym punktem, ktory zmienia miejsce. tilt: pochylenie rozbiegu w tym miejscu (radiany, w dol). */
export function moveGate(anchors, hill, gate) {
  const { x, y, angle } = hill.inrunAt(hill.gateU(gate));
  Object.assign(anchors.gate, { x, y, tilt: angle });
}
