// Strzalka wiatru z oprawy TV: pokazuje, dokad wieje, tak jak widac to z biezacej kamery. Obraca sie jak choragiewka, bez przeskokow.
const TILT = Math.PI / 4; // patrzymy na wiatr zawsze lekko z gory, zeby zza skoczka nie zwinal sie w kropke
const TURN = 9, EASE = 10; // najwiecej radianow na sekunde (ok. 8 stopni na klatke) i jak szybko strzalka dogania wiatr
const DEAD = 0.12; // m/s: slabszy wiatr nie rusza strzalki, wiec przy ciszy nie kreci sie w kolko

/**
 * f: migawka skoku, heading: { x, z } kierunek patrzenia kamery w poziomie.
 * -> { matrix: [a, b, c, d] dla SVG (os y w dol), x, y: kierunek na ekranie (y w gore), force: m/s, label }
 */
export function windArrow(f, heading) {
  const len = Math.hypot(heading.x, heading.z) || 1, fx = heading.x / len, fz = heading.z / len; // w przod
  // plus to wiatr pod narty: w gore stoku, przeciwnie do lotu
  // pochylenie stoku widac tylko z boku; zza skoczka skracaloby strzalke do niczego
  const aside = Math.abs(fz), along = -f.wind * Math.cos(f.slope * aside), lift = f.wind * Math.sin(f.slope * aside) + (f.windUp ?? 0), slip = sideways(f), force = Math.hypot(along, lift, slip);
  const label = Math.abs(f.wind) < 0.1 ? 'cisza' : f.wind > 0 ? 'pod narty' : 'w plecy';
  // na ekranie: w prawo = (-fz, fx), dalej od widza = wyzej
  const x = force && (along * -fz + slip * fx) / force, y = force && (lift / force) * Math.cos(TILT) + ((along * fx + slip * fz) / force) * Math.sin(TILT);
  return { matrix: turned(Math.atan2(y, x), sizeOf(force)), x, y, force, label };
}
/** Wiatr z boku (m/s, + w prawo od skoczka). Zwykle podmuchy z boku sa male i strzalki nie rozpraszaja, liczy sie dopiero to, co ponad nie. */
export const sideways = (f) => { const v = f.windSide ?? 0; return Math.sign(v) * Math.max(0, Math.abs(v) - 6); };
const sizeOf = (force) => Math.min(1.15, 0.6 + force * 0.2);
const turned = (a, size) => [Math.cos(a) * size, -Math.sin(a) * size, Math.sin(a) * size, Math.cos(a) * size];
const near = (from, to) => { const d = (to - from) % (2 * Math.PI); return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d; };

/** Strzalka, ktora pamieta poprzednia klatke. update -> { matrix, alpha, side: 1 profil w prawo, -1 odwrocony, label } */
export function createWindArrow() {
  let angle = Math.PI, size = 0.6, alpha = 0.4, side = 1, fresh = true;
  return {
    reset() { fresh = true; },
    /** cut: kamera przeskoczyla, wiec strzalka i profil ustawiaja sie od razu. Miedzy cieciami profil sie nie odwraca. */
    update(f, heading, dt, cut = false) {
      const now = windArrow(f, heading), seen = Math.hypot(now.x, now.y), blows = now.force > DEAD && seen > 0.3, e = 1 - Math.exp(-EASE * dt);
      if (cut || fresh) {
        if (now.force > 0) angle = Math.atan2(now.y, now.x);
        size = sizeOf(now.force); side = heading.z > 0.02 ? -1 : 1; fresh = false;
      } else if (blows) { const d = near(angle, Math.atan2(now.y, now.x)) * e, most = TURN * dt; angle += Math.max(-most, Math.min(most, d)); }
      size += (sizeOf(now.force) - size) * e; alpha += ((now.force > DEAD ? 1 : 0.4) - alpha) * e * 0.5;
      return { matrix: turned(angle, size), alpha, side, label: now.label };
    },
  };
}
