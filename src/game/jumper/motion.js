// Ruch: z migawki skoku liczy poze w kazdej chwili. Tam, gdzie fizyka zna ruch (wybicie, lot, kontakt), idzie on wprost z niej;
// reszte prowadza sprezyny, wiec cialo ma bezwladnosc i nigdy nie przeskakuje. Bez losowania: powtorka wyglada tak samo.
import { TUNING } from '../../core/tuning.js';
import { SPOTKANIE } from '../maskotka.js';
import { cheer, idle, shove } from './moods.js';
import { FIGURE, KEYS, POSES, flightPose, mixPoses } from './poses.js';

const DEG = 180 / Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
/** Powolne, nierowne kolysanie -1..1. */
const drift = (t, hz, p) => (Math.sin(6.283 * hz * t + p) + 0.6 * Math.sin(6.283 * hz * 1.73 * t + p * 2.7)) / 1.6;

const SIT = 0.18, FLOOR = 0.42, SQUAT = [0.2, 0.46]; // m od kostki do biodra przy najglebszym zgieciu; SQUAT: od jakiego ugiecia nog skoczek zaczyna kucac calym cialem i przy jakim kuca do konca
export const LANDING = {
  prep: 0.36,       // s od wcisniecia ladowania do gotowej pozycji
  level: 0.34,      // s przed ziemia, od ktorych cialo ustawia sie do stoku; narty prowadzi core/ski.js
  hold: { telemark: 1.35, parallel: 0.95 }, // s trzymania pozycji po ladowaniu
};
/**
 * W locie kazda czesc ciala ma wlasna bezwladnosc: [jak szybko dochodzi (1/s), tlumienie]. Narty i nogi prowadzi prad, wiec sa pierwsze, tulow idzie za nimi,
 * a rece doganiaja reszte ostatnie, lekko przebiegaja i wracaja. Lewa i prawa nie sa rowne, wiec nigdy nie ruszaja sie jak jedna.
 */
const LIMBS = { torso: [15, 0.85], bend: [13, 0.75], head: [17, 1], yaw: [10, 1], roll: [9, 0.7], twist: [8, 0.7], tilt: [8, 0.75], side: [9, 0.8], v: [30, 1], skew: [30, 1], edge: [20, 0.9] };
for (const [side, k] of [['L', 1], ['R', 1.13]]) Object.assign(LIMBS, { [`arm${side}`]: [11 * k, 0.6], [`out${side}`]: [10 * k, 0.58], [`fore${side}`]: [13 * k, 0.6], [`flare${side}`]: [10 * k, 0.7] });
/** Miekka granica: male wychylenia bez zmian, duze nie przechodza za m. */
const soft = (x, m) => m * Math.tanh(x / m);

/** Poza, do ktorej cialo dazy, i sprezystosc (1/s, wieksza = szybciej). rest: ile juz siedzi na belce, glad: ile minelo od linii upadku, hill: do reakcji po skoku. */
export function aim(f, out, { rest = 0, glad = 0, hill = null, mood = null } = {}) {
  if (f.phase === 'gate') { mixPoses(POSES.belka, POSES.belka, 0, out); idle(rest, out); return 9; }
  if (f.phase === 'inrun') {
    const sit = smooth(f.t / 0.75);
    if (!f.pushed) { mixPoses(POSES.belka, f.held === null ? POSES.wysoko : POSES.dojazd, sit, out); shove(f.t, out); sway(f, out, sit); return 12; }
    mixPoses(POSES.dojazd, POSES.wybicie, clamp((f.body / TUNING.takeoffBody) * 1.02, 0, 1), out); sway(f, out, 1 - f.pushAge / 0.2);
    // za wczesnie: stol sie nie konczy, narty wypadaja z torow, a rece mloca powietrze
    const late = smooth((f.pushAge - TUNING.pushIdeal - 0.04) / 0.22); if (late > 0) {
      out.outL += late * (62 + 26 * Math.sin(f.t * 17)); out.outR += late * (70 + 26 * Math.sin(f.t * 17 + 2)); out.armL += late * 50 * Math.sin(f.t * 15); out.armR += late * 50 * Math.sin(f.t * 15 + 2.4);
      out.torso += late * 16; out.roll += late * 12 * Math.sin(f.t * 9); out.skew += late * 7; out.legR -= late * 0.1; return 26;
    }
    return 60; // odbicie jest wprost z fizyki
  }
  if (f.phase === 'flight') return flying(f, out);
  return riding(f, out, hill, glad, mood);
}

