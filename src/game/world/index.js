// Sklada scene z czesci. Os x = kierunek skoku, y = gora, z = bok (plus po prawej rece skoczka).
import * as THREE from 'three';
import { createRng } from '../../core/rng.js';
import * as ground from './ground.js';
import { createAnchors, moveGate } from './anchors.js';
import { createSky } from './sky.js';
import { createLights } from './lights.js';
import { createSnow } from './snow.js';
import { createHillBuild } from './hill-build.js';
import { createForest } from './forest.js';
import { createCrowd } from './crowd.js';
import { createStadium } from './stadium.js';
import { createMountains } from './mountains.js';
import { createMasts } from './night/masts.js';
import { createNightSky } from './night/sky.js';
import { createNightLight } from './night/light.js';
import { createNightSnow } from './night/snow.js';
import { createNightInrun } from './night/inrun.js';
import { createNightArena } from './night/arena.js';
import { createNightForest } from './night/forest.js';
import { createNightPeople } from './night/people.js';
import { createNightMountains } from './night/mountains.js';
import { lit, plain } from './night/lit.js';

// Las, publicznosc i gory losuja z jednego strumienia, wiec kolejnosc na liscie decyduje o ich ulozeniu
const PARTS = [createSky, createLights, createSnow, createHillBuild, createForest, createCrowd, createStadium, createMountains];
const NIGHT = [createNightSky, createNightLight, createNightSnow, createNightInrun, createNightArena, createNightForest, createNightPeople, createNightMountains];
/** Nazwy dla pomiaru, bo w zbudowanej grze nazwy funkcji sa skrocone. */
const NAMES = new Map([[createNightSnow, 'śnieg'], [createNightInrun, 'rozbieg'], [createNightArena, 'stadion'], [createNightForest, 'las'], [createNightPeople, 'ludzie'], [createNightMountains, 'góry']]);

/** Kolejnosc rysowania: najpierw to, co zaslania. Snieg pod lasem i niebo za gorami nie licza wtedy pikseli, ktorych nie widac. */
const LAST = new Map([[createForest, 1], [createNightForest, 1], [createSnow, 2], [createNightSnow, 2], [createMountains, 3], [createNightMountains, 3], [createNightSky, 4], [createSky, -1]]);
const FIRST = -5; // skoczek
function order(root, place) { root.traverse((o) => { if (o.material && ![o.material].flat().some((m) => m.transparent)) o.renderOrder = place; }); }

export function createWorld(hill, theme, assets, quality = 'high') {
  const night = theme.look === 'night', scene = new THREE.Scene(), anchors = createAnchors(hill, theme.look);
  const ctx = { hill, theme, assets, anchors, ground, rng: createRng(hill.K * 7919), quality, scene };
  if (night) ctx.masts = createMasts(ctx);
  const parts = (night ? NIGHT : PARTS).map((create) => Object.assign(create(ctx), { name: NAMES.get(create) }));
  parts.forEach((p, i) => order(p.object, LAST.get((night ? NIGHT : PARTS)[i]) ?? 0));
  scene.add(...parts.map((p) => p.object));
  return {
    scene, anchors, parts,
    /** Spelnia sie, gdy wszystkie pliki sa wczytane. Wczesniej scena dziala na jednolitych kolorach. */
    ready: Promise.all(parts.map((p) => p.ready)),
    /** Dopasowuje materialy skoczka do swiatla tej sceny. */
    wear(root) { order(root, FIRST); root.traverse((o) => { for (const m of [o.material].flat()) if (m?.isMeshStandardMaterial) if (night) lit(m, ctx.masts, { mask: true, soft: true }); else plain(m); }); },
    setGate(gate) { moveGate(anchors, hill, gate); },
    setQuality(q) { for (const p of parts) p.setQuality?.(q); },
    update(dt, state) { for (const p of parts) p.update?.(dt, state); },
    event(ev) { for (const p of parts) p.event?.(ev); },
    dispose() { for (const p of parts) p.dispose(); scene.clear(); },
  };
}
