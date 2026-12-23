// Punkty zaczepienia: gdzie stoja maszty, wieza, trybuny i kamery. Nikt inny nie liczy tych polozen sam.
// Punkt = { x, y, z, yaw }; yaw 0 patrzy w kierunku skoku (+x), TO_RIGHT w strone +z, TO_LEFT w strone -z.
import { groundHeight } from './ground.js';

const TO_RIGHT = -Math.PI / 2, TO_LEFT = Math.PI / 2, UPHILL = Math.PI;
const MAST_GAP = 46, TV_SPACING = 170, TV_HEIGHT = 13;

export function createAnchors(hill) {
  const on = (x, z, yaw, up = 0) => ({ x, y: groundHeight(hill, x, z) + up, z, yaw });
  const sides = [-1, 1], inward = (side) => (side < 0 ? TO_RIGHT : TO_LEFT);

  const masts = [];
  for (const side of sides) for (let x = 12; x < hill.endX; x += MAST_GAP) masts.push(on(x, side * 31, inward(side)));

  const from = hill.flatX - 25, to = hill.endX - 8;
  const stands = sides.map((side) => ({ x: (from + to) / 2, y: hill.flatY, z: side * 20, yaw: inward(side), length: to - from }));

  // na gigantach stoi kilka wiez, realizator przelacza na najblizsza
  const count = Math.max(1, Math.round(hill.n / TV_SPACING)), gap = hill.n / count;
  const tv = Array.from({ length: count }, (_, i) => on(gap * (i + 0.55), 40, TO_LEFT, TV_HEIGHT));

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

/** Belka jest jedynym punktem, ktory zmienia miejsce. */
export function moveGate(anchors, hill, gate) {
  const { x, y } = hill.inrunAt(hill.gateU(gate));
  Object.assign(anchors.gate, { x, y });
}
