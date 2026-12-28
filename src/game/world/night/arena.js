// Wszystko wokol zeskoku: bandy ze zmyslonymi sponsorami, siatki, tablice odleglosci, wieza sedziowska, trybuny i rekawy wiatrowe.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp } from '../../../core/hill.js';
import { disposeTree } from '../kit.js';
import { createGlass } from './glass.js';
import { band, batch, canvasTexture, fuse, scanned } from './build.js';
import { BREACH, FRONT, GONE, inFront, lit } from './lit.js';
import { createRuin } from './ruin.js';
import { STAND } from './people.js';
import { screenAt } from './screen.js';
import { SOCK, SOCK_SHAPE, sockPose } from './socks.js';
import { JUDGES } from './towers.js';
import { MARKI } from '../../marki.js';
import { brand, haslo, logo, text } from '../../pismo.js';
import { metreSpan, metreStep, signScale } from './snow.js';
import { litery, napisy } from './napisy.js';
import { baner, pacholki } from './budowa.js';
import { createLampy } from './lampy.js';
import { okolicaOf } from '../../okolice.js';
import { siteOf } from '../../sites.js';

const STEEL = '#4a525a', HEIGHT = 0.95, PRINT = 48; // m bandy na jeden pelny nadruk
/** Kolejnosc pol na bandzie: ten sam sponsor stoi kilka razy z rzedu, jak na prawdziwych. Cyfra to miejsce na liscie skoczni, null: nazwa skoczni. */
const FIELDS = [0, 0, 1, 1, 'halny', 2, 4, null];

/** Nadruk band w barwach sponsorow skoczni, a na malej skoczni miedzy nimi zwykle deski. */
const ROW = 80, DRAPE = 160, BOARD = ROW / (ROW + DRAPE); // px: pas band u gory obrazu, pod nim material na scianie trybun
/** Pole i bandy: tlo, barwa (null: znak stoi w swoich kolorach) i haslo. Haslo ma barwe zawsze, a akcent wedlug tla. */
export function polaBandy({ inks, brands, tones, hasla = {}, accents = {} }) {
  return FIELDS.map((what, i) => {
    const id = brands[what], [back, ink, mark] = id ? tones?.[i % tones.length] ?? [MARKI[id].back, null] : what === 'halny' ? ['#f3f5f7', '#c8102e'] : inks[0], words = hasla[i] ?? null;
    return { id, back, mark, ink: words ? ink ?? MARKI[id].ink : ink, words, accent: words ? accents[back] ?? ink ?? MARKI[id].ink : null };
  });
}
const print = (place, { planks, ...boards }) => canvasTexture(4096, ROW + DRAPE, (g, w) => {
  const h = ROW, n = FIELDS.length, q = w / n;
  polaBandy(boards).forEach(({ id, back, ink, mark, words, accent }, i) => {
    const what = FIELDS[i], x = i * q + q / 2, bare = planks && i % 2;
    g.fillStyle = bare ? '#8a6c4b' : back; g.fillRect(i * q, 0, q, h);
    if (bare) for (let k = 0; k < 4; k++) { g.fillStyle = ['#94754f', '#7f6243', '#8d6d49', '#775a3c'][k]; g.fillRect(i * q, k * 20, q, 18); g.fillStyle = 'rgba(40,24,12,.6)'; g.fillRect(i * q, k * 20 + 18, q, 2); }
    else if (words) haslo(g, words, x, h * 0.41, q * 0.92, h * 0.72, ink, accent); else if (id) brand(g, id, x, h * 0.49, q * 0.86, 56, { ink: ink && ink !== MARKI[id].ink ? ink : undefined, accent: mark }); else if (what) logo(g, x, h * 0.49, 290, ink); else text(g, place, x, h * 0.5, 66, ink, { most: q * 0.9, track: 2 });
    g.fillStyle = 'rgba(0,0,0,.3)'; for (let k = 0; k < 2; k++) g.fillRect(i * q + (k * q) / 2, 0, 1.5, h); // tablica ma 3 m
  });
  // brud i sol od dolu
  const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0.55, 'rgba(200,205,210,0)'); k.addColorStop(1, 'rgba(210,214,220,.55)'); g.fillStyle = k; g.fillRect(0, 0, w, h);
  // material: jednolita barwa sponsora z drobnym, powtarzanym nadrukiem, zszyty z pasow po 3 m, lekko sfalowany i zabrudzony od dolu
  const cloth = MARKI[boards.brands[3]]; g.save(); g.translate(0, ROW); g.beginPath(); g.rect(0, 0, w, DRAPE); g.clip(); g.fillStyle = cloth.back; g.fillRect(0, 0, w, DRAPE);
  g.globalAlpha = 0.85; for (let i = 0; i < 32; i++) for (const r of [0, 1]) brand(g, boards.brands[3], (i + (r ? 0.5 : 0)) * 128 + 64, r ? 112 : 46, 98, 17); g.globalAlpha = 1;
  for (let x = 0; x < w; x += 32) { const f = g.createLinearGradient(x, 0, x + 32, 0), a = 0.05 + 0.1 * Math.abs(Math.sin(x * 12.9898)); f.addColorStop(0, `rgba(0,0,0,${a})`); f.addColorStop(0.45, `rgba(255,255,255,${a * 0.55})`); f.addColorStop(1, `rgba(0,0,0,${a})`); g.fillStyle = f; g.fillRect(x, 0, 32, DRAPE); }
  g.fillStyle = 'rgba(0,0,0,.5)'; for (let x = 0; x < w; x += 256) g.fillRect(x, 0, 2, DRAPE);
  const low = g.createLinearGradient(0, 0, 0, DRAPE); low.addColorStop(0, 'rgba(0,0,0,.28)'); low.addColorStop(0.16, 'rgba(0,0,0,0)'); low.addColorStop(0.72, 'rgba(205,212,222,0)'); low.addColorStop(1, 'rgba(205,212,222,.42)'); g.fillStyle = low; g.fillRect(0, 0, w, DRAPE); g.restore();
}, { wrapS: THREE.RepeatWrapping, written: true });

