// Ruch: z migawki skoku liczy poze w kazdej chwili. Tam, gdzie fizyka zna ruch (wybicie, lot, kontakt), idzie on wprost z niej;
// reszte prowadza sprezyny, wiec cialo ma bezwladnosc i nigdy nie przeskakuje. Bez losowania: powtorka wyglada tak samo.
import { G, PRO_TUNING, TUNING } from '../../core/tuning.js';
import { KEYS, POSES, flightPose, mixPoses } from './poses.js';

const DEG = 180 / Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
/** Powolne, nierowne kolysanie -1..1. */
const drift = (t, hz, p) => (Math.sin(6.283 * hz * t + p) + 0.6 * Math.sin(6.283 * hz * 1.73 * t + p * 2.7)) / 1.6;

export const LANDING = {
  prep: 0.36,       // s od wcisniecia ladowania do gotowej pozycji
  level: 0.34,      // s przed ziemia, od ktorych narty ukladaja sie do stoku
  tails: 5,         // stopnie, o tyle tyly nart dotykaja pierwsze
  absorb: 0.19,     // s do najglebszego ugiecia nog
  hold: { telemark: 1.35, parallel: 0.95 }, // s trzymania pozycji po ladowaniu
};
/** Ile metrow uginaja sie nogi: predkosc uderzenia wytracona w czasie absorb. */
export function dipAt(impact, t) {
  const deep = Math.min(0.22, 0.19 * Math.sqrt(2 * G * impact) * LANDING.absorb), k = t / LANDING.absorb;
  return t <= 0 ? 0 : deep * k * Math.exp(1 - k);
}

/** Poza, do ktorej cialo dazy, i sprezystosc (1/s, wieksza = szybciej). */
export function aim(f, out) {
  if (f.phase === 'gate') { mixPoses(POSES.belka, POSES.belka, 0, out); return 9; }
  if (f.phase === 'inrun') {
    if (!f.pushed) { mixPoses(POSES.belka, POSES.dojazd, smooth(f.t / 0.75), out); if (f.pro) sway(f, out, smooth(f.t / 0.75)); return 12; }
    mixPoses(POSES.dojazd, POSES.wybicie, clamp((f.body / TUNING.takeoffBody) * 1.02, 0, 1), out); sway(f, out, 1 - f.pushAge / 0.2);
    return 60; // odbicie jest wprost z fizyki
  }
  if (f.fall) return fallen(f, out);
  if (f.phase === 'flight') return flying(f, out);
  return riding(f, out);
}

/** Trudne sterowanie na sniegu: cialo ucieka nad nartami w te strone, w ktora leci kropka, a trzymane wybicie wciska nizej w kolana. */
function sway(f, out, k) {
  if (!f.pro || k <= 0) return;
  out.com += f.balance * -0.07 * k; out.torso += f.balance * 9 * k; out.side += f.side * 0.07 * k; out.roll += f.side * 13 * k;
  out.outL += (Math.max(0, f.side) * 26 + 6 * Math.abs(f.balance)) * k; out.outR += (Math.max(0, -f.side) * 26 + 6 * Math.abs(f.balance)) * k;
  if (f.held === null) return;
  const down = smooth(f.held / PRO_TUNING.loadFull), tired = clamp((f.held - PRO_TUNING.loadTired) / 0.8, 0, 1);
  out.legR -= 0.06 * down; out.torso -= 4 * down; out.armL += 7 * down; out.armR += 7 * down; out.legR += 0.012 * tired * drift(f.t, 9, 0.4);
}

