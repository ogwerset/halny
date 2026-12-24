// Odklejka: co wyprawia skoczek, gdy wiatr jest chory. Wybor wynika z tego, co sie z nim dzieje, a powtorka odgrywa zapisany plan.
// W zwyklym wietrze motion.js w ogole tu nie zaglada.
import { flightPose, mixPoses } from './poses.js';

const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const wave = (t, hz, p = 0) => Math.sin(6.283 * hz * t + p);
const both = (out, name, l, r = l) => { out[`${name}L`] = l; out[`${name}R`] = r; };
/** Punkt wyjscia: zwykly lot. lift: kat nog do nart, torso: tulow do nart, open: rozlozenie V. Biodra zostaja prawie proste, wiec skoczek dalej leci, a nie stoi na nartach. */
function fly(o, lift, torso, open = 0.8) { flightPose(lift, open, o); o.torso = torso; o.bend = 2; o.head = Math.min(84, 52 + torso * 0.42); o.kick = o.bank = o.yaw = o.roll = o.twist = o.tilt = o.skew = 0; return o; }
/** Ruch w kazdej odklejce. t: czas skoku. Glownie rece i przechyl calego ciala (bank); plecy zostaja plecami. */
const MOVE = {
  // lapie rownowage: pelne kola ramion do tylu, raz jedna, raz druga reka
  wiatraki(t, o) {
    fly(o, 40 + 4 * wave(t, 0.7), 40 + 7 * wave(t, 0.7, 0.8), 0.55);
    for (const [s, p] of [['L', 0], ['R', 2.5]]) { const a = 6.283 * 1.25 * t + p; o[`arm${s}`] = 72 - 104 * Math.cos(a); o[`out${s}`] = 34 - 26 * Math.sin(a); o[`fore${s}`] = 16 + 12 * Math.sin(a + 0.6); }
    o.bank = 15 * wave(t, 0.62); o.kick = 6 * wave(t, 1.25, 0.8); o.roll = -5 * wave(t, 0.62, 0.5);
  },
  // biegnie w powietrzu jak skoczek w dal
  bieg(t, o) {
    const s = wave(t, 1.55); fly(o, 58, 66 + 3 * wave(t, 3.1), 0.15); o.legR = 0.76; o.stance = 0.13; o.head = 80;
    o.split = 0.86 * s; o.kick = 17 * wave(t, 1.55, 0.5); both(o, 'arm', 8 + 52 * s, 8 - 52 * s); both(o, 'fore', 88); both(o, 'out', 14); o.twist = 9 * s; o.bank = 7 * wave(t, 0.5);
  },
  // piesc do przodu, druga reka przy udzie
  superman(t, o) {
    fly(o, 13 + 2 * wave(t, 0.5), 9 + 2 * wave(t, 0.5, 0.4), 0.35); o.bend = 5; o.head = 48; o.stance = 0.14; o.v = 4;
    both(o, 'arm', 172 + 3 * wave(t, 1.3), -8); both(o, 'out', 12, 14); both(o, 'fore', 4, 8); o.bank = 20 * wave(t, 0.42); o.yaw = 9 * wave(t, 0.42, 0.8);
  },
  // wiatr zrywa mu kask, wiec trzyma go oburacz
  kask(t, o) {
    fly(o, 34 + 3 * wave(t, 1.1), 30 + 4 * wave(t, 1.1, 0.7), 0.6); o.head = 58 + 5 * wave(t, 2.3); o.yaw = 10 * wave(t, 0.9);
    both(o, 'arm', 92 + 4 * wave(t, 2.3), 92 - 4 * wave(t, 2.3)); both(o, 'fore', 122); both(o, 'out', 16); both(o, 'flare', -20); o.bank = 10 * wave(t, 0.7); o.kick = 5 * wave(t, 1.7);
  },
  // kula: kolana pod brode, rece obejmuja golenie
  kulka(t, o) {
    fly(o, 62, 26, 0); o.legR = 0.35; o.bend = -20; o.head = 50; o.stance = 0.12; o.v = 0; o.edge = 0; o.heelL = o.heelR = 30;
    both(o, 'arm', 62 + 3 * wave(t, 2)); both(o, 'fore', 34); both(o, 'out', 12); both(o, 'flare', -14); o.bank = 24 * wave(t, 0.8); o.roll = 4 * wave(t, 0.8, 1);
  },
  // linoskoczek: jedna narta z przodu, druga z tylu, rece szeroko
  szpagat(t, o) {
    const s = wave(t, 0.6); fly(o, 60, 66 + 4 * s, 0); o.legR = 0.7; o.stance = 0.11; o.v = 2; o.edge = 0; o.head = 80; o.split = 0.8; o.kick = 14 + 3 * wave(t, 1.2);
    both(o, 'arm', 14); both(o, 'fore', 10); both(o, 'out', 84 + 24 * s, 84 - 24 * s); o.bank = 11 * s; o.roll = -9 * s;
  },
  // plywa zabka: dlugi wyrzut rak, szerokie zagarniecie, powrot pod brode; nogi rozchodza sie razem z rekami
  zabka(t, o) {
    const k = (t * 0.62) % 1, pull = smooth((k - 0.3) / 0.34), back = smooth((k - 0.66) / 0.3), open = pull * (1 - back), tuck = back * (1 - smooth((k - 0.9) / 0.1));
    fly(o, 15 + 5 * tuck, 12 + 7 * open, 0.4); o.bend = 5; o.head = 50 + 9 * open; both(o, 'arm', 168 - 74 * open - 58 * tuck); both(o, 'out', 14 + 62 * open); both(o, 'fore', 5 + 84 * tuck + 22 * open); o.v = 5 + 13 * open; o.stance = 0.14 + 0.15 * open;
  },
  // pozdrawia trybuny
  macha(t, o) {
    fly(o, 30, 28 + 2 * wave(t, 0.4), 0.8); both(o, 'arm', -12, 118); both(o, 'out', 20, 44 + 14 * wave(t, 1.7)); both(o, 'fore', 10, 38 + 20 * wave(t, 1.7, 0.7)); o.yaw = -38; o.head = 70; o.twist = -8; o.bank = 6 * wave(t, 0.4);
  },
  // macha skrzydlami jak ptak
  ptak(t, o) {
    const s = wave(t, 1.35), down = wave(t, 1.35, -0.9); fly(o, 24 - 3 * down, 21 - 4 * down, 0.9); o.head = 60; both(o, 'arm', 6); both(o, 'out', 82 + 38 * s); both(o, 'fore', 12 - 12 * wave(t, 1.35, 1.2)); o.bank = 6 * wave(t, 0.5);
  },
};
export const WILD = Object.keys(MOVE);

const HOLD = 1.5, FADE = 0.4; // s: najkrocej tyle trwa jedna odklejka; tyle przejscie
/** Ktora odklejka pasuje do tej chwili. last: poprzednia, zeby sie nie powtarzaly. */
export function choose(f, last, turnOf) {
  const list = [];
  if (Math.abs(f.balance) > 0.85) list.push('wiatraki', 'szpagat');
  if (f.windUp < -5) list.push('kulka', 'wiatraki', 'bieg');
  if (f.windUp > 5) list.push('ptak', 'zabka', 'bieg');
  if (f.wind > 7) list.push('superman', 'kask', 'zabka');
  if (f.wind < -7) list.push('bieg', 'wiatraki', 'szpagat');
  if (f.height > 22) list.push('ptak', 'macha', 'superman');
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
      MOVE[now](f.t, goal); mixPoses(out, goal, smooth(k), out);
      return true;
    },
  };
}