/** Trudne sterowanie na sniegu: cialo ucieka nad nartami w te strone, w ktora ciagnie je gracz. */
function sway(f, out, k) {
  if (!f.pro || k <= 0) return;
  out.com += f.balance * -0.07 * k; out.torso += f.balance * 9 * k; out.side += f.side * 0.07 * k; out.roll += f.side * 13 * k;
  out.outL += (Math.max(0, f.side) * 26 + 6 * Math.abs(f.balance)) * k; out.outR += (Math.max(0, -f.side) * 26 + 6 * Math.abs(f.balance)) * k;
}

function flying(f, out) {
  const prep = f.landing ? clamp(f.landAge / 0.35, 0, 1) : 0;
  flightPose(f.body * DEG - prep * 40, f.vOpen, out);
  out.v = ((f.vL + f.vR) / 2) * DEG; out.skew += ((f.vL - f.vR) / 2) * DEG; out.edge += (out.v - 16) * 0.5 * f.vOpen; // kazda narta z osobna, im szerzej, tym mocniej na krawedzi
  // pierwsza sekunda: tulow zostaje nisko, choc dzioby juz ida w gore, i cialo otwiera sie w biodrach, zanim polozy sie cale; rece na chwile odchodza od bokow
  const early = smooth(f.air / 0.14) * (1 - smooth((f.air - 0.35) / 0.95)) * clamp((f.body * DEG - 18) / 26, 0, 1) * (1 - clamp(f.balance, 0, 1)), loose = smooth(f.air / 0.12) * (1 - smooth((f.air - 0.28) / 0.6));
  out.torso -= 10 * early; out.legA -= 5 * early; out.head += 5 * early; out.outL += 6 * loose; out.outR += 5 * loose; out.armL += 4 * loose; out.armR += 5 * loose;
  // cialo caly czas szuka rownowagi: podmuch najpierw odgina tulow i rece, wiatr z boku kladzie barki, a rece kontruja. Blisko krawedzi kontruja mocno
  const lost = smooth((Math.abs(f.balance) - 0.7) / 0.35), live = 0.75 + 2.2 * lost + Math.min(1, Math.abs(f.windUp) / 12) + 0.8 * loose, side = drift(f.t, 0.45, 1.3), quick = drift(f.t, 1.35, 4.2), free = 0.3 + 0.7 * f.vOpen;
  const hit = soft(2.6 * f.rise + 1.5 * f.gust, 6) * free, lean = soft(2.4 * f.windSide, 4) * free, tip = soft(f.spin * DEG * 0.3, 7) * free, busy = Math.abs(f.balance) * (1 - lost) * 5 + soft(3 * Math.abs(f.gust), 4) * free;
  out.torso += hit * 0.75 + tip * 0.35; out.bend += hit * 0.5; out.legA -= hit * 0.25; out.head -= hit * 0.5 + tip * 0.3;
  out.roll += live * 0.9 * side + lean; out.twist += live * 0.8 * drift(f.t, 0.37, 2.2) - lean * 0.5; out.tilt += live * 0.9 * drift(f.t, 0.6, 0.4) - lean * 0.4; out.skew += live * 0.6 * drift(f.t, 0.52, 5.1);
  const wide = lost * 20;
  out.outL += wide + busy + 1.6 * lean + live * (2 * side + 1.5 * quick); out.outR += wide + busy - 1.6 * lean - live * (2 * side - 1.3 * drift(f.t, 1.21, 0.8));
  out.armL += f.lean * 6 + tip + live * 1.8 * quick; out.armR += f.lean * 6 + tip * 0.8 - live * 1.8 * drift(f.t, 1.1, 2.9);
  // prad z dolu odrywa rece od bokow i wygina plecy, prad z gory przyciska je do ciala
  const lift = clamp(f.windUp / 14, -0.6, 1.2);
  out.outL += lift * 10; out.outR += lift * 10; out.armL += Math.max(0, lift) * 9; out.armR += Math.max(0, lift) * 9; out.bend += lift * 5;
  if (f.pro) { out.outL += Math.max(0, f.side) * 38 + Math.max(0, f.steer) * 10; out.outR += Math.max(0, -f.side) * 38 + Math.max(0, -f.steer) * 10; out.roll -= f.side * 10; out.skew += f.steer * 3; }
  if (f.trick) { mixPoses(out, f.grab ? POSES.chwyt : POSES[FIGURE[f.trick]] ?? POSES.salto, 1, out); return f.grab ? 13 : 15; }
  if (f.landing) {
    const k = smooth(f.landAge / LANDING.prep);
    mixPoses(out, POSES.siegniecie, k, out);
    // wykrok zaczyna sie jeszcze w powietrzu
    if (f.landing === 'telemark') { const step = k * smooth((0.33 - f.ttg) / 0.26), { split } = out; mixPoses(out, POSES.telemark, 0.3 * step, out); out.split = mix(split, POSES.telemark.split, 0.6 * step); }
  }
  return f.air < 0.25 ? mix(60, 20, f.air / 0.25) : 20;
}

