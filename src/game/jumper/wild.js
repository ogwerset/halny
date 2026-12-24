// Odklejka: co wyprawia skoczek, gdy wiatr jest chory. Wybor wynika z tego, co sie z nim dzieje, a powtorka odgrywa zapisany plan.
// W zwyklym wietrze motion.js w ogole tu nie zaglada.
import { mixPoses, pose } from './poses.js';

const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const wave = (t, hz, p = 0) => Math.sin(6.283 * hz * t + p);
const both = (out, name, l, r = l) => { out[`${name}L`] = l; out[`${name}R`] = r; };
const P = {
  wiatraki: pose({ hipX: -0.06, hipY: 0.86, torso: 84, bend: 6, head: 88, fore: 6, stance: 0.2, v: 9 }),
  bieg: pose({ hipX: 0.02, hipY: 0.84, torso: 76, bend: 2, head: 84, fore: 84, out: 14, stance: 0.13, v: 2 }),
  superman: pose({ hipX: 0.55, hipY: 0.72, torso: 8, bend: 14, head: 46, arm: [172, 12], fore: [4, 6], out: [16, 14], stance: 0.12, v: 3 }),
  choragiewka: pose({ hipX: 0.4, hipY: 0.8, torso: 22, bend: 0, head: 48, arm: [150, 150], fore: 10, out: 26, stance: 0.12, v: 2 }),
  kulka: pose({ hipX: -0.14, hipY: 0.52, torso: 30, bend: -24, head: 52, arm: 30, fore: 70, out: -15, flare: 21, stance: 0.11, v: 0 }),
  szpagat: pose({ hipX: 0, hipY: 0.74, torso: 86, bend: 4, head: 92, arm: [20, 20], fore: 10, out: [92, 92], stance: 0.2, split: 0.62 }),
  zabka: pose({ hipX: 0.3, hipY: 0.8, torso: 24, bend: 10, head: 56, stance: 0.24, v: 12 }),
  macha: pose({ hipX: 0.04, hipY: 0.92, torso: 80, bend: 4, head: 92, arm: [6, 138], fore: [14, 34], out: [22, 46], yaw: -34, stance: 0.16, v: 8 }),
};
/** Ruch wewnatrz kazdej odklejki. t: czas skoku. */
const MOVE = {
  wiatraki(t, o) { both(o, 'arm', 60 + 100 * wave(t, 1.5), 60 + 100 * wave(t, 1.5, 3.14)); both(o, 'out', 40 + 34 * wave(t, 1.5, 1.57), 40 + 34 * wave(t, 1.5, 4.71)); o.roll += 16 * wave(t, 0.75); o.skew += 8 * wave(t, 0.75, 1); o.kick = 14 * wave(t, 1.5, 0.8); o.torso += 9 * wave(t, 0.75, 2); },
  bieg(t, o) { const s = wave(t, 1.9); o.split = 0.62 * s; o.kick = -26 * wave(t, 1.9, 1.1); both(o, 'arm', 62 * s, -62 * s); o.legR -= 0.06 * Math.abs(wave(t, 1.9, 1.57)); o.torso += 4 * wave(t, 3.8); o.tilt += 6 * s; },
  superman(t, o) { o.roll += 14 * wave(t, 0.45); o.skew += 5 * wave(t, 0.45, 0.6); o.yaw += 14 * wave(t, 0.3); o.kick = 9 * wave(t, 1.1); o.armL += 5 * wave(t, 2.2); },
  choragiewka(t, o) { o.bend += 22 * wave(t, 1.6); o.torso += 9 * wave(t, 1.6, -0.9); o.legA += 9 * wave(t, 1.6, -1.8); o.v += 6 * wave(t, 1.6, -2.4); o.kick = 8 * wave(t, 1.6, -2.8); both(o, 'arm', 150 + 14 * wave(t, 1.6, 1.2)); },
  kulka(t, o) { o.roll += 10 * wave(t, 0.9); o.head += 6 * wave(t, 2.1); o.tilt += 8 * wave(t, 0.9, 1); },
  szpagat(t, o) { o.v = 22 * wave(t, 0.8); o.stance = 0.24 + 0.1 * wave(t, 0.8); both(o, 'out', 92 + 26 * wave(t, 1.3), 92 + 26 * wave(t, 1.3, 2)); o.twist += 16 * wave(t, 0.8); o.split = 0.62 + 0.12 * wave(t, 0.8, 1); o.kick = 20 + 8 * wave(t, 0.8, 1); },
  zabka(t, o) {
    // rece: dlugi wyrzut do przodu, szeroko na boki, powrot pod brode; nogi rozchodza sie, gdy rece zagarniaja
    const k = (t * 0.62) % 1, pull = smooth((k - 0.32) / 0.34), back = smooth((k - 0.68) / 0.3), open = pull * (1 - back);
    both(o, 'arm', 168 - 70 * open - 50 * back * (1 - smooth((k - 0.94) / 0.06))); both(o, 'out', 14 + 78 * open); both(o, 'fore', 4 + 70 * back * (1 - k) * 3); o.v = 6 + 18 * open; o.stance = 0.14 + 0.18 * open; o.bend += 8 * open; o.head += 8 * open;
  },
  macha(t, o) { o.outR += 20 * wave(t, 1.8); o.foreR += 14 * wave(t, 1.8, 0.7); o.tilt += 4 * wave(t, 0.5); },
};
export const WILD = Object.keys(P);

