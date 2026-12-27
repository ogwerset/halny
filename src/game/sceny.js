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
  const PATIENCE = 8000; // ms: tyle gracz czeka na pliki wybranej skoczni, potem staje ona w prostszych kolorach
  const HURRY = 24; // ms na klatke, gdy na ekranie stoi pasek wczytywania
  const SLICE = 14; // ms pracy, po ktorych obraz dostaje chwile dla siebie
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
  const start = (hill) => { abandon(); job = { hill, work: build(hill), name: '', at: 0, of: 13, n: 0, set: null, loaded: false, last: null }; };
  /** Ile budowy za nami, 0-1. Ile kawalkow ma dana czesc, zalezy od tempa komputera, wiec w srodku czesci pasek tylko zbliza sie do jej konca. */
  const partOf = (hill) => (job?.hill !== hill || job.set ? 1 : (job.at + 1 - Math.exp(-job.n / 8)) / job.of);
  /** Konczy samo budowanie, bez czekania na karte. */
  const finish = () => { while (!job.set) advance(); };
  function advance() {
    const { done: over, value } = job.work.next(); job.n++; if (!over) { if (value) { [job.at, job.of, job.name] = value; job.n = 0; } return; }
    const mine = job; job.set = value; const go = () => { mine.loaded = true; }; value.world.ready.then(go, go); // bez jednego pliku skocznia i tak stanie, tylko w prostszych kolorach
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
    /** Pierwsza skocznia: buduje sie kawalkami, a miedzy nimi strona moze przesunac pasek. */
    async open(hill, tell) { start(hill); let t = performance.now(); while (!job.set) { advance(); if (performance.now() - t > SLICE) { tell(partOf(hill), job.name); await new Promise((r) => setTimeout(r)); t = performance.now(); } } tell(1); },
    has: (hill) => done.has(hill.id),
    /** Jedna klatka pracy, gdy gracz czeka na te skocznie i nic innego sie nie dzieje: budowa, pliki, karta. -> { part: 0-1, name, files: czekamy na pliki, card } */
    rush(hill) {
      if (!done.has(hill.id) && job?.hill !== hill) start(hill); if (done.has(hill.id)) return { part: 1 };
      if (!job.set) { const t = performance.now(); while (!job.set && performance.now() - t < 2 * SLICE) advance(); return { part: 0.45 * partOf(hill), name: job.name }; }
      const now = performance.now(); job.since ??= now; if (now - job.since > PATIENCE) job.loaded = true; this.work(HURRY); if (!job) return { part: 1 }; const card = job.last?.at; return { part: 0.5 + 0.5 * (card?.part ?? 0), files: !job.loaded, card };
    },
    /** Ile tej skoczni juz jest, 0-1: budowa, a potem pliki i karta. */
    part: (hill) => (done.has(hill.id) ? 1 : job?.hill !== hill ? 0 : job.set ? (job.last ? 0.92 : 0.8) : 0.8 * partOf(hill)),
    /** Gracz chce te skocznie: ma pierwszenstwo przed zapasem. */
    want(hill) { wanted = hill; if (!done.has(hill.id) && job?.hill !== hill) start(hill); },
    /** Skocznia, na ktora gracz czeka, jest gotowa do pokazania. */
    get arrived() { return wanted && done.has(wanted.id) ? wanted : null; },
    get busy() { return !!job; }, get awaited() { return !!wanted; },
    /** Zapas na pozniej, gdy nic innego nie czeka: kolejne skocznie z listy. */
    spare(hills) { if (!job && !wanted) { const next = hills.slice(0, keep - 1).find((h) => !done.has(h.id)); if (next) start(next); } },
    /** Kawalek pracy na klatke: czesc sceny, a potem kilka rzeczy na karte. hurry: gracz czeka, wiec ile ms wolno zajac w tej klatce; bez tego jeden kawalek, bo to tylko zapas */
    work(hurry = 0) {
      if (!job) return;
      if (!job.set) { const t = performance.now(); do advance(); while (hurry && !job.set && performance.now() - t < hurry); return; }
      if (!job.loaded) return;
      if (!job.last) { const { world } = job.set, twin = jumper.body ? jumper.twin() : null; if (twin) { world.wear(twin.object); world.scene.add(twin.object); } job.twin = twin; job.last = prepare(world.scene); }
      if (!job.last(hurry)) return;
      job.twin?.dispose(); job.set.warm = true; done.set(job.hill.id, job.set); job = null; trim();
    },
    setQuality(q) { quality = q; abandon(); for (const [id, set] of done) if (set !== shown) { done.delete(id); drop(set); } if (shown) { shown.world.setQuality(q); shown.fx.setQuality(q); shown.warm = false; } if (wanted) start(wanted); },
  };
}
