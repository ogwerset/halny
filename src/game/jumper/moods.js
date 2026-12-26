// Zycie poza sama technika: co skoczek robi na belce i jak cieszy sie albo zlosci po skoku. Same przesuniecia celu, sprezyny z motion.js robia z tego ruch.
import { SPOTKANIE } from '../maskotka.js';
import { pose } from './poses.js';

const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** Okno od a do b z miekkim wejsciem i zejsciem w czasie e. */
const window = (t, a, b, e = 0.35) => smooth((t - a) / e) * (1 - smooth((t - b + e) / e));
const wave = (t, hz, p = 0) => Math.sin(6.283 * hz * t + p);

const CYCLE = 15; // s, po tylu powtarza sie rytual na belce
/** t: ile juz siedzi. Oddech, spojrzenie na trenera, poprawione gogle, klepniecie w kask, strzepniete rece. */
export function idle(t, out) {
  const k = t % CYCLE, breath = wave(t, 0.27);
  out.torso += breath * 1.4; out.bend += breath * 1.2; out.head += wave(t, 0.11, 1) * 2; out.yaw += wave(t, 0.07, 2) * 5;
  const coach = window(k, 1.4, 3.6), goggles = window(k, 4.4, 6.9), shake = window(k, 8.2, 9.8), slap = window(k, 11.15, 12.6, 0.36);
  out.yaw += coach * 38; out.head += coach * 6;
  const late = window(k, 4.52, 7); // lewa reka idzie za prawa
  out.eyesR = goggles; out.eyesL = late; out.cap = slap; out.fidget = wave(k, 1.7) * 0.007 * window(k, 5.1, 6.4) + Math.max(0, wave(k, 2.6)) * 0.05 * slap;
  out.head -= goggles * 9; out.torso -= goggles * 6;
  if (shake > 0) for (const s of ['L', 'R']) { out[`arm${s}`] += shake * (24 + wave(k, 4.2, s === 'L' ? 0 : 1.4) * 12); out[`fore${s}`] += shake * (26 + wave(k, 4.2, 1) * 16); out[`out${s}`] += shake * 8; }
  out.holdL *= 1 - Math.max(late, shake); out.holdR *= 1 - Math.max(goggles, shake, slap);
  out.head -= slap * 5;
  return out;
}

/** Start: rece odpychaja belke, biodra ida do przodu, potem zjazd w dol do pozycji. t: s od zwolnienia. */
export function shove(t, out) {
  const k = window(t, -0.2, 0.55, 0.3); if (k <= 0) return out;
  for (const s of ['L', 'R']) { out[`arm${s}`] -= k * 16; out[`fore${s}`] -= k * 14; out[`out${s}`] += k * 8; }
  out.torso -= k * 8; out.head += k * 6;
  return out;
}

