// Gdzie jest mikrofon: w kamerze. Z polozenia kamery, skoczka i trybun wynika, co slychac blisko, co daleko i z ktorej strony.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const CUT = 60; // m/s, szybsza zmiana odleglosci to ciecie obrazu, a nie ruch

export function createEar() {
  let was = null, speed = 0;
  return {
    /** camera: { position, fov, matrixWorld }, stands: trybuny z anchors.js -> { near: jak blisko slychac skoczka, stands: jak blisko ludzi (0-1), pan: strona, doppler: tempo, up: jak wysoko nad stadionem } */
    listen(dt, camera, f, stands, hill) {
      const p = camera.position, e = camera.matrixWorld.elements, dx = f.x - p.x, dy = f.y + 0.6 - p.y, dz = (f.fall?.z ?? 0) - p.z, d = Math.hypot(dx, dy, dz);
      // teleobiektyw przybliza tak samo mikrofon: liczy sie, ile metrow miesci sie w kadrze, a dopiero potem prawdziwa odleglosc
      const half = d * Math.tan((camera.fov * Math.PI) / 360), near = clamp((1 / (1 + (half / 6) ** 2)) * (0.6 + 0.4 / (1 + d / 30)), 0.22, 1);
      const pan = clamp(((dx * e[0] + dy * e[1] + dz * e[2]) / Math.max(d, 3)) * 0.8, -0.8, 0.8);
      const v = was === null || dt <= 0 ? 0 : (was - d) / dt; speed = Math.abs(v) > CUT ? 0 : speed + (v - speed) * Math.min(1, dt * 14); was = d;
      let far = Infinity;
      for (const s of stands) far = Math.min(far, Math.hypot(Math.max(0, Math.abs(p.x - s.x) - s.length / 2), p.y - s.y - 3, Math.max(0, Math.abs(p.z - s.z) - s.rows * 0.42)));
      return { near, pan, doppler: clamp(1 + (1.4 * speed) / 343, 0.85, 1.18), stands: Number.isFinite(far) ? 1 / (1 + (Math.max(0, far - 6) / 48) ** 1.2) : 0.5, up: clamp((p.y - hill.flatY) / 120, 0, 1) };
    },
  };
}
