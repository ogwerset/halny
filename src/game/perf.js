// Pomiar plynnosci na prawdziwym komputerze: przycisk w ustawieniach albo adres z ?pomiar=1.
// Najpierw zwykle skoki, potem zatrzymane kadry, z ktorych po kolei znika kazda droga rzecz. Zapis gracza zostaje bez zmian.
import { TUNING, timeToGround } from '../core/physics.js';
import { costs } from './koszty.js';
import { RANGE } from './quality.js';
import { num } from './ui/dom.js';

const phone = globalThis.matchMedia?.('(pointer: coarse)').matches, BEST = RANGE.high[1];
const JUMPS = [...(phone ? [] : [['krucza-gran', RANGE.ultra[1]], ['krucza-gran', RANGE.ultra[0]]]), ['krucza-gran', BEST], ['krucza-gran', RANGE.high[0]], ['krucza-gran', RANGE.low[0]], ['koniec-swiata', RANGE.high[0]]];
const MOMENTS = [['rozbieg', (j) => j.phase === 'inrun' && j.u < 45], ['lot', (j) => j.phase === 'flight' && j.x > j.hill.n * 0.45], ['odjazd', (j) => j.phase === 'outrun' && j.landedT > 0.8]];
const WARM = 40, MOST = 12; // klatki na rozgrzewke, najwiecej sekund jednego skoku
const TRIES = 14, DROPPED = 4, BUDGET = 60; // rysowan na jedna rzecz, ile pierwszych nie liczymy, ms pracy na klatke strony

export const measuring = () => new URLSearchParams(location.search).get('pomiar') === '1';
/** Zapis na czas pomiaru: pelna asysta, spokojny wiatr, czysty ekran. */
export const measureSave = (save) => ({ ...save, assist: 1, control: 'simple', physics: 'normal', hints: false, camera: 'chase', wind: { ...save.wind, on: false } });

const at = (sorted, part) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * part))] ?? 0;
export function summary(times) {
  const s = [...times].sort((a, b) => a - b);
  return { frames: s.length, median: at(s, 0.5), worst: at(s, 0.99) };
}

/** closed: po zamknieciu wyniku. */
export function createPerf({ flow, view, camera, jumper, setStep, closed }) {
  let job = null, box = null, rows = [], tables = [], times = [], work = [], skip = 0, seconds = 0, done = 0;
  const total = JUMPS.length + MOMENTS.length;
  const card = () => { const gl = view.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'karta nieznana'; };
  const say = () => { box.textContent = `Pomiar ${done + 1} z ${total}. Zostaw okno na wierzchu.`; };

  function next() {
    if (done >= total) return finish();
    say();
    if (done < JUMPS.length) {
      const [hill, step] = JUMPS[done];
      flow.trainOn(hill); setStep(step);
      job = 'skok'; times = []; work = []; skip = WARM; seconds = 0;
    } else {
      if (done === JUMPS.length) setStep(BEST);
      flow.freeze('krucza-gran', { when: MOMENTS[done - JUMPS.length][1], camera: 'chase' }, { shot() {}, close() {} });
      const list = costs({ view, world: flow.world, jumper });
      job = { list: [['całość', () => {}, () => {}], ...list], k: 0, out: [] }; times = []; skip = 20;
    }
  }
  function finish() {
    job = null;
    const c = view.renderer.domElement, sizes = rows.map((r) => `${r.hill}, obraz ${r.size}: ${num(1000 / r.median, 0)} FPS (klatka ${num(r.median)} ms, najgorszy 1% ${num(r.worst)} ms), JS ${num(r.js)} ms, ${r.calls} wywołań, ${num(r.triangles / 1000, 0)} tys. trójkątów`);
    const text = ['Halny, pomiar', card(), navigator.userAgent.replace(/^Mozilla\/5.0 /, ''), `okno ${innerWidth}x${innerHeight}, ekran x${devicePixelRatio}, Wysoka rysuje ${c.width}x${c.height}`, '', ...sizes, '',
      'Ile ms oszczędza wyłączenie jednej rzeczy (zatrzymany kadr, jakość Wysoka):', ...tables].join('\n');
    box.innerHTML = '<pre></pre><div class="row"><button data-p="copy">Kopiuj wynik</button><button data-p="close">Zamknij</button></div>';
    box.firstChild.textContent = text;
    box.querySelector('[data-p=copy]').onclick = async (e) => {
      try { await navigator.clipboard.writeText(text); e.target.textContent = 'Skopiowane'; }
      catch { getSelection().selectAllChildren(box.firstChild); e.target.textContent = 'Zaznaczone, teraz Cmd+C'; }
    };
    box.querySelector('[data-p=close]').onclick = () => { box.remove(); box = null; closed(); };
  }
  /** Autopilot: rusza, wybija sie i laduje o czasie. Rownowage trzyma asysta. */
  function pilot({ jump }) {
    if (!jump) return;
    if (jump.phase === 'gate') flow.act('main');
    else if (jump.phase === 'inrun' && jump.pushT === null && jump.u / Math.max(jump.v, 1) <= TUNING.pushIdeal) flow.act('main');
    else if (jump.phase === 'flight' && !jump.landing && timeToGround(jump) < 0.5) flow.act('parallel');
  }
  function jumping(delta, js) {
    if (flow.mode === 'play') pilot(flow);
    if (skip > 0) { skip--; return; }
    times.push(delta); work.push(js); seconds += delta / 1000;
    if (flow.mode === 'play' && seconds < MOST) return;
    const c = view.renderer.domElement, { calls, triangles } = view.info();
    rows.push({ hill: flow.hill.name, ...summary(times), js: summary(work).median, size: `${c.width}x${c.height}`, calls, triangles });
    done++; next();
  }
  /** Ten sam kadr w kolko: raz caly, a potem bez kolejnych rzeczy. */
  function standing() {
    if (skip > 0) { skip--; return; }
    const { list, out } = job, [name, off, on] = list[job.k];
    if (!times.length) off();
    for (let spent = 0; spent < BUDGET && times.length < TRIES;) { const t = view.timed(flow.world.scene, camera); times.push(t); spent += t; }
    if (times.length < TRIES) return;
    on(); out.push([name, summary(times.slice(DROPPED)).median]); times = [];
    if (++job.k < list.length) return;
    const all = out[0][1], saved = out.slice(1).map(([n, t]) => [n, all - t]).sort((a, b) => b[1] - a[1]);
    tables.push(`${MOMENTS[done - JUMPS.length][0]}: cała klatka ${num(all)} ms. ${saved.map(([n, t]) => `${n} ${num(t)}`).join(', ')}`);
    done++; next();
  }
  return {
    get on() { return !!box; },
    start() { if (box) return; box = document.createElement('div'); box.className = 'perf'; document.body.append(box); rows = []; tables = []; done = 0; next(); },
    /** delta: ms od poprzedniej klatki, js: ms naszej pracy w tej klatce */
    frame(delta, js) { if (job === 'skok') jumping(delta, js); else if (job) standing(); },
  };
}
