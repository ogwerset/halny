// Kamery to czyste funkcje: migawka skoku -> pozycja, cel, kat widzenia. Prowadzi je jeden operator (createCameraRig): ma mase, wiec niczego nie szarpie.
// Ustawienie kamer wedlug planu FIS dla realizatorow (docs/ZRODLA.md): przy progu z boku, glowna na 2/3 drogi do K, z ziemi na zeskoku, dzwig naprzeciw rozbiegu, na linie wzdluz torow.
import { goscie, slup, tryska } from './maskotka.js';
import * as THREE from 'three';
import { clamp, lerp } from '../core/hill.js';
import { INDEX } from '../core/ragdoll.js';
import { siteOf } from './sites.js';
import { CLEAR, groundHeight, slopeHalfWidth, smooth, woodsFrom } from './world/ground.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const dirOf = (f) => { const v = Math.hypot(f.vx, f.vy) || 1; return v > 2 ? [f.vx / v, f.vy / v] : f.phase === 'outrun' ? [Math.cos(f.slope), -Math.sin(f.slope)] : [0.85, -0.5]; };
/** Kat widzenia, w ktorym z odleglosci away miesci sie m metrow wysokosci. */
const lens = (m, away) => (360 / Math.PI) * Math.atan(m / 2 / away);

const BULGE = [3, 29]; // m od progu: na tym odcinku rozbiegu pokazuje skoczka kamera z buli
/** front: ile metrow od linii wzroku sprzatac sprzed kamery (FRONT w lit.js); jedna liczba na cale ujecie, bo zmiana w srodku to miganie. */
/** Ujecia, ktorych nie wybiera sie z menu. lens: srednica zrenicy obiektywu w metrach, od niej zalezy, jak nieostre jest tlo. */
const SHOTS = {
  // belka od przodu, jak pokazuja ja transmisje: twarz, numer, a za plecami scianka sponsorow na cale tlo. Kamera wisi na wysokosci piersi skoczka i patrzy poziomo, inaczej scianka wychodzi krzywo.
  // wall: scianka stoi na rozbiegu w tym ujeciu i w kamerze z boku; zza plecow, z gory i z daleka zaslanialaby tor albo wygladala jak bilbord
  gate(f) {
    return { pos: V(f.x + 7.2, f.y + 1.02, 0.34), look: V(f.x + 0.1, f.y + 0.86, 0.02), fov: 14.4, wide: 1.5, lead: 0, lens: 0.09, wall: true, cut: 'belka' };
  },
  // zza bandy na buli, w strone progu: skoczek wyjezdza z rozbiegu prosto na kamere i przelatuje obok. Kamera stoi tak wysoko, zeby zza krawedzi progu bylo widac ostatnie 20 m rozbiegu
  bulge(f, h) {
    const x = Math.min(h.n * 0.36, 64), z = 10.5, pos = V(x, Math.max(h.surface(x) + 3.2, groundHeight(h, x, z) + 3.2, overLip(h, x, z, BULGE)), z), look = V(f.x + 0.3, f.y + 0.7, f.fall?.z ?? 0), away = pos.distanceTo(look);
    return { pos, look, fov: lens(lerp(2.6, 1.9, clamp((f.x + 10) / 30, 0, 1)), away), fixed: true, track: true, wide: 2.3, lead: 0, lens: 0.1, cut: 'bula' };
  },
  // kamera na linie: jedzie nad prawa scianka przed skoczkiem i patrzy pod gore na twarz, numer i narty
  cable(f) {
    const down = Math.tan(f.slope ?? 0.5), far = 6.4;
    return { pos: V(f.x + far, f.y - far * down + 2.5, 2.5), look: V(f.x + 0.5, f.y + 0.52, 0), fov: 25, wide: 2.2, lead: 0, lens: 0.05, cut: 'lina' };
  },
  // dron: goni skoczka z tylu i z boku, a im dalej w locie, tym bardziej zostaje z tylu i pokazuje, ile jeszcze do ziemi
  drone(f, h) {
    const [dx, dy] = dirOf(f), k = smooth(0.12, 0.75, f.x / h.n), far = 3.9 + 3.4 * k, off = f.fall?.z ?? 0, z = off + 2.7 + 1.3 * k;
    return { pos: V(f.x - dx * far, f.y - dy * far * 0.6 + 1.35 + 0.8 * k, z), look: V(f.x + dx * 1.5, f.y + dy * 1.5 + 0.35, off), fov: 52, wide: 3, lead: 0, bank: 0.05, near: 0.5, cut: 'dron' };
  },
  // dzwig pod dachem domku startowego: caly rozbieg pod skoczkiem, a na dole prog
  crane(f, h) {
    const top = h.inrunAt(h.maxU), pos = V(top.x + 1.5, top.y + 5.6, -1.6), look = V(f.x + 0.6, f.y + 0.4, 0);
    return { pos, look, fov: lens(5.2, pos.distanceTo(look)), fixed: true, track: true, wide: 4, lead: 0, lens: 0.05, cut: 'dzwig' };
  },
  // z boku na wysokosci progu: samo wybicie z bliska
  edge(f) { return still(V(2.2, 1.55, 8.6), V(f.x + 0.35, f.y + 0.6, f.fall?.z ?? 0), 3.1, 2.9, 0.07, 'prog'); },
  // z buli w gore: skoczek wychodzi znad krawedzi na tle nieba i przelatuje nad glowa operatora
  under(f, h) { const x = clamp(h.n * 0.2, 11, 30), z = 7.4; return still(V(x, Math.max(Math.max(h.surface(x), groundHeight(h, x, z)) + 1.15, overLip(h, x, z, [0, 1])), z), V(f.x + 0.3, f.y + 0.6, f.fall?.z ?? 0), 3.3, 3.2, 0.06, 'dol'); },
  // szeroko znad wybiegu, na osi: skoczek maly, a za nim cala skocznia
  wide(f, h) { const x = h.flatX + 34; return still(V(x, Math.max(h.flatY + 21, h.surface(h.n * 0.5) + 4), 9), V(f.x, f.y - 1.2, f.fall?.z ?? 0), 8.6, 7, 0.03, 'szeroko'); },
  // na linie przed skoczkiem: najazd na twarz
  face(f) { const [dx, dy] = dirOf(f), z = f.fall?.z ?? 0; return { pos: V(f.x + dx * 6 - dy * 0.7, f.y + dy * 6 + dx * 0.7, z + 3.6), look: V(f.x + 0.2, f.y + 0.3, z), fov: 28, wide: 3.4, lead: 0, lens: 0.05, cut: 'twarz' }; },
  // prosto z gory: litera V i to, jak szybko ucieka pod nia zeskok
  bird(f) { const z = f.fall?.z ?? 0; return { pos: V(f.x - 3.4, f.y + 6.4, z + 1.1), look: V(f.x + 0.9, f.y + 0.1, z), fov: 34, wide: 3.6, lead: 0, lens: 0.04, cut: 'gora' }; },
  // znad samego sniegu, naprzeciw miejsca ladowania
  snow(f, h, { land }) { const x = land.x + 5.5, z = 6.2; return still(V(x, groundHeight(h, x, z) + 0.62, z), V(f.x + 0.2, f.y + 0.52, f.fall?.z ?? 0), 3.3, 3.3, 0.06, 'snieg'); },
};
/** Kamera, ktora stoi i tylko obraca sie za skoczkiem. */
function still(pos, look, m, wide, glass, cut) { return { pos, look, fov: lens(m, pos.distanceTo(look)), fixed: true, track: true, wide, lead: 0, lens: glass, cut }; }

