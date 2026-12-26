// Przymiarka w ustawieniach: kamera stoi przy skoczku na belce, sama sie kolysze, dojezdza do kasku i wraca, a gracz moze zlapac skoczka mysza albo palcem i go obrocic.
/** yaw: srodek kolysania, sway: jak szeroko, rate: jak szybko, near: 0 cala postac, 1 sam kask */
const VIEWS = { cialo: { yaw: 0.5, sway: 0.55, rate: 0.6, near: 0 }, glowa: { yaw: 0.95, sway: 1.15, rate: 0.5, near: 1 }, gogle: { yaw: 0.3, sway: 0.6, rate: 0.5, near: 1 } };
const AWAY = 5.2, AWAY_TALL = 7.5, CLOSE = 0.36, FOV = 26, RIDE = 4.2; // m, ile z tego zostaje przy kasku, stopnie, 1/s: dojazd trwa troche ponad sekunde
const PER_WIDTH = 1.5 * Math.PI, TILT = [-0.22, 0.75]; // rad na szerokosc ekranu i granice patrzenia z dolu i z gory
const KEEP = 'button,input,label,.lista,.zakladki'; // tu palec klika albo przewija, a nie obraca
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = 2 * Math.PI;

/** Sam ruch, bez kamery i strony. update(dt, what): what to true, 'glowa' albo 'gogle'. Zwraca { yaw, tilt, near }. */
export function createTurntable() {
  const at = { yaw: 0, sway: 0, near: 0 }, speed = { yaw: 0, sway: 0, near: 0 };
  let what = null, clock = 0, turn = 0, tilt = 0, held = false, rate = 0;
  /** Sprezyna bez przebiegu: rusza i staje miekko, takze gdy cel zmieni sie w polowie drogi. */
  const ride = (key, to, dt) => { const n = Math.ceil(dt / 0.02), h = dt / n; for (let i = 0; i < n; i++) { speed[key] += (RIDE * RIDE * (to - at[key]) - 2 * RIDE * speed[key]) * h; at[key] += speed[key] * h; } };
  return {
    get held() { return held; },
    grab(on) { held = on; },
    /** dx, dy: ruch palca w szerokosciach ekranu */
    drag(dx, dy) { turn += dx * PER_WIDTH; tilt = clamp(tilt + dy * 2.2, ...TILT); },
    reset() { what = null; },
    update(dt, next) {
      const view = VIEWS[next] ?? VIEWS.cialo;
      if (what === null) { Object.assign(at, { yaw: view.yaw, sway: view.sway, near: view.near }); Object.assign(speed, { yaw: 0, sway: 0, near: 0 }); clock = turn = tilt = 0; rate = view.rate; }
      // inne ujecie ma swoj kat, wiec obrot gracza wchodzi w droge do niego: najkrotsza strona
      else if (what !== next) { at.yaw += turn - TAU * Math.round((at.yaw + turn - view.yaw) / TAU); turn = 0; }
      what = next;
      if (!held) clock += dt * (rate += (view.rate - rate) * Math.min(1, dt * 2));
      for (const key of ['yaw', 'sway', 'near']) ride(key, view[key], dt);
      if (what !== true && !held && !turn) tilt *= Math.exp(-dt * 3);
      return { yaw: at.yaw + at.sway * Math.sin(clock) + turn, tilt, near: at.near };
    },
  };
}

/** root: ekran z ustawieniami, active(): czy przymiarka jest na ekranie. */
export function createFitting({ active }) {
  const table = createTurntable(), face = { x: 0, y: 0 }; let finger = null, x = 0, y = 0;
  addEventListener('pointerdown', (e) => { if (!active() || finger !== null || e.button || e.target.closest?.(KEEP)) return; finger = e.pointerId; ({ clientX: x, clientY: y } = e); table.grab(true); document.body.classList.add('trzyma', 'obrocil'); });
  addEventListener('pointermove', (e) => { if (e.pointerId !== finger) return; table.drag((e.clientX - x) / Math.min(innerWidth, innerHeight * 1.2), (e.clientY - y) / innerHeight); ({ clientX: x, clientY: y } = e); });
  const drop = (e) => { if (e && e.pointerId !== finger) return; finger = null; table.grab(false); document.body.classList.remove('trzyma'); };
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, drop); addEventListener('blur', () => drop());
  return {
    leave() { drop(); table.reset(); },
    /** f: migawka skoczka, head: jego glowa w swiecie, what: co gracz przymierza */
    place(camera, f, head, dt, what) {
      const { yaw, tilt, near } = table.update(dt, what), tall = camera.aspect < 1, away = (tall ? AWAY_TALL : AWAY) * CLOSE ** near, lean = Math.tan(f.slope) * 0.35;
      if (!table.held) Object.assign(face, { x: head.x - f.x, y: head.y - f.y }); // skoczek oddycha, a trzymany obraz ma stac
      const tx = f.x + 0.25 + (face.x - 0.25) * near, ty = f.y + 0.62 + (face.y - 0.62) * near, flat = away * Math.cos(tilt);
      camera.position.set(tx + Math.cos(yaw) * flat, ty - Math.cos(yaw) * flat * lean + 0.35 * (away / AWAY) + away * Math.sin(tilt), Math.sin(yaw) * flat);
      camera.fov = FOV; camera.userData.lens = 0; camera.lookAt(tx, ty, 0);
      // skoczek stoi obok listy, a na telefonie w pionie nad nia
      if (tall) camera.translateY(-(0.12 + 0.03 * near) * away); else camera.translateX(-0.23 * 2 * away * Math.tan((FOV * Math.PI) / 360) * camera.aspect);
      camera.updateProjectionMatrix();
    },
  };
}