const up = { hipY: 0.98, split: 0.06, stance: 0.11, com: 0.03 }, SIDES = ['L', 'R'], pair = (out, key, v) => { for (const s of SIDES) out[key + s] += v; };
const JOY = {
  oburacz: pose({ ...up, torso: 96, bend: 8, head: 106, arm: 142, fore: 22, out: 34, flare: 16 }),
  okrzyk: pose({ ...up, hipY: 0.9, torso: 70, bend: -6, head: 88, arm: 34, fore: 104, out: 34, flare: -6 }),
  samolot: pose({ ...up, hipY: 0.93, torso: 66, bend: 6, head: 92, arm: 8, fore: 5, out: 92, open: 1 }),
  piers: pose({ ...up, torso: 98, bend: 8, head: 104, arm: [10, 44], fore: [14, 122], out: [26, 18], flare: [0, -20] }),
  piesc: pose({ ...up, torso: 92, bend: 2, head: 96, arm: [8, 62], fore: [22, 96], out: [20, 44], flare: [0, 34] }),
  palec: pose({ ...up, torso: 96, bend: 6, head: 112, arm: [6, 164], fore: [20, 8], out: [16, 14] }),
  calus: pose({ ...up, torso: 90, bend: 2, head: 94, arm: [6, 58], fore: [18, 136], out: [16, 16], flare: [0, -8], open: 1 }),
  macha: pose({ ...up, torso: 90, bend: 2, head: 94, arm: [6, 22], fore: [18, 62], out: [18, 96], flare: [0, 74], yaw: -30, open: 0.8 }),
  klaszcze: pose({ ...up, torso: 92, bend: 3, head: 100, arm: 96, fore: 62, out: 10, flare: -40, open: 1 }),
  kiwa: pose({ ...up, torso: 86, bend: -2, head: 88, arm: [6, 26], fore: [12, 84], out: [14, 22] }),
  opuszcza: pose({ ...up, hipY: 0.96, torso: 74, bend: -12, head: 60, arm: [10, 12], fore: 6, out: 10 }),
  rozklada: pose({ ...up, torso: 90, bend: 2, head: 92, arm: 6, fore: 74, out: 30, flare: 34, open: 1, yaw: 24 }),
  zaslania: pose({ ...up, hipY: 0.96, torso: 72, bend: -12, head: 64, arm: 8, fore: 12, out: 12, eyes: [0, 1] }),
  biodra: pose({ ...up, torso: 78, bend: -8, head: 60, arm: 8, fore: 30, out: 26, waist: 1 }),
  kask: pose({ ...up, hipY: 0.97, torso: 78, bend: -8, head: 72, arm: 101, fore: 131, out: 37, flare: -16 }),
  odrzuca: pose({ ...up, torso: 84, bend: -2, head: 78, arm: [6, 40], fore: [14, 70], out: [16, 40], flare: [0, 20], yaw: 26, open: 0.7 }),
  uda: pose({ ...up, hipY: 0.92, torso: 62, bend: -12, head: 60, arm: 30, fore: 62, out: 22 }),
  kuca: pose({ ...up, hipX: -0.14, hipY: 0.6, torso: 34, bend: -22, head: 40, arm: 62, fore: 34, out: 16, stance: 0.14, com: 0.02 }),
};
/** Ruch w trakcie reakcji: t: s od linii upadku, k: jak mocno trwa (0-1). */
const PLAY = {
  oburacz(t, k, out) { const beat = wave(t, 1.6); pair(out, 'arm', beat * 9 * k); pair(out, 'fore', -beat * 12 * k); out.legR -= Math.max(0, -beat) * 0.03 * k; out.twist += wave(t, 0.5) * 8 * k; },
  // dwa mocne ciosy piesciami w dol, a potem ramiona szeroko w gore i odchylenie do tylu
  okrzyk(t, k, out) {
    const open = window(t, 1.75, 9, 0.35) * k, beat = Math.max(0, wave(t, 1.9)) * k * (1 - open); pair(out, 'fore', -beat * 46); pair(out, 'arm', beat * 14); out.torso -= beat * 10; out.legR -= beat * 0.05;
    for (const key of UP) out[key] += (JOY.oburacz[key] + (key.startsWith('out') ? 16 : key === 'torso' ? 6 : 0) - out[key]) * open; out.roll += wave(t, 1.1) * 3 * open;
  },
  samolot(t, k, out) { const lean = wave(t, 0.42); out.roll += lean * 17 * k; out.side += lean * 0.05 * k; out.yaw += lean * 14 * k; pair(out, 'arm', wave(t, 1.3) * 2 * k); },
  piers(t, k, out) { const show = window(t, 2.1, 9, 0.4) * k, beat = Math.max(0, wave(t, 2.1)) * k * (1 - show); out.armR += beat * 20; out.outR += beat * 24; for (const key of UP) out[key] += (JOY.oburacz[key] * 0.9 - out[key]) * show * (key.endsWith('R') ? 1 : 0); },
  piesc(t, k, out) { const beat = wave(t, 1.6); out.armR += beat * 16 * k; out.foreR -= beat * 12 * k; out.torso += beat * 2 * k; },
  palec(t, k, out) { const low = window(t, 2.3, 9, 0.4) * k; out.armR -= 84 * low; out.outR += 40 * low; out.yaw -= 34 * low; out.head -= 16 * low; out.armR += wave(t, 1.2) * 4 * k; },
  // dlon przy ustach i dwa razy buziak do trybun
  calus(t, k, out) { const c = (t - 0.75) % 1.5, blow = t > 0.75 ? window(c, 0.45, 1.35, 0.28) * k : 0; out.foreR -= blow * 116; out.armR += blow * 22; out.outR += blow * 42; out.yaw -= 30 * blow; },
  macha(t, k, out) { out.flareR += wave(t, 1.5) * 9 * k; out.foreR += wave(t, 1.5, 0.6) * 17 * k; },
  klaszcze(t, k, out) { const clap = Math.abs(wave(t, 1.35)); pair(out, 'out', (clap * 30 - 12) * k); pair(out, 'flare', clap * 12 * k); out.yaw += wave(t, 0.3) * 26 * k; },
  kiwa(t, k, out) { out.head -= Math.max(0, wave(t, 1.1)) * 14 * k; out.foreR += wave(t, 1.1) * 10 * k; },
  opuszcza(t, k, out) { out.yaw += wave(t, 0.9) * 16 * k; },
  rozklada(t, k, out) { const lift = window(t, 0.6, 1.9, 0.3) + window(t, 2.3, 3.6, 0.3); pair(out, 'fore', lift * 16 * k); pair(out, 'out', lift * 12 * k); out.yaw += wave(t, 0.75) * 18 * k; },
  zaslania(t, k, out) { out.yaw += wave(t, 0.7) * 10 * k; },
  biodra(t, k, out) { out.yaw += wave(t, 0.8) * 20 * k; out.head -= 6 * k * window(t, 1.6, 3, 0.4); },
  kask(t, k, out) { out.yaw += wave(t, 0.9) * 16 * k; },
  // machniecie reka: szkoda gadac
  odrzuca(t, k, out) { const c = (t - 0.5) % 1.7, up = window(c, 0, 0.75, 0.3) * k, down = window(c, 0.7, 1.15, 0.18) * k; out.armR += up * 58 - down * 30; out.foreR += up * 34 - down * 56; out.torso -= down * 7; out.head -= down * 12; },
  uda(t, k, out) { const hit = Math.max(0, wave(t, 1.5)) ** 2 * k * (t < 2.6 ? 1 : 0); pair(out, 'fore', hit * 34); pair(out, 'arm', hit * 12 - 8 * k); out.torso += hit * 9; out.head -= hit * 8; },
  kuca(t, k, out) { out.head -= wave(t, 0.5) * 5 * k; out.torso += wave(t, 0.42) * 3 * k; },
};
/** Reakcje od najgorszej do najlepszej: co skoczek ma do wyboru przy takim skoku. */
export const MOODS = [['kask', 'odrzuca', 'uda', 'kuca'], ['opuszcza', 'rozklada', 'zaslania', 'biodra'], ['macha', 'kiwa', 'klaszcze'], ['piesc', 'palec', 'calus', 'klaszcze'], ['oburacz', 'okrzyk', 'samolot', 'piers']];
/** Reakcja zalezy od odleglosci i od tego, czy skok dal prowadzenie albo rekord (goal: ile m bylo do tego trzeba). turn: ktory to skok tego zawodnika, zeby dwa razy z rzedu nie cieszyl sie tak samo. */
export function moodOf(f, hill, { turn = 0, goal = null, name = null } = {}) {
  if (name) return name; if (!hill) return 'piesc';
  const far = (f.distance - hill.K) / (hill.HS - hill.K), base = far > 0.75 ? 4 : far > 0.1 ? 3 : far > -0.9 ? 2 : far > -2.4 ? 1 : 0, level = goal && f.distance >= goal && far > -2.4 ? Math.max(base, 4) : goal && base > 2 && f.distance < goal - 0.04 * hill.HS ? 2 : base;
  return MOODS[level][turn % MOODS[level].length];
}
const WAIT = 17; // s, po tylu powtarza sie czekanie na note
/** Czeka na note: przenosi ciezar z nogi na noge, bierze sie pod boki, macha do trybun, poprawia gogle. t: s od konca reakcji. */
function rest(t, calm, out) {
  if (calm <= 0) return;
  const k = t % WAIT, lean = Math.sin(wave(t, 0.085) * 2.2), hips = Math.max(window(k, 0.5, 4.2, 0.6), window(k, 12.2, 16.4, 0.6)), greet = window(k, 5, 7.6, 0.5), fix = window(k, 9.2, 11.2, 0.4);
  out.side += calm * 0.042 * lean; out.roll -= calm * 2.6 * lean; out.twist += calm * 3 * wave(t, 0.06, 1);
  out.waistL = calm * window(k, 0.62, 4.1, 0.6) + calm * window(k, 12.35, 16.3, 0.6); out.waistR = calm * hips; out.eyesR = calm * fix; out.fidget += calm * fix * wave(k, 1.8) * 0.006; out.head -= calm * fix * 8;
  const up = calm * greet; if (up <= 0) return;
  for (const key of ['arm', 'fore', 'out', 'flare']) out[`${key}R`] += (JOY.macha[`${key}R`] - out[`${key}R`]) * up;
  out.flareR += wave(k, 1.3) * 10 * up; out.foreR += wave(k, 1.3, 0.6) * 15 * up; out.yaw -= 50 * up; out.head += 4 * up; out.open = Math.max(out.open, up);
}
// maskotka sponsora: skoczek ja obejmuje albo stoi oblany serem i nie wierzy
const TULI = pose({ ...up, torso: 92, bend: 2, head: 94, arm: [58, 60], fore: [52, 34], out: [44, -12], flare: [0, -20], yaw: 34, open: 1 }), OBLANY = pose({ ...up, hipY: 0.96, torso: 80, bend: -6, head: 62, arm: [16, 14], fore: [34, 38], out: [46, 44], flare: [10, 10], open: 1 });
function meet(out) {
  const { hug, wet, age } = SPOTKANIE; if (hug > 0) { for (const key of UP) out[key] += (TULI[key] - out[key]) * hug; out.foreL -= Math.max(0, wave(age + SPOTKANIE.t, 1.7)) * 16 * hug; out.roll += 2.5 * wave(SPOTKANIE.t, 0.9) * hug; }
  if (wet > 0) {
    const k = wet * (1 - smooth((age - 6.5) / 1.2)), shock = Math.exp(-age * 2.2), shake = window(age, 1.5, 3.1, 0.25); for (const key of UP) out[key] += (OBLANY[key] - out[key]) * k;
    out.torso += 12 * shock * k; out.head += 30 * shock * k; out.roll += 7 * shock * k; pair(out, 'out', 26 * shock * k); pair(out, 'fore', shake * wave(age, 4.4) * 16 * k); out.yaw += 24 * wave(age, 0.32) * k * (1 - shock);
  }
  return out;
}
const FROM = 0.25, TO = 3.9, UP = ['arm', 'fore', 'out', 'flare'].flatMap((n) => [`${n}L`, `${n}R`]).concat('torso', 'bend', 'head', 'yaw', 'eyesL', 'eyesR', 'waistL', 'waistR', 'open', 'legR', 'legA');
/** t: s, odkad przejechal linie upadku. Najpierw reakcja, potem stoi, oddycha i patrzy na tablice wynikow. */
export function cheer(t, f, hill, out, mood) {
  const after = smooth((t - TO) / 0.9), calm = after * smooth((3 - f.speed) / 3), tired = 1 + 1.4 * Math.exp(-Math.max(0, t - TO) / 9), breath = wave(t, 0.42) * tired;
  out.yaw += after * (34 + 5 * wave(t, 0.09)); out.head += after * 4;
  out.torso += calm * breath * 1.8; out.bend += calm * breath * 1.6; out.outL += calm * breath * 1.5; out.outR += calm * breath * 1.5; rest(t - TO + (mood?.turn ?? 0) * 6.3 % WAIT, calm, out);
  const k = smooth((t - FROM) / 0.45) * (1 - smooth((t - TO) / 0.7)); if (k <= 0) return meet(out);
  const name = moodOf(f, hill, mood), to = JOY[name];
  for (const key of UP) out[key] += (to[key] - out[key]) * k;
  PLAY[name](t, k, out);
  return meet(out);
}
