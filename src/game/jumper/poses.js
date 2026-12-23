// Pozy skoczka jako dane. Strojone do zdjec z zawodow, sprawdza je tests/jumper.test.js.
// Katy w stopniach wzgledem ukladu ciala phi (na sniegu to stok, w locie narty); 90 = prostopadle do nart.
// hipX, hipY: biodra wzgledem punktu na sniegu miedzy stopami plasko (m); dalej liczy sie z nich dlugosc i kat nog od kostek. split: wykrok prawej nogi (m), stance: polowa rozstawu stop (m).
// torso: pochylenie tulowia, bend: wygiecie plecow (minus = zaokraglone, miednica podwinieta, plus = wypiete), head: kierunek kasku (90 = prosto).
// arm: reka wzgledem tulowia (0 = wzdluz bokow, plus = do przodu), fore: zgiecie lokcia, out: odwiedzenie na bok, flare: przedramie jeszcze dalej na bok.
// v: rozwarcie nart, edge: pochylenie nart na krawedz, heel: uniesienie piety, com: gdzie nad stopami ma byc srodek ciezkosci (m).
// Pary [lewa, prawa] moga byc rozne.
const BASE = {
  hipX: 0, hipY: 0.95, side: 0, split: 0, stance: 0.12, torso: 88, bend: 4, head: 90, roll: 0, twist: 0,
  arm: 0, fore: 8, out: 14, flare: 0, v: 0, edge: 0, tilt: 0, skew: 0, knees: 0, heel: 0, com: 0.05,
};
const HIP = 0.172; // m, wysokosc kostki i odstep stawu biodrowego od srodka miednicy
const PAIRS = ['arm', 'fore', 'out', 'flare', 'heel'];

function pose(values) {
  const p = { ...BASE, ...values };
  // kat i dlugosc nog: przejscie miedzy pozami idzie wtedy po luku, a nie przez srodek nog
  const y = p.hipY - HIP; p.legA = (Math.atan2(y, p.hipX) * 180) / Math.PI; p.legR = Math.hypot(p.hipX, y); delete p.hipX; delete p.hipY;
  for (const key of PAIRS) { const [l, r] = [p[key]].flat(); p[`${key}L`] = l; p[`${key}R`] = r ?? l; delete p[key]; }
  return p;
}

export const POSES = {
  stoi: pose({ hipY: 0.97, out: 36, fore: 0, bend: 0, torso: 90 }),
  belka: pose({ hipX: -0.5, hipY: 0.36, torso: 102, bend: -13, head: 98, arm: 2, fore: 12, out: 22, com: -0.3 }),
  dojazd: pose({ hipX: -0.2, hipY: 0.572, torso: 18, bend: -22, head: 63, arm: -5, fore: 26, out: 8, stance: 0.13, com: 0.07 }),
  wybicie: pose({ hipX: 0.17, hipY: 0.93, torso: 46, bend: -2, head: 68, arm: 4, fore: 6, out: 13, com: 0.2 }),
  // pelna pozycja lotu; reszte robi flightPose() z kata ciala z fizyki
  lot: pose({ torso: 13, bend: 9, head: 54, arm: 3, fore: -2, out: 19, stance: 0.25, v: 14.5, edge: 13, knees: 2 }),
  siegniecie: pose({ hipX: 0.02, hipY: 0.94, torso: 58, bend: 8, head: 78, arm: [22, 24], fore: 14, out: 52, stance: 0.13, com: 0.02 }),
  telemark: pose({ hipX: 0.03, hipY: 0.79, split: 0.48, stance: 0.105, torso: 84, bend: 3, head: 90, arm: [10, 14], fore: 6, out: [84, 82], flare: 4, heel: [30, 0], knees: 0, com: 0.1 }),
  dwieNogi: pose({ hipX: -0.1, hipY: 0.79, stance: 0.15, torso: 60, bend: -6, head: 82, arm: [47, 51], fore: 18, out: 50, com: 0.05 }),
  luz: pose({ hipY: 0.94, split: 0.1, stance: 0.14, torso: 85, bend: 6, head: 90, arm: 6, fore: 16, out: 18, com: 0.04 }),
  hamowanie: pose({ hipX: -0.06, hipY: 0.84, stance: 0.27, v: -8, edge: -4, torso: 76, bend: -5, head: 88, arm: [30, 34], fore: 28, out: 30, com: -0.06 }),
  radosc: pose({ hipY: 0.95, split: 0.08, stance: 0.15, torso: 92, bend: 2, head: 96, arm: [8, 158], fore: [22, 20], out: [20, 24], com: 0.03 }),
  // figura w arcade: kolana pod siebie, narty rownolegle, rece przy udach
  salto: pose({ hipX: -0.1, hipY: 0.6, torso: 38, bend: -20, head: 62, arm: 46, fore: 34, out: 14, stance: 0.13, v: 2, edge: 2, com: 0.02 }),
  // upadki
  machanie: pose({ hipX: -0.08, hipY: 0.86, stance: 0.22, torso: 64, bend: 6, head: 84, arm: [70, 40], fore: 24, out: 70, v: 10, edge: 6, com: 0 }),
  lezy: pose({ hipX: 0.02, hipY: 0.93, stance: 0.2, split: 0.2, torso: 86, bend: 4, head: 88, arm: [120, 34], fore: [34, 40], out: [48, 60], v: 6, heel: [24, 10], com: 0 }),
};
export const KEYS = Object.keys(POSES.stoi);

const mix = (a, b, k) => a + (b - a) * k;
export function mixPoses(a, b, k, out = {}) {
  for (const key of KEYS) out[key] = mix(a[key], b[key], k);
  return out;
}

/** Nogi w locie: prawie proste (kolano ok. 168 stopni) i oparte o najwieksze zgiecie w kostce, wiec pieta schodzi z narty. */
const STRAIGHT = 0.815, BENT = 6, DORSI = 50;
/**
 * Lot: caly uklad ciala wynika z kata cialo-narty, ktory liczy fizyka i ktorym steruje gracz.
 * Zaraz po wybiciu cialo jest wyprostowane i wysoko, potem kladzie sie na nartach. body w stopniach, open: rozlozenie V 0..1.
 */
export function flightPose(body, open, out = {}) {
  const high = Math.max(0, body - 12);
  mixPoses(POSES.wybicie, POSES.lot, open, out);
  out.legA = Math.max(18, 23 + body * 0.68); out.legR = STRAIGHT;
  out.heelL = out.heelR = Math.max(0, DORSI + BENT - out.legA);
  out.torso = Math.max(3, 4 + body * 0.82 - high * 0.3);
  out.head = Math.min(80, 50 + out.torso * 0.36);
  return out;
}
Object.assign(POSES.lot, flightPose(12, 1));