/** Jak wysoko musi wisiec kamera naprzeciw rozbiegu, zeby prawa scianka ani prog nie zaslanialy skoczka od kolan w gore. along: odcinek rozbiegu [od, do] w metrach od progu. */
function overLip(h, x, z, along) {
  const wall = siteOf(h).run.right + 0.12, half = 1.78; let top = -Infinity;
  for (let u = along[0]; u <= along[1]; u += 2) {
    const p = h.inrunAt(u), y = p.y + 0.4, s = Math.min(1, half / z), at = p.x + s * (x - p.x); // at: gdzie promien przechodzi nad scianka; za progiem scianki juz nie ma, zostaje sama krawedz stolu
    const k = at < 0 ? s : p.x / (p.x - x), edge = at < 0 ? h.inrunAt(h.underU(at)).y + wall : 0.1;
    top = Math.max(top, y + (edge - y) / k);
  }
  return top;
}

export const CAMERAS = [
  { id: 'side', name: 'Z boku', stiff: 7, view(f, h, anchors, head, tape, across) {
    if (f.phase === 'gate') return SHOTS.gate(f);
    // Jedzie rowno ze skoczkiem miedzy nim a lasem, prawie na jego wysokosci: widac kat ciala do nart i ile zostalo do sniegu.
    const low = f.phase === 'flight' || f.fall ? clamp(f.height ?? 0, 0, 16) : 0, run = clamp((4 - f.x) / 10, 0, 1); // im wyzej nad zeskokiem, tym dalej i szerzej
    const z = Math.min(lerp(10.5, 9, run) + low * 0.32, laneAt(h, f.x, f.fall ? 0 : f.height)), ahead = lerp(1.6, 1, run), x = f.x + ahead, up = lerp(1.5, 2.6, run) + low * 0.1;
    // wywrotka: kamera trzyma ten sam odstep od ciala, ktore leci w bok, a gdy leci na nia, stoi po drugiej stronie
    const body = f.fall?.z ?? 0, Z = across ? Math.max(-z, body - z) : Math.min(z, body + z);
    const y = over(f.y + up, groundHeight(h, x, Z) + 1.3, 1.6);
    // na wybiegu operator odchodzi i zbliza obiektywem: skoczek zostaje tej samej wielkosci, a trybuna za nim robi sie nieostra
    const long = f.phase === 'outrun' ? clamp((f.x - h.flatX) / 30, 0, 1) : 0, off = 1 + long * 0.42;
    // gdy staje, obiektyw dochodzi: cala sylwetka od kasku po narty, nad paskiem z wynikiem
    const slow = f.phase === 'outrun' && f.landedT > 2 ? clamp(1 - Math.hypot(f.vx, f.vy) / 5, 0, 1) : 0, near = slow * slow * (3 - 2 * slow), guest = goscie(f, h), high = slup(f, h), broad = tryska(f, h) ? 1.14 + 0.46 * high : 1, X = x - near * (ahead - 0.45) + guest * 0.5;
    return { pos: V(X, y, Z * off), look: V(X, f.y + 0.55 - Math.min(low * 0.14, z * 0.09) - run * 0.1 + near * 0.3 + 2.15 * high, body), ...(across && { cut: 'druga' }), fov: (360 / Math.PI) * Math.atan(Math.tan((14 * Math.PI) / 180) * (1 - 0.47 * near + 0.17 * guest) * broad / off), wide: 5.2 - 2.7 * near + 0.9 * guest, lead: ahead - near * (ahead - 0.45), lens: 0.034 + long * 0.05, front: 16, wall: f.phase === 'inrun' };
  } },
  { id: 'chase', name: 'Za skoczkiem', stiff: 8, view(f) {
    const [dx, dy] = dirOf(f), air = f.phase === 'flight' ? 1 : 0;
    // dokladnie za plecami, na osi skoczni. Wywrotka: blizej i na cialo, a nie na stok przed nim
    if (f.fall) { const z = f.fall.z; return { pos: V(f.x - dx * 4.4, f.y - dy * 4.4 + 1.9, z), look: V(f.x + dx * 0.8, f.y + dy * 0.8 + 0.1, z), fov: 56, near: 0.5 }; }
    const back = 4.7 + air * 0.5;
    return { pos: V(f.x - dx * back, f.y - dy * (back - air * 1.2) + 1.85 + air * 0.45, 0), look: V(f.x + dx * 7, f.y + dy * 7 + 0.5, 0), fov: 56 + clamp(Math.hypot(f.vx, f.vy) - 15, 0, 18) * 0.7 + (f.boost || 0) * 9, near: 0.5 };
  } },
  { id: 'tower', name: 'Wieża TV', stiff: 7, view(f, h, { tv }) {
    if (f.phase === 'gate') return SHOTS.gate(f);
    const i = tv.findLastIndex((c) => f.x >= c.from), c = tv[i], pos = V(c.x, c.y, c.z), look = V(f.x + 0.45, f.y + (f.phase === 'inrun' ? 0.45 : 0.6), f.fall?.z ?? 0);
    return { pos, look, fov: lens(c.size, pos.distanceTo(look)), fixed: true, track: true, wide: 3.3, lead: 0, lens: 0.07, iris: lerp(c.iris, c.edge ?? c.iris, clamp((f.x + 34) / 28, 0, 1)), front: i ? 3.2 : 0, cut: `t${i}` };
  } },
  { id: 'visor', name: 'Oczami skoczka', stiff: 30, view(f, h, anchors, head) {
    // w locie kamera siedzi z tylu na kasku, jak na nagraniach zawodnikow: po bokach widac dzioby rozlozonych nart
    const [dx, dy] = dirOf(f), open = f.phase === 'flight' ? clamp(f.vOpen ?? 0, 0, 1) * (f.landing ? clamp(1 - (f.landAge ?? 0) / 0.22, 0, 1) : 1) : 0, back = 0.46 * open * open * (3 - 2 * open), low = clamp(1.3 - (f.height ?? 9) / 7, 0, 1) * clamp((f.x - 30) / 20, 0, 1);
    return { pos: V(head.x + 0.22 - dx * back, head.y + 0.1 + back * (0.2 + 0.4 * low) - dy * back, head.z), look: V(head.x + dx * 12, head.y + dy * 12 - (f.phase === 'flight' ? 1.4 - 1.1 * low * open : 0), 0), fov: 86, near: (f.fall ? 0.08 : 0.2) + back * (0.8 + 0.28 * low) }; // wlasny kolnierz zostaje przed plaszczyzna obrazu, a przy prostowaniu sie do ladowania pod kadrem
  } },
  { id: 'runout', name: 'Z zeskoku', stiff: 6, view(f, h, { outrun }) {
    // Dlugi teleobiektyw naprzeciw skoczni trzyma skoczka duzego przez caly skok; im wyzej nad zeskokiem, tym wiecej stoku musi byc pod nim widac, zeby bylo wiadomo, kiedy ladowac.
    // Na rozbiegu wisi na dzwigu na tyle wysoko, zeby prog nie zaslanial torow, a w locie zjezdza na dol, zeby ladowanie bylo z poziomu sniegu
    const high = Math.max(0, overLip(h, outrun.x, 11, [3, 33]) - outrun.y - 5) * (1 - smooth(0, 0.62, f.x / h.n)), pos = V(outrun.x, outrun.y + 5 + high, 11), air = f.phase === 'flight' || f.fall ? clamp(f.height ?? 0, 0, 9) : 0, look = V(f.x, f.y + 0.75 - air * 0.12, f.fall?.z ?? 0), away = pos.distanceTo(look);
    return { pos, look, fov: clamp(lens(4.3 + air * 0.34, away), LONGEST, 40), fixed: true, track: true, wide: 3.7, lead: 0, lens: 0.12 };
  } },
  { id: 'director', name: 'Reżyser', stiff: 8, view(f, h, anchors, head, tape, across, take = 0) {
    // chory wiatr: wysoko nad skocznia z boku i z gory, zeby bylo widac, jak daleko jest ziemia
    if (f.phase === 'flight' && f.height > Math.max(14, h.HS * 0.07)) { const z = f.fall?.z ?? 0; return { pos: V(f.x - 7, f.y + 4.5, z + 6), look: V(f.x + 5, f.y - 2.6, z), fov: 62, wide: 7, lead: 4.6, cut: 'high' }; }
    if (f.phase === 'gate') return SHOTS.gate(f);
    const by = (id) => named(id, f, h, anchors, head, across), shot = (id) => (id in SHOTS ? SHOTS[id](f, h, anchors) : by(id)), lying = f.phase === 'crash' && f.landedT > LIE; // w chwili uderzenia zadnego ciecia: operator zostaje przy ciele, realizator zmienia ujecie dopiero, gdy ono sunie
    const edge = turn(LIVE.edge, take), [from, to] = edgeOf(edge, h);
    if (f.x < from) return shot(turn(LIVE.run, take));
    if (f.x < to && !lying) return shot(edge);
    if (lying || f.phase === 'outrun' && f.x > anchors.outrun.x - 40) return by('side');
    const [first, then] = f.fall ? ['side', 'tower'] : turn(LIVE.air, take), k = f.x / h.n;
    return shot(k < 0.5 ? first : k < 0.72 ? then : f.x > anchors.outrun.x - 40 ? 'side' : 'runout');
  } },
];