function flying(f, out) {
  const prep = f.landing ? clamp(f.landAge / 0.35, 0, 1) : 0;
  flightPose(f.body * DEG - prep * 40, f.vOpen, out);
  // drobne poprawki rak i barkow: reka po stronie, na ktora ucieka cialo, wychodzi szerzej
  const lost = Math.abs(f.balance) ** 1.5, live = 0.5 + 2.6 * lost + Math.min(1, Math.abs(f.windUp) / 12), side = drift(f.t, 0.45, 1.3), quick = drift(f.t, 1.35, 4.2);
  out.roll += live * 0.9 * side; out.twist += live * 0.7 * drift(f.t, 0.37, 2.2); out.tilt += live * 0.9 * drift(f.t, 0.6, 0.4); out.skew += live * 0.8 * drift(f.t, 0.52, 5.1);
  const wide = Math.abs(f.lean) * 5 + lost * 34;
  out.outL += wide + live * (2.2 * side + 1.6 * quick); out.outR += wide - live * (2.2 * side - 1.4 * drift(f.t, 1.21, 0.8));
  out.armL += f.lean * 6 + live * 2 * quick; out.armR += f.lean * 6 - live * 2 * quick;
  if (f.pro) { out.outL += Math.max(0, f.side) * 38 + Math.max(0, f.steer) * 10; out.outR += Math.max(0, -f.side) * 38 + Math.max(0, -f.steer) * 10; out.roll -= f.side * 10; out.skew += f.steer * 3; }
  if (f.trick) { mixPoses(out, POSES.salto, 1, out); return 15; }
  if (f.landing) {
    const k = smooth(f.landAge / LANDING.prep);
    mixPoses(out, POSES.siegniecie, k, out);
    // wykrok zaczyna sie jeszcze w powietrzu
    if (f.landing === 'telemark') mixPoses(out, POSES.telemark, 0.42 * k * smooth(1 - f.ttg / 0.24), out);
  }
  return f.air < 0.25 ? mix(60, 20, f.air / 0.25) : 20;
}

function riding(f, out) {
  const t = f.landedT, telemark = f.landing === 'telemark', hold = LANDING.hold[f.landing] ?? 0.9;
  const landed = POSES[telemark ? 'telemark' : 'dwieNogi'];
  mixPoses(landed, POSES.luz, smooth((t - hold) / 0.75), out);
  const brake = smooth((0.05 - f.slope) / 0.05) * smooth((f.speed - 1.2) / 3) * smooth((t - hold) / 0.8);
  if (brake > 0) mixPoses(out, POSES.hamowanie, brake, out);
  // cialo przejmuje uderzenie: tulow kladzie sie do przodu, rece opadaja i wracaja
  const hit = dipAt(f.impact, t - 0.03) * (1 - smooth((t - 0.7) / 0.4));
  out.torso -= hit * (telemark ? 34 : 60); out.head -= hit * 14; out.outL -= hit * 46; out.outR -= hit * 40; out.armL += hit * 30; out.armR += hit * 24;
  // przeciazenie w przejsciu na wybieg
  out.legR -= clamp(f.load - 1, 0, 1.4) * 0.07 * smooth((t - 0.6) / 0.5);
  // ratowanie rownowagi: ciezar ucieka w strone zachwiania, rece kontruja
  const b = f.safe ? 0 : f.balance, tilt = Math.abs(b);
  out.com -= b * 0.16; out.torso += b * 16; out.roll += b * 9 * drift(t, 0.8, 1); out.outL += tilt * (26 + 22 * drift(t, 1.5, 0.3)); out.outR += tilt * (26 + 22 * drift(t, 1.4, 2.6)); out.armL -= b * 40; out.armR -= b * 34;
  out.outL += 2.5 * drift(t, 0.7, 0.9); out.outR += 2.5 * drift(t, 0.63, 3.1); out.roll += 0.8 * drift(t, 0.5, 2);
  if (f.pro && !f.safe) sway(f, out, 1.5);
  // radosc po linii upadku, tylko gdy skok sie udal
  if (f.safe) { const cheer = smooth((t - 3.4) / 0.5) * (1 - smooth((t - 6.2) / 0.7)); if (cheer > 0) for (const key of ['armL', 'armR', 'foreL', 'foreR', 'outL', 'outR', 'torso', 'head']) out[key] = mix(out[key], POSES.radosc[key] + (key === 'foreR' ? 26 * Math.sin(t * 9) : 0), cheer); }
  return t < 0.5 ? 24 : t < hold ? 15 : 7;
}

function fallen(f, out) {
  const { t, dir } = f.fall, rest = f.phase === 'crash' ? smooth((f.landedT - 0.5) / 1.4) * (1 - smooth((f.speed - 6) / 10) * 0.6) : 0, wild = 1 - rest;
  mixPoses(POSES.machanie, POSES.lezy, rest, out);
  const swing = (hz, p) => wild * drift(t, hz, p + dir);
  out.armL += 75 * swing(1.5, 0.4); out.armR += 75 * swing(1.7, 2.9); out.outL += 26 * swing(1.2, 1.1); out.outR += 26 * swing(1.3, 4); out.foreL += 24 + 24 * swing(1.9, 2); out.foreR += 24 + 24 * swing(1.8, 5);
  out.legR -= 0.16 + 0.16 * swing(1.1, 3.3); out.legA += 5 - 8 * swing(0.9, 0.7); out.torso += 16 * swing(1, 5.2) - dir * 10 * wild; out.split = 0.34 * swing(1.05, 1.9); out.skew += 9 * swing(0.8, 3); out.tilt += 8 * swing(0.9, 2);
  return f.phase === 'crash' ? 14 : 9;
}

