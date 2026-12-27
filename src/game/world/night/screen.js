// Telebim na koncu wybiegu: wiatr przed skokiem, odleglosc po ladowaniu. Wszystko z migawki skoku, wiec w powtorce pokazuje to samo.
import * as THREE from 'three';
import { siteOf } from '../../sites.js';
import { disposeTree } from '../kit.js';
import { canvasTexture } from './build.js';

const WIDE = 17, HIGH = 8.5, W = 512, H = 256, FONT = "'Halny Pismo', 'Arial Narrow', Arial, sans-serif";
const number = (v, digits = 1) => v.toFixed(digits).replace('.', ',');

/** Co ma byc na ekranie: [mala linia, duza linia]. */
export function boardText(f, hill) {
  if (f.phase === 'outrun' || f.phase === 'crash') return ['ODLEGŁOŚĆ', `${number(f.distance)} m`];
  if (f.phase === 'flight') return [hill.name.toUpperCase(), `K ${hill.K}`];
  const w = Math.round(f.wind * 5) / 5;
  return [Math.abs(w) < 0.1 ? 'WIATR' : w > 0 ? 'WIATR POD NARTY' : 'WIATR W PLECY', `${number(Math.abs(w))} m/s`];
}

/** Gdzie stoi ekran; stelaz doklada arena.js do swoich bryl. */
export const screenAt = (hill, ground) => { const x = hill.endX + 9, z = -17; return { x, z, y: ground.groundHeight(hill, x, z), yaw: -Math.PI / 2 + 0.16, wide: WIDE, high: HIGH, up: 2.6 }; };

export function createNightScreen({ hill, ground, look }) {
  let ctx; const map = canvasTexture(W, H, (g) => { ctx = g; });
  const glow = look.masts ? 0.95 : 1.9; // w dzien ekran musi przebic slonce
  const material = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(glow, glow, glow), toneMapped: false });
  const at = screenAt(hill, ground), object = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, HIGH), material); face.position.z = 0.16;
  object.visible = !siteOf(hill).raw; // w pustych gorach nie ma telebimu
  object.add(face); object.position.set(at.x, at.y + at.up + HIGH / 2, at.z); object.rotation.y = at.yaw;
  let shown = '', wait = 0;
  function draw([small, big]) {
    ctx.fillStyle = '#06080b'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffb52e'; ctx.font = `600 40px ${FONT}`; ctx.fillText(small, W / 2, 52, W - 40);
    ctx.fillStyle = '#f4f6f8'; ctx.font = `700 150px ${FONT}`; ctx.fillText(big, W / 2, 158, W - 36);
    // przerwy miedzy diodami
    ctx.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < W; i += 4) ctx.fillRect(i, 0, 1, H); for (let i = 0; i < H; i += 4) ctx.fillRect(0, i, W, 1);
    map.needsUpdate = true;
  }
  return {
    object,
    update(dt, { frame: f }) {
      const text = boardText(f, hill), key = text.join('|');
      if (key === shown || (wait -= dt) > 0) return;
      shown = key; wait = 0.4; draw(text);
    },
    dispose() { disposeTree(object); },
  };
}
