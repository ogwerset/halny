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

// Las, publicznosc i gory losuja z jednego strumienia, wiec kolejnosc na liscie decyduje o ich ulozeniu
const PARTS = [createSky, createLights, createSnow, createHillBuild, createForest, createCrowd, createStadium, createMountains];

export function createWorld(hill, theme, assets, quality = 'high') {
  const scene = new THREE.Scene(), anchors = createAnchors(hill);
  const ctx = { hill, theme, assets, anchors, ground, rng: createRng(hill.K * 7919), quality, scene };
  const parts = PARTS.map((create) => create(ctx));
  scene.add(...parts.map((p) => p.object));
  return {
    scene, anchors,
    setGate(gate) { moveGate(anchors, hill, gate); },
    setQuality(q) { for (const p of parts) p.setQuality?.(q); },
    update(dt, state) { for (const p of parts) p.update?.(dt, state); },
    event(ev) { for (const p of parts) p.event?.(ev); },
    dispose() { for (const p of parts) p.dispose(); scene.clear(); },
  };
}
