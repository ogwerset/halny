// Kamery to czyste funkcje: migawka skoku -> pozycja, cel, kat widzenia. Wygladzanie jest wspolne.
import * as THREE from 'three';
import { clamp, lerp } from '../core/hill.js';
import { groundHeight, slopeHalfWidth } from './world/ground.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const dirOf = (f) => { const v = Math.hypot(f.vx, f.vy) || 1; return v > 2 ? [f.vx / v, f.vy / v] : f.phase === 'outrun' ? [Math.cos(f.slope), -Math.sin(f.slope)] : [0.85, -0.5]; };

/** Ujecia, ktorych nie wybiera sie z menu. lens: srednica zrenicy obiektywu w metrach, od niej zalezy, jak nieostre jest tlo. */
const SHOTS = {
  // belka od przodu, jak pokazuja ja transmisje: twarz, numer i nic wiecej
  gate(f) {
    const down = Math.tan(f.slope ?? 0.6), x = f.x + 4.4;
    return { pos: V(x, f.y - 4.4 * down + 2.15, 1.7), look: V(f.x + 0.12, f.y + 0.78, 0), fov: 23, wide: 1.9, lead: 0, lens: 0.05, cut: 'belka' };
  },
  // zza bandy na buli, w strone progu: skoczek wyjezdza z rozbiegu prosto na kamere i przelatuje obok. Kamera stoi tak wysoko, zeby zza krawedzi progu bylo widac ostatnie 20 m rozbiegu
  bulge(f, h) {
    const x = Math.min(h.n * 0.36, 64), z = 10.5, run = h.inrunAt(20), pos = V(x, Math.max(h.surface(x) + 3.2, groundHeight(h, x, z) + 3.2, 2.4 - ((run.y + 0.4) / -run.x) * x), z), look = V(f.x + 0.3, f.y + 0.7, 0), away = pos.distanceTo(look);
    return { pos, look, fov: (360 / Math.PI) * Math.atan(lerp(2.6, 1.9, clamp((f.x + 10) / 30, 0, 1)) / away), fixed: true, track: true, wide: 2.3, lead: 0, lens: 0.1, cut: 'bula' };
  },
};