const LIE = 0.9; // s sunięcia po sniegu, po ktorych Rezyser zmienia ujecie
/**
 * Zestawy ujec Rezysera. Kazda czesc skoku ma liste o innej dlugosci, wiec to samo zestawienie wraca dopiero po 60 skokach, a dwa skoki z rzedu nigdy nie wygladaja tak samo.
 * run: rozbieg, edge: prog, air: [pierwsza polowa lotu, druga], land: ladowanie. Nazwa to ujecie z SHOTS albo zwykla kamera.
 */
const LIVE = { run: ['tower', 'cable', 'crane', 'side'], edge: ['bulge', 'edge', 'under'], air: [['side', 'tower'], ['drone', 'drone'], ['wide', 'tower'], ['side', 'side'], ['tower', 'drone']] };
const TAPE_SETS = { run: ['cable', 'tower', 'side', 'crane'], edge: ['edge', 'under', 'bulge'], air: ['face', 'drone', 'bird', 'wide', 'tower'], land: ['snow', 'snow', 'runout'] };
const turn = (list, n) => list[((n % list.length) + list.length) % list.length];
/** Na jakim odcinku (m od progu) pokazuje sie ujecie progu. */
const edgeOf = (edge, h) => (edge === 'under' ? [-0.7, Math.min(h.n * 0.17, 24)] : edge === 'edge' ? [-22, 9] : [-26, Math.min(h.n * 0.25, 46)]);
/** Zwykla kamera jako ujecie Rezysera. */
const named = (id, f, h, anchors, head, across, cut) => { const v = byId(id).view(f, h, anchors, head, null, across); return { ...v, cut: `${cut ?? id}${v.cut ?? ''}` }; };

