// Wstrzykiwany do strony: gracz, ktory wysyla prawdziwe zdarzenia klawiatury albo myszy, czyli idzie przez input.js.
// input: key | mouse, tau: s przed progiem, w ktorej puszcza spacje (null: trzyma dalej), delay: opoznienie reakcji w s, to: jaka czesc zapasu do granicy wykorzystuje w locie,
// hand: sila reki na odjezdzie, land: s przed ziemia, type: telemark | parallel, air / out: czy steruje w locie i na odjezdzie, force: trzyma klawisz w locie (-1 przod, 1 tyl), wait: klatki czekania na belce
window.__bot = ({ input = 'key', tau = 0.26, delay = 0.15, to = 0.6, hand = 2, land = 0.55, type = 'telemark', air = true, out = true, force = null, wait = 5 } = {}) => {
  const bot = { on: true, inputs: 0 }, held = new Set(), canvas = document.querySelector('#stage'), lag = Math.round(delay * 60);
  let my = innerHeight / 2, origin = my, waited = 0, seen = [], phase = '';
  const key = (type, code) => { bot.inputs++; dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true })); };
  const point = (type, button) => { bot.inputs++; canvas.dispatchEvent(new PointerEvent(type, { clientX: innerWidth / 2, clientY: my, button, pointerType: 'mouse', bubbles: true, cancelable: true })); };
  const down = () => (input === 'key' ? key('keydown', 'Space') : point('pointerdown', 0)), up = () => (input === 'key' ? key('keyup', 'Space') : point('pointerup', 0));
  const tap = (code, button) => { if (input === 'key') { key('keydown', code); key('keyup', code); } else { point('pointerdown', button); point('pointerup', button); } };
  const hold = (code, on) => { if (on === held.has(code)) return; held[on ? 'add' : 'delete'](code); key(on ? 'keydown' : 'keyup', code); };
  /** want: wychylenie, ktore ma byc; now: gdzie jest dzwignia, a na sniegu 0, bo tam klawisz sam wraca. */
  const steer = (want, now = 0) => {
    // klawisz jest zero-jedynkowy: wciska powyzej 0,12 roznicy, puszcza ponizej 0,04
    if (input === 'key') { for (const [code, v] of [['ArrowUp', now - want], ['ArrowDown', want - now]]) hold(code, v > (held.has(code) ? 0.04 : 0.12)); return; }
    my = Math.max(1, Math.min(innerHeight - 1, origin + Math.max(-1, Math.min(1, want)) * innerHeight * 0.2));
    dispatchEvent(new PointerEvent('pointermove', { clientX: innerWidth / 2, clientY: my, movementY: 1, pointerType: 'mouse', bubbles: true }));
  };
  const loop = () => {
    if (!bot.on) return;
    requestAnimationFrame(loop);
    const j = window.__halny.jump, f = window.__halny.frame;
    if (window.__halny.mode !== 'play' || !j) { if (held.size) steer(0); seen = []; return; }
    if (j.phase !== phase) { if (j.phase === 'flight' || j.phase === 'outrun') origin = my; phase = j.phase; seen = []; } // gra zeruje mysz na progu i po ladowaniu
    if (j.phase === 'gate') { if (++waited > wait) { waited = 0; down(); } return; }
    if (j.phase === 'inrun' && tau !== null && j.pushT === null && j.u / Math.max(j.v, 1) <= tau) up();
    if (j.phase !== 'flight' && j.phase !== 'outrun') return steer(0);
    seen.push([j.balance, j.spin, f.front]);
    const [b, w, front] = seen[Math.max(0, seen.length - 1 - lag)], flying = j.phase === 'flight';
    if (flying && force) return steer(force, 0);
    if (flying) { if (air) steer(-to * front, input === 'key' ? j.lean : 0); else steer(0); } else steer(out && !j.safe ? -(b + 0.4 * w) * Math.min(1, hand / 2) : 0);
    if (!flying || j.landing || j.airTime < 0.6) return;
    const a = j.hill.slope(Math.max(j.x, 1)), closing = -(j.vy + j.vx * Math.tan(a));
    if (closing > 0.2 && j.height / closing < land) type === 'parallel' ? tap('KeyX', 2) : tap('Space', 0);
  };
  requestAnimationFrame(loop);
  return (window.__B = bot);
};