export const CAMERAS = [
  { id: 'side', name: 'Z boku', stiff: 7, view(f, h, anchors, head, tape, across) {
    if (f.phase === 'gate') return SHOTS.gate(f);
    // Jedzie rowno ze skoczkiem miedzy nim a lasem, prawie na jego wysokosci: widac kat ciala do nart i ile zostalo do sniegu.
    const air = f.phase === 'flight', low = air ? clamp(f.height, 0, 16) : 0, run = clamp((4 - f.x) / 10, 0, 1); // im wyzej nad zeskokiem, tym dalej i szerzej
    const z = lerp(10.5, 9, run) + low * 0.32, ahead = lerp(1.6, 1, run), x = f.x + ahead, up = lerp(1.5, 2.6, run) + low * 0.1;
    // wywrotka: kamera trzyma ten sam odstep od ciala, ktore leci w bok, a gdy leci na nia, stoi po drugiej stronie
    const body = f.fall?.z ?? 0, Z = across ? Math.max(-z, body - z) : Math.min(z, body + z);
    const y = Math.max(f.y + up, groundHeight(h, x, Z) + 1.5);
    // na wybiegu operator odchodzi i zbliza obiektywem: skoczek zostaje tej samej wielkosci, a trybuna za nim robi sie nieostra
    const long = f.phase === 'outrun' ? clamp((f.x - h.flatX) / 30, 0, 1) : 0, off = 1 + long * 0.42;
    // gdy staje, obiektyw dochodzi: cala sylwetka od kasku po narty, nad paskiem z wynikiem
    const slow = f.phase === 'outrun' && f.landedT > 2 ? clamp(1 - Math.hypot(f.vx, f.vy) / 5, 0, 1) : 0, near = slow * slow * (3 - 2 * slow), X = x - near * (ahead - 0.45);
    return { pos: V(X, y, Z * off), look: V(X, f.y + 0.55 - low * 0.14 - run * 0.1 + near * 0.3, body), ...(across && { cut: 'druga' }), fov: (360 / Math.PI) * Math.atan(Math.tan((14 * Math.PI) / 180) * (1 - 0.47 * near) / off), wide: 5.2 - 2.7 * near, lead: ahead - near * (ahead - 0.45), lens: 0.034 + long * 0.05 };
  } },
  { id: 'chase', name: 'Za skoczkiem', stiff: 9, view(f) {
    const [dx, dy] = dirOf(f), air = f.phase === 'flight' ? 1 : 0;
    // dokladnie za plecami, na osi skoczni. Wywrotka: blizej i na cialo, a nie na stok przed nim
    if (f.fall) { const z = f.fall.z; return { pos: V(f.x - dx * 4.4, f.y - dy * 4.4 + 1.9, z), look: V(f.x + dx * 0.8, f.y + dy * 0.8 + 0.1, z), fov: 56 }; }
    return { pos: V(f.x - dx * (6.4 - air * 1.2), f.y - dy * (6.4 - air * 2.4) + 2.5 - air * 0.2, 0), look: V(f.x + dx * 7, f.y + dy * 7 + 0.6, 0), fov: 62 - air * 6 + clamp(Math.hypot(f.vx, f.vy) - 15, 0, 18) * 0.7 + (f.boost || 0) * 9 };
  } },
  { id: 'tower', name: 'Wieża TV', stiff: 7, view(f, h, { tv }) {
    const i = 'from' in tv[0] ? tv.findLastIndex((c) => f.x >= c.from) : clamp(Math.floor((f.x / h.n) * tv.length), 0, tv.length - 1), pos = V(tv[i].x, tv[i].y, tv[i].z), close = !!tv[i].size, look = V(f.x + (close ? 0.45 : 1), f.y + (close && f.phase === 'inrun' ? 0.45 : 0.6), f.fall?.z ?? 0);
    const away = pos.distanceTo(look), fov = tv[i].size ? (360 / Math.PI) * Math.atan(tv[i].size / 2 / away) : clamp(760 / away, 9, 46);
    return { pos, look, fov, fixed: true, track: close, wide: close ? 3.3 : 0, lead: 0, lens: 0.07, iris: lerp(tv[i].iris, tv[i].edge ?? tv[i].iris, clamp((f.x + 34) / 28, 0, 1)), cut: `t${i}` };
  } },
  { id: 'visor', name: 'Oczami skoczka', stiff: 30, view(f, h, anchors, head) {
    // w locie kamera siedzi z tylu na kasku, jak na nagraniach zawodnikow: po bokach widac dzioby rozlozonych nart
    const [dx, dy] = dirOf(f), open = f.phase === 'flight' ? clamp(f.vOpen ?? 0, 0, 1) * (f.landing ? clamp(1 - (f.landAge ?? 0) / 0.22, 0, 1) : 1) : 0, back = 0.46 * open * open * (3 - 2 * open), low = clamp(1.3 - (f.height ?? 9) / 7, 0, 1) * clamp((f.x - 30) / 20, 0, 1);
    return { pos: V(head.x + 0.22 - dx * back, head.y + 0.1 + back * (0.2 + 0.4 * low) - dy * back, head.z), look: V(head.x + dx * 12, head.y + dy * 12 - (f.phase === 'flight' ? 1.4 - 1.1 * low * open : 0), 0), fov: 86, near: 0.08 + back * (0.8 + 0.28 * low) }; // wlasny kolnierz zostaje przed plaszczyzna obrazu, a przy prostowaniu sie do ladowania pod kadrem
  } },
  { id: 'runout', name: 'Z zeskoku', stiff: 6, view(f, h, { outrun }) {
    // dlugi teleobiektyw trzyma skoczka duzego przez caly skok; im wyzej nad zeskokiem, tym wiecej stoku musi byc pod nim widac, zeby bylo wiadomo, kiedy ladowac
    const pos = V(outrun.x, outrun.y + 5, 11), air = f.phase === 'flight' ? clamp(f.height, 0, 9) : 0, look = V(f.x, f.y + 0.75 - air * 0.12, f.fall?.z ?? 0), away = pos.distanceTo(look);
    return { pos, look, fov: clamp((360 / Math.PI) * Math.atan((4.3 + air * 0.34) / 2 / away), LONGEST, 40), fixed: true, track: true, wide: 3.7, lead: 0, lens: 0.12 };
  } },
  { id: 'director', name: 'Reżyser', stiff: 8, view(f, h, anchors, head, tape, across) {
    // chory wiatr: wysoko nad skocznia z boku i z gory, zeby bylo widac, jak daleko jest ziemia
    if (f.phase === 'flight' && f.height > Math.max(14, h.HS * 0.07)) return { pos: V(f.x - 7, f.y + 4.5, 6), look: V(f.x + 5, f.y - 2.6, 0), fov: 62, cut: 'high' };
    if (f.phase === 'gate') return SHOTS.gate(f);
    if (f.x > -26 && f.x < Math.min(h.n * 0.25, 46) && !f.fall) return SHOTS.bulge(f, h);
    const cut = f.x < -26 ? 'tower' : f.x > anchors.outrun.x - 40 || f.fall || f.x < h.n * 0.5 ? 'side' : f.phase === 'flight' && f.x < h.n * 0.72 ? 'tower' : 'runout';
    const v = byId(cut).view(f, h, anchors, head, tape, across);
    return { ...v, cut: `${cut}${v.cut ?? ''}` };
  } },
];