/** Realizacja powtorki w miejsce Rezysera: krawedz progu z bliska, najazd na twarz albo dron w locie, ladowanie znad samego sniegu. tape: { land } z createReplay(). */
const TAPE = { id: 'director', name: 'Reżyser', stiff: 8, view(f, h, anchors, head, { land }, across, take = 0) {
  const by = (id) => named(id, f, h, anchors, head, across, `p${id}`), shot = (id) => (id in SHOTS ? SHOTS[id](f, h, { ...anchors, land }) : by(id)), edge = turn(TAPE_SETS.edge, take), [from, to] = edgeOf(edge, h);
  if (f.x < from) return shot(turn(TAPE_SETS.run, take));
  if (f.x < Math.min(to, 26) && !(f.fall && f.phase === 'crash')) return shot(edge);
  const near = turn(TAPE_SETS.land, take); if (land && f.x > land.x - (near === 'snow' ? Math.max(7, Math.hypot(f.vx, f.vy) * 0.5) : Math.max(16, Math.hypot(f.vx, f.vy) * 1.1)) && f.x < land.x + 15) return shot(near);
  if (f.phase === 'flight') return shot(f.fall ? 'drone' : f.x > Math.max(60, (land?.x ?? h.n) * 0.62) ? 'tower' : turn(TAPE_SETS.air, take));
  return by('side');
} };

