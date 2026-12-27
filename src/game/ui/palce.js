// Czego przegladarka w telefonie ma nie robic: powiekszac strony i pokazywac lupki. Samo CSS nie wystarcza, bo Safari ma na to wlasne gesty.
const TWICE = 350, WRITES = 'input, textarea'; // ms: drugie stukniecie tak szybko to dla Safari zoom albo lupka

export function calmTouch(doc = document) {
  const not = { passive: false }, stop = (e) => { if (e.cancelable) e.preventDefault(); };
  for (const name of ['gesturestart', 'gesturechange']) doc.addEventListener(name, stop, not); // szczypanie w Safari
  doc.addEventListener('touchmove', (e) => { if (e.touches.length > 1) stop(e); }, not);
  // na obrazie gry i na przyciskach nad nim wszystko dzieje sie juz przy dotknieciu, wiec klikniecie, zoom i lupka nie sa do niczego potrzebne
  doc.addEventListener('touchstart', (e) => { if (e.target.closest?.('#stage, #hud')) stop(e); }, not);
  let last = -1e4; doc.addEventListener('touchend', (e) => { const twice = e.timeStamp - last < TWICE; last = e.timeStamp; if (twice && !e.target.closest?.(`${WRITES}, button, a, label, select, [data-do], [role=button]`)) stop(e); }, not);
  doc.addEventListener('dblclick', (e) => { if (!e.target.closest?.(WRITES)) stop(e); });
}
