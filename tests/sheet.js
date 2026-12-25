// Przeliczniki skoczni wedlug procedury z prawdziwych arkuszy, liczone na naszym pilocie.
import { pilotJump } from '../src/core/pilot.js';
import { meterValue } from '../src/core/scoring.js';

const WIND = 3, RUN = 3; // m/s i metry rozbiegu
export function sheet(hill) {
  const jump = (gate, wind = 0) => pilotJump(hill, { mean: wind, at: () => wind }, { gate }).distance, half = (hill.K + hill.HS) / 2, points = meterValue(hill.K);
  let gate = 1; while (gate < hill.gates && jump(gate) < half) gate++;
  const distance = jump(gate), less = Math.round(RUN / hill.gateStep);
  return { gate, distance, head: ((jump(gate, WIND) - distance) / WIND) * points, tail: ((distance - jump(gate, -WIND)) / WIND) * points, run: ((distance - jump(gate - less)) / (less * hill.gateStep)) * points };
}
