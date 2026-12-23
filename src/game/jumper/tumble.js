// Wyglad wywrotki: obrot calej figury i dopilnowanie, zeby nie wchodzila pod snieg. Prawdziwe upadki dochodza w zadaniu 14.
import { Vector3 } from 'three';

const CENTRE = new Vector3(0.25, 0.8, 0); // srodek ciezkosci figury wzgledem nart
const at = new Vector3();

export function tumbleTurn(frame) {
  const slide = frame.phase === 'crash' ? Math.min(frame.landedT * 3, 6) : 0;
  return { roll: slide * 0.26, yaw: slide * 0.55 };
}

/**
 * Poprawia polozenie obroconej figury. body: punkty ciala { at: Vector3, r } w ukladzie figury.
 * W powietrzu obraca wokol srodka ciezkosci, na sniegu unosi tak, zeby zaden punkt nie byl pod nim.
 */
export function settleTumble(root, frame, body) {
  if (!frame.fall) return;
  if (frame.phase === 'flight') {
    const k = Math.min(1, frame.fall.t / 0.4);
    at.copy(CENTRE).applyEuler(root.rotation);
    root.position.x += (CENTRE.x - at.x) * k; root.position.y += (CENTRE.y - at.y) * k;
    return;
  }
  root.updateMatrixWorld();
  const fall = Math.tan(frame.slope);
  let deep = 0;
  for (const p of body) {
    at.copy(p.at).applyMatrix4(root.matrixWorld);
    deep = Math.max(deep, frame.y - fall * (at.x - frame.x) - (at.y - p.r));
  }
  root.position.y += deep;
}
