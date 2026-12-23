// Noty: odleglosc, styl, wiatr i belka.
import { averageWind } from './physics.js';
import { trickPoints } from './arcade.js';
import { clamp } from './hill.js';

export const FAIR_STYLE = 54; // 3 x 18: tyle zaklada odleglosc potrzebna do prowadzenia
export const meterValue = (K) => (K >= 700 ? 0.3 : K >= 250 ? 0.6 : K >= 170 ? 1.2 : K >= 100 ? 1.8 : K >= 80 ? 2 : 2.2);
const half = (v) => Math.round(v * 2) / 2;
const r1 = (v) => Math.round(v * 10) / 10;

/** Metry na 1 m/s wiatru i na 1 stopien belki. Na gigantach wiatr nie dodaje juz wiecej, wiec przelicznik ma sufit. */
const windMeters = (hill) => Math.min((hill.K - 36) / 20, 8);
const gateMeters = (hill) => hill.gateStep * Math.min(hill.K / 31, 5); // zmierzone na pilocie: npm run balance
const base = (hill) => (hill.K >= 170 ? 120 : 60);

const points = (hill, { distance, wind, gates }) => {
  const mv = meterValue(hill.K);
  return { distancePts: r1(base(hill) + (distance - hill.K) * mv), windPts: r1(-wind * windMeters(hill) * mv), gatePts: r1(gates * gateMeters(hill) * mv) };
};

/** Odleglosc, przy ktorej skok z solidnymi notami daje `total` punktow. gates: o ile belka jest nizsza od wyjsciowej. */
export function distanceFor(hill, total, { wind = 0, gates = 0, style = FAIR_STYLE } = {}) {
  const { windPts, gatePts } = points(hill, { distance: hill.K, wind, gates });
  return Math.max(0, Math.ceil((hill.K + (total - base(hill) - style - windPts - gatePts) / meterValue(hill.K)) * 2) / 2);
}

export function judgeJump(s, rng, baseGate = s.gate) {
  const { hill, tricks = [] } = s;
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
  const sorted = [...notes].sort((a, b) => a - b), style = sorted[1] + sorted[2] + sorted[3];
  const wind = averageWind(s), p = points(hill, { distance: s.distance, wind, gates: baseGate - s.gate });
  const trickPts = s.fall ? 0 : trickPoints(tricks);
  return {
    distance: s.distance, notes, dropped: [notes.indexOf(sorted[0]), notes.lastIndexOf(sorted[4])],
    style, ...p, wind,
    speed: s.takeoffSpeed * 3.6, takeoff: s.takeoff, tau: s.tau, landing: s.landing, fall: s.fall,
    airTime: s.airTime, height: s.maxHeight, impact: s.impact, landT: s.landT, sway: s.sway,
    ...(s.pro ? { power: s.power, held: s.loadT === null || s.pushT === null ? 0 : s.pushT - s.loadT, ride: s.scrape } : {}), ...(tricks.length ? { tricks: [...tricks], trickPts } : {}),
    total: r1(Math.max(0, p.distancePts + style + p.windPts + p.gatePts + trickPts)),
  };
}
