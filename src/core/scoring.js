import { averageWind } from './physics.js';
import { clamp } from './hill.js';

export const meterValue = (K) => (K >= 700 ? 0.3 : K >= 250 ? 0.6 : K >= 170 ? 1.2 : K >= 100 ? 1.8 : K >= 80 ? 2 : 2.2);
const half = (v) => Math.round(v * 2) / 2;

export function judgeJump(s, rng, baseGate = s.gate) {
  const { hill } = s;
  const mv = meterValue(hill.K);
  // chwianie liczy sie na sekunde lotu, wiec dlugi lot nie kosztuje wiecej tylko dlatego, ze trwa dluzej
  const flight = clamp((s.wobble * 9 + s.deviation * 24) / Math.max(s.airTime, 1), 0, 5);
  let landing = 0;
  if (s.fall) landing = s.fall === 'balance' ? 7 : 9;
  else {
    if (s.landing === 'parallel') landing += 2.5;
    // twarde ladowanie i ratowanie sie na odjezdzie
    landing += clamp((s.strain - 0.5) * 2.5, 0, 1.5) + clamp((s.sway - 0.25) * 3, 0, 2);
  }
  const notes = Array.from({ length: 5 }, () => clamp(half(19.6 - flight - landing + rng.gauss() * 0.3), 0, 20));
  const sorted = [...notes].sort((a, b) => a - b);
  const style = sorted[1] + sorted[2] + sorted[3];
  const distancePts = (hill.K >= 170 ? 120 : 60) + (s.distance - hill.K) * mv;
  const wind = averageWind(s);
  const windPts = -wind * ((hill.K - 36) / 20) * mv;
  const gatePts = (baseGate - s.gate) * hill.gateStep * (hill.K / 60) * mv;
  const r1 = (v) => Math.round(v * 10) / 10;
  return {
    distance: s.distance, notes, dropped: [notes.indexOf(sorted[0]), notes.lastIndexOf(sorted[4])],
    style, distancePts: r1(distancePts), windPts: r1(windPts), gatePts: r1(gatePts), wind,
    speed: s.takeoffSpeed * 3.6, takeoff: s.takeoff, tau: s.tau, landing: s.landing, fall: s.fall,
    total: r1(Math.max(0, distancePts + style + windPts + gatePts)),
  };
}
