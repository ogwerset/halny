// Wyglad wywrotki: obrot calej figury i dopilnowanie, zeby nie wchodzila pod snieg. Prawdziwe upadki dochodza w zadaniu 14.
import { Vector3 } from 'three';

const CENTRE = new Vector3(0.25, 0.8, 0); // srodek ciezkosci figury wzgledem nart
const at = new Vector3();

export function tumbleTurn(frame) {
  if (frame.phase !== 'crash') return { roll: 0, yaw: 0 };
  // przewala sie przez bok i konczy, lezac prawie plasko
  const t = frame.fall ? frame.fall.t : frame.landedT, over = Math.max(0, 1 - Math.abs(t - 0.8) / 0.8);
  return { roll: frame.fall.dir * (over * over * (3 - 2 * over) * 1.3 + Math.min(t, 1) * 0.18), yaw: Math.min(t * 1.5, 2.4) };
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