const byId = (id) => CAMERAS.find((c) => c.id === id) ?? CAMERAS[0];

const LONGEST = 0.3; // stopnie w pionie: tyle maja najdluzsze obiektywy stadionowe
export const ZOOM = { min: 0.35, max: 5, step: 1.18 };

/** wide: ile metrow szerokosci musi miescic kadr przy skoczku, lead: ile metrow kamera patrzy przed niego. Na telefonie w pionie obiektyw robi sie szerszy. */
function framed(v, aspect) {
  if (!v.wide) return v;
  if (aspect < 1) { const back = Math.max(0, v.lead - 0.4); v.pos.x -= back; v.look.x -= back; } // w waskim kadrze nie ma miejsca na luz przed nartami
  const need = (360 / Math.PI) * Math.atan(v.wide / 2 / aspect / v.pos.distanceTo(v.look));
  return need > v.fov ? { ...v, fov: Math.min(need, 74) } : v;
}

/** Jak daleko w bok od osi moze stanac kamera: na rozbiegu i zeskoku przed pierwszym pniem, na wybiegu przed banda, bo za nia sa trybuny. Wyzej niz las: gdziekolwiek. */
function laneAt(hill, x, high = 0) {
  const top = woodsFrom(hill, -1) - CLEAR, woods = lerp(top, woodsFrom(hill, 2) - CLEAR, smooth(-34, 0, x)), slope = woodsFrom(hill, Math.max(2, x)) - CLEAR, flat = slopeHalfWidth(hill, x) - 1.6;
  const free = x < 2 ? woods : lerp(slope, flat, smooth(hill.flatX - 75, hill.flatX - 45, x));
  return free + 60 * smooth(16, 40, high);
}

/** Zblizenie wydluza ogniskowa. Oddalenie kamery, ktora jedzie za skoczkiem, odsuwa ja, bo sam szeroki kat krzywilby obraz; gdzie nie ma juz miejsca, reszte robi obiektyw. */
function zoomed(v, f, hill, zoom, moves) {
  if (moves) {
    const to = V(f.x, f.y + 0.6, 0), aside = Math.abs(v.pos.z), behind = f.x - v.pos.x;
    let back = f.phase === 'gate' ? 1 : Math.max(1, 1 / zoom);
    if (aside > 5) back = Math.min(back, laneAt(hill, f.x, f.fall ? 0 : f.height) / aside);
    else if (behind > 1 && f.x < 0) back = Math.min(back, Math.max(1, (f.x - hill.inrunAt(hill.maxU).x + 1) / behind)); // za plecami jest domek startowy
    if (Math.abs(back - 1) > 1e-3) { v = { ...v, pos: v.pos.clone().sub(to).multiplyScalar(back).add(to) }; zoom *= back; }
  }
  return { ...v, fov: clamp((360 / Math.PI) * Math.atan(Math.tan((v.fov * Math.PI) / 360) / zoom), LONGEST, 125) };
}

