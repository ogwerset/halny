import { lying } from '../../core/fall.js';

// Pozy skoczka jako dane. Strojone do zdjec z zawodow, sprawdza je tests/jumper.test.js.
// Katy w stopniach wzgledem ukladu ciala phi (na sniegu to stok, w locie narty); 90 = prostopadle do nart.
// hipX, hipY: biodra wzgledem punktu na sniegu miedzy stopami plasko (m); dalej liczy sie z nich dlugosc i kat nog od kostek. split: wykrok prawej nogi (m), stance: polowa rozstawu stop (m).
// torso: pochylenie tulowia, bend: wygiecie plecow (minus = zaokraglone, miednica podwinieta, plus = wypiete), head: kierunek kasku (90 = prosto), neck: kark (minus = wyciagniety w przod, glowa nizej), yaw: obrot glowy (plus = w lewo).
// arm: reka wzgledem tulowia (0 = wzdluz bokow, plus = do przodu), fore: zgiecie lokcia, out: odwiedzenie na bok, flare: obrot ramienia wokol wlasnej osi (przedramie na zewnatrz, przy rece w bok do gory).
// pron: obrot dloni wokol przedramienia (plus = grzbietem do przodu, jak na belce).
// hold: jak mocno dlon trzyma belke (0..1), wtedy reka liczy sie od niej wstecz (body.js). open: palce rozlozone, zeby dlon lapala powietrze (0..1).
// eyes: dlon przy ramce gogli, cap: prawa dlon na czubku kasku, waist: dlon na biodrze (0..1), fidget: o ile ja wtedy przesuwa (m).
// grab: jak mocno dlon trzyma sie maskotki albo zaslania przed serem; gdzie, mowi CHWYT w moods.js (0..1).
// v: rozwarcie nart, edge: pochylenie nart na krawedz, heel: uniesienie piety, com: gdzie nad stopami ma byc srodek ciezkosci (m).
// kick: o ile stopni dziob narty jest wyzej niz tor (szpagat).
// Pary [lewa, prawa] moga byc rozne.
const BASE = {
  hipX: 0, hipY: 0.95, side: 0, split: 0, stance: 0.105, torso: 88, bend: 4, head: 90, neck: 0, yaw: 0, roll: 0, twist: 0,
  arm: 0, fore: 8, out: 14, flare: 0, v: 0, edge: 0, tilt: 0, skew: 0, knees: 0, heel: 0, com: 0.05, pron: 0, hold: 0, open: 0, eyes: 0, cap: 0, waist: 0, grab: 0, fidget: 0, kick: 0,
};
const HIP = 0.172; // m, wysokosc kostki i odstep stawu biodrowego od srodka miednicy
const LEG = 1.045; // pozy byly strojone dla nogi 82 cm, a postac ma 85,8: dluzsza noga zgina sie pod tymi samymi katami
const PAIRS = ['arm', 'fore', 'out', 'flare', 'heel', 'hold', 'eyes', 'waist', 'grab', 'kick'];

export function pose(values) {
  const p = { ...BASE, ...values };
  // kat i dlugosc nog: przejscie miedzy pozami idzie wtedy po luku, a nie przez srodek nog
  const y = p.hipY - HIP; p.legA = (Math.atan2(y, p.hipX) * 180) / Math.PI; p.legR = Math.hypot(p.hipX, y) * LEG; delete p.hipX; delete p.hipY;
  for (const key of PAIRS) { const [l, r] = [p[key]].flat(); p[`${key}L`] = l; p[`${key}R`] = r ?? l; delete p[key]; }
  return p;
}

