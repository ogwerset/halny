// Co stoi wokol skoczni, jako dane: place pod budynki, drogi z latarniami, domy, wyciagi, parkingi. Buduja to world/night/okolica.js i budynki.js, a wyrownany grunt liczy ground.js.
// Bez Three.js. Miejsca licza sie od wybiegu: F to koniec luku zeskoku, E koniec wybiegu, z ujemne to lewa strona skoczka, czyli tlo kamery z boku.
import { createRng } from '../core/rng.js';
import { HAK } from './world/night/koparka.js';

const LEFT = -1, RIGHT = 1, HALF = Math.PI / 2;

/**
 * Zbiera okolice jednej skoczni.
 * zone: { x, z, l, w, up, tilt, soft } wyrownany prostokat: srodek, pol dlugosci, pol szerokosci, wysokosc nad dnem doliny, o ile rosnie na metr od osi, na ilu m przechodzi w teren.
 * road: { pts, w, kind, lamps: co ile m latarnia (0: bez), warm: 0 biale, 1 sodowe }
 */
function place(h) {
  const F = h.flatX, E = h.endX, out = { zones: [], roads: [], yards: [], items: [], lifts: [], wires: [], clear: [], far: [], signs: [], blown: [], banners: [], cones: [] }, rng = createRng(h.K * 733 + 11);
  const api = {
    F, E, N: h.n, rng, out,
    zone(x0, x1, z0, z1, up = 2, tilt = 0.04, soft = 20) { out.zones.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, l: Math.abs(x1 - x0) / 2, w: Math.abs(z1 - z0) / 2, up, tilt, soft }); return api; },
    road(pts, more = {}) { out.roads.push({ pts, w: 6.5, kind: 'droga', lamps: 30, warm: 1, ...more }); return api; },
    yard(x, z, l, w, more = {}) { out.yards.push({ x, z, l, w, yaw: 0, kind: 'plac', ...more }); return api; },
    put(kind, x, z, yaw = 0, more = {}) { out.items.push({ kind, x, z, yaw, ...more }); return api; },
    lift(from, to, more = {}) { out.lifts.push({ from, to, gap: 38, chairs: 26, kind: 'krzeslo', ...more }); return api; },
    /** Wielkie litery sponsora. w: szerokosc napisu, up: ile m nad gruntem, slope: pochylone razem ze stokiem */
    sign(x, z, w, more = {}) { out.signs.push({ x, z, w, yaw: 0, up: 0, slope: false, ...more }); return api; },
    /** Baner w poprzek wybiegu miedzy dwiema gigantycznymi koparkami, a ich lyzki wisza open m od osi (world/night/budowa.js). */
    gate(x, open) { const off = HAK[0] + open; for (const s of [-1, 1]) api.put('gigant', x, s * off, s * HALF, { seed: 0 }); out.banners.push({ x, off }); return api; },
    /** Pacholki co step m po obu stronach osi. */
    cones(x0, x1, z, step = 3.5) { for (let x = x0; x <= x1; x += step) for (const s of [-1, 1]) out.cones.push([x, s * z]); return api; },
    /** Dmuchana reklama na linach; rysuje ja world/night/maskotka.js. */
    blow(x, z, yaw = 0) { out.blown.push({ x, z, yaw }); return api; },
    clear(x0, x1, z0, z1) { out.clear.push([x0, x1, z0, z1]); return api; },
    /** Domy po obu stronach ulicy wzdluz x. rows: ulice, na ktorych z. */
    village(x0, x1, rows, { style, gap = 22, off = 13, miss = 0.16, lamps = 32, kinds = ['dom'], warm = 1, free = [] }) {
      for (const z of rows) {
        api.road([[x0, z], [(x0 + x1) / 2, z + rng.range(-3, 3)], [x1, z]], { lamps, w: 5.5, warm });
        for (const s of [-1, 1]) for (let x = x0 + 8 + rng.range(0, 8); x < x1 - 6; x += gap * rng.range(0.85, 1.3)) {
          const at = z + s * off * rng.range(0.95, 1.2); if (Math.abs(at) < 34 || rng.next() < miss || free.some(([a, b, c, d]) => x > a && x < b && at > c && at < d)) continue;
          api.put(kinds[rng.int(0, kinds.length - 1)], x, at, (rng.next() < 0.6 ? 0 : HALF) + rng.range(-0.09, 0.09) + (s < 0 ? Math.PI : 0), { style, seed: rng.next() });
        }
      }
      return api;
    },
    /** Rzad samochodow albo autokarow pod sciana placu. */
    line(kind, x0, x1, z, step, yaw = HALF, full = 0.8) { for (let x = x0; x <= x1; x += step) if (rng.next() < full) api.put(kind, x, z + rng.range(-0.4, 0.4), yaw + rng.range(-0.04, 0.04) + (rng.next() < 0.5 ? Math.PI : 0), { seed: rng.next() }); return api; },
    /** Swiatla dalekiego miasta (climb: o ile rosnie na metr w dal, wtedy z gory widac siatke ulic): { x, z, l, w, up, n: ile lamp, houses } za krancem terenu skoczni */
    city(x, z, l, w, up, more = {}) { out.far.push({ x, z, l, w, up, tilt: 0, climb: 0, soft: 160, lamps: 260, houses: 60, style: 'podhale', ...more }); return api; },
  };
  return api;
}

/** Schody i lampy wzdluz zeskoku po lewej, jak na wiekszosci skoczni; ida za siatka. */
const stairs = (p, side = LEFT) => p.road(Array.from({ length: 12 }, (_, i) => { const x = 4 + ((p.F - 26) * i) / 11; return [x, 'banda', side * 4.4]; }), { w: 1.5, kind: 'schody', lamps: 0 });