/** Realizacja powtorki w miejsce Rezysera: krawedz progu z bliska, najazd na twarz w locie, ladowanie znad samego sniegu. tape: { land } z createReplay(). */
const TAPE = { id: 'director', name: 'Reżyser', stiff: 8, view(f, h, anchors, head, { land }, across) {
  const size = (m, away) => (360 / Math.PI) * Math.atan(m / 2 / away), by = (id, cut) => ({ ...byId(id).view(f, h, anchors, head, null, across), cut });
  if (f.x < -26) return by('tower', `w${f.x < -60}`);
  if (f.x < 8 && !f.fall) { const pos = V(2.2, 1.55, 8.6), look = V(f.x + 0.35, f.y + 0.6, 0); return { pos, look, fov: size(3.1, pos.distanceTo(look)), fixed: true, track: true, wide: 2.9, lead: 0, lens: 0.07, cut: 'prog' }; }
  const near = land && f.x > land.x - Math.max(7, Math.hypot(f.vx, f.vy) * 0.5);
  if (near && f.x < land.x + 15) { const x = land.x + 5.5, z = 6.2, pos = V(x, groundHeight(h, x, z) + 0.62, z), look = V(f.x + 0.2, f.y + 0.52, f.fall?.z ?? 0); return { pos, look, fov: size(3.3, pos.distanceTo(look)), fixed: true, track: true, wide: 3.3, lead: 0, lens: 0.06, cut: 'snieg' }; }
  if (f.phase === 'flight') {
    const [dx, dy] = dirOf(f), far = Math.max(60, (land?.x ?? h.n) * 0.62);
    if (f.x > far) return by('tower', 'wieza');
    return { pos: V(f.x + dx * 6 - dy * 0.7, f.y + dy * 6 + dx * 0.7, 3.6), look: V(f.x + 0.2, f.y + 0.3, 0), fov: 28, wide: 3.4, lead: 0, lens: 0.05, cut: 'twarz' };
  }
  return by('side', 'odjazd');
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

/** Ile razy dalej moze odejsc kamera: na belce stoi miedzy barierkami, a na wybiegu za bandami sa juz trybuny. */
const room = (f, hill, z) => (f.phase === 'gate' ? 1 : f.x > hill.flatX - 45 ? Math.max(1, (slopeHalfWidth(hill, f.x) - 1.6) / Math.max(0.1, Math.abs(z))) : Infinity);

/** Zblizenie wydluza ogniskowa. Oddalenie kamery, ktora jedzie za skoczkiem, odsuwa ja, bo sam szeroki kat krzywilby obraz; gdzie nie ma juz miejsca, reszte robi obiektyw. */
function zoomed(v, f, hill, zoom, away) {
  if (zoom < 1 && away) {
    const to = V(f.x, f.y + 0.6, 0), back = Math.min(1 / zoom, room(f, hill, v.pos.z));
    v = { ...v, pos: v.pos.clone().sub(to).multiplyScalar(back).add(to) }; zoom *= back;
  }
  return { ...v, fov: clamp((360 / Math.PI) * Math.atan(Math.tan((v.fov * Math.PI) / 360) / zoom), LONGEST, 125) };
}

/** zoom: { idKamery: krotnosc }, kazda kamera pamieta swoja. Obiekt moze pochodzic z zapisu gry. */
export function createCameraRig(aspect, zoom = {}) {
  const camera = new THREE.PerspectiveCamera(60, aspect, 0.08, 4000);
  const look = V(0, 0, 0), last = V(0, 0, 0);
  const slow = V(0, 0, 0), aim = V(0, 0, 0), across = V(0, 0, 0);
  let index = 0, turned = false, lastCut = null, shake = 0, snap = true, cut = true, fell = false, near = 1, felt = 0, clock = 0, tape = null;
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
    /** Nagranie do odtworzenia ({ land }) albo null: z nim Rezyser pokazuje ujecia powtorki. */
    set tape(v) { tape = v; snap = true; },
    snap() { snap = true; },
    kick(v) { shake = Math.max(shake, v); },
    event(ev) {
      if (ev.type === 'release') fell = false;
      if (ev.type === 'fall') fell = true;
      if (ev.type === 'touchdown') this.kick(fell ? 0.3 : 0.12 + ev.impact * 0.04);
      if (ev.type === 'boost') this.kick(0.14);
    },
    update(dt, f, hill, anchors, head) {
      const hit = f.fall?.hit ?? 0; if (hit > 2.5 && hit > felt + 0.3) this.kick(Math.min(0.42, f.fall.hit * 0.035)); // kazde uderzenie ciala o snieg
      felt = hit;
      const own = CAMERAS[index], c = tape && own.id === TAPE.id ? TAPE : own, down = f.fall && c.id === 'chase' ? 3 : c.stiff, seen = (turned = !!f.fall && (turned || f.fall.z > 4), c.view(f, hill, anchors, head, tape, turned));
      near = snap || seen.cut !== lastCut ? this.zoom : near * (this.zoom / near) ** (1 - Math.exp(-12 * dt));
      const v = zoomed(framed(seen, camera.aspect), f, hill, near, !seen.fixed && c.id !== 'visor');
      if (v.cut !== lastCut) { snap = true; lastCut = v.cut; }
      cut = snap;
      const k = snap ? 1 : 1 - Math.exp(-down * dt);
      // Kamera najpierw przesuwa sie razem ze skoczkiem, wiec wygladzanie nie zostaje za nim w tyle
      if (!snap && !v.fixed) { const dx = f.x - last.x, dy = f.y - last.y; camera.position.x += dx; camera.position.y += dy; look.x += dx; look.y += dy; }
      // operator z teleobiektywem trzyma skoczka w kadrze
      if (!snap && v.track) { look.x += f.x - last.x; look.y += f.y - last.y; }
      last.set(f.x, f.y, 0);
      camera.position.lerp(v.pos, v.fixed ? 1 : k);
      look.lerp(v.look, k);
      camera.fov += (v.fov - camera.fov) * (snap ? 1 : 1 - Math.exp(-5 * dt));
      const floor = groundHeight(hill, camera.position.x, camera.position.z) + 0.5;
      if (c.id !== 'visor' && f.x > 0 && camera.position.y < floor) camera.position.y = floor;
      shake *= Math.exp(-5 * dt);
      const t = performance.now() / 1000, buzz = shake + (c.id === 'visor' && f.phase === 'inrun' ? 0.012 : 0);
      camera.position.y += Math.sin(t * 61) * buzz; camera.position.z += Math.sin(t * 47) * buzz;
      // Operator to czlowiek: kadr powoli plynie wokol skoczka, a po naglej zmianie kierunku (prog, ladowanie) obiektyw dogania go z malym opoznieniem
      clock += Math.min(dt, 0.1); aim.copy(look);
      const away = camera.position.distanceTo(look), half = Math.tan((camera.fov * Math.PI) / 360) * away, hand = c.id === 'visor' ? 0 : v.fixed ? 0.06 : c.id === 'chase' ? 0.012 : 0.03;
      const vx = f.vx || 0, vy = f.vy || 0; if (snap) slow.set(vx, vy, 0); else { const q = 1 - Math.exp(-3.2 * dt); slow.x += (vx - slow.x) * q; slow.y += (vy - slow.y) * q; }
      if (hand) {
        across.set(1, 0, 0).applyQuaternion(camera.quaternion);
        aim.addScaledVector(across, half * hand * (Math.sin(clock * 0.83) * 0.7 + Math.sin(clock * 2.1 + 1.3) * 0.3));
        aim.y += half * hand * (Math.sin(clock * 1.07 + 0.6) * 0.65 + Math.sin(clock * 2.7) * 0.35);
        const late = Math.min(0.09, (half * 0.16) / Math.max(0.1, Math.hypot(vx - slow.x, vy - slow.y))); // spozniony najwyzej o cwierc drogi do brzegu kadru
        aim.x -= (vx - slow.x) * late; aim.y -= (vy - slow.y) * late;
      }
      camera.lookAt(aim);
      camera.userData.iris = v.iris ?? 1; // kazda kamera ma swoja przyslone
      camera.userData.focus = Math.max(0.5, camera.position.distanceTo(across.set(f.x, f.y + 0.7, f.fall?.z ?? 0))); camera.userData.lens = v.lens ?? (c.id === 'visor' ? 0 : 0.012);
      camera.near = v.fixed ? 1 : v.near ?? 0.08; // z daleka liczy sie dokladnosc glebi: nadruki leza 1 mm nad materialem
      camera.updateProjectionMatrix();
      snap = false;
    },
  };
}