/** Lico walu ze sniegu: bryly i slady gasienic. */
const drift = () => canvasTexture(512, 512, (g, w) => { g.fillStyle = '#e9eff5'; g.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { const a = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, b = Math.abs(Math.sin(i * 78.233) * 43758.5) % 1; g.fillStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(150,172,198,.2)'; g.beginPath(); g.ellipse(a * w, b * w, 3 + 16 * ((a * 7) % 1), 2 + 7 * ((b * 5) % 1), a * 3, 0, 7); g.fill(); } }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });

/** Lico sciany wycietej w sniegu: poziome warstwy i pionowe slady lyzki. */
const slab = () => canvasTexture(1024, 256, (g, w, h) => { const r = (i, k) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5) % 1; g.fillStyle = '#dbe5ef'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.3)' : 'rgba(120,150,185,.16)'; g.fillRect(0, r(i, 1) * h, w, 2 + r(i, 2) * 9); } for (let i = 0; i < 260; i++) { const x = r(i, 3) * w, y = r(i, 4) * h; g.fillStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(96,124,160,.26)'; g.fillRect(x, y, 2 + r(i, 5) * 7, 14 + r(i, 6) * 70); } }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });

/** Wszystkie tablice na jednym obrazie, jedna pod druga. */
const signs = (list) => canvasTexture(256, 128 * list.length, (g, w) => list.forEach(({ text: words, back, ink }, i) => { const h = 128; g.setTransform(1, 0, 0, 1, 0, i * h); g.fillStyle = back; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14); text(g, words, w / 2, h / 2, 104, ink); }), { written: true });