const PLACES = {
  // osiedle z wielkiej plyty tuz za wybiegiem, szkola z lodowiskiem i domki pod lasem
  'zajecza-gorka'(p) {
    const { F, E } = p;
    p.zone(F - 8, E + 8, -80, -27, 1, 0.03, 16).zone(E + 22, E + 170, -120, -30, 2.5, 0.05).zone(E + 22, E + 170, 30, 120, 2.5, 0.05).zone(F - 6, E + 14, 44, 104, 1.5, 0.05, 16);
    p.yard((F + E) / 2 - 4, -44, 40, 20, { kind: 'lodowisko', lamps: 4 }).put('szkola', (F + E) / 2 - 2, -69, 0).put('kontener', F - 4, -36, 0.1).put('dom', E + 4, -46, HALF, { style: 'osiedle', seed: 0.4 });
    p.yard((F + E) / 2 + 4, 66, 56, 20, { kind: 'parking', lamps: 3 }).line('auto', F + 8, E - 14, 59, 3, HALF, 0.75).line('auto', F + 8, E - 14, 73, 3, HALF, 0.6).line('autokar', F + 6, F + 7, 88, 5, 0, 1);
    p.road([[E + 32, -124], [E + 30, 0], [E + 32, 124]], { lamps: 26 }).road([[F - 4, 84], [E + 32, 84]], { lamps: 28 });
    for (const [x, z, floors] of [[58, -56, 4], [112, -56, 5], [58, -92, 5], [112, -92, 4], [152, -72, 10]]) p.put('blok', E + x, z, x > 150 ? HALF : 0, { floors, seed: p.rng.next() });
    for (const [x, z, floors] of [[62, 58, 4], [118, 58, 4], [90, 96, 5]]) p.put('blok', E + x, z, 0, { floors, seed: p.rng.next() });
    p.road([[E + 32, -74], [E + 170, -74]], { lamps: 26 }).road([[E + 32, 77], [E + 170, 77]], { lamps: 26 }).line('auto', E + 40, E + 160, -67, 3.2, HALF, 0.5).line('auto', E + 40, E + 160, 70, 3.2, HALF, 0.5);
    p.put('kosciol', E + 150, 100, Math.PI, { style: 'nowy' }).city(560, 40, 190, 260, 8, { style: 'osiedle', lamps: 300, houses: 90 });
    p.lift([F - 16, 30], [-30, 30], { kind: 'orczyk', gap: 26, chairs: 16 }); stairs(p);
  },
  // lesna polana: stara stodola, szopa, kapliczka, ostrewki, plot z zerdzi
  'mglawy-zleb'(p) {
    const { F, E } = p;
    p.zone(F - 6, E + 30, -78, -26, 2, 0.06, 18).zone(E + 36, E + 150, 36, 104, 4, 0.08).zone(F + 10, E + 6, 38, 78, 3, 0.06, 16);
    p.put('stodola', F + 24, -46, 0.12, { seed: 0.2 }).put('szopa', F + 56, -38, -0.2, { seed: 0.7 }).put('dom', E - 6, -52, 0.3, { style: 'bale', seed: 0.3 }).put('kapliczka', E + 22, -31, 1.2).put('armatka', F - 2, -30, 0.4);
    for (const [x, z] of [[8, -33], [14, -35], [40, -60], [47, -64], [55, -61]]) p.put('ostrewka', F + x, z, p.rng.range(0, 3));
    p.put('plot', F + 34, -31, 0, { long: 62 }).put('plot', E + 8, -40, HALF, { long: 26 }).put('ratrak', F + 6, -58, 2.4);
    p.road([[E + 34, -90], [E + 28, -20], [E + 34, 40], [E + 60, 70], [E + 150, 72]], { lamps: 0, w: 4.5, kind: 'snieg' }).road([[F + 6, 58], [E + 34, 56]], { lamps: 0, w: 4.5, kind: 'snieg' });
    p.yard(F + 42, 58, 50, 15, { kind: 'parking' }).line('auto', F + 24, F + 64, 63, 3.4, HALF, 0.45).put('autokar', F + 30, 50, 0.03);
    for (const [x, z, y] of [[72, 52, 0.2], [98, 88, 1.4], [126, 56, -0.1]]) p.put('dom', E + x, z, y, { style: 'bale', seed: p.rng.next() }); p.put('stodola', E + 88, 54, 0.1, { seed: 0.9 });
    p.lift([F - 10, -40], [-42, -40], { kind: 'orczyk', gap: 24, chairs: 18 }); stairs(p);
  },
  // huta: hale z dachem pilastym, kominy, wagony, slupy wysokiego napiecia, ceglane familoki
  'hutniczy-garb'(p) {
    const { F, E } = p;
    p.zone(F - 10, E + 12, -112, -27, 1.5, 0.02, 18).zone(E + 24, E + 190, -130, -30, 2, 0.02).zone(E + 24, E + 190, 30, 130, 3, 0.05).zone(F, E + 10, 40, 96, 1.5, 0.03, 16);
    p.put('hala', F + 26, -56, 0, { l: 58, w: 30, seed: 0.3 }).put('hala', F + 26, -90, 0, { l: 58, w: 28, seed: 0.6 }).put('komin', F + 64, -66, 0, { high: 58 }).put('komin', F + 66, -88, 0, { high: 47 }).put('zbiornik', F - 2, -40, 0);
    p.road([[F - 14, -34], [E + 190, -36]], { kind: 'tory', w: 3.4, lamps: 0 }); for (let i = 0; i < 6; i++) p.put('wagon', F + 6 + i * 13.6, -34.1, 0, { seed: p.rng.next() });
    p.put('hala', E + 62, -66, 0, { l: 70, w: 32, seed: 0.1 }).put('hala', E + 62, -106, HALF, { l: 40, w: 34, seed: 0.8 }).put('komin', E + 108, -60, 0, { high: 70 }).put('piec', E + 118, -92, 0).put('hala', E + 156, -70, 0, { l: 50, w: 26, seed: 0.5 });
    p.road([[E + 30, -134], [E + 28, 0], [E + 34, 134]], { lamps: 30 }).road([[E + 34, 62], [E + 190, 62]], { lamps: 30 }).road([[E + 34, 104], [E + 190, 104]], { lamps: 34 });
    for (const z of [48, 76, 92, 117]) for (let x = 54; x < 180; x += 38) p.put('familok', E + x, z, z === 48 || z === 92 ? 0 : Math.PI, { seed: p.rng.next() });
    p.put('kosciol', E + 176, 60, Math.PI, { style: 'cegla' }).yard((F + E) / 2 + 6, 66, 60, 22, { kind: 'parking' }).line('auto', F + 16, E - 12, 60, 3.2, HALF, 0.6).line('autokar', F + 20, F + 60, 75, 4.2, HALF, 0.8).put('kontener', F + 6, 54, 0.05);
    p.out.wires.push({ pts: [[E + 250, -190], [E + 120, -28], [F + 40, 108], [-30, 150], [-190, 200]], high: 34, kind: 'slup' });
    p.city(620, -60, 210, 240, 4, { style: 'huta', lamps: 60, houses: 90 }); stairs(p);
  },
  // rybacka osada na brzegu zamarznietej zatoki: czerwone domki, pomost, lodzie, latarnia morska
  sorholm(p) {
    const { F, E } = p;
    p.zone(E + 26, E + 190, 34, 126, 3, 0.09).zone(F - 4, E + 14, 42, 92, 3, 0.05, 18).zone(E + 30, E + 170, -84, -30, -1, -0.03, 18);
    p.road([[F, 52], [E + 40, 50], [E + 190, 48]], { lamps: 26, warm: 0.7 }).village(E + 44, E + 186, [84], { style: 'nord', gap: 19, warm: 0.7, lamps: 26 });
    for (let x = 50; x < 184; x += 19) p.put('dom', E + x, 37 + p.rng.range(0, 2), p.rng.range(-0.05, 0.05), { style: 'nord', seed: p.rng.next() });
    p.road([[E + 30, 52], [E + 26, 0], [E + 34, -46], [E + 168, -50]], { lamps: 28, warm: 0.7 });
    for (let x = 46; x < 160; x += 17) p.put('rorbu', E + x, -62, HALF + p.rng.range(-0.03, 0.03), { seed: p.rng.next() });
    for (const x of [58, 92, 128]) p.put('pomost', E + x, -84, HALF).put('lodz', E + x + 9, -92 + p.rng.range(-3, 3), HALF + p.rng.range(-0.3, 0.3), { seed: p.rng.next() });
    p.put('latarnia', E + 176, -66, 0).put('kosciol', E + 116, 108, Math.PI, { style: 'klepki' }).yard((F + E) / 2, 70, 60, 20, { kind: 'parking', lamps: 3 }).line('auto', F + 14, E - 14, 64, 3.2, HALF, 0.6).line('autokar', F + 18, F + 40, 78, 4.4, HALF, 1).put('tv', F + 62, 80, 0.02).put('tv', F + 76, 80, 0.02);
    p.lift([F - 14, 32], [-46, 32], { gap: 34, chairs: 20 }); stairs(p, RIGHT);
  },
  // wzgorze nad wielkim miastem: kolejka na szczyt, muzeum przy wybiegu, ulice jak rozsypane koraliki
  yukimine(p) {
    const { F, E } = p;
    p.zone(F - 4, E + 10, -92, -40, 3, 0.05, 20).zone(F + 6, E + 14, 42, 96, 2, 0.04, 18).zone(E + 26, E + 176, -110, -32, 1, 0.02).zone(E + 26, E + 176, 32, 110, 1, 0.02);
    p.put('muzeum', (F + E) / 2 + 6, -62, 0).put('kontener', F + 6, -48, 0.04).put('tv', F + 16, -78, 0).put('tv', F + 31, -78, 0).put('tv', F + 46, -78, 0).lift([F - 16, -44], [-74, -44], { gap: 32, chairs: 30 });
    p.yard((F + E) / 2 + 8, 68, 66, 22, { kind: 'parking', lamps: 3 }).line('autokar', F + 26, F + 70, 78, 4.4, HALF, 0.9).line('auto', F + 22, E - 8, 60, 3.1, HALF, 0.8);
    p.road([[F + 4, 86], [E + 30, 88], [E + 42, 40], [E + 40, -40], [E + 60, -76], [E + 176, -74]], { lamps: 26, warm: 0.25 }).road([[E + 42, 66], [E + 176, 70]], { lamps: 28, warm: 0.25 });
    for (const [x, z, floors] of [[70, 48, 5], [104, 46, 7], [140, 50, 6], [70, 92, 4], [118, 94, 6], [158, 92, 8], [86, -54, 4], [122, -52, 6], [156, -54, 5], [100, -98, 5], [144, -98, 7]]) p.put('wiezowiec', E + x, z, 0, { floors, seed: p.rng.next() });
    p.city(1250, 0, 620, 1150, 34, { style: 'miasto', lamps: 3000, houses: 620, soft: 260, grid: true, climb: 0.075 }); stairs(p);
  },
  // miasteczko w kotlinie: drewniane domy, kosciol w swietle, hotel, oswietlona trasa z wyciagiem, zaplecze telewizji
  'krucza-gran'(p) {
    const { F, E } = p;
    p.zone(F + 4, E + 14, -88, -42, 3, 0.05).zone(F + 2, E + 14, 44, 100, 3, 0.05).zone(E + 32, E + 214, -142, -32, 5, 0.09).zone(E + 32, E + 214, 32, 142, 4, 0.09);
    p.road([[F + 4, -48], [E + 36, -46]], { lamps: 28 }).road([[F, 96], [E + 34, 92]], { lamps: 28 }).road([[E + 36, -146], [E + 34, 0], [E + 36, 146]], { lamps: 24 });
    for (let i = 0; i < 6; i++) p.put('tv', F + 22 + i * 7, -62, HALF, { seed: i / 6 }); p.put('kontener', F + 70, -58, 0).put('kontener', F + 70, -64, 0).put('dom', F + 86, -68, 0, { style: 'podhale', seed: 0.2 });
    p.yard((F + E) / 2 + 4, 66, 76, 30, { kind: 'parking', lamps: 4 }).line('autokar', F + 16, F + 50, 60, 4.4, HALF, 0.95).line('auto', F + 58, E, 57, 3.1, HALF, 0.85).line('auto', F + 14, E, 76, 3.1, HALF, 0.8);
    const free = [[E + 40, E + 96, -84, -40], [E + 82, E + 140, 34, 78]];
    p.put('hotel', E + 68, -62, 0, { style: 'podhale' }).yard(E + 68, -47, 46, 10, { kind: 'plac' }).put('kosciol', E + 112, 54, Math.PI, { style: 'iglica' });
    p.village(E + 42, E + 210, [-92, -122, -56], { style: 'podhale', free }).village(E + 42, E + 210, [52, 86, 118], { style: 'podhale', free });
    p.lift([F - 12, -50], [-78, -50], { gap: 36, chairs: 30 }).road([[F + 6, -84], [F - 40, -82], [40, -80], [-40, -84]], { kind: 'trasa', w: 24, lamps: 38, warm: 0 }).put('ratrak', F - 6, -78, 2.8).put('armatka', 60, -66, 0.3).put('armatka', 118, -95, 0.3);
    p.clear(24, 52, -72, -12).clear(-70, F, -58, -43); p.city(720, 40, 170, 300, 16, { lamps: 420, houses: 150 }); stairs(p);
  },
  // osada na stoku wulkanu: jasne kamienne domy na tarasach, dzwonnica, na grani biale kopuly obserwatorium
  'monte-ceniza'(p) {
    const { F, E } = p;
    p.zone(F, E + 16, 48, 104, 4, 0.12).zone(E + 30, E + 200, 32, 140, 5, 0.24, 24).zone(E + 34, E + 180, -100, -32, 4, 0.05).zone(F + 4, E + 10, -74, -34, 1, 0.02, 14).zone(-160, -98, 56, 102, 176, 0.3, 14); // ostatnie: polka na grani pod kopuly
    p.village(E + 40, E + 196, [50, 80, 112], { style: 'wloska', gap: 15, off: 10.5, miss: 0.1 }).put('kosciol', E + 122, 65, Math.PI, { style: 'dzwonnica' }).village(E + 46, E + 176, [-62], { style: 'wloska', gap: 17, off: 11 });
    p.road([[E + 34, -104], [E + 32, 0], [E + 36, 140]], { lamps: 26 }).yard((F + E) / 2, 70, 60, 20, { kind: 'parking', lamps: 3 }).line('auto', F + 16, E - 10, 63, 3.1, HALF, 0.7).line('autokar', F + 20, F + 46, 78, 4.4, HALF, 0.9);
    p.put('tv', F + 26, -54, HALF).put('tv', F + 33, -54, HALF).put('tv', F + 40, -54, HALF).put('kontener', F + 54, -52, 0).put('dom', F + 74, -54, 0, { style: 'wloska', seed: 0.5 });
    p.lift([F - 10, 34], [-104, 34], { gap: 42, chairs: 24 }); for (const [x, z, r] of [[-128, 66, 8], [-146, 88, 6], [-112, 92, 5]]) p.put('kopula', x, z, 0, { r });
    p.put('murek', 46, -34, 0, { long: 60 }).put('murek', 100, -40, 0, { long: 70 }).city(760, 60, 200, 300, 10, { style: 'wloska', lamps: 340, houses: 130 }); stairs(p);
  },
  // centrum narciarskie w sloncu poranka: mniejsze skocznie obok, stadion biegowy, drewniane domy i kozolce
  'velika-senca'(p) {
    const { F, E } = p;
    p.zone(F + 4, E + 10, -112, -44, 4, 0.05).zone(F - 6, E + 14, 46, 128, 3, 0.03).zone(E + 30, E + 210, -120, -32, 3, 0.07).zone(E + 30, E + 210, 32, 130, 3, 0.06);
    p.put('skocznia', F - 8, 78, 0, { K: 95 }).put('skocznia', F - 30, 112, 0, { K: 60 }).put('skocznia', F - 44, 138, 0, { K: 35 });
    p.put('hotel', F + 74, -70, 0, { style: 'alpy' }).yard(F + 74, -53, 60, 14, { kind: 'plac' }).put('tv', F + 24, -58, HALF).put('tv', F + 31, -58, HALF).put('tv', F + 38, -58, HALF).put('kontener', F + 16, -84, 0);
    p.yard(E - 34, 84, 84, 44, { kind: 'stadion' }).road([[E + 20, 84], [E + 80, 40], [E + 190, 34], [E + 200, 20], [E + 60, -18], [E + 26, 20], [E - 60, 58]], { kind: 'biegi', w: 7, lamps: 0 });
    p.road([[E + 36, -124], [E + 34, 0], [E + 40, 134]], { lamps: 32 }).village(E + 46, E + 206, [-60, -96], { style: 'alpy', gap: 25 }).village(E + 46, E + 206, [66, 104], { style: 'alpy', gap: 27 }).put('kosciol', E + 150, 84, Math.PI, { style: 'cebula' });
    for (const [x, z] of [[52, 45], [96, -36], [146, 48]]) p.put('kozolec', E + x, z, p.rng.range(-0.2, 0.2)); p.yard(E + 60, -38, 40, 10, { kind: 'parking' }).line('autokar', E + 44, E + 78, -38, 4.6, HALF, 0.9);
    p.lift([F - 14, -46], [-92, -46], { gap: 44, chairs: 34 }).city(860, -20, 190, 280, 6, { style: 'alpy', lamps: 60, houses: 130 }); stairs(p);
  },
  // wielki osrodek w sloncu: hotele, trasy, kolej linowa, armatki, pelny parking
  'wielki-orlik'(p) {
    const { F, E } = p;
    p.zone(F + 6, E + 16, 46, 118, 5, 0.05).zone(F + 10, E + 10, -106, -46, 5, 0.07).zone(E + 34, E + 236, -150, -34, 6, 0.1, 26).zone(E + 34, E + 236, 34, 150, 5, 0.1, 26);
    p.yard((F + E) / 2 + 4, 82, 108, 50, { kind: 'parking' }); for (const z of [64, 79, 94]) p.line('auto', F + 14, E, z, 3.1, HALF, 0.85); p.line('autokar', F + 18, F + 80, 107, 4.4, HALF, 0.9);
    for (let i = 0; i < 6; i++) p.put('tv', F + 30 + i * 7.5, -60, HALF, { seed: i / 6 }); p.put('stacja', F + 14, -74, 0).lift([F + 10, -74], [-110, -74], { kind: 'gondola', gap: 60, chairs: 18 }).put('kontener', F + 84, -58, 0).put('kontener', F + 84, -64, 0);
    p.put('hotel', E + 82, -64, 0, { style: 'alpy' }).put('hotel', E + 146, -64, 0, { style: 'alpy', seed: 0.7 }).put('hotel', E + 100, 66, Math.PI, { style: 'alpy', seed: 0.4 }).road([[E + 38, -154], [E + 36, 0], [E + 40, 154]], { lamps: 34 });
    p.village(E + 50, E + 230, [-102, -134], { style: 'alpy', gap: 26 }).village(E + 50, E + 230, [94, 128], { style: 'alpy', gap: 26 }).put('kosciol', E + 186, 62, Math.PI, { style: 'cebula' });
    p.road([[F + 2, -116], [180, -112], [90, -104], [-60, -110]], { kind: 'trasa', w: 30, lamps: 0 }).put('armatka', 100, -86, 0.2).put('armatka', 190, -92, 0.2).put('armatka', 30, -88, 0.2).put('ratrak', F - 20, -112, 2.7);
    p.road([[E + 30, 24], [E + 120, 22], [E + 230, 28], [E + 236, -20], [E + 120, -24], [E + 30, -20]], { kind: 'biegi', w: 6, lamps: 0 }).city(960, 30, 210, 320, 14, { style: 'alpy', lamps: 60, houses: 150 }); stairs(p);
  },
  // schronisko na polce, kolej linowa nad przepascia, plotki przeciwlawinowe i galeria drogi
  przepasc(p) {
    const { F, E } = p;
    p.zone(F + 30, E + 20, 44, 110, 2, 0.02, 24).zone(E + 40, E + 200, 36, 110, 2, 0.03, 26).zone(E + 40, E + 190, -90, -34, 6, 0.1, 22);
    p.put('hotel', F + 84, 74, Math.PI, { style: 'schronisko' }).yard(F + 84, 58, 70, 12, { kind: 'plac' }).put('dom', F + 130, 80, 0.1, { style: 'bale', seed: 0.5 }).put('szopa', F + 146, 62, 0.4, { seed: 0.4 }).put('maszt', F + 118, 96, 0, { high: 26 });
    p.lift([F + 60, 96], [-120, 96], { kind: 'wagon', gap: 150, chairs: 2, tall: 26 }).put('stacja', F + 56, 96, 0); for (let i = 0; i < 9; i++) for (const k of [0, 1]) p.put('lawina', 60 + i * 34 + k * 14, -74 - k * 26, 0);
    p.road([[E + 46, -88], [E + 42, 0], [E + 44, 60], [E + 200, 72]], { lamps: 30 }).put('galeria', E + 100, -62, 0, { long: 90 });
    for (const [x, z] of [[72, 88], [108, 52], [142, 90], [178, 54]]) p.put('dom', E + x, z, p.rng.range(-0.3, 0.3), { style: 'bale', seed: p.rng.next() }); p.city(1240, 20, 240, 360, 10, { style: 'alpy', lamps: 160, houses: 130 }); stairs(p, RIGHT);
  },
  // baza polarna pod lodospadem: szklane kopuly, ratraki, maszty, zamarzniete jezioro
  lodospad(p) {
    const { F, E } = p;
    p.zone(F + 30, E + 30, 44, 112, 3, 0.03, 26).zone(E + 40, E + 230, -110, -36, 4, 0.05, 26).zone(E + 40, E + 230, 36, 120, 3, 0.05, 26);
    for (const [x, z, r] of [[60, 62, 7], [84, 72, 9], [112, 60, 7], [134, 78, 8], [160, 62, 7]]) p.put('szklana', F + x, z, 0, { r }); for (const [x, z, r] of [[66, -58, 8], [98, -72, 9], [132, -56, 7], [170, -70, 8], [80, 60, 8], [120, 76, 9], [160, 58, 7]]) p.put('szklana', E + x, z, 0, { r });
    p.road([[F + 34, 48], [E + 30, 48], [E + 44, 48], [E + 226, 46]], { lamps: 18, warm: 0.5, w: 4, kind: 'snieg' }).road([[E + 44, 48], [E + 42, -44], [E + 226, -46]], { lamps: 20, warm: 0.5, w: 4, kind: 'snieg' });
    p.put('ratrak', F + 40, 80, 0.4).put('ratrak', F + 40, 88, 0.5).put('maszt', F + 176, 92, 0, { high: 34 }).put('kontener', F + 186, 66, 0).put('kontener', F + 186, 72, 0).put('stacja', E + 200, -84, 0); stairs(p, RIGHT);
  },
  // hala pod serownia: zaklad z napisem na dachu i silosami, stragany z serem przy wybiegu, bacowki z dymem, owce w koszarze
  'hala-serowina'(p) {
    const { F, E, N } = p, mid = (F + E) / 2;
    p.zone(F + 6, E + 14, -112, -34, 4, 0.1, 15).zone(F, E + 14, 46, 104, 3, 0.05, 24).zone(E + 30, E + 200, -126, -32, 5, 0.13, 29).zone(E + 30, E + 200, 32, 126, 4, 0.09, 29);
    p.put('serownia', mid + 4, -72, 0).sign(mid - 6, -61.6, 34, { up: 9.4 }).yard(mid + 4, -52, 74, 13, { kind: 'plac', lamps: 3 }).line('dostawczak', mid - 22, mid + 34, -56, 5.2, HALF, 0.6);
    for (let i = 0; i < 4; i++) p.put('stragan', F + 24 + i * 9, -40, 0, { seed: i / 5 }); p.put('krag', F + 13, -42, -1.25, { r: 4.6 }).blow(F + 68, -29, 0.12).clear(F + 58, F + 80, -40, -18);
    for (const [x, z, yaw, seed] of [[E + 4, -35, 0.25, 0.2], [E + 22, -36, -0.2, 0.7], [E + 14, -62, 0.1, 0.45], [E + 52, -78, 2.9, 0.1], [E + 74, -84, 0.3, 0.8], [E + 60, 44, 2.8, 0.3], [E + 82, 42, 3.3, 0.6]]) p.put('serdom', x, z, yaw, { seed });
    p.sign(N * 0.6, -47, 40, { up: 1.2, slope: true }).clear(N * 0.6 - 50, N * 0.6 + 38, -66, -12);
    p.put('bacowka', E + 58, -52, 0.3, { seed: 0.4 }).put('bacowka', E + 84, -66, -0.15, { seed: 0.9 }).put('stodola', E + 112, -56, 0.1, { seed: 0.4 }).put('plot', E + 72, -40, 0, { long: 48 }).put('plot', E + 48, -46, HALF, { long: 12 });
    for (let i = 0; i < 11; i++) p.put('owca', E + 52 + p.rng.range(0, 40), -43 - p.rng.range(0, 4), p.rng.range(0, 6.28), { seed: p.rng.next() });
    p.road([[E + 40, -130], [E + 34, 0], [E + 40, 128]], { lamps: 30 }).road([[F - 4, -47], [E + 38, -48]], { lamps: 28 }).village(E + 46, E + 196, [60, 94], { style: 'podhale', gap: 24 }).village(E + 60, E + 196, [-92], { style: 'bale', gap: 26, kinds: ['dom', 'serdom'] }).put('kosciol', E + 158, 116, Math.PI, { style: 'iglica' });
    p.yard(mid + 6, 74, 78, 26, { kind: 'parking', lamps: 3 }).line('auto', F + 14, E - 10, 66, 3.1, HALF, 0.75).line('autokar', F + 20, F + 66, 82, 4.4, HALF, 0.9).put('tv', F + 78, 90, 0).put('tv', F + 93, 90, 0);
    p.lift([F - 14, 38], [-60, 38], { gap: 38, chairs: 28 }).city(760, 20, 180, 280, 8, { lamps: 160, houses: 130 }); stairs(p);
  },
  // ferma: trzy chlewnie z silosami paszowymi, wytwornia pasz z nazwa na dachu, biogazownia, wybieg dla swin i paszowozy na placu
  'pig-squeal'(p) {
    const { F, E, N } = p, mid = (F + E) / 2;
    p.zone(F + 4, E + 14, -124, -34, 2, 0.02, 22).zone(F, E + 14, 44, 108, 2, 0.02, 24).zone(E + 26, E + 210, -140, -30, 2, 0.02, 30).zone(E + 26, E + 210, 30, 130, 2, 0.02, 30);
    p.put('chlewnia', mid + 6, -68, 0, { l: 72, seed: 0.2 }).put('chlewnia', mid + 6, -92, 0, { l: 72, seed: 0.5 }).put('chlewnia', mid + 6, -116, 0, { l: 72, seed: 0.8 }).sign(mid + 4, -59.4, 40, { up: 3.5 });
    p.yard(mid + 8, -51, 84, 12, { kind: 'plac', lamps: 3 }).put('paszowoz', mid - 12, -52.5, 0.02, { seed: 0.3 }).put('paszowoz', mid + 12, -49.5, Math.PI + 0.03, { seed: 0.6 }).put('kontener', mid + 36, -54, 0.03);
    p.clear(-108, -2, -30, 40).clear(-70, 36, 14, 74).put('wybieg', F + 26, -37.5, 0, { l: 34, w: 10 }).clear(F + 6, F + 46, -46, -30);
    p.sign(N * 0.62, -47, 40, { up: 1.2, slope: true }).clear(N * 0.62 - 50, N * 0.62 + 38, -66, -12);
    p.put('wytwornia', E + 74, -64, 0, { seed: 0.4 }); for (let i = 0; i < 4; i++) p.put('silos', E + 116 + i * 12.5, -62, 0, { r: 5.6, high: 17 }); p.put('biogaz', E + 66, -112, 0, { r: 12 }).put('biogaz', E + 98, -114, 0, { r: 12 }).put('biogaz', E + 128, -108, 0, { r: 8 }).put('chlewnia', E + 176, -104, HALF, { l: 58, seed: 0.35 });
    p.road([[F - 2, -45], [E + 34, -45]], { lamps: 30 }).road([[E + 40, -144], [E + 34, 0], [E + 40, 134]], { lamps: 30 }).road([[E + 36, -84], [E + 206, -84]], { lamps: 30 }).line('auto', E + 48, E + 66, -45, 3.1, HALF, 0.8).put('paszowoz', E + 104, -47, 0.04, { seed: 0.8 });
    p.yard(mid + 6, 74, 78, 26, { kind: 'parking', lamps: 3 }).line('auto', F + 14, E - 10, 66, 3.1, HALF, 0.75).line('autokar', F + 20, F + 66, 82, 4.4, HALF, 0.9).put('tv', F + 78, 92, 0).put('tv', F + 93, 92, 0);
    p.village(E + 48, E + 200, [58, 96], { style: 'osiedle', gap: 25, miss: 0.25 }).put('stodola', E + 126, 38, 0.06, { seed: 0.4 }).put('kosciol', E + 170, 78, Math.PI, { style: 'nowy' });
    p.out.wires.push({ pts: [[E + 250, -210], [E + 60, -170], [F - 40, -160], [-180, -150]], high: 30, kind: 'slup' }); p.city(700, 60, 170, 260, 4, { style: 'osiedle', lamps: 130, houses: 80 }); stairs(p);
  },
  // plac budowy: surowe bloki i dzwigi za wybiegiem, wezel betoniarski, baraki, koparki przy haldach, a dalej osiedle, ktore juz oddali
  'budowa-dzokerek'(p) {
    const { F, E, N } = p, mid = (F + E) / 2;
    p.zone(F - 6, E + 20, -128, -30, 2, 0.02, 24).zone(F, E + 14, 44, 112, 2, 0.02, 24).zone(E + 26, E + 214, -140, -30, 2, 0.02, 30).zone(E + 26, E + 214, 30, 132, 2, 0.02, 30);
    p.put('zelbet', mid + 4, -84, 0, { l: 46, w: 17, floors: 7, done: 2, seed: 0.3, high: 25 }).put('zuraw', mid - 30, -100, -0.35, { high: 44 }).put('zelbet', mid + 62, -98, 0, { l: 30, w: 16, floors: 4, done: 1, seed: 0.6, high: 15 }).sign(mid + 4, -75.2, 38, { up: 24.6 });
    p.put('parkan', mid - 2, -40, 0, { long: 92 }).put('koparka', mid - 32, -54, 0.35, { seed: 0.2 }).put('halda', mid - 20, -56, 0, { r: 6.5 }).put('halda', mid - 42, -62, 0, { r: 5, hex: '#6f6a64' }).put('betoniarka', mid + 6, -54, Math.PI + 0.06).put('wywrotka', mid + 22, -52, 0.04, { seed: 0.2 }).put('ladowarka', mid - 8, -60, 2.6).put('palety', mid + 36, -58, 0.03, { many: 7, seed: 0.3 }).put('sklad', mid + 56, -56, 0.05);
    p.put('baraki', mid + 56, -70, 0, { many: 4, floors: 2, seed: 0.4 }).put('toaleta', mid + 72, -62, 0, { many: 4 }).yard(mid + 14, -57, 74, 14, { kind: 'plac', lamps: 3 });
    p.clear(-134, -2, -44, 40).clear(-80, 40, 12, 78); p.sign(N * 0.6, -48, 44, { up: 1.2, slope: true }).clear(N * 0.6 - 54, N * 0.6 + 42, -68, -12);
    p.put('wezel', E + 62, -70, 0).put('betoniarka', E + 74, -60, 0.04).put('betoniarka', E + 52, -52, Math.PI).put('koparka', E + 98.5, -55, 0.3, { seed: 0.8 }).put('halda', E + 112, -58, 0, { r: 7 }).put('halda', E + 124, -52, 0, { r: 5, hex: '#b39a72' });
    p.put('zelbet', E + 154, -74, 0, { l: 40, w: 16, floors: 9, done: 5, seed: 0.1, high: 31 }).put('zuraw', E + 126, -92, -0.5, { high: 52 }).put('zelbet', E + 116, -122, 0, { l: 34, w: 16, floors: 5, done: 0, seed: 0.8, high: 18, plan: false }).put('zuraw', E + 176, -114, 2.7, { high: 40 }).put('blok', E + 58, -122, 0, { floors: 5, seed: 0.2 });
    p.put('blok', E + 62, 62, 0, { floors: 5, seed: 0.55 }).put('blok', E + 118, 62, 0, { floors: 5, seed: 0.05 }).put('blok', E + 176, 64, HALF, { floors: 10, seed: 0.3 }).put('blok', E + 66, 104, 0, { floors: 4, seed: 0.8 }).put('zelbet', E + 124, 104, 0, { l: 38, w: 15, floors: 6, done: 4, seed: 0.45, high: 21 }).put('parkan', E + 112, 90, 0, { long: 58 });
    p.gate(E + 20, 8.4).cones(E + 3, E + 28, 6.5);
    p.road([[E + 40, -144], [E + 34, 0], [E + 40, 136]], { lamps: 30 }).road([[E + 38, -44], [E + 210, -44]], { lamps: 30 }).road([[E + 38, 82], [E + 210, 82]], { lamps: 30 }).line('auto', E + 48, E + 160, 74, 3.1, HALF, 0.6).put('wywrotka', E + 90, -42.4, Math.PI, { seed: 0.7 });
    p.yard(mid + 6, 76, 84, 26, { kind: 'parking', lamps: 3 }).line('auto', F + 16, E - 14, 68, 3.1, HALF, 0.75).line('autokar', F + 22, F + 70, 84, 4.4, HALF, 0.9).put('tv', F + 84, 94, 0).put('tv', F + 99, 94, 0);
    p.out.wires.push({ pts: [[E + 250, -230], [E + 60, -190], [F - 40, -178], [-190, -170]], high: 32, kind: 'slup' }); p.city(700, 40, 190, 280, 5, { style: 'osiedle', lamps: 220, houses: 110 }); stairs(p);
  },
  // norweskie centrum lotow: mniejsza skocznia obok, drewniane domy, parkingi w lesie, biegowki nad jezioro
  stormvidda(p) {
    const { F, E } = p;
    p.zone(F + 4, E + 12, -112, -46, 3, 0.05).zone(F, E + 14, 46, 116, 3, 0.05).zone(E + 32, E + 214, -130, -32, 3, 0.05).zone(E + 32, E + 214, 32, 130, 3, 0.05);
    p.put('skocznia', F - 26, -84, 0, { K: 105 }); for (let i = 0; i < 6; i++) p.put('tv', F + 40 + i * 7.5, -60, HALF, { seed: i / 6 }); p.put('kontener', F + 90, -58, 0).put('kontener', F + 90, -64, 0).put('dom', E - 4, -76, 0, { style: 'nord', seed: 0.9 });
    p.yard((F + E) / 2 + 4, 82, 100, 46, { kind: 'parking', lamps: 4 }); for (const z of [66, 80]) p.line('auto', F + 14, E, z, 3.1, HALF, 0.85); p.line('autokar', F + 18, F + 80, 98, 4.4, HALF, 0.9);
    p.road([[E + 36, -134], [E + 34, 0], [E + 40, 134]], { lamps: 28 }).village(E + 48, E + 210, [-58, -98], { style: 'nord', gap: 27, miss: 0.3 }).village(E + 48, E + 210, [62, 102], { style: 'nord', gap: 27, miss: 0.3 }).put('kosciol', E + 128, 84, Math.PI, { style: 'klepki' });
    p.road([[E + 20, 40], [E + 60, 22], [E + 200, 26], [E + 206, -22], [E + 70, -20], [E + 24, -38]], { kind: 'biegi', w: 6, lamps: 30, warm: 0 }).lift([F - 12, 42], [-84, 42], { gap: 42, chairs: 30 }); stairs(p);
  },
  // nic poza sniegiem: ratraki, ktore to usypaly, namioty ekipy i maszt z antena
  frostafell(p) {
    const { E } = p;
    p.zone(E + 14, E + 66, 26, 58, 1, 0.02, 24).zone(E + 22, E + 62, -56, -28, 1, 0.02, 24); p.put('ratrak', E + 40, -38, 0.5).put('ratrak', E + 50, -44, 0.35).put('kontener', E + 30, -46, 0).put('maszt', E + 34, -50, 0, { high: 14 });
    for (const [x, z, yaw, seed] of [[24, 34, -0.3, 0.8], [33, 39, 0.5, 0.5], [44, 36, 0.2, 0.2], [52, 44, -0.6, 0.9]]) p.put('namiot', E + x, z, yaw, { seed }); p.put('kontener', E + 38, 48, 0).put('kontener', E + 38, 52, 0);
  },
  // angielska wies: domy z miodowego kamienia, kosciol z kwadratowa wieza, pub, czerwona budka, murki i owce
  mossbury(p) {
    const { F, E } = p, mid = (F + E) / 2;
    p.zone(F - 10, E + 10, -86, -26, 1.2, 0.02, 18).zone(F - 6, E + 12, 34, 96, 1, 0.02, 18).zone(E + 18, E + 190, -120, -26, 1.5, 0.02).zone(E + 18, E + 190, 26, 120, 1.5, 0.02);
    p.put('kosciol', mid - 6, -62, Math.PI, { style: 'norman' }).put('murek', mid - 6, -42, 0, { long: 64 }).put('dom', E - 2, -48, 0.1, { style: 'anglia', seed: 0.33 }).put('dom', F - 12, -40, -0.1, { style: 'anglia', seed: 0.62 });
    p.put('pub', E + 34, -40, 0, { seed: 0.4 }).put('budkatel', E + 22, -30, 0.2).put('szopa', F + 2, 40, 0.2, { seed: 0.5 }).put('dab', mid + 30, -34, 0, { seed: 0.3 }).put('dab', mid - 26, 45, 0, { seed: 0.75 }).put('dab', E + 26, 34, 0, { seed: 0.55 }).put('dab', E + 60, -28, 0, { seed: 0.1 }).put('dab', E + 100, 30, 0, { seed: 0.9 }).put('dab', 12, -46, 0, { seed: 0.65 }).put('stodola', F + 20, 66, 0.15, { seed: 0.6 });
    p.put('murek', mid + 4, 34, 0, { long: 84 }).put('murek', mid + 4, 84, 0, { long: 84 }).put('zywoplot', mid + 4, 100, 0, { long: 90 }).put('zywoplot', mid - 6, -90, 0, { long: 84 }).put('zywoplot', E + 100, -26, 0, { long: 60 }).put('murek', E + 14, 58, HALF, { long: 48 }).put('murek', 20, -40, 0, { long: 60 });
    for (let i = 0; i < 16; i++) p.put('owca', mid + p.rng.range(-22, 40), p.rng.range(40, 60), p.rng.range(0, 6.28), { seed: p.rng.next() });
    p.road([[E + 26, -124], [E + 24, 0], [E + 28, 124]], { lamps: 34, w: 5 }).village(E + 38, E + 186, [-58, -96], { style: 'anglia', gap: 19, off: 10.5, miss: 0.12, lamps: 36 }).village(E + 38, E + 186, [44, 82], { style: 'anglia', gap: 20, off: 10.5, miss: 0.14, lamps: 36 });
    p.yard(E + 44, -34, 26, 8, { kind: 'plac' }).line('auto', E + 34, E + 56, -34, 3.4, HALF, 0.7).city(560, 20, 170, 260, 5, { style: 'anglia', lamps: 70, houses: 90 }); stairs(p);
  },
  // stacja na grani: kopula radaru, maszty, kolej linowa znikajaca w chmurach
  'koniec-swiata'(p) {
    const { F, E } = p;
    p.zone(F + 60, E + 30, 40, 96, 1, 0, 26).zone(E + 40, E + 190, -90, -34, 0, 0, 26);
    p.put('kopula', F + 110, 66, 0, { r: 11 }).put('kopula', F + 146, 74, 0, { r: 6 }).put('stacja', F + 178, 66, 0).put('maszt', F + 128, 88, 0, { high: 38 }).put('maszt', F + 86, 82, 0, { high: 24 }).put('kontener', F + 90, 60, 0).put('kontener', F + 90, 66, 0);
    p.put('kopula', E + 80, -58, 0, { r: 9 }).put('kontener', E + 108, -56, 0).put('kontener', E + 122, -56, 0.05).put('maszt', E + 96, -72, 0, { high: 30 }).road([[F + 70, 54], [E + 40, 50], [E + 44, -44], [E + 180, -48]], { lamps: 0, w: 4, kind: 'snieg' });
    p.lift([F + 182, 66], [F + 420, 330], { kind: 'gondola', gap: 90, chairs: 8, drop: true }); stairs(p, RIGHT);
  },
};