const HOLD = 1.5, FADE = 0.4; // s: najkrocej tyle trwa jedna odklejka; tyle przejscie
/** Ktora odklejka pasuje do tej chwili. last: poprzednia, zeby sie nie powtarzaly. */
export function choose(f, last, turnOf) {
  const list = [];
  if (Math.abs(f.balance) > 0.85) list.push('wiatraki', 'szpagat');
  if (f.windUp < -5) list.push('kulka', 'wiatraki', 'bieg');
  if (f.windUp > 5) list.push('bieg', 'zabka', 'choragiewka');
  if (f.wind > 7) list.push('superman', 'choragiewka', 'zabka');
  if (f.wind < -7) list.push('bieg', 'wiatraki', 'szpagat');
  if (f.height > 22) list.push('zabka', 'macha', 'superman');
  // w chwili spokoju zadna: skoczek wraca na narty i trzyma pozycje
  const free = list.filter((n) => n !== last);
  return free.length ? free[turnOf % free.length] : null;
}

/** Stan jednego lotu. Kolejnosc odklejek zapisuje sie w planie, a powtorka odgrywa plan, zamiast wybierac od nowa. */
export function createWild() {
  let now = null, want = null, since = 0, k = 0, only = null, plan = [], at = 0, known = false, turn = 0;
  const goal = {};
  const quiet = () => { now = want = null; since = 0; k = 0; at = 0; };
  return {
    get now() { return now; },
    /** Do podgladu: zawsze ta sama odklejka. */
    show(name) { only = name; },
    /** Nowy skok. */
    clear() { quiet(); plan = []; known = false; },
    /** Ten sam skok od poczatku, czyli powtorka. */
    rewind() { quiet(); known = plan.length > 0; },
    /** Dolozona do celu lotu `out`. -> czy cos robi */
    apply(f, dt, out) {
      const free = f.phase === 'flight' && !f.landing && !f.trick && f.air >= 0.7 && f.ttg >= 0.8;
      if (known) { while (at < plan.length && f.t >= plan[at].t) { want = plan[at++].name; since = f.air; } }
      else if (free && (!want || f.air - since > HOLD)) {
        const next = only ?? choose(f, want, turn);
        if (next) turn++; // kolejka idzie dalej miedzy skokami, wiec nastepny skok zaczyna od innej
        if (next !== want) plan.push({ t: f.t, name: next });
        if (next) since = f.air;
        want = next;
      }
      if (want && free) now = want;
      k = Math.min(1, Math.max(0, k + (free && want ? dt : -dt) / FADE));
      if (k === 0) { now = null; if (!free) want = null; }
      if (!now || k <= 0) return false;
      mixPoses(P[now], P[now], 0, goal); MOVE[now](f.t, goal); mixPoses(out, goal, smooth(k), out);
      return true;
    },
  };
}
