// Sklada scene z czesci. Os x = kierunek skoku, y = gora, z = bok (plus po prawej rece skoczka).
import * as THREE from 'three';
import { createRng } from '../../core/rng.js';
import * as ground from './ground.js';
import { createAnchors, moveGate } from './anchors.js';
import { createMasts, createSun } from './night/masts.js';
import { createShade } from './night/shade.js';
import { createNightSky } from './night/sky.js';
import { createNightLight } from './night/light.js';
import { createNightCrater } from './night/crater.js';
import { createNightSnow } from './night/snow.js';
import { createJodelki } from './night/jodelki.js';
import { createNightInrun } from './night/inrun.js';
import { createNightArena } from './night/arena.js';
import { createNightForest } from './night/forest.js';
import { createNightPeople, placePeople } from './night/people.js';
import { createNightScreen } from './night/screen.js';
import { createNightSurroundings } from './night/okolica.js';
import { createStreams } from './streams.js';
import { createNightMascot } from './night/maskotka.js';
import { createNightMountains } from './night/mountains.js';
import { DECK, FRONT, isLite, lit, setLite, UNDER, UNDER_TURN } from './night/lit.js';

/**
 * Las i gory losuja z jednego strumienia, wiec kolejnosc na liscie decyduje o ich ulozeniu.
 * Trzecia liczba to kolejnosc rysowania: najpierw to, co zaslania. Snieg pod lasem i niebo za gorami nie licza wtedy pikseli, ktorych nie widac.
 */
const PARTS = [[createNightSky, 'niebo', 4], [createNightLight, 'maszty', 0], [createNightSnow, 'śnieg', 2], [createNightCrater, 'lej', -4], [createJodelki, 'jodełki', 0], [createNightInrun, 'rozbieg', 0], [createNightArena, 'stadion', 0], [createNightSurroundings, 'okolica', 1], [createNightForest, 'las', 1], [createNightPeople, 'ludzie', 0], [createNightMascot, 'maskotka', 0], [createNightScreen, 'telebim', 0], [createNightMountains, 'góry', 3], [createStreams, 'linie wiatru', 5]];
const FIRST = -5; // skoczek
function order(root, place) { root.traverse((o) => { if (o.material && ![o.material].flat().some((m) => m.transparent)) o.renderOrder = o.userData.place ?? place; }); }

/** Cala scena po kawalku: miedzy czesciami oddaje sterowanie, zeby obraz na ekranie szedl dalej. Czesc moze sama byc generatorem. Oddaje [ktora czesc, ile ich jest, nazwa] przed kazda czescia, a w srodku czesci nic. look: opis z looks.js */
export function* buildWorld(hill, look, assets, quality = 'high') {
  const scene = new THREE.Scene(), anchors = createAnchors(hill, look), ctx = { hill, look, assets, anchors, ground, rng: createRng(hill.K * 7919), quality, scene };
  ctx.masts = look.masts ? createMasts(ctx) : createSun(ctx);
  ctx.shade = createShade(ctx); ctx.people = placePeople(ctx); ctx.shade.people(ctx.people);
  const parts = [];
  for (const [i, [create, name, place]] of PARTS.entries()) { yield [i, PARTS.length, name]; const made = create(ctx), p = made.next ? yield* made : made; order(p.object, place); parts.push(Object.assign(p, { name })); }
  scene.add(...parts.map((p) => p.object));
  return {
    scene, anchors, parts,
    /** Ilu kibicow slychac: 0 na pustych skoczniach, 0,24 przy 470 osobach pod blokami, 1 przy pieciu tysiacach i wiecej. */
    crowd: Math.min(1, (ctx.people.fans.length / 5000) ** 0.6),
    /** Spelnia sie, gdy wszystkie pliki sa wczytane. Wczesniej scena dziala na jednolitych kolorach. */
    ready: Promise.all(parts.map((p) => p.ready)),
    /** Dopasowuje materialy skoczka do swiatla tej sceny. */
    wear(root) { order(root, FIRST); root.traverse((o) => { for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial) lit(m, ctx.masts, { mask: true, soft: true, ...m.userData.cloth }); }); },
    setGate(gate, off) { moveGate(anchors, hill, gate, off); },
    /** Zielona linia na zeskoku: tyle metrow daje prowadzenie, a w treningu rekord. null ja gasi. */
    setLine(far) { for (const p of parts) p.setLine?.(far); },
    setQuality(q) { setLite(isLite(), scene); for (const p of parts) p.setQuality?.(q); },
    /** state: { time, frame, camera, excitement, view, windAt(x, wysokosc) -> [wzdluz stoku, w pionie, w bok], streams: czy pokazac linie wiatru, rate: tempo gry } */
    update(dt, state) {
      const { camera: { position: c, userData }, frame: f, view } = state;
      FRONT.value.set(c.x, c.z, f.x, view ? userData.front ?? 0 : 0); // ile sprzatac, mowi ujecie (cameras.js), a nie polozenie: kamera stojaca, obok ktorej przejezdza skoczek, nie moze nagle wyciac pol skoczni
      const up = f.phase === 'gate' || f.phase === 'inrun';
      UNDER.value.set(f.x, f.y, up ? hill.inrunAt(f.u).angle : hill.slope(Math.max(0, f.x)), up ? 1 : Math.exp(-Math.max(0, f.height ?? 0) * 1.6)); UNDER_TURN.value.set(f.phase === 'outrun' ? f.swerve ?? 0 : 0, f.fall ? 0 : 1, f.fall?.z ?? 0);
      { const x = Math.min(0, f.x), run = f.x < 0 ? hill.inrunAt(hill.underU(f.x)) : hill.inrunAt(0); DECK.value.set(x, run.y, Math.tan(run.angle), f.x < 14 ? 1 : 0); } // cien skoczka zostaje na torach, a nie na gruncie pod rozbiegiem
      for (const p of parts) p.update?.(dt, state);
    },
    event(ev) { for (const p of parts) p.event?.(ev); },
    dispose() { for (const p of parts) p.dispose(); ctx.shade.dispose(); scene.clear(); },
  };
}