const cache = new WeakMap();
/** Opis okolicy: { zones, roads, yards, items, lifts, wires, clear, far }. Skocznia bez wpisu ma pusta okolice. */
export function okolicaOf(hill) {
  if (!cache.has(hill)) { const p = place(hill); PLACES[hill.id]?.(p); cache.set(hill, p.out); }
  return cache.get(hill);
}

const smooth = (t) => { const v = t < 0 ? 0 : t > 1 ? 1 : t; return v * v * (3 - 2 * v); };
/** Wyrownane place wpisane w teren y: zones z okolicy albo far. floor: dno doliny. */
export function flatten(zones, floor, x, z, y) {
  for (const o of zones) {
    const dx = Math.abs(x - o.x) - o.l, dz = Math.abs(z - o.z) - o.w; if (dx >= o.soft || dz >= o.soft) continue;
    const climb = o.climb ? o.climb * (x - o.x) : 0, k = (dx <= 0 ? 1 : 1 - smooth(dx / o.soft)) * (dz <= 0 ? 1 : 1 - smooth(dz / o.soft)); y += (floor + o.up + o.tilt * (Math.abs(z) - Math.abs(o.z)) + climb - y) * k;
  }
  return y;
}

/** Bryly, ktorym warto policzyc cien na sniegu: [dlugosc, szerokosc, wysokosc]. */
export const SOLID = { gigant: [15, 11, 9], zelbet: [34, 16, 20], wezel: [28, 7, 20], baraki: [25, 3, 5.5], betoniarka: [9, 2.5, 3.6], wywrotka: [8, 2.4, 3], koparka: [5, 2.8, 3], ladowarka: [6, 2.6, 3], halda: [8, 8, 2.4], palety: [11, 3, 1.8], sklad: [12, 4, 2.4], toaleta: [5, 1.2, 2.2], zuraw: [2, 2, 40], chlewnia: [72, 15, 7], paszowoz: [11, 2.5, 3.6], wytwornia: [50, 20, 27], silos: [11, 11, 20], biogaz: [24, 24, 11], serownia: [58, 20, 10], krag: [9, 9, 5], stragan: [6, 4, 3.6], bacowka: [11, 9, 8], serdom: [10, 8, 6], dom: [13, 10, 8], hotel: [48, 17, 20], blok: [46, 11, 13], hala: [58, 30, 14], kosciol: [27, 12, 14], stodola: [20, 11, 9], szopa: [7, 5, 4], familok: [32, 10, 10], muzeum: [46, 16, 8], szkola: [60, 16, 8], tv: [12, 2.6, 3.8], autokar: [12, 2.5, 3.3], auto: [4.3, 1.8, 1.4], kontener: [7, 2.6, 2.7], stacja: [18, 12, 8], komin: [4, 4, 40], zbiornik: [19, 19, 14], piec: [16, 16, 30], kopula: [16, 16, 14], szklana: [14, 14, 7], wagon: [12, 2.8, 3.5], rorbu: [11, 7, 7], kozolec: [18, 2, 7], galeria: [90, 9, 7], pub: [19, 9, 8], budkatel: [1, 1, 2.6], namiot: [5, 4, 2.6], dab: [1.6, 1.6, 12] };
/** Ile m od srodka zajmuje rzecz, na tyle nie rosna przy niej drzewa. */
const ROOM = { zelbet: 30, wezel: 34, baraki: 18, betoniarka: 7, wywrotka: 7, koparka: 9, ladowarka: 6, halda: 9, palety: 8, sklad: 11, toaleta: 6, zuraw: 7, parkan: 6, chlewnia: 38, paszowoz: 7, wytwornia: 30, silos: 8, biogaz: 15, wybieg: 18, serownia: 36, krag: 8, stragan: 5, bacowka: 11, serdom: 10, owca: 3, hotel: 30, blok: 26, hala: 34, kosciol: 20, szkola: 28, muzeum: 34, familok: 18, wiezowiec: 18, stodola: 13, dom: 11, kopula: 14, szklana: 12, skocznia: 0, galeria: 40, zbiornik: 14, piec: 22, komin: 8, auto: 3, plot: 2, lawina: 7, stacja: 15, pub: 16, budkatel: 3, namiot: 5, dab: 7 };
const near = (x, z, pts, wide) => { for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < wide) return true; } return false; };
/** Czy w tym miejscu cos stoi, wiec drzewo nie moze tu rosnac. */
export function taken(hill, x, z) {
  const o = okolicaOf(hill);
  for (const [a, b, c, d] of o.clear) if (x > a && x < b && z > c && z < d) return true;
  for (const y of o.yards) if (Math.abs(x - y.x) < y.l / 2 + 5 && Math.abs(z - y.z) < y.w / 2 + 5) return true;
  for (const i of o.items) { const r = ROOM[i.kind] ?? 6; if (Math.abs(x - i.x) < r && Math.abs(z - i.z) < r) return true; }
  for (const r of o.roads) if (r.kind !== 'schody' && near(x, z, r.pts, r.w / 2 + (r.kind === 'trasa' ? 2 : 4))) return true;
  for (const l of o.lifts) if (near(x, z, [l.from, l.to], l.kind === 'orczyk' ? 4.5 : 6)) return true;
  return false;
}