const CORE = ['pelvis', 'neck', 'hipL', 'hipR', 'shoulderL', 'shoulderR'].map((n) => INDEX[n] * 3);
/** Migawka dla kamer. W upadku punkt odniesienia przechodzi plynnie ze stop na srodek ciala: fizyka przy uderzeniu przenosi (x, y) na snieg, a kamera ma tego nie widziec. */
function seenBy(f, hill) {
  const p = f.fall?.points; if (!p) return f;
  let x = 0, y = 0, z = 0; for (const i of CORE) { x += p[i]; y += p[i + 1]; z += p[i + 2]; }
  x = f.x + x / CORE.length; y = f.y + y / CORE.length; z /= CORE.length;
  const k = smooth(0, 0.65, f.fall.t), X = lerp(f.x, x, k), real = lerp(f.y, y - 0.62, k), snow = hill.floor(X), Y = lerp(real, over(real, snow - 0.5, 1.2), k);
  return { ...f, x: X, y: Y, height: Math.max(0, Y - snow), sunk: Y - real, fall: { ...f.fall, z: z * k } }; // sunk: ile m nizej, w leju, lezy cialo; kamera zostaje nad sniegiem i tylko patrzy w dol
}
/** Wieksza z dwoch liczb, z lagodnym przejsciem szerokosci soft. */
const over = (a, b, soft) => (a + b + Math.hypot(a - b, soft)) / 2;

/** Tlumiona sprezyna bez przestrzalu: a[i] i predkosc v[i] ida do celu, a nic nie zmienia predkosci skokiem. */
function spring(a, v, to, rate, dt) {
  const e = Math.exp(-rate * dt);
  for (const k of ['x', 'y', 'z']) { const d = a[k] - to[k], t = (v[k] + rate * d) * dt; a[k] = to[k] + (d + t) * e; v[k] = (v[k] - rate * t) * e; }
}

const MASS = { moving: 13, fixed: 9 }; // jak szybko operator lapie zmiane predkosci skoczka (1/s): kamera jadaca obok i teleobiektyw na statywie
const SLIP = [0.4, 1.2]; // najwyzej tyle polowy kadru moze sie spoznic: w jezdzie i locie, w wywrotce
const KICK = { hz: 3.6, damp: 0.42, most: 0.034 }; // drgniecie operatora przy uderzeniu: jedno tlumione wychylenie, w polowkach wysokosci kadru

