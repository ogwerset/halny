// Wielkie napisy sponsora, ktory ma wlasna skocznie: litery na stoku i na dachach, nadruki na scianach i okragly znak. Wszystkie leza na jednym obrazie.
import * as THREE from 'three';
import { MARKI } from '../../marki.js';
import { brand, haslo } from '../../pismo.js';
import { canvasTexture, fuse } from './build.js';

/** Barwy trzech wierszy z nazwa: [nadruk na scianie, lico liter, bok liter]; lico bez barwy jest w kolorach znaku. sign: do obrazu dochodzi okragly znak [lico, bok] i podpis firmy. klin: barwa malego znaku w wierszu 0, ktory staje na bieli; litery: ktory wiersz biora litery na stoku i dachu, gdy nie lico */
const BARWY = {
  serowina: { rows: [MARKI.serowina.back, undefined, '#5d1409'] },
  pigsqueal: { rows: ['#ffffff', undefined, '#00301f'], sign: ['#d9386a', '#7c1838'], what: '#00573a', wers: 'trzoda', accent: '#d9386a' },
  dzokerek: { rows: [undefined, undefined, '#c24700'], klin: '#d3201f', litery: 0, sign: ['#ff6a00', '#a84000'], what: '#141414', wers: 'poziom', accent: '#ffffff' },
};
/** Ktore pole obrazu bierze siatka: { nadruk, lico, bok, podpis, znak, znakBok } */
export const POLE = { nadruk: 0, lico: 1, bok: 2, podpis: 3, znak: 4, znakBok: 5 };
const W = 1024, ROW = 160, LINE = 160, SIGN = 480;
/** Wysokosc napisu z nazwa, gdy jego szerokosc to 1. */
export const wysokosc = (id) => { const [, , w, h] = MARKI[id].box; return (h * 1.12) / (w * 1.03); };

/** Dachowy albo stojacy na stoku napis z liter: w: szerokosc, w kilku warstwach, zeby litery mialy grubosc. (x, y, z): srodek dolu, turn: pochylenie razem ze stokiem. */
export function litery(k, id, { x, y, z, yaw = 0, turn = 0, w }) {
  const h = w * wysokosc(id), layers = 5, m = new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationZ(turn)).setPosition(x, y, z), spot = (a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(m).toArray();
  for (let i = 0; i < layers; i++) k.napisy.push([new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, -i * 0.07).applyMatrix4(m)), i ? POLE.bok : BARWY[id].litery ?? POLE.lico]);
  k.paint.ink('#5c6670'); for (const [b, r] of [[0.02, 0.09], [h * 0.52, 0.05]]) k.paint.tube(spot(-w / 2, b * 1, -0.46), spot(w / 2, b, -0.46), r, 6);
  for (let a = -w / 2 + 0.6; a <= w / 2; a += w / Math.round(w / 2.6)) { const foot = spot(a, 0, -0.46), back = spot(a, 0, -0.46 - h * 0.55); k.paint.tube([foot[0], foot[1] - 2.2, foot[2]], spot(a, h * 0.8, -0.46), 0.06, 6).tube([back[0], back[1] - 2.2, back[2]], spot(a, h * 0.7, -0.46), 0.045, 5); }
}

/** Okragly znak firmy z blachy, srednica d, widoczny z obu stron. */
export function znak(k, { x, y, z, yaw = 0, d, plyta = '#f4f6f5' }) {
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  k.paint.ink(plyta).put(new THREE.Mesh(new THREE.CircleGeometry(d * 0.44, 32).applyMatrix4(m))); // przez wyciecie w znaku widac plyte: bialy ogonek albo zolte karo
  for (let i = -2; i <= 2; i++) k.napisy.push([new THREE.Mesh(new THREE.PlaneGeometry(d, d).translate(0, 0, i * 0.07).applyMatrix4(m)), Math.abs(i) === 2 ? POLE.znak : POLE.znakBok]);
}

/** Wszystkie napisy sponsora jako jedna siatka. list: [[siatka z uv od 0 do 1, pole obrazu], ...]; material(parametry) daje material sceny. loose: takie same listy dla czesci, ktore sie ruszaja; ich siatki sa w polu loose. */
export function napisy(list, id, material, loose = []) {
  const { rows, klin, sign, what, wers, accent } = BARWY[id], names = ROW * rows.length, H = names + (sign ? LINE + SIGN : 0);
  const fields = [...rows.map((ink, i) => [0, i * ROW, W, ROW, ink]), [0, names, W, LINE], [0, names + LINE, SIGN, SIGN], [SIGN, names + LINE, SIGN, SIGN]];
  for (const [o, at] of [...list, ...loose.flat()]) { const uv = o.geometry.attributes.uv, [x, y, w, h] = fields[at]; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / W, 1 - (y + (0.98 - uv.getY(i) * 0.96) * h) / H); }
  const map = canvasTexture(W, H, (g) => {
    g.clearRect(0, 0, W, H); rows.forEach((ink, i) => brand(g, id, W / 2, (i + 0.5) * ROW, W * 0.97, ROW * 0.86, { ink, accent: i ? undefined : klin, squeeze: 1 })); if (!sign) return;
    haslo(g, wers, W / 2, names + LINE / 2, W * 0.97, LINE * 0.92, what, accent); sign.forEach((ink, i) => brand(g, id, (i + 0.5) * SIGN, names + LINE + SIGN / 2, SIGN * 0.97, SIGN * 0.93, { ink, sign: true }));
  }, { written: !!sign });
  const o = fuse(list.map(([m]) => m)); o.material = material({ map, alphaTest: 0.5, roughness: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); o.loose = loose.map((l) => { const m = l.length ? fuse(l.map(([p]) => p)) : null; if (m) m.material = o.material; return m; }); return o;
}
