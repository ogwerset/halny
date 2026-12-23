// Kadry wzorcowe: prawdziwa scena i prawdziwy skok, zatrzymane w trzech chwilach. Wlacza je ?kadr=1..3 albo okno.__KADR (wersja w jednym pliku).
import { createStill } from './jumper/still.js';

const HILL = 'krucza-gran', CHASE = 0, TOWER = 1;
/** Te same chwile bierze tools/shots.mjs do kadrow "przed". */
export const KADRY = [
  { id: 'rozbieg', name: 'Rozbieg', camera: TOWER, when: (j) => j.phase === 'inrun' && j.u < 45 },
  { id: 'lot-tyl', name: 'Zza skoczka', camera: CHASE, when: (j) => j.phase === 'flight' && j.x > j.hill.n * 0.42 },
  { id: 'lot-bok', name: 'Kamera TV', camera: TOWER, when: (j) => j.phase === 'flight' && j.x > j.hill.n * 0.42 },
];
export const kadrAsked = () => { const m = /[?&#]kadr(?:=(\d))?/.exec(location.search + location.hash); return m ? +(m[1] ?? 1) : window.__KADR ?? 0; };

export function createKadr({ flow, assets, jumper }) {
  let index = 0, still = null;
  const bar = document.createElement('nav');
  bar.className = 'kadr';
  bar.innerHTML = `${KADRY.map((k, i) => `<button data-i="${i}">${i + 1} ${k.name}</button>`).join('')}<button data-i="play">Zagraj</button>`;
  bar.onclick = (e) => { const { i } = e.target.dataset; if (i === 'play') close(); else if (i) show(+i); e.target.blur(); };
  document.body.append(bar);
  const ready = createStill(assets).then((s) => { still = s; if (flow.mode === 'still') place(); });

  function place() {
    if (!still) return;
    still.show(flow.frame); flow.world.scene.add(still.root); flow.world.wear(still.root);
    jumper.root.visible = false;
  }
  function show(i) {
    index = i;
    flow.freeze(HILL, KADRY[i], { shot: show, close });
    for (const b of bar.children) b.setAttribute('aria-pressed', b.dataset.i === String(i));
    bar.hidden = false; place();
  }
  function close() { still?.root.removeFromParent(); jumper.root.visible = true; bar.hidden = true; flow.menu(); }
  return { show, get index() { return index; }, get ready() { return Promise.all([ready, flow.world.ready]); } };
}
