// Zycie poza sama technika: co skoczek robi na belce i jak cieszy sie albo zlosci po skoku. Same przesuniecia celu, sprezyny z motion.js robia z tego ruch.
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

const up = { hipY: 0.95, split: 0.08, stance: 0.15, com: 0.03 };
const JOY = {
  piesc: pose({ ...up, torso: 92, bend: 2, head: 96, arm: [8, 62], fore: [22, 96], out: [20, 44], flare: [0, 34] }),
  oburacz: pose({ ...up, torso: 96, bend: 8, head: 106, arm: 142, fore: 22, out: 34, flare: 16 }),
  macha: pose({ ...up, torso: 90, bend: 2, head: 94, arm: [6, 22], fore: [18, 62], out: [18, 96], flare: [0, 74], yaw: -30 }),
  kask: pose({ ...up, hipY: 0.93, torso: 78, bend: -8, head: 72, arm: 101, fore: 131, out: 37, flare: -16 }),
  opuszcza: pose({ ...up, hipY: 0.92, torso: 74, bend: -12, head: 60, arm: [10, 12], fore: 6, out: 10 }),
};
/** Reakcja zalezy od tego, jak daleko wyladowal: { nazwa, od ktorej sekundy, do ktorej } */
export function moodOf(f, hill) {
  if (!hill) return 'piesc';
  const far = (f.distance - hill.K) / (hill.HS - hill.K);
  return far > 0.75 ? 'oburacz' : far > 0.1 ? 'piesc' : far > -0.9 ? 'macha' : far > -2.4 ? 'opuszcza' : 'kask';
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
const FROM = 0.25, TO = 3.9, UP = ['arm', 'fore', 'out', 'flare'].flatMap((n) => [`${n}L`, `${n}R`]).concat('torso', 'bend', 'head', 'yaw');
/** t: s, odkad przejechal linie upadku. Najpierw reakcja, potem stoi, oddycha i patrzy na tablice wynikow. */
export function cheer(t, f, hill, out) {
  const after = smooth((t - TO) / 0.9), calm = after * smooth((3 - f.speed) / 3), tired = 1 + 1.4 * Math.exp(-Math.max(0, t - TO) / 9), breath = wave(t, 0.42) * tired;
  out.yaw += after * (34 + 5 * wave(t, 0.09)); out.head += after * 9;
  out.torso += calm * breath * 1.8; out.bend += calm * breath * 1.6; out.outL += calm * breath * 1.5; out.outR += calm * breath * 1.5; rest(t - TO, calm, out);
  const k = smooth((t - FROM) / 0.45) * (1 - smooth((t - TO) / 0.7)); if (k <= 0) return out;
  const name = moodOf(f, hill), to = JOY[name], beat = wave(t, 1.6);
  for (const key of UP) out[key] += (to[key] - out[key]) * k;
  if (name === 'piesc') { out.armR += beat * 16 * k; out.foreR -= beat * 12 * k; out.torso += beat * 2 * k; }
  if (name === 'oburacz') { for (const s of ['L', 'R']) { out[`arm${s}`] += beat * 9 * k; out[`fore${s}`] -= beat * 12 * k; } out.legR -= Math.max(0, -beat) * 0.03 * k; out.twist += wave(t, 0.5) * 8 * k; }
  if (name === 'macha') { out.flareR += wave(t, 1.5) * 9 * k; out.foreR += wave(t, 1.5, 0.6) * 17 * k; }
  if (name === 'opuszcza' || name === 'kask') out.yaw += wave(t, 0.9) * 16 * k;
  return out;
}