/** Katy ukladu ciala i nart do poziomu (stopnie), wprost ze stanu skoku. */
function axes(f) {
  const down = -f.slope * DEG, pitch = f.pitch * DEG;
  if (f.fall || f.phase !== 'flight') return { phi: pitch, ski: pitch };
  if (!f.landing) return { phi: pitch, ski: pitch };
  const near = smooth(1 - f.ttg / LANDING.level), k = near * smooth(f.landAge / 0.2);
  return { phi: mix(pitch, down, Math.max(k, 0.55 * smooth(f.landAge / LANDING.prep))), ski: mix(pitch, down + LANDING.tails, k) };
}

export function createMotion() {
  const goal = {}, speed = {}, pose = { ...POSES.belka, phi: 0, ski: 0, dip: 0, grip: 0 };
  let phase = null, tails = 0, phiSpeed = 0; // tails: o ile stopni narty odstaja jeszcze od docelowego kata
  for (const key of KEYS) speed[key] = 0;
  /** Sprezyna z tlumieniem krytycznym, dokladna dla kazdego dt. */
  const spring = (x, v, to, w, dt) => { const d = x - to, e = Math.exp(-w * dt), j = (v + w * d) * dt; return [to + (d + j) * e, (v - w * j) * e]; };
  const ground = (f) => f.phase !== 'flight' && !f.fall;

  function finish(f, dt) {
    const { phi, ski } = axes(f), before = phase; phase = f.phase;
    if (ground(f) || f.fall) {
      // po dotknieciu tylami narty klada sie na snieg, a uklad ciala dochodzi do stoku
      if (before === 'flight' && !f.fall) { tails = clamp(pose.ski - ski, -4, 12); }
      tails *= Math.exp(-dt / 0.028);
      pose.ski = ski + tails;
      if (f.phase === 'outrun' && f.landedT < 0.6) [pose.phi, phiSpeed] = spring(pose.phi, phiSpeed, phi, 26, dt); else { pose.phi = f.fall ? phi : mix(pose.phi, phi, Math.min(1, dt * 30)); phiSpeed = 0; }
      if (f.phase === 'inrun' || f.phase === 'gate') pose.phi = phi;
    } else {
      // za progiem dzioby unosza sie w ulamku sekundy, a nie w jednej klatce
      if (before === 'inrun') tails = clamp(pose.ski - ski, -30, 0);
      tails *= Math.exp(-dt / 0.05);
      pose.ski = ski + tails; [pose.phi, phiSpeed] = spring(pose.phi, phiSpeed, phi + tails * 0.5, 40, dt);
    }
    pose.dip = f.phase === 'outrun' ? dipAt(f.impact, f.landedT) * (1 - smooth((f.landedT - 0.7) / 0.5)) : 0;
    // drzenie nog na lodzie
    if (f.phase === 'inrun') pose.dip += 0.0035 * Math.min(1.3, f.speed / 26) * drift(f.t, 7.3, 0.6) + clamp(f.load - 1, 0, 1) * (f.pushed ? 0 : 0.02);
    pose.grip = f.phase === 'inrun' ? smooth(f.t / 0.8) * (f.pushed ? 1 - smooth(f.pushAge / 0.1) : 1) : f.phase === 'outrun' ? smooth(f.landedT / 0.22) : 0;
    return pose;
  }
  return {
    pose,
    update(dt, f) {
      const w = aim(f, goal);
      if (dt > 0) for (const key of KEYS) [pose[key], speed[key]] = spring(pose[key], speed[key], goal[key], w, dt);
      return finish(f, dt);
    },
    snap(f) {
      aim(f, goal);
      for (const key of KEYS) { pose[key] = goal[key]; speed[key] = 0; }
      const { phi, ski } = axes(f);
      pose.phi = phi; pose.ski = ski; phiSpeed = 0; tails = 0; phase = f.phase;
      return finish(f, 0);
    },
  };
}