/** Jak mocno skoczek hamuje bokiem nart, 0-1. */
const skidOf = (f) => f.phase === 'outrun' ? smooth(Math.sin(f.swerve) * 1.15) * smooth(f.speed / 3.2) : 0;

function riding(f, out, hill, glad, mood) {
  const t = f.landedT, telemark = f.landing === 'telemark', hold = LANDING.hold[f.landing] ?? 0.9;
  const landed = POSES[telemark ? 'telemark' : 'dwieNogi'];
  mixPoses(landed, POSES.luz, smooth((t - hold) / 0.75), out);
  const brake = smooth((0.05 - f.slope) / 0.05) * smooth((f.speed - 1.2) / 3) * smooth((t - hold) / 0.8);
  if (brake > 0) mixPoses(out, POSES.hamowanie, brake, out);
  // w poprzek jazdy: narty na krawedziach, biodra do srodka skretu, barki prosto
  const skid = skidOf(f); if (skid > 0) { mixPoses(out, POSES.skret, skid, out); out.tilt += 24 * skid; out.side += 0.2 * skid; out.roll -= 7 * skid; }
  // cialo przejmuje uderzenie: tulow kladzie sie do przodu, rece opadaja i wracaja
  const low = smooth((f.squat ?? 0) / 0.6), hit = Math.max(0, f.dip) * (1 - smooth((t - 0.9 - 0.6 * low) / 0.5)), squat = smooth((hit - SQUAT[0]) / (SQUAT[1] - SQUAT[0]));
  out.torso -= soft(hit * (telemark ? 74 : 105), telemark ? 34 : 40); out.head -= hit * 14; out.outL -= hit * 46; out.outR -= hit * 40; out.armL += hit * 30; out.armR += hit * 24;
  // po mocnym uderzeniu siada nisko: plecy sie zaokraglaja, glowa patrzy przed siebie, rece ida szeroko i do przodu, a stopy rozjezdzaja sie, zeby kolana zmiescily sie obok klatki
  if (squat > 0) { out.torso -= (telemark ? 15 : 0) * squat; out.bend -= 10 * squat; out.head += 13 * squat; out.outL += 34 * squat; out.outR += 28 * squat; out.armL += 16 * squat; out.armR += 20 * squat; out.foreL += 12 * squat; out.foreR += 9 * squat; out.stance += (telemark ? 0.02 : 0.05) * squat; if (telemark) out.split += 0.06 * squat; }
  // przeciazenie w przejsciu na wybieg
  out.legR -= clamp(f.load - 1, 0, 1.4) * 0.07 * smooth((t - 0.6) / 0.5);
  // ratowanie rownowagi: ciezar ucieka w strone zachwiania, rece kontruja
  const b = f.safe ? 0 : f.balance, tilt = Math.abs(b);
  out.com -= b * 0.16; out.torso += b * 16; out.roll += b * 9 * drift(t, 0.8, 1); out.outL += tilt * (26 + 22 * drift(t, 1.5, 0.3)); out.outR += tilt * (26 + 22 * drift(t, 1.4, 2.6)); out.armL -= b * 40; out.armR -= b * 34;
  // rece lapia rownowage: mocno zaraz po uderzeniu, potem coraz spokojniej, a barki ida za nimi
  const busy = smooth(t / 0.18) * Math.exp(-t / 1.1);
  out.outL += (2.5 + 10 * busy) * drift(t, 1.15, 0.9); out.outR += (2.5 + 11 * busy) * drift(t, 1.02, 3.1); out.armL += 10 * busy * drift(t, 0.93, 2.2); out.armR += 12 * busy * drift(t, 1.08, 5); out.foreL += 7 * busy * drift(t, 1.3, 1); out.foreR += 7 * busy * drift(t, 1.2, 4);
  out.roll += (0.8 + 2.2 * busy) * drift(t, 0.8, 2); out.side += 0.012 * busy * drift(t, 0.8, 2);
  if (f.pro && !f.safe) sway(f, out, 1.5);
  // reakcja po linii upadku, tylko gdy skok sie udal
  if (f.safe) cheer(glad, f, hill, out, mood ?? undefined);
  return t < 0.5 ? 24 : t < hold ? 15 : SPOTKANIE.t > 3 ? (SPOTKANIE.what === 'oblewa' && SPOTKANIE.t < 5.2 ? 20 : 13) : 7; // przy maskotce reaguje szybciej, a na chlust odruchowo
}

/** Kat ukladu ciala do poziomu (stopnie), wprost ze stanu skoku. */
function axis(f) {
  const pitch = f.pitch * DEG; if (f.phase !== 'flight' || !f.landing) return pitch;
  return mix(pitch, -f.slope * DEG, Math.max(smooth(1 - f.ttg / LANDING.level) * smooth(f.landAge / 0.2), 0.55 * smooth(f.landAge / LANDING.prep)));
}

