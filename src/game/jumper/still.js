// TYMCZASOWY: nowy model skoczka w nieruchomej pozie, tylko do kadrow (kadr.js). Animacje dostanie dopiero po wyborze bazy modelu.
import * as THREE from 'three';
import { dress } from './graphics.js';
import { pose } from './model-poses.js';
import { createRig, turn } from './rig.js';

export async function createStill(assets) {
  const { scene: model } = await assets.loadModel('skoczek/skoczek.glb'), root = new THREE.Group();
  dress(model, { number: 47 });
  const rig = createRig(model);
  root.add(model);
  return {
    root,
    show(frame) {
      const flying = frame.phase === 'flight';
      root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
      pose(rig, turn, THREE, model, flying ? 'lot' : 'dojazd');
      // w locie poza ma wlasny kat do poziomu, na rozbiegu narty leza na torze
      if (flying) model.position.y = 0;
      root.position.set(frame.x, frame.y + (flying ? 0 : 0.012), 0); root.rotation.z = flying ? 0 : frame.pitch;
      root.updateMatrixWorld(true);
    },
  };
}