export const POSES = {
  stoi: pose({ hipY: 0.97, out: 36, fore: 0, bend: 0, torso: 90 }),
  belka: pose({ hipX: -0.5, hipY: 0.36, torso: 102, bend: -19, roll: 2, twist: 4, head: 95, arm: 17, fore: 29, out: 21, pron: 75, hold: 1, stance: 0.155, knees: 5, com: -0.3 }),
  dojazd: pose({ hipX: -0.2, hipY: 0.572, torso: 14, bend: -16, head: 60, arm: 9, fore: 4, out: 5, stance: 0.155, com: 0.07 }),
  wysoko: pose({ hipX: -0.17, hipY: 0.66, torso: 32, bend: -16, head: 70, arm: 9, fore: 7, out: 7, stance: 0.155, com: 0.07 }), // rozbieg bez glebokiego przysiadu
  wybicie: pose({ stance: 0.155, hipX: 0.17, hipY: 0.93, torso: 46, bend: -2, head: 68, arm: 4, fore: 6, out: 9, com: 0.2, open: 0.5 }),
  // pelna pozycja lotu; reszte robi flightPose() z kata ciala z fizyki
  lot: pose({ torso: 13, bend: -8, head: 46, neck: -9, arm: -1, fore: 7, out: 11, stance: 0.25, v: 16, edge: 13, knees: -20, open: 1 }),
  siegniecie: pose({ hipX: 0.02, hipY: 0.94, torso: 58, bend: 2, head: 78, arm: [22, 24], fore: 14, out: 34, stance: 0.14, com: 0.02, open: 0.9 }),
  telemark: pose({ hipX: 0.03, hipY: 0.79, split: 0.48, stance: 0.105, torso: 84, bend: 3, head: 90, arm: [3, 24], fore: [11, 21], out: [72, 60], flare: 4, heel: [21, 0], knees: 0, com: 0.1, open: 0.8 }),
  dwieNogi: pose({ hipX: -0.1, hipY: 0.79, stance: 0.125, torso: 60, bend: -6, head: 82, arm: [47, 51], fore: 20, out: 34, com: 0.05, open: 0.6 }),
  luz: pose({ hipX: -0.01, hipY: 0.98, split: 0.06, stance: 0.1, torso: 84, bend: -4, head: 84, neck: -7, arm: [13, 10], fore: [26, 21], out: [9, 11], com: 0.04 }),
  hamowanie: pose({ hipX: -0.05, hipY: 0.92, stance: 0.15, v: -3, edge: -3, knees: -15, torso: 76, bend: -5, head: 88, arm: [30, 34], fore: 28, out: 22, com: -0.06 }),
  // skret stop: niski siad, tulow zostaje przodem do jazdy, a narty juz sa w poprzek; narta od gory lekko z przodu
  skret: pose({ hipX: -0.12, hipY: 0.72, stance: 0.13, split: -0.12, torso: 64, bend: -8, head: 84, arm: [40, 26], fore: [30, 24], out: [34, 42], twist: 24, yaw: 30, com: 0 }),
  gora: pose({ hipY: 0.95, stance: 0.15, torso: 94, bend: 6, head: 100, arm: 150, fore: 12, out: 30 }), // rece nad glowa: z tej pozy sa faldy na barkach
  // figura w arcade: kolana pod siebie, narty rownolegle, rece przy udach
  salto: pose({ hipX: -0.1, hipY: 0.6, torso: 38, bend: -20, head: 62, arm: 46, fore: 34, out: 14, stance: 0.13, v: 2, edge: 2, com: 0.02 }),
  // obrot wokol osi ciala: wyprostowany, rece przy piersi, jak lyzwiarz
  wrzeciono: pose({ hipX: 0, hipY: 0.92, torso: 84, bend: -4, head: 88, arm: [52, 40], fore: [112, 118], out: [10, 8], stance: 0.12, com: 0.02 }),
  sruba: pose({ hipX: -0.05, hipY: 0.76, torso: 58, bend: -12, head: 72, arm: [60, 48], fore: [96, 104], out: [12, 10], stance: 0.13, v: 2, com: 0.02 }),
  chwyt: pose({ hipX: -0.16, hipY: 0.44, torso: 22, bend: -24, head: 66, arm: [78, 96], fore: [4, 10], out: [6, 18], stance: 0.14, v: 6, edge: 6, com: 0.02 }),
  szpagat: pose({ hipX: 0, hipY: 0.74, split: -0.86, stance: 0.14, torso: 84, bend: 2, head: 92, arm: [26, -24], fore: [16, 14], out: [74, 78], flare: 6, kick: [34, -40], com: 0.02, open: 0.9 }),
  rozkrok: pose({ hipX: 0, hipY: 0.72, stance: 0.62, torso: 80, bend: 10, head: 96, arm: [8, 8], fore: [6, 6], out: [118, 118], v: 24, edge: 14, com: 0.02, open: 1 }),
  superman: pose({ hipX: 0.56, hipY: 0.72, torso: 16, bend: 12, head: 84, arm: 156, fore: 5, out: 18, stance: 0.16, v: 5, edge: 4, com: 0.5, open: 1 }),
};
/** Poza do kazdej figury z core/arcade.js; reszta to zwiniete salto. */
export const FIGURE = { left: 'sruba', right: 'sruba', left2: 'sruba', right2: 'sruba', heliL: 'wrzeciono', heliR: 'wrzeciono', heliL2: 'wrzeciono', heliR2: 'wrzeciono', corkL: 'sruba', corkR: 'sruba', fullL: 'wrzeciono', fullR: 'wrzeciono', rodeoL: 'sruba', rodeoR: 'sruba', daffy: 'szpagat', spread: 'rozkrok', superman: 'superman', grab: 'chwyt' };
export const KEYS = Object.keys(POSES.stoi);

const mix = (a, b, k) => a + (b - a) * k;
export function mixPoses(a, b, k, out = {}) {
  for (const key of KEYS) out[key] = mix(a[key], b[key], k);
  return out;
}

/** Nogi w locie: prawie proste (kolano ok. 168 stopni) i oparte o najwieksze zgiecie w kostce, wiec pieta schodzi z narty. */
const STRAIGHT = 0.815 * LEG, BENT = 6, DORSI = 32;
/**
 * Lot: caly uklad ciala wynika z kata cialo-narty, ktory liczy fizyka i ktorym steruje gracz.
 * Zaraz po wybiciu cialo jest wyprostowane i wysoko, potem kladzie sie na nartach. body w stopniach, open: rozlozenie V 0..1.
 */
export function flightPose(body, open, out = {}) {
  mixPoses(POSES.wybicie, POSES.lot, open, out);
  const { legs, torso } = lying(body), under = Math.min(1, Math.max(0, 6 - body) / 14);
  out.legA = legs; out.legR = STRAIGHT;
  out.heelL = out.heelR = Math.min(21.5, Math.max(0, DORSI + BENT - out.legA));
  out.torso = torso; // 15 m za progiem 21 stopni do poziomu, potem prawie rownolegle do nart
  out.head = Math.min(80, 42 + torso * 0.42);
  // glowa pod nartami: stopy szerzej, zeby tulow zmiescil sie miedzy nartami, narty mocniej na krawedziach, plecy proste, rece prawie poziomo nad plecami
  if (under > 0) { out.stance += 0.12 * under; out.edge += 7 * under; out.bend -= 5 * under; out.armL += 10 * under; out.armR += 10 * under; out.outL += 5 * under; out.outR += 5 * under; }
  return out;
}
Object.assign(POSES.lot, flightPose(16, 1));
