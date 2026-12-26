// Sceny skoczni: powstaja w tle po kawalku, a kilka ostatnich czeka gotowych. Dzieki temu zmiana skoczni w menu nie zatrzymuje obrazu.
import { createRng } from '../core/rng.js';
import * as assets from './assets.js';
import { createFx } from './fx/index.js';
import { lookOf } from './looks.js';
import * as ground from './world/ground.js';
import { buildWorld } from './world/index.js';

/**
 * prepare(scene) -> krok wolany raz na klatke, prawda gdy karta ma juz wszystko (render.js).
 * keep: ile scen trzymac naraz, razem z ta na ekranie.
 */
export function createScenes({ prepare, keep, jumper }) {
  const done = new Map(); // id skoczni -> gotowa scena, najdawniej uzyta pierwsza
  let quality = 'high', shown = null, job = null, wanted = null;
  function* build(hill) {
    const look = lookOf(hill), world = yield* buildWorld(hill, look, assets, quality); yield;
    const fx = createFx({ hill, look, assets, anchors: world.anchors, ground, rng: createRng(hill.K * 7919 + 1), quality, scene: world.scene });
    world.scene.add(fx.object);
    return { hill, world, fx, warm: false };
  }
  const drop = (set) => { set.fx.dispose(); set.world.dispose(); };
  const abandon = () => { job?.twin?.dispose(); if (job?.set) drop(job.set); job = null; };
  const start = (hill) => { abandon(); job = { hill, work: build(hill), set: null, loaded: false, last: null }; };
  /** Konczy samo budowanie, bez czekania na karte. */
  const finish = () => { while (!job.set) advance(); };
  function advance() {
    const { done: over, value } = job.work.next(); if (!over) return;
    const mine = job; job.set = value; value.world.ready.then(() => { mine.loaded = true; });
  }
  function trim() { for (const [id, set] of done) { if (done.size <= keep) return; if (set !== shown && id !== wanted?.id) { done.delete(id); drop(set); } } }
  return {
    /** Scena na ekran, teraz. Gotowa oddaje od razu, brakujaca buduje do konca w tej chwili. */
    take(hill) {
      let set = done.get(hill.id);
      if (!set) { if (job?.hill !== hill) start(hill); finish(); job.twin?.dispose(); set = job.set; job = null; }
      done.delete(hill.id); done.set(hill.id, set); shown = set; wanted = null; trim();
      return set;
    },
    /** Gracz chce te skocznie: ma pierwszenstwo przed zapasem. */
    want(hill) { wanted = hill; if (!done.has(hill.id) && job?.hill !== hill) start(hill); },
    /** Skocznia, na ktora gracz czeka, jest gotowa do pokazania. */
    get arrived() { return wanted && done.has(wanted.id) ? wanted : null; },
    get busy() { return !!job; },
    /** Zapas na pozniej, gdy nic innego nie czeka: kolejne skocznie z listy. */
    spare(hills) { if (!job && !wanted) { const next = hills.slice(0, keep - 1).find((h) => !done.has(h.id)); if (next) start(next); } },
    /** Kawalek pracy na klatke: czesc sceny, a potem kilka rzeczy na karte. */
    work() {
      if (!job) return;
      if (!job.set) return advance();
      if (!job.loaded) return;
      if (!job.last) { const { world } = job.set, twin = jumper.body ? jumper.twin() : null; if (twin) { world.wear(twin.object); world.scene.add(twin.object); } job.twin = twin; job.last = prepare(world.scene); }
      if (!job.last()) return;
      job.twin?.dispose(); job.set.warm = true; done.set(job.hill.id, job.set); job = null; trim();
    },
    setQuality(q) { quality = q; abandon(); for (const [id, set] of done) if (set !== shown) { done.delete(id); drop(set); } if (shown) { shown.world.setQuality(q); shown.fx.setQuality(q); shown.warm = false; } if (wanted) start(wanted); },
  };
}
