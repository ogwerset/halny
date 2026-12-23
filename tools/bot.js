// Wstrzykiwany do strony: gracz, ktory wysyla prawdziwe zdarzenia klawiatury albo myszy, czyli idzie przez input.js.
// input: key | mouse, tau: s przed progiem, delay: opoznienie reakcji w s, hand: sila reki, land: s przed ziemia, type: telemark | parallel,
// air / out: czy steruje w locie i na odjezdzie, force: trzyma klawisz w locie (-1 przod, 1 tyl), wait: klatki czekania na belce
window.__bot = ({ input = 'key', tau = 0.26, delay = 0.15, hand = 2, land = 0.55, type = 'telemark', air = true, out = true, force = null, wait = 5 } = {}) => {
  const bot = { on: true, inputs: 0 }, held = new Set(), canvas = document.querySelector('#stage'), lag = Math.round(delay * 60);
  let my = innerHeight / 2, origin = my, waited = 0, seen = [];
  const key = (type, code) => { bot.inputs++; dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true })); };
  const press = (button) => { bot.inputs++; for (const t of ['pointerdown', 'pointerup']) canvas.dispatchEvent(new PointerEvent(t, { clientX: innerWidth / 2, clientY: my, button, pointerType: 'mouse', bubbles: true, cancelable: true })); };
  const tap = (code, button) => { if (input === 'key') { key('keydown', code); key('keyup', code); } else press(button); };
  const hold = (code, on) => { if (on === held.has(code)) return; held[on ? 'add' : 'delete'](code); key(on ? 'keydown' : 'keyup', code); };
  const steer = (want) => {
    // klawisz jest zero-jedynkowy: wciska powyzej 0,14 wychylenia, puszcza ponizej 0,05
    if (input === 'key') { for (const [code, v] of [['ArrowUp', -want / hand], ['ArrowDown', want / hand]]) hold(code, v > (held.has(code) ? 0.05 : 0.14)); return; }
    my = Math.max(1, Math.min(innerHeight - 1, origin + Math.max(-1, Math.min(1, want)) * innerHeight * 0.16));
    dispatchEvent(new PointerEvent('pointermove', { clientX: innerWidth / 2, clientY: my, movementY: 1, pointerType: 'mouse', bubbles: true }));
  };
  const loop = () => {
    if (!bot.on) return;
    requestAnimationFrame(loop);
    const j = window.__halny.jump;
    if (window.__halny.mode !== 'play' || !j) { if (held.size) steer(0); seen = []; return; }
    if (j.phase === 'gate') { if (++waited > wait) { waited = 0; tap('Space', 0); } return; }
    if (j.phase === 'inrun' && tau !== null && j.pushT === null && j.u / Math.max(j.v, 1) <= tau) { tap('Space', 0); origin = my; }
    if (j.phase !== 'flight' && j.phase !== 'outrun') return steer(0);
    seen.push([j.balance, j.spin]);
    const [b, w] = seen[Math.max(0, seen.length - 1 - lag)], flying = j.phase === 'flight';
    if (flying && force) return steer(force * 9);
    steer((flying ? air : out) && !j.safe ? -hand * (b + 0.4 * w) : 0);
    if (!flying || j.landing || j.airTime < 0.6) return;
    const a = j.hill.slope(Math.max(j.x, 1)), closing = -(j.vy + j.vx * Math.tan(a));
    if (closing > 0.2 && j.height / closing < land) type === 'parallel' ? tap('KeyX', 2) : tap('Space', 0);
  };
  requestAnimationFrame(loop);
  return (window.__B = bot);
};
