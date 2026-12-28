// Noty: odleglosc, styl, wiatr i belka.
import { averageWind } from './physics.js';
import { trickPoints } from './arcade.js';
import { clamp } from './hill.js';

export const FAIR_STYLE = 54; // 3 x 18: tyle zaklada odleglosc potrzebna do prowadzenia
export const meterValue = (K) => (K >= 700 ? 0.3 : K >= 250 ? 0.6 : K >= 170 ? 1.2 : K >= 135 ? 1.6 : K >= 100 ? 1.8 : K >= 80 ? 2 : K >= 70 ? 2.2 : K >= 60 ? 2.4 : K >= 50 ? 2.8 : 3.2);
const half = (v) => Math.round(v * 2) / 2;
const r1 = (v) => Math.round(v * 10) / 10;

/**
 * Przeliczniki jak na arkuszach FIS: punkty za 1 m/s pod narty i za metr rozbiegu, osobne dla kazdej skoczni. Liczone tak jak prawdziwe: skok w polowie miedzy K i HS
 * powtorzony przy 3 m/s i z rozbiegu krotszego o 3 m (node tools/przeliczniki.mjs, a tests/scoring.test.js pilnuje, zeby nadazaly za fizyka lotu).
 */
const SHEET = {
  'mglawy-zleb': [6, 5.2], sorholm: [8.7, 6.7], 'krucza-gran': [11.4, 7.2], 'monte-ceniza': [13.5, 5.9], 'wielki-orlik': [12.6, 5.4], przepasc: [5.6, 1.5], lodospad: [6.4, 1.6], 'koniec-swiata': [2.1, 0.5],
  'zajecza-gorka': [5.6, 6.1], 'hutniczy-garb': [6.7, 3.7], yukimine: [14.4, 5.4], 'velika-senca': [14.6, 5.9], 'hala-serowina': [15.7, 6.4], 'pig-squeal': [11.7, 5.4], 'budowa-dzokerek': [17.3, 6.4], stormvidda: [15.4, 5.8], frostafell: [20, 4.9], mossbury: [4.2, 4.8],
};
const MOST = 5; // m/s: przy wietrze ponad limit przelicznik konczy sie tutaj, inaczej upadek w orkanie wygrywalby konkurs
const TAIL = 1.5; // wiatr w plecy liczy sie poltora raza mocniej, tak jest na kazdym arkuszu
/** -> { head, tail: punkty za 1 m/s, gate: punkty za stopien belki } */
export const factors = (hill) => { const [head, run] = SHEET[hill.id]; return { head, tail: head * TAIL, gate: run * hill.gateStep }; };
/** Punkty za wiatr: pod narty odejmuje, w plecy dodaje. head: przelicznik skoczni za 1 m/s pod narty. */
export const windPoints = (head, wind) => r1(-wind * head * (wind < 0 ? TAIL : 1));
const base = (hill) => (hill.K >= 170 ? 120 : 60);

const points = (hill, { distance, wind, gates }) => {
  const mv = meterValue(hill.K);
  return { distancePts: r1(base(hill) + (distance - hill.K) * mv), windPts: windPoints(factors(hill).head, wind), gatePts: r1(gates * factors(hill).gate) };
};

/** Odleglosc, przy ktorej skok z solidnymi notami daje `total` punktow. gates: o ile belka jest nizsza od wyjsciowej. */
export function distanceFor(hill, total, { wind = 0, gates = 0, style = FAIR_STYLE } = {}) {
  const { windPts, gatePts } = points(hill, { distance: hill.K, wind, gates });
  return Math.max(0, Math.ceil((hill.K + (total - base(hill) - style - windPts - gatePts) / meterValue(hill.K)) * 2) / 2);
}

/** Skok bez punktow: 'late' nie ruszyl na zielonym, 'quit' wyszedl z gry w trakcie, 'early' wybil sie jeszcze na najezdzie. */
export const noJump = (why) => ({ distance: 0, notes: [0, 0, 0, 0, 0], dropped: [0, 4], style: 0, distancePts: 0, windPts: 0, gatePts: 0, total: 0, fall: null, void: why });

/** Kto wybil sie tak wczesnie, ze wypadl z torow (0,56 s przed progiem, czyli 11-18 m zaleznie od skoczni), ma 0 punktow i 0 metrow. Mniejszy blad tylko skraca skok. */
export function judgeJump(s, rng, baseGate = s.gate) {
  const { hill, tricks = [] } = s;
  // chwianie liczy sie na sekunde lotu, wiec dlugi lot nie kosztuje wiecej tylko dlatego, ze trwa dluzej
  const flight = clamp((s.wobble * 9 + s.deviation * 24) / Math.max(s.airTime, 1), 0, 5);
  let landing = 0;
  if (s.fall) landing = s.fall === 'balance' ? 7 : 9;
  else {
    if (s.landing === 'parallel') landing += 2.5 + 3 * s.squat; // gleboki przysiad to blad: im glebszy, tym drozszy
    // twarde ladowanie i ratowanie sie na odjezdzie
    landing += clamp((s.strain - 0.5) * 2.5, 0, 1.5) + clamp((s.sway - 0.25) * 3, 0, 2);
  }
  const notes = Array.from({ length: 5 }, () => clamp(half(19.6 - flight - landing + rng.gauss() * 0.3), 0, 20));
  const sorted = [...notes].sort((a, b) => a - b), style = sorted[1] + sorted[2] + sorted[3];
  const wind = averageWind(s), p = points(hill, { distance: s.distance, wind: s.wind?.mad ? clamp(wind, -MOST, MOST) : wind, gates: baseGate - s.gate });
  const trickPts = s.fall ? 0 : trickPoints(tricks);
  const out = {
    distance: s.distance, notes, dropped: [notes.indexOf(sorted[0]), notes.lastIndexOf(sorted[4])],
    style, ...p, wind,
    speed: s.takeoffSpeed * 3.6, takeoff: s.takeoff, tau: s.tau, landing: s.landing, fall: s.fall,
    airTime: s.airTime, height: s.maxHeight, impact: s.impact, landT: s.landT, sway: s.sway, squat: s.squat,
    ...(tricks.length ? { tricks: [...tricks], trickPts } : {}),
    total: r1(Math.max(0, p.distancePts + style + p.windPts + p.gatePts + trickPts)),
  };
  return s.fall === 'early' ? { ...out, ...noJump('early'), fall: 'early' } : out;
}
