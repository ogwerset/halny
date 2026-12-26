// Wstrzykiwany do strony: gracz, ktory wysyla prawdziwe zdarzenia klawiatury albo myszy, czyli idzie przez input.js.
// input: key | mouse, tau: s przed progiem, w ktorej puszcza spacje (null: trzyma dalej), delay: opoznienie reakcji w s, to: jak blisko przedniej krawedzi leci (0 to wzorcowy kat, 1 krawedz),
// hand: sila reki na odjezdzie, land: s przed ziemia, type: telemark | parallel, air / out: czy steruje w locie i na odjezdzie, force: trzyma klawisz w locie (-1 przod, 1 tyl), wait: klatki czekania na belce
window.__bot = ({ input = 'key', tau = 0.26, delay = 0.15, to = 0.15, hand = 2, land = 0.55, type = 'telemark', air = true, out = true, force = null, wait = 5 } = {}) => {
  const bot = { on: true, inputs: 0 }, held = new Set(), canvas = document.querySelector('#stage'), lag = Math.round(delay * 60);
  let my = innerHeight / 2, origin = my, waited = 0, seen = [], phase = '', press = 0.2, dir = 0;
  const key = (type, code) => { bot.inputs++; dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true })); };
  const point = (type, button, buttons = 0) => { bot.inputs++; canvas.dispatchEvent(new MouseEvent(type, { clientX: innerWidth / 2, clientY: my, button, buttons, bubbles: true, cancelable: true })); };
  const down = () => (input === 'key' ? key('keydown', 'Space') : tap('', 0)), up = () => { if (input === 'key') return key('keyup', 'Space'); point('mousedown', 0, 1); point('mousedown', 2, 3); point('mouseup', 0, 2); point('mouseup', 2, 0); }; // mysz: klik rusza, a oba przyciski wybijaja
  const tap = (code, button) => { if (input === 'key') { key('keydown', code); key('keyup', code); } else { point('mousedown', button, button === 2 ? 2 : 1); point('mouseup', button); } };
  const hold = (code, on) => { if (on === held.has(code)) return; held[on ? 'add' : 'delete'](code); key(on ? 'keydown' : 'keyup', code); };
  /** want: wychylenie, ktore ma byc; now: gdzie jest dzwignia, a na sniegu 0, bo tam klawisz sam wraca. */
  const steer = (want, now = 0) => {
    // klawisz jest zero-jedynkowy: wciska powyzej 0,12 roznicy, puszcza ponizej 0,04
    if (input === 'key') { for (const [code, v] of [['ArrowUp', now - want], ['ArrowDown', want - now]]) hold(code, v > (held.has(code) ? 0.04 : 0.12)); return; }
    const was = my; my = Math.max(1, Math.min(innerHeight - 1, origin + Math.max(-1, Math.min(1, want)) * innerHeight * 0.2));
    canvas.dispatchEvent(new MouseEvent('mousemove', { clientX: innerWidth / 2, clientY: my, movementY: my - was, bubbles: true })); // movementY: gra schowala kursor i liczy sam ruch
  };
  /** Klawiatura w locie: ↑, gdy dzioby ida w gore, ↓, gdy skoczek kladzie sie za nisko, a miedzy nimi nic. */
  const typed = (v, air) => {
    const [up, down] = [0.3 - to, -0.25 - to], middle = (up + down) / 2;
    dir = air < 0.5 ? -1 : v > up ? -1 : v < down ? 1 : (dir < 0 && v > middle) || (dir > 0 && v < middle) ? dir : 0;
    hold('ArrowUp', dir < 0); hold('ArrowDown', dir > 0);
  };
  /** Mysz w locie: nacisk doklada sie powoli, bo tor opada, a na odchylenie i na jego ruch reka odpowiada od razu. */
  const pulled = (b, w, air) => {
    const off = Math.abs(b + to) < 0.05 ? 0 : b + to;
    press = Math.max(-1, Math.min(1, press + (0.3 * off + (air > 0.5 && air < 6 ? 0.1 : 0)) / 60));
    steer(air < 0.5 ? -1 : -press - off - 0.5 * w);
  };
  const loop = () => {
    if (!bot.on) { for (const code of [...held]) hold(code, false); return; } // wylaczony puszcza klawisze, inaczej skoczek lecialby dalej z wcisnieta strzalka
    requestAnimationFrame(loop);
    const j = window.__halny.jump;
    if (window.__halny.mode !== 'play' || !j) { if (held.size) steer(0); seen = []; return; }
    if (j.phase !== phase) { if (j.phase === 'flight' || j.phase === 'outrun') origin = my; phase = j.phase; seen = []; press = 0.2; dir = 0; } // gra zeruje mysz na progu i po ladowaniu
    if (j.phase === 'gate') { if (++waited > wait) { waited = 0; down(); } return; }
    if (j.phase === 'inrun' && tau !== null && j.pushT === null && j.u / Math.max(j.v, 1) <= tau) up();
    if (j.phase !== 'flight' && j.phase !== 'outrun') return steer(0);
    seen.push([j.balance, j.spin]);
    const [b, w] = seen[Math.max(0, seen.length - 1 - lag)], flying = j.phase === 'flight';
    if (flying && force) return steer(force, 0);
    if (flying) { if (!air) steer(0); else if (input === 'key') typed(b + 0.6 * w, j.airTime); else pulled(b, w, j.airTime); } else steer(out && !j.safe ? -(b + 0.4 * w) * Math.min(1, hand / 2) : 0);
    if (!flying || j.landing || j.airTime < 0.6) return;
    const a = j.hill.slope(Math.max(j.x, 1)), closing = -(j.vy + j.vx * Math.tan(a));
    if (closing > 0.2 && j.height / closing < land) type === 'parallel' ? tap('KeyX', 2) : tap('Space', 0);
  };
  requestAnimationFrame(loop);
  return (window.__B = bot);
};
