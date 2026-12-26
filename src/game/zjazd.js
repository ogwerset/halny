// Przestawianie belki: fizyka od razu liczy skok z nowej belki, a na obrazie belka, skoczek i swiatlo startowe jada tam po szynach.
const SPRING = 9.5, MOST = 3.4, CATCH = 9; // 1/s, najszybciej m/s, 1/s: jak predko skoczek dogania swoje miejsce, gdy ruszyl w trakcie jazdy

export function createGateRide() {
  let bar = 0, own = 0, v = 0; // m wzdluz najazdu od prawdziwego miejsca: belka i skoczek, predkosc belki
  return {
    /** Belka zmienila miejsce o by metrow (plus: stala wyzej). W trakcie jazdy cel sie tylko przesuwa, wiec szybkie stukniecia nie czekaja. */
    push(by) { bar += by; own = bar; },
    /** Stan jazdy: zmiana belki zaczyna skok od nowa, a jazda ma isc dalej. */
    get now() { return { bar, v }; }, resume(was) { ({ bar, v } = was); own = bar; },
    stop() { bar = own = v = 0; },
    get moving() { return bar !== 0 || own !== 0; }, get bar() { return bar; }, get speed() { return v; },
    /** seated: skoczek jeszcze siedzi */
    update(dt, seated) {
      if (!this.moving) return;
      for (let left = Math.min(dt, 0.1); left > 0; left -= 0.01) { const h = Math.min(0.01, left); v = Math.max(-MOST, Math.min(MOST, v - (SPRING * SPRING * bar + 2 * SPRING * v) * h)); bar += v * h; }
      if (Math.abs(bar) < 0.002 && Math.abs(v) < 0.02) bar = v = 0;
      if (seated) own = bar; else { own *= Math.exp(-CATCH * dt); if (Math.abs(own) < 0.002) own = 0; }
    },
    /** Migawka przesunieta wzdluz najazdu; za progiem i po dojezdzie ta sama, ktora przyszla. */
    seen(f, hill) {
      if (!own || (f.phase !== 'gate' && f.phase !== 'inrun')) return f;
      const at = hill.inrunAt(f.u), to = hill.inrunAt(Math.max(0, f.u + own)); return { ...f, x: f.x + to.x - at.x, y: f.y + to.y - at.y, u: Math.max(0, f.u + own), slope: to.angle, pitch: f.pitch + at.angle - to.angle };
    },
  };
}