export function createMotion() {
  const goal = {}, speed = {}, pose = { ...POSES.belka, phi: 0, ski: 0, skiL: 0, skiR: 0, dip: 0, grip: 0, slid: 0 }; // ski: kat nart do poziomu, srednio i kazdej z osobna
  const info = { rest: 0, glad: 0, hill: null, mood: null };
  let phiSpeed = 0, seat = null; // seat: gdzie na rozbiegu stala belka
  for (const key of KEYS) speed[key] = 0;
  /** Sprezyna z tlumieniem krytycznym, dokladna dla kazdego dt. */
  const spring = (x, v, to, w, dt) => { const d = x - to, e = Math.exp(-w * dt), j = (v + w * d) * dt; return [to + (d + j) * e, (v - w * j) * e]; };
  /** To samo ze slabszym tlumieniem z: przebiega cel i wraca. */
  const swing = (x, v, to, w, z, dt) => {
    if (z >= 1) return spring(x, v, to, w, dt);
    const d = x - to, r = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * dt), c = Math.cos(r * dt), n = Math.sin(r * dt), k = (v + z * w * d) / r;
    return [to + e * (d * c + k * n), e * (v * c - (z * k * w + d * r) * n)];
  };

  function finish(f, dt) {
    const phi = axis(f);
    pose.skiL = f.ski.l.turn * DEG + pose.kickL; pose.skiR = f.ski.r.turn * DEG + pose.kickR; pose.ski = (pose.skiL + pose.skiR) / 2;
    if (dt === 0 || f.phase === 'inrun' || f.phase === 'gate') { pose.phi = phi; phiSpeed = 0; }
    else if (f.phase === 'flight' || (f.phase === 'outrun' && f.landedT < 0.6)) [pose.phi, phiSpeed] = spring(pose.phi, phiSpeed, phi, f.phase === 'flight' ? mix(24, 40, f.air / 0.3) : 26, dt); // za progiem i po kontakcie cialo dochodzi za nartami
    else { pose.phi = mix(pose.phi, phi, Math.min(1, dt * 30)); phiSpeed = 0; }
    // glebiej niz do FLOOR kolana sie nie zegna, wiec im nizej, tym wolniej
    const sit = f.phase === 'outrun' ? smooth((f.squat ?? 0) / 0.6) : 0, room = Math.max(0.05, pose.legR - FLOOR + SIT * sit - pose.split * 0.12);
    pose.dip = f.phase === 'outrun' ? (f.dip / (1 + Math.max(0, f.dip / room) ** 4) ** 0.25) * (1 - smooth((f.landedT - 0.9 - 0.6 * sit) / 0.6)) : 0;
    if (f.phase === 'gate' || (f.phase === 'inrun' && f.t < 0.03)) seat = f.u; pose.slid = f.phase === 'gate' ? 0 : f.phase === 'inrun' && seat !== null ? Math.abs(f.u - seat) : 9; // tyle zostawil belke za soba
    // drzenie nog na lodzie
    if (f.phase === 'inrun') pose.dip += 0.0035 * Math.min(1.3, f.speed / 26) * drift(f.t, 7.3, 0.6) + clamp(f.load - 1, 0, 1) * (f.pushed ? 0 : 0.02);
    pose.grip = f.phase === 'inrun' ? smooth(f.t / 0.8) * (f.pushed ? 1 - smooth(f.pushAge / 0.1) : 1) : f.phase === 'outrun' ? smooth(f.landedT / 0.22) : 0;
    return pose;
  }
  return {
    pose,
    update(dt, f) {
      info.rest = f.phase === 'gate' ? info.rest + dt : 0; info.glad = f.safe ? info.glad + dt : 0;
      const w = aim(f, goal, info);
      const own = f.phase === 'flight' && !f.trick ? smooth(f.air / 0.2) : 0; // na stole wszystko idzie wprost z odbicia
      if (dt > 0) for (const key of KEYS) {
        const limb = own > 0 ? LIMBS[key] : null;
        [pose[key], speed[key]] = limb ? swing(pose[key], speed[key], goal[key], mix(w, limb[0], own), mix(1, limb[1], own), dt) : spring(pose[key], speed[key], goal[key], w, dt);
      }
      return finish(f, dt);
    },
    /** hill, mood: do reakcji po skoku (moodOf w moods.js). */
    set({ hill = info.hill, mood = info.mood }) { info.hill = hill; info.mood = mood; },
    snap(f) {
      info.rest = info.glad = 0; aim(f, goal, info);
      for (const key of KEYS) { pose[key] = goal[key]; speed[key] = 0; }
      return finish(f, 0);
    },
  };
}
