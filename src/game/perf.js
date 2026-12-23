// Pomiar plynnosci na prawdziwym komputerze: adres z ?pomiar=1. Sam skacze, nie rusza zapisu gracza i na koncu pokazuje tabele.
import { TUNING, timeToGround } from '../core/physics.js';
import { num } from './ui/dom.js';

const HILLS = ['krucza-gran', 'koniec-swiata'], QUALITY = ['low', 'medium', 'high'];
const WARM = 40, MOST = 12; // klatki na rozgrzewke, najwiecej sekund jednego pomiaru

export const measuring = () => new URLSearchParams(location.search).get('pomiar') === '1';
/** Zapis na czas pomiaru: pelna asysta, spokojny wiatr, czysty ekran. */
export const measureSave = (save) => ({ ...save, assist: 1, hints: false, camera: 0, wind: { ...save.wind, on: false } });

const at = (sorted, part) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * part))] ?? 0;
export function summary(times) {
  const s = [...times].sort((a, b) => a - b);
  return { frames: s.length, median: at(s, 0.5), worst: at(s, 0.99) };
}

export function createPerf({ flow, view, setQuality }) {
  const plan = HILLS.flatMap((hill) => QUALITY.map((quality) => ({ hill, quality }))), rows = [];
  let now = null, frames = [], work = [], skip = 0, seconds = 0;
  const box = document.createElement('div');
  box.className = 'perf'; document.body.append(box);
  const card = () => { const gl = view.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'karta nieznana'; };

  function next() {
    now = plan[rows.length] ?? null;
    if (!now) return finish();
    box.textContent = `Pomiar ${rows.length + 1} z ${plan.length}. Zostaw okno na wierzchu.`;
    flow.trainOn(now.hill); setQuality(now.quality);
    frames = []; work = []; skip = WARM; seconds = 0;
  }
  function finish() {
    const size = view.renderer.domElement, head = `Halny, pomiar\n${card()}\nokno ${innerWidth}x${innerHeight}, ekran x${devicePixelRatio}`;
    const text = [head, ...rows.map((r) => `${r.hill}, ${r.quality}: ${num(1000 / r.median, 0)} FPS (klatka ${num(r.median)} ms, najgorszy 1% ${num(r.worst)} ms), JS ${num(r.js)} ms, obraz ${r.size}, ${r.calls} wywołań, ${num(r.triangles / 1000, 0)} tys. trójkątów`)].join('\n');
    box.innerHTML = '<pre></pre><button>Kopiuj</button>';
    box.firstChild.textContent = text;
    box.lastChild.onclick = async (e) => {
      try { await navigator.clipboard.writeText(text); e.target.textContent = 'Skopiowane'; }
      catch { getSelection().selectAllChildren(box.firstChild); e.target.textContent = 'Zaznaczone, teraz Cmd+C'; }
    };
    view.renderer.setAnimationLoop?.(null); size.blur?.();
  }
  /** Autopilot: rusza, wybija sie i laduje o czasie. Rownowage trzyma asysta. */
  function pilot({ jump }) {
    if (!jump) return;
    if (jump.phase === 'gate') flow.act('main');
    else if (jump.phase === 'inrun' && jump.pushT === null && jump.u / Math.max(jump.v, 1) <= TUNING.pushIdeal) flow.act('main');
    else if (jump.phase === 'flight' && !jump.landing && timeToGround(jump) < 0.5) flow.act('parallel');
  }
  return {
    start: next,
    /** delta: ms od poprzedniej klatki, js: ms naszej pracy w tej klatce */
    frame(delta, js) {
      if (!now) return;
      if (flow.mode === 'play') pilot(flow);
      if (skip > 0) { skip--; return; }
      frames.push(delta); work.push(js); seconds += delta / 1000;
      if (flow.mode === 'play' && seconds < MOST) return;
      const c = view.renderer.domElement, { calls, triangles } = view.info();
      rows.push({ ...now, ...summary(frames), js: summary(work).median, size: `${c.width}x${c.height}`, calls, triangles });
      next();
    },
  };
}