const front = { front: true };
export function createNightArena({ hill, anchors, ground, masts, assets, look }) {
  const object = new THREE.Group(), jobs = [], on = (x, z) => ground.groundHeight(hill, x, z);
  const site = siteOf(hill), paint = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide }), masts, { ...front, torn: true });
  const wood = lit(scanned(assets, 'deski', 2, jobs, { color: 0xb8a48e, bare: true }), masts, front), concrete = lit(scanned(assets, 'beton', 3, jobs, { color: 0xa8a6a2 }), masts, front), tin = lit(scanned(assets, 'blacha', 2.4, jobs, { color: 0x343a40, metalness: 0.4, roughness: 0.5 }), masts);

  // --- bandy ---
  const sheet = site.raw ? drift() : print(hill.name.toUpperCase(), site.boards), board = lit(new THREE.MeshStandardMaterial({ map: sheet, roughness: 0.55, side: THREE.DoubleSide }), masts, { ...front, torn: true }), net = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, color: site.net ?? '#1b2026', alphaMap: canvasTexture(64, 64, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#ccc'; g.lineWidth = 2.5; for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.NoColorSpace }) });
  net.onBeforeCompile = (g) => { g.uniforms.uFront = FRONT; g.uniforms.uBreach = BREACH; g.vertexShader = g.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;'); g.fragmentShader = g.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt; uniform vec4 uFront;\n${GONE}`).replace('#include <color_fragment>', `#include <color_fragment>\nif (${inFront('vAt')} || gone(vAt)) discard;`); };
  const k = { concrete: batch(), wood: batch(), paint: batch(STEEL), ice: null, window: batch(null, true), napisy: [] }, poles = k.paint, boards = [], nets = [];
  const long = (m, by) => { const { uv } = m.geometry.attributes; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) / by); return m; };
  // na skoczni ze sniegu zamiast band ciagna sie waly odgarniete ratrakiem: z tej samej wysokosci, ale szerokie i nierowne
  if (site.raw) for (const s of [-1, 1]) {
    const rows = [[], [], []], lump = (x, k) => 0.14 * Math.sin(x * 0.31 + s + k) + 0.09 * Math.sin(x * 0.83 + 2 * s) + 0.05 * Math.sin(x * 2.1 + k);
    for (let x = 0; x <= hill.endX; x += 1.5) { const z = s * (ground.slopeHalfWidth(hill, x) + 0.02), y = hill.surface(x), up = y + HEIGHT + lump(x, 0), over = z + s * (0.9 + lump(x, 1)), out = z + s * (2.9 + 2 * lump(x, 2)); rows[0].push([x, y - 0.12, z, up, z + s * 0.12]); rows[1].push([x, up, z + s * 0.12, up + 0.1, over]); rows[2].push([x, up + 0.1, over, on(x, out) - 0.15, out]); }
    for (const r of rows) boards.push(long(band(r, board, s > 0), 4));
    if (s < 0) { // za skoczkiem z kamery bocznej: pionowa sciana sniegu, ktora zostala po wyrownaniu zeskoku
      const cut = [], roof = [], from = hill.xAt(hill.K * 0.5), to = hill.flatX + 30, wall = lit(new THREE.MeshStandardMaterial({ map: slab(), roughness: 0.8, side: THREE.DoubleSide }), masts);
      for (let x = from; x <= to; x += 1.5) { const p = Math.sin(Math.PI * Math.min(1, (x - from) / (to - from))) ** 0.5, z = -ground.slopeHalfWidth(hill, x) - 2.6 + 0.35 * lump(x, 3), foot = on(x, z) - 0.4, high = Math.max(foot + 0.3, hill.surface(x) + p * (4.6 + 3 * lump(x * 0.3, 5) + 1.5 * lump(x, 6))); cut.push([x, foot, z, high, z - 0.5]); roof.push([x, high, z - 0.5, on(x, z - 15) - 0.3, z - 15]); }
      boards.push(long(band(cut, wall, false), 18), long(band(roof, board, false), 4));
    }
  } else for (const s of [-1, 1]) {
    const inner = [], outer = [], cap = [], mesh = [], up = (x) => hill.surface(x) + HEIGHT;
    for (let x = 2.5; x <= hill.endX; x += 1.5) {
      const z = s * (ground.slopeHalfWidth(hill, x) + 0.02), y = hill.surface(x), out = z + s * 0.09;
      inner.push([x, y - 0.12, z, up(x), z]); outer.push([x, Math.min(y, on(x, out)) - 0.3, out, up(x), out]); cap.push([x, up(x) + 0.03, z - s * 0.03, up(x) + 0.03, out + s * 0.03]);
      if (x > hill.n * 0.5 && x < hill.flatX + 30) mesh.push([x, up(x), out, up(x) + 1.5, out + s * 0.1]);
    }
    for (const [rows, flip] of [[inner, s > 0], [outer, s < 0]]) { const m = band(rows, board, flip), uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / PRINT, 1 - BOARD + uv.getY(i) * BOARD); boards.push(m); }
    poles.ink('#eef2f6').put(band(cap, paint)).ink(STEEL);
    const fence = band(mesh, net), uv = fence.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.2, uv.getY(i) * 3.3); nets.push(fence);
    for (let x = 4; x <= hill.endX; x += 4.5) { const z = s * (ground.slopeHalfWidth(hill, x) + 0.17), y = on(x, z), tall = x > hill.n * 0.5 && x < hill.flatX + 30; poles.tube([x, y - 0.3, z], [x, up(x) + (tall ? 1.55 : 0.02), z], 0.03, 6); if (!tall) continue; poles.tube([x, y, z + s * 1.1], [x, up(x) + 0.4, z], 0.022, 5); }
  }

  // sciana trybun od strony wybiegu: material z nadrukiem, z przodu 6 cm przed blacha
  for (const st of anchors.stands) {
    const s = Math.sign(st.z), wide = st.length + 1.2, tall = STAND.base + 0.9, m = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), board), uv = m.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * wide) / PRINT, 0.004 + uv.getY(i) * (1 - BOARD - 0.008));
    m.position.set(st.x, st.y + tall / 2, st.z + s * 0.32); if (s > 0) m.rotation.y = Math.PI; m.updateMatrix(); boards.push(m);
  }
  const ruin = createRuin({ hill, ground, masts, print: sheet, high: HEIGHT, long: PRINT, share: BOARD });
  object.add(fuse(boards), ruin.object); if (nets.length) object.add(fuse(nets));

  // --- tablice odleglosci ---
  const plates = [];
  const plate = (text, back, ink, x, w) => plates.push({ text, back, ink, x, w });
  // kazda tablica ma dwie strony, zeby z tylu napis nie byl lustrzany
  const hang = ({ x, w }, k, list) => [-1, 1].flatMap((s) => [0, 1].map((back) => {
    const z = s * (ground.slopeHalfWidth(hill, x) + 0.45), y = hill.surface(x) + HEIGHT + 0.25 + w / 4, o = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), face), uv = o.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (list.length - 1 - k + uv.getY(i)) / list.length);
    o.rotation.y = (s < 0 ? -0.6 : -2.54) + back * Math.PI; o.position.set(x + Math.sin(o.rotation.y) * 0.012, y, z + Math.cos(o.rotation.y) * 0.012);
    if (!back) poles.tube([x + 0.04, on(x, z), z], [x + 0.04, y + w / 4, z], 0.03, 6);
    return o;
  }));
  { const by = metreStep(hill), [from, to] = metreSpan(hill), big = signScale(hill), near = 3 * big; // przy kazdym rzedzie jodelek stoi jego liczba
    for (let d = from; d <= to; d += by) if (Math.abs(d - hill.K) > near && Math.abs(d - hill.HS) > near) plate(String(d), '#e9ecee', '#14304c', hill.xAt(d), 1.15 * big);
    plate('K', '#12408c', '#f4f4f2', hill.xAt(hill.K), 1.7 * big); plate('HS', '#a3231b', '#f4f4f2', hill.xAt(hill.HS), 1.7 * big); }
  const face = lit(new THREE.MeshStandardMaterial({ map: signs(plates), roughness: 0.6 }), masts, { ...front, torn: true });
  object.add(fuse(plates.flatMap(hang)));

  // --- wieza sedziowska i trybuny ---
  const clad = batch();
  { const { x, y, z } = anchors.judges; JUDGES[site.judges]({ ...k, ice: k.concrete }, { x, y, z, wall: on(x, z - 4) }); }
  poles.ink(STEEL);
  for (const st of anchors.stands) { const s = Math.sign(st.z), { rows } = st, deep = rows * STAND.depth, tall = rows * STAND.rise;
    for (let r = 0; r < rows; r++) k.wood.box([st.length + 1, 0.12, STAND.depth], st.x, st.y + STAND.base - 0.06 + r * STAND.rise, st.z + s * (1 + r * STAND.depth));
    clad.box([st.length + 1.2, STAND.base + 0.9, 0.12], st.x, st.y + (STAND.base + 0.9) / 2, st.z + s * 0.4).box([st.length + 1.2, tall + 2.2, 0.14], st.x, st.y + (tall + 2.2) / 2, st.z + s * (1.4 + deep));
    for (const e of [-1, 1]) for (let r = 0; r < rows; r += 1) clad.box([0.12, STAND.base + r * STAND.rise, STAND.depth], st.x + e * (st.length / 2 + 0.6), st.y + (STAND.base + r * STAND.rise) / 2, st.z + s * (1 + r * STAND.depth));
    // schody: polstopnie z betonu i porecz posrodku
    for (let d = 0; d < st.length; d += STAND.aisle) {
      const x = st.x - st.length / 2 + d, at = (r) => [st.y + STAND.base + r * STAND.rise, st.z + s * (1 + r * STAND.depth)];
      for (let r = 0; r < rows; r++) { const [y, z] = at(r); k.concrete.box([STAND.gap, 0.05, STAND.depth], x, y + 0.02, z); if (r < rows - 1) k.concrete.box([STAND.gap, STAND.rise / 2, STAND.depth * 0.45], x, y + STAND.rise / 4, z + s * STAND.depth * 0.27); }
      for (let r = 1; r < rows; r += 3) { const [y, z] = at(r); poles.tube([x, y, z], [x, y + 0.95, z], 0.025, 4); }
      { const [y, z] = at(1), [Y, Z] = at(rows - 1); poles.tube([x, y + 0.95, z], [x, Y + 0.95, Z], 0.025, 4); }
    }
    // dach na slupach z tylu, wysuniety nad widownie
    if (site.cover && s < 0) {
      const top = st.y + STAND.base + tall + 3.4, back = st.z + s * (deep + 1.2), pitch = 0.09;
      for (let d = 0; d <= st.length; d += st.length / Math.round(st.length / 11)) { const x = st.x - st.length / 2 + d; poles.ink('#c4cbd1').tube([x, st.y, back], [x, top + 1.4, back], 0.17, 8).tube([x, top + 1.4, back], [x, top + 0.2, back + deep * 0.95], 0.11, 6).tube([x, top - 2.4, back], [x, top + 0.8, back + deep * 0.5], 0.08, 6); }
      poles.ink('#2b3138').box([st.length + 2, 0.12, deep + 1.4], st.x, top + 1, back + deep * 0.5, 0, 0, pitch).ink('#eef2f6').box([st.length + 1.8, 0.28, deep + 1.2], st.x, top + 1.22, back + deep * 0.5, 0, 0, pitch).ink(STEEL);
    }
  }
  // stelaz telebimu
  if (!site.raw) { const t = screenAt(hill, ground), c = Math.cos(t.yaw), q = Math.sin(t.yaw), put = (along, back) => [t.x + along * c + back * q, t.z - along * q + back * c], top = t.y + t.up + t.high;
    { const [x, z] = put(0, 0); clad.box([t.wide + 0.5, t.high + 0.5, 0.28], x, top - t.high / 2, z, 0, t.yaw); }
    for (const e of [-0.42, 0.42]) { const [x, z] = put(e * t.wide, -0.45), [X, Z] = put(e * t.wide, -3.2); poles.tube([x, t.y - 0.6, z], [x, top, z], 0.12, 8).tube([X, t.y - 0.6, Z], [x, top - 0.8, z], 0.08, 8).tube([X, t.y + 0.2, Z], [x, t.y + 2.4, z], 0.05, 6); } }
  // podest trenerow przy progu
  if (!site.raw) { const { x, y, z } = anchors.coach; k.wood.box([5, 0.14, 3], x, y + 3.2, z); for (const e of [-2.3, 2.3]) for (const o of [-1.3, 1.3]) poles.tube([x + e, y - 0.5, z + o], [x + e, y + 4.3, z + o], 0.05, 6); poles.tube([x - 2.4, y + 4.25, z - 1.4], [x + 2.4, y + 4.25, z - 1.4], 0.035, 6); }
  for (const [set, material] of [[k.wood, wood], [k.window, () => createGlass(look, 1.1)], [clad, tin]]) if (!set.empty) object.add(set.mesh(material.call ? material() : material)); if (!k.concrete.empty) object.add(k.concrete.mesh(concrete));

  // --- wielkie litery sponsora na stoku i na dachach ---
  const around = okolicaOf(hill); for (const b of around.banners) baner(k, { ...b, on }); if (around.cones.length) pacholki(k, around.cones.map(([x, z]) => [x, on(x, z), z]));
  for (const s of around.signs) { const y = on(s.x, s.z), turn = s.slope ? Math.atan2(on(s.x + 6, s.z) - on(s.x - 6, s.z), 12) : 0; litery(k, site.boards.title, { ...s, y: y + s.up, turn }); }
  if (k.napisy.length) object.add(napisy(k.napisy, site.boards.title, (params) => lit(new THREE.MeshStandardMaterial(params), masts, front)));

  const lampy = site.lampy ? createLampy({ hill, ground, masts, poles, up: HEIGHT }) : null; if (lampy) object.add(lampy.object);

  // --- rekawy wiatrowe: kazdy z czterech czlonow, wiec przy slabym wietrze zwisa, a przy mocnym sztywnieje ---
  const socks = [], sock = new THREE.Object3D(), cloth = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, vertexColors: true }), cones = [];
  for (let i = 0; i < SOCK.parts; i++) { const g = new THREE.CylinderGeometry(SOCK.wide(i), SOCK.wide(i + 1), SOCK.long, 12, 1, true).rotateZ(Math.PI / 2).translate(SOCK.long / 2, 0, 0), c = new THREE.Color(i % 2 ? '#f0f2f4' : '#d8431c'); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => c.toArray()).flat(), 3)); cones.push(g); }
  for (const d of [8, hill.K * 0.45, hill.K * 0.9]) for (const s of [-1, 1]) {
    const x = hill.xAt(d), z = s * (ground.slopeHalfWidth(hill, x) + 1.4), y = on(x, z);
    poles.tube([x, y - 0.4, z], [x, y + 4.3, z], 0.045, 6).ink('#23272c').tube([x, y + 4.02, z], [x, y + 4.12, z], 0.09, 8).ink(STEEL);
    socks.push([x, y + 4.05, z]);
  }
  // czlony siedza w jednej siatce: part mowi, ktory to, a bend (osobny dla kazdego rekawa) niesie ich cztery katy
  const cone = mergeGeometries(cones), each = cones[0].attributes.position.count, bend = new THREE.InstancedBufferAttribute(new Float32Array(socks.length * 4), 4);
  cone.setAttribute('part', new THREE.Float32BufferAttribute(Array.from({ length: each * SOCK.parts }, (_, i) => Math.floor(i / each)), 1)); cone.setAttribute('bend', bend);
  const flags = new THREE.InstancedMesh(cone, lit(cloth, masts, { attrs: 'attribute float part; attribute vec4 bend;\n', shape: SOCK_SHAPE, ...front }), socks.length); flags.frustumCulled = false;
  object.add(poles.mesh(paint), flags);
  const flow = socks.map(() => ({ a: 0, b: 0 }));
  return {
    object, ready: Promise.all(jobs),
    update(dt, { time, frame, windAt }) {
      ruin.update(dt, { frame }); lampy?.update(time, frame);
      socks.forEach(([x, y, z], i) => {
        // wiatr w tym miejscu, nie u skoczka; material dogania go z opoznieniem
        const [along, up] = windAt ? windAt(x, 4) : [frame.wind, frame.windUp ?? 0], f = flow[i], k = 1 - Math.exp(-dt * 2.2); f.a += (along - f.a) * k; f.b += (up - f.b) * k;
        const { turn, angles } = sockPose(f.a, f.b, hill.floorSlope(x), time, i);
        sock.position.set(x, y, z); sock.rotation.set(0, turn, 0); sock.updateMatrix(); flags.setMatrixAt(i, sock.matrix); bend.setXYZW(i, ...angles);
      });
      flags.instanceMatrix.needsUpdate = true; bend.needsUpdate = true;
    },
    dispose() { ruin.dispose(); disposeTree(object); },
  };
}
