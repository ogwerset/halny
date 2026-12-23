// Strzalka wiatru lezaca w scenie: pokazuje, dokad wieje, tak jak widac to z biezacej kamery.
const TILT = Math.PI / 4; // patrzymy na nia zawsze lekko z gory, zeby zza skoczka nie zwinela sie w kropke

/**
 * f: migawka skoku, heading: { x, z } kierunek patrzenia kamery w poziomie.
 * -> { matrix: [a, b, c, d] dla SVG (os y w dol), x, y: kierunek na ekranie (y w gore), label }
 */
export function windArrow(f, heading) {
  const len = Math.hypot(heading.x, heading.z) || 1, fx = heading.x / len, fz = heading.z / len; // w przod
  // na ekranie: w prawo = (-fz, fx), dalej od widza = wyzej
  const flat = (x, y, z) => [x * -fz + z * fx, y * Math.cos(TILT) + (x * fx + z * fz) * Math.sin(TILT)];
  // plus to wiatr pod narty: w gore stoku, przeciwnie do lotu
  // pochylenie stoku widac tylko z boku; zza skoczka skracaloby strzalke do niczego
  const aside = Math.abs(fz), along = -f.wind * Math.cos(f.slope * aside), lift = f.wind * Math.sin(f.slope * aside) + (f.windUp ?? 0), force = Math.hypot(along, lift);
  const label = Math.abs(f.wind) < 0.1 ? 'cisza' : f.wind > 0 ? 'pod narty' : 'w plecy';
  if (force < 0.05) return { matrix: [0, 0, 0, 0], x: 0, y: 0, label };
  const size = Math.min(1.15, 0.55 + force * 0.2), [x, y] = flat(along / force, lift / force, 0), [wx, wy] = flat(0, 0, 1);
  return { matrix: [x * size, -y * size, wx * size, -wy * size], x, y, label };
}