/** zoom: { idKamery: krotnosc }, kazda kamera pamieta swoja. Obiekt moze pochodzic z zapisu gry. */
export function createCameraRig(aspect, zoom = {}) {
  const camera = new THREE.PerspectiveCamera(60, aspect, 1, 4000);
  // skoczek: gdzie byl, gdzie widzi go operator i z jaka predkoscia go prowadzi; kamera i cel licza sie od niego
  const at = V(0, 0, 0), held = V(0, 0, 0), pace = V(0, 0, 0), from = V(0, 0, 0), fromV = V(0, 0, 0), look = V(0, 0, 0), lookV = V(0, 0, 0), to = V(0, 0, 0), aim = V(0, 0, 0), across = V(0, 0, 0), gap = V(0, 0, 0);
  let index = 0, turned = false, lastCut = null, snap = true, cut = true, near = 1, clock = 0, tape = null, take = 0, shown = 0, wide = 0, wideV = 0, bank = 0;
  let last = null, bumped = -9, force = 0, dip = 0, dipV = 0; // dip: o ile polowek kadru drgnal obraz
  /** strong 0-1. Wczesniejsze, mocniejsze drgniecie nie dostaje dokladki. */
  function bump(strong) {
    const since = clock - bumped, s = since < 1.2 ? Math.min(strong, force * 0.4) : strong; if (since < 0.35 || s < 0.05) return;
    bumped = clock; force = s; dipV -= s * KICK.most * 2 * Math.PI * KICK.hz * 1.6;
  }
  return {
    camera,
    /** Prawda w klatce, w ktorej kamera przeskoczyla zamiast plynac. */
    get cut() { return cut; },
    get index() { return index; },
    get current() { return CAMERAS[index]; },
    /** which: id kamery albo numer z klawiatury. */
    select(which) { index = typeof which === 'string' ? CAMERAS.indexOf(byId(which)) : (which + CAMERAS.length) % CAMERAS.length; snap = true; },
    get zoom() { return clamp(+zoom[CAMERAS[index].id] || 1, ZOOM.min, ZOOM.max); },
    /** factor: ile razy blizej niz teraz; null wraca do zwyklego kadru. */
    zoomBy(factor) { const z = factor === null ? 1 : clamp(this.zoom * factor, ZOOM.min, ZOOM.max); return (zoom[CAMERAS[index].id] = Math.abs(z - 1) < 0.04 ? 1 : z); },
    /** Nagranie do odtworzenia ({ land }) albo null: z nim Rezyser pokazuje ujecia powtorki, za kazdym wlaczeniem inne. */
    set tape(v) { tape = v; snap = true; if (v) shown++; },
    /** Ktory zestaw ujec Rezysera: zmienia sie z kazdym skokiem i z kazda powtorka. */
    set take(n) { take = n; shown = 0; },
    snap() { snap = true; },
    /** Drgniecie obrazu, 0-1. */
    kick(v) { bump(v); },
    event(ev) {
      if (ev.type === 'release') take++;
      if (ev.type === 'boost') bump(0.35);
    },
    update(dt, raw, hill, anchors, head) {
      const f = seenBy(raw, hill), t = f.t ?? null, moved = last && t !== null && last.t !== null ? Math.abs(t - last.t) : dt, still = f.phase === 'gate' || Math.hypot(f.vx || 0, f.vy || 0) < 0.3;
      const live = still ? dt : Math.min(dt, moved); // tempo gry: w pauzie i zwolnionej powtorce operator porusza sie tak, jak zostal nagrany
      // uderzenie: raz przy zetknieciu ze sniegiem, a gdy cialo po chwili odbije sie i spadnie jeszcze raz mocno, juz tylko slabo
      if (last && !snap && !cut) {
        if (last.phase === 'flight' && f.phase !== 'flight' && f.phase !== 'gate') bump(f.fall ? clamp(0.55 + (f.fall.slam || 0) * 0.03, 0.55, 1) : clamp(0.18 + (f.impact || 0) * 0.08, 0.18, 0.5));
        else if ((f.fall?.hit ?? 0) > 5 && f.fall.hit > last.hit + 2) bump(clamp(f.fall.hit / 15, 0.3, 0.8));
      }
      const own = CAMERAS[index], c = tape && own.id === TAPE.id ? TAPE : own;
      turned = !!f.fall && (turned || f.fall.z > 4);
      const seen = c.view(f, hill, anchors, head, tape, turned, take + shown);
      near = snap || seen.cut !== lastCut ? this.zoom : near * (this.zoom / near) ** (1 - Math.exp(-12 * dt));
      if (f.sunk) { seen.look.y -= f.sunk * 0.8; if (!seen.fixed) seen.pos.y += f.sunk * 0.35; }
      const v = zoomed(framed(seen, camera.aspect), f, hill, near, !seen.fixed && c.id !== 'visor');
      if (v.cut !== lastCut) { snap = true; lastCut = v.cut; }
      cut = snap;
      const down = f.fall ? smooth(0, 0.7, f.fall.t) : 0; if (v.fixed) v.fov = Math.min(100, v.fov * (1 + 0.8 * down)); // cialo i narty leca kazde w swoja strone: operator z teleobiektywem odjezdza
      const fell = v.fixed && f.phase === 'crash', rate = c.stiff * 1.7, fov = Math.log(Math.tan((v.fov * Math.PI) / 360));
      // 1. operator prowadzi skoczka ze stala predkoscia i poprawia ja dopiero wtedy, gdy widzi, ze sie rozjezdza (filtr alfa-beta, bez opoznienia przy rownym ruchu)
      if (snap) { held.set(f.x, f.y, 0); if (last && live > 1e-4 && Math.hypot(f.x - at.x, f.y - at.y) < 3) pace.set((f.x - at.x) / live, (f.y - at.y) / live, 0); else pace.set(f.vx || 0, f.vy || 0, 0); }
      else if (live > 1e-5) {
        const q = Math.exp(-(v.fixed ? (fell ? 6 : MASS.fixed - 2 * down) : c.id === 'visor' ? 60 : MASS.moving) * live), gx = f.x - held.x - pace.x * live, gy = f.y - held.y - pace.y * live, a = 1 - q * q, b = ((1 - q) * (1 - q)) / live;
        held.x += pace.x * live + a * gx; held.y += pace.y * live + a * gy; pace.x += b * gx; pace.y += b * gy;
      }
      at.set(f.x, f.y, 0);
      // 2. pozycja i cel wzgledem skoczka oraz obiektyw plyna na sprezynach. Kamera stojaca trzyma swoje miejsce
      to.copy(v.look).sub(at); if (snap) { look.copy(to); lookV.set(0, 0, 0); } else spring(look, lookV, to, fell ? 9 : Math.min(rate, 16), dt);
      if (v.fixed) { camera.position.copy(v.pos); from.copy(v.pos).sub(at); fromV.set(0, 0, 0); }
      else { to.copy(v.pos).sub(at); if (snap) { from.copy(to); fromV.set(0, 0, 0); } else spring(from, fromV, to, rate, dt); }
      if (snap) { wide = fov; wideV = 0; } else { const w = 8, e = Math.exp(-w * dt), d = wide - fov, q = (wideV + w * d) * dt; wide = fov + (d + q) * e; wideV = (wideV - w * q) * e; }
      camera.fov = (360 / Math.PI) * Math.atan(Math.exp(wide));
      // spoznienie operatora miekko dochodzi do granicy, wiec skoczek nigdy nie ucieka z kadru
      const away = v.fixed ? v.pos.distanceTo(v.look) : from.distanceTo(look), half = Math.exp(wide) * away, most = lerp(SLIP[0], SLIP[1], f.phase === 'crash' ? smooth(0, 0.1, f.landedT ?? 1) : 0) * half * Math.min(1, camera.aspect * 1.4);
      gap.copy(held).sub(at); const off = gap.length(); gap.multiplyScalar((1 + (off / most) ** 4) ** -0.25); // w srodku zakresu nic nie zmienia, wiec szarpniecie ciala nie przechodzi na obraz, dopiero przy granicy trzyma
      if (!v.fixed) camera.position.copy(at).add(gap).add(from);
      aim.copy(at).add(gap).add(look);
      if (c.id !== 'visor') { const floor = groundHeight(hill, camera.position.x, camera.position.z) + 0.5, over = camera.position.y - floor; if (f.x > -2 || Math.abs(camera.position.z) > 3) if (over < 0.5) camera.position.y = floor + 0.5 * Math.exp((over - 0.5) / 0.5); } // miekko nad sniegiem
      // 3. czlowiek za kamera: kadr powoli plynie wokol skoczka, a dlugi obiektyw lekko drzy
      clock += live;
      { const w = 2 * Math.PI * KICK.hz, n = Math.max(1, Math.ceil(live * 240)), h = live / n; for (let i = 0; i < n; i++) { dipV += (-w * w * dip - 2 * KICK.damp * w * dipV) * h; dip += dipV * h; } if (snap) dip = dipV = 0; }
      const jolt = c.id === 'visor' ? dip * 0.35 : dip; // glowa sama ugina sie z cialem, drugie takie szarpniecie na wierzchu to juz mrugniecie calego kadru
      const hand = c.id === 'visor' ? 0 : v.fixed ? 0.045 : c.id === 'chase' ? 0.012 : 0.025, tremor = v.fixed ? 0.0035 : 0, T = clock;
      camera.lookAt(aim);
      const visor = c.id === 'visor' && f.phase === 'inrun' ? 0.004 : 0, sx = hand * (Math.sin(T * 0.83) * 0.7 + Math.sin(T * 2.1 + 1.3) * 0.3) + tremor * (Math.sin(T * 23) + Math.sin(T * 31.7 + 2)) + jolt * 0.25, sy = hand * (Math.sin(T * 1.07 + 0.6) * 0.65 + Math.sin(T * 2.7) * 0.35) + tremor * (Math.sin(T * 27.1 + 1) + Math.sin(T * 19.3)) + jolt + visor * (Math.sin(T * 61) + Math.sin(T * 43));
      if (sx || sy) { const size = c.id === 'visor' ? Math.exp(wide) * 12 : half; across.set(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(size * sx); aim.add(across); across.set(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(size * sy); aim.add(across); camera.lookAt(aim); }
      // dron kladzie sie w zakret, poza nim horyzont stoi rowno
      bank += ((v.bank ? v.bank * Math.sin(T * 0.9) + clamp((f.side || 0) * 0.12, -0.12, 0.12) : 0) - bank) * (snap ? 1 : 1 - Math.exp(-3 * dt)); if (Math.abs(bank) > 1e-4) camera.rotateZ(bank);
      if (cut) camera.userData.front = v.front ?? 0; camera.userData.wall = !!v.wall; camera.userData.iris = v.iris ?? 1; // kazda kamera ma swoja przyslone
      camera.userData.focus = Math.max(0.5, camera.position.distanceTo(across.set(f.x, f.y + 0.7, f.fall?.z ?? 0))); camera.userData.lens = v.lens ?? (c.id === 'visor' ? 0 : 0.012);
      camera.userData.shutter = c.id === 'visor' || c.id === 'chase' ? 1 : 0.7; // jaka czesc klatki trwa smuga: kamera pedzaca przy sniegu nagrywa noca cala klatke, inaczej plot, bandy i galazki skacza jak kolo wozu na filmie. Telewizyjna ma krotsza, zeby dalo sie czytac tabliczki
      camera.near = v.near ?? 1; // im dalej zaczyna sie obraz, tym dokladniejsza glebia: nadruki leza 1 mm nad materialem, a las i gory 2 km dalej
      camera.updateProjectionMatrix();
      last = { t, phase: f.phase, hit: f.fall?.hit ?? 0 };
      snap = false;
    },
  };
}
