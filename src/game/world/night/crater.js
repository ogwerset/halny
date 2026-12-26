// Slady upadku w sniegu: kazda czesc ciala i narta odciska swoj ksztalt (field.js), po uderzeniu z duzej wysokosci zostaje lej (core/wreck.js), a z niego wylatuja bryly.
// Siatka zeskoku zostaje cala. Otwor robi niewidoczna tarcza: zapisuje glebokosc rowno z powierzchnia po narysowaniu dolkow, a przed sniegiem, wiec snieg ich nie przykrywa.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { G } from '../../../core/tuning.js';
import { INDEX } from '../../../core/ragdoll.js';
import { bowl } from '../../../core/wreck.js';
import { disposeTree } from '../kit.js';
import { later } from './build.js';
import { createField } from './field.js';
import { lit, UNDER, UNDER_HEAD, UNDER_TURN } from './lit.js';
import { OPEN } from './snow.js';

const LUMPS = 260;
const EDGE = 5; // ile m w dol na metr w bok schodzi sciana tuz pod brzegiem leja
const GRID = { low: [0.17, 26], medium: [0.11, 48], high: [0.08, 72], ultra: [0.065, 100] }; // bok oczka (m) i ile najwyzej kafelkow po 32 oczka
// czym cialo dotyka sniegu: [od, do, promien w m, plaski spod]
const LIMBS = [['pelvis', 'neck', 0.155], ['neck', 'head', 0.125], ...['L', 'R'].flatMap((s) => [[`hip${s}`, `knee${s}`, 0.085], [`knee${s}`, `ankle${s}`, 0.066], [`ankle${s}`, `ankle${s}`, 0.085], [`shoulder${s}`, `elbow${s}`, 0.062], [`elbow${s}`, `hand${s}`, 0.052], [`tail${s}`, `tip${s}`, 0.055, true]])].map(([a, b, r, flat]) => [INDEX[a] * 3, INDEX[b] * 3, r, !!flat]);
const hash = (n) => { const x = Math.sin(n * 91.7 + 4.3) * 43758.5453; return x - Math.floor(x); };
// faktura z trzech stron: na stromej scianie rzut z gory rozciagal ja w smugi
const HEAD = `${OPEN.head}${UNDER_HEAD}uniform sampler2D tGrain, tLump; vec2 gDent;
vec2 dent(sampler2D t, vec3 p, vec3 w){ return (texture2D(t, p.xz).xy * w.y + texture2D(t, p.xy).xy * w.z + texture2D(t, p.zy).xy * w.x) * 2. - 1.; }\n`;
const COLOR = /* glsl */`
  { vec3 w = pow(abs(normalize(vWorldN)), vec3(3.)); w /= w.x + w.y + w.z; vec2 a = dent(tLump, vWorld / 1.7, w), b = dent(tLump, vWorld.zxy / .52, w.zxy), c = dent(tGrain, vWorld / .31, w);
    gDent = a * .75 + b * .5 + c * .22;
    BRIM
    float steep_ = dot(normalize(vWorldN), normalize(vec3(vSnow.z, 1., 0.))), walls = smoothstep(.98, .45, steep_) * smoothstep(0., .03, vSnow.x); // scianka widzi mniej nieba niz dno
    float open_ = exp(-vSnow.x * 1.15) * (1. - .34 * walls) * (1. - .1 * smoothstep(0., .07, vSnow.x)); vec3 snow = mix(vec3(.57, .68, .85), vec3(.95, .97, .985), open_) * (.93 + .1 * a.x + .07 * b.y); // w glebi swiatlo przechodzi przez snieg i zostaje z niego sam blekit
    gHalf = halfAt(vWorld.x); gShade = treeShade(vWorld.xz);
    diffuseColor.rgb *= snow * mix(.5, 1., open_) * VEIL * (1. - gShade * mix(.42, .22, step(.5, uOpen))) * UNDER_IT; }
`;
// brzeg konczy sie tam, gdzie kruszy sie snieg, a nie rowno z oczkiem siatki. Pod wykopanym dolem zwyklego sniegu nie widac, wiec tam nie wolno nic wycinac
const BRIM = 'if (vSnow.x < 1e-5 && vSnow.y < .0035 + .011 * clamp(.5 + .55 * b.x + .5 * c.y, 0., 1.)) discard;';
const VEIL = 'veilAt(vWorld.xz, abs(vWorld.z) - gHalf)'; // bryly leca nad banda, wiec lamp nie odcina im wszystkiego
const PASS = 'varying vec3 vSnow;\n', shadeOf = OPEN.shade('vSnow.z', 'vSnow.x - vSnow.y');
const NORMAL = `{ vec3 N = normalize(vWorldN), T = normalize(vec3(N.y, -N.x, 0.) + vec3(1e-4)), B = cross(T, N); normal = normalize((viewMatrix * vec4(normalize(N - T * gDent.x - B * gDent.y), 0.)).xyz); }`;

export function createNightCrater(ctx) {
  const { hill, ground, masts, assets, quality } = ctx;
  const object = new THREE.Group(), jobs = [];
  const grain = { tGrain: later(assets.loadTexture('snieg/gladki-normal.webp', { srgb: false, repeat: 1 }), [128, 128, 255], jobs), tLump: later(assets.loadTexture('snieg/udeptany-normal.webp', { srgb: false, repeat: 1 }), [128, 128, 255], jobs) };
  const uniforms = { ...grain, ...OPEN.uniforms(ctx), uUnder: UNDER, uUnderTurn: UNDER_TURN };
  const snow = lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, envMapIntensity: 0.55 }), masts, { uniforms, attrs: 'attribute vec3 deep;\n', pass: PASS, vertex: 'vSnow = deep;\n', head: HEAD, color: COLOR.replace('BRIM', BRIM).replace('UNDER_IT', 'under(vWorld)').replace('VEIL', VEIL), normal: NORMAL, shade: shadeOf, soft: true, matte: true });
  const crumb = lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, envMapIntensity: 0.9 }), masts, { uniforms, pass: PASS, vertex: 'vSnow = vec3(0.);\n', head: HEAD, color: COLOR.replace('BRIM', '').replace('UNDER_IT', '1.').replace('VEIL', `mix(1., ${VEIL}, .4)`), normal: NORMAL.replace('normalize(vWorldN)', 'normalize(normalize(vWorldN) + vec3(0., .95, 0.))'), shade: 'shadeL *= 1. - .93 * gShade * step(.5, uOpen);', matte: true }); // snieg ze wszystkich stron oswietla bryle od spodu, bez tego wygladala jak kamien
  const pit = new THREE.Mesh(new THREE.BufferGeometry(), snow); pit.receiveShadow = true; pit.frustumCulled = false; pit.visible = false;
  const lid = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); lid.frustumCulled = false; lid.visible = false; lid.userData.place = -3; // tylko glebokosc
  // bryly ubitego sniegu: od okruchow po kawalki wielkosci glowy, obtluczone, bez ostrych scian
  const chunk = (detail) => { const ball = new THREE.IcosahedronGeometry(1, detail); ball.deleteAttribute('uv'); ball.deleteAttribute('normal'); const rock = mergeVertices(ball), rp = rock.attributes.position; ball.dispose(); for (let i = 0; i < rp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(rp, i), k = 0.8 + 0.16 * Math.sin(v.x * 3.1 + 1) * Math.sin(v.y * 2.7 + v.z * 2) + 0.1 * Math.sin(v.x * 7 + v.z * 5) * Math.sin(v.y * 8) + 0.14 * hash(i); rp.setXYZ(i, v.x * k, v.y * k, v.z * k); } rock.computeVertexNormals(); return rock; };
  const fine = chunk(3), coarse = chunk(1); // na niskiej jakosci 80 trojkatow na bryle zamiast 320 i bez cienia
  const lumps = new THREE.InstancedMesh(fine, crumb, LUMPS); lumps.castShadow = lumps.receiveShadow = true; lumps.frustumCulled = false; lumps.count = 0; lumps.visible = false;
  object.add(pit, lid, lumps);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), axis = new THREE.Vector3(), size = new THREE.Vector3(), at = new THREE.Vector3(), lean = (x) => Math.cos(hill.floorSlope(x));
  let field = null, marks = null, share = 1, level = '', shown = '', flights = [], rest = 0, last = null, tape = [], carved = 0;
  /** Bufory karty powstaja razem ze scena, wiec pierwszy upadek niczego nie buduje. */
  function lay(q) {
    const [cell, most] = GRID[q] ?? GRID.high; pit.geometry.dispose(); lid.geometry.dispose(); field = createField({ height: (x, z) => ground.groundHeight(hill, x, z), cell, most }); const live = (array, size) => new THREE.BufferAttribute(array, size).setUsage(THREE.DynamicDrawUsage);
    marks = { position: live(field.position, 3), normal: live(field.normal, 3), deep: live(field.deep, 3), lid: live(field.lid, 3), pits: live(field.pitIndex, 1), lids: live(field.lidIndex, 1), sent: [0, 0] };
    const g = pit.geometry = new THREE.BufferGeometry(), l = lid.geometry = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'deep']) g.setAttribute(n, marks[n]); g.setIndex(marks.pits); g.setDrawRange(0, 0); l.setAttribute('position', marks.lid); l.setIndex(marks.lids); l.setDrawRange(0, 0);
  }
  const setQuality = (q) => { lumps.geometry = q === 'low' ? coarse : fine; lumps.castShadow = q !== 'low'; share = q === 'low' ? 0.45 : 1; if (q !== level) { level = q; lay(q); again(last); } };
  /** Zmienione kafelki i konce list ida na karte. */
  function send() {
    if (field.dirty.size) { const n = field.NODES; field.flush((slot) => { for (const [k, size] of [['position', 3], ['normal', 3], ['deep', 3], ['lid', 3]]) { marks[k].addUpdateRange(slot * n * size, n * size); marks[k].needsUpdate = true; } }); }
    [[marks.pits, field.pits, pit], [marks.lids, field.lids, lid]].forEach(([a, now, mesh], i) => { const was = marks.sent[i]; if (now !== was) { if (now > was) a.addUpdateRange(was, now - was); a.needsUpdate = true; marks.sent[i] = now; mesh.geometry.setDrawRange(0, now); } mesh.visible = now > 0; });
  }
  /** Wal wokol leja: snieg wypchniety na boki i przed cialo, nierowny. */
  const bank = (h, r, turn, rough) => { const n = 0.5 + 0.55 * Math.sin(turn * 3 + h.x) * Math.sin(turn * 7 + 1.3 * h.x) + 0.9 * rough; return Math.max(0.1, n) * (0.2 + 0.12 * Math.cos(turn)) * h.deep ** 0.7 * Math.exp(-(((r - 1.1) / (r < 1.1 ? 0.1 : 0.21)) ** 2)); };
  function dig(h) {
    const now = 1 - (1 - Math.min(1, h.age / h.time)) ** 2, out = 1.75;
    field.carve(h.x - h.back * out, h.x + h.ahead * out, h.z - h.across * out, h.z + h.across * out, (x, z, rough) => {
      // brzeg schodzi najwyzej EDGE m na metr: gdy wal i dno dzielilo jedno oczko siatki, krawedz szla po niej schodkami
      const u = (x - h.x) / (x < h.x ? h.back : h.ahead), w = (z - h.z) / h.across, r = Math.hypot(u, w), low = Math.min(bowl(h, x, z), Math.max(0, 1 - r) * h.across * EDGE);
      if (low > 0.004) return -(low + 0.16 * h.deep * now * Math.min(1, (low / h.deep) * 3) * (rough - 0.4)) / lean(x);
      const up = bank(h, r, Math.atan2(w, u), rough) * now * Math.min(1, 0.06 + Math.max(0, r - 1) * 9); return r < 1.02 ? Math.max(0.02, up) : up < 0.008 ? 0 : up;
    });
  }
  /** Odcisk ciala miedzy dwiema klatkami: tak gestymi krokami, zeby bruzda byla ciagla. */
  function stamp(a, b) {
    const p = a.fall.points, q = b.fall.points, dt = Math.max(1e-3, b.t - a.t), far = Math.hypot(b.x - a.x, b.y - a.y); if (far > 6) return; const n = Math.max(1, Math.min(9, Math.ceil(far / (field.cell * 1.7))));
    for (const [i, j, r, flat] of LIMBS) {
      const low = Math.min(b.y + q[i + 1], b.y + q[j + 1]) - r, x = b.x + q[i]; if (x < 1 || low > hill.floor(x) + 0.45) continue;
      const mx = (b.x + q[i] - a.x - p[i]) / dt, mz = (q[i + 2] - p[i + 2]) / dt;
      for (let s = 1; s <= n; s++) { const k = s / n, e = (c) => (a.x + p[c]) * (1 - k) + (b.x + q[c]) * k, y = (c) => (a.y + p[c + 1]) * (1 - k) + (b.y + q[c + 1]) * k, z = (c) => p[c + 2] * (1 - k) + q[c + 2] * k; field.press(e(i), y(i), z(i), e(j), y(j), z(j), r, mx, mz, flat); }
    }
  }
  /** Jedna klatka: lej, dopoki rosnie, potem odciski i osypywanie. */
  function add(a, b) {
    const h = b.hole; if (h && carved < 1) { dig(h); carved = h.age >= h.time ? 1 : 0; }
    if (a.fall && b.fall) { stamp(a, b); field.settle(Math.min(0.05, b.t - a.t)); }
  }
  /** Po skoku w inne miejsce powtorki slady powstaja od nowa z tego samego nagrania. */
  function again(f) { if (!field) return; field.clear(); marks.sent = [0, 0]; carved = 0; let a = null; if (f) for (const b of tape) { if (b.t > f.t) break; if (a) add(a, b); a = b; } send(); }
  /** Tor kazdej bryly liczy sie raz: skad, dokad i jak dlugo leci. */
  function launch(h) {
    const many = Math.round(LUMPS * share * Math.min(1, 0.2 + h.deep * 0.8)), full = { ...h, age: 9 }; flights = [];
    for (let i = 0; i < many; i++) {
      const [a, b, c, d, e, f] = [1, 2, 3, 4, 5, 6].map((k) => hash(i * 7.13 + k * 1.7 + (h.x % 17))), turn = a * Math.PI * 2, cos = Math.cos(turn), sin = Math.sin(turn), big = 0.012 + 0.032 * b * b + 0.1 * b ** 14 * Math.min(1.4, h.deep + 0.4), r = 0.55 + 0.5 * c, x = h.x + r * cos * (cos > 0 ? h.ahead : h.back), z = h.z + r * sin * h.across;
      const out = h.vn * (0.05 + 0.3 * d ** 2), s = hill.floorSlope(x), v = [Math.cos(s) * h.vt * (0.04 + 0.22 * e) + cos * out * 0.7, h.vn * (0.08 + 0.42 * f * f) - Math.sin(s) * h.vt * 0.1, sin * out], y = hill.floor(x) - 0.4 * bowl(full, x, z);
      let t = 0; const dt = 0.03; while (t < 4) { t += dt; const px = x + v[0] * t; if (y + v[1] * t - (G * t * t) / 2 < hill.floor(px) - bowl(full, px, z + v[2] * t) + big * 0.3) break; }
      const slab = i % 5 === 0; flights.push({ x, y, z, v, t, big: slab ? big * 1.35 : big, axis: [d - 0.5, e - 0.5, f - 0.5], spin: 4 + 14 * e, wide: slab ? [1.1 + 0.6 * d, 0.3 + 0.14 * e, 1 + 0.5 * f] : [0.8 + 0.6 * d, 0.6 + 0.3 * e, 0.8 + 0.5 * f] }); // co piata to plyta zbitej skorupy
    }
    rest = Math.max(0, ...flights.map((o) => o.t)); lumps.count = many;
  }
  function fly(age) {
    flights.forEach((o, i) => {
      const t = Math.min(age, o.t); at.set(o.x + o.v[0] * t, o.y + o.v[1] * t - (G * t * t) / 2, o.z + o.v[2] * t); q.setFromAxisAngle(axis.set(...o.axis).normalize(), o.spin * t);
      lumps.setMatrixAt(i, m.compose(at, q, size.set(...o.wide).multiplyScalar(o.big * Math.min(1, 0.3 + age * 12))));
    }); lumps.instanceMatrix.needsUpdate = true;
  }
  setQuality(quality); let settled = -1, extra = 0;
  return {
    object, setQuality, ready: Promise.all(jobs),
    update(dt, { frame: f, rate = 1 }) {
      extra = last && f.t === last.t ? extra + dt * rate : 0; // skok sie rozstrzygnal i migawka stoi, a bryly maja doleciec na ziemie
      if (f !== last) {
        if (f.phase === 'gate') tape = []; // nowy skok
        const end = tape.at(-1), far = last ? f.t - last.t : 0; if (f.fall && (!end || f.t > end.t)) tape.push(f);
        if (!f.fall) { if (field.tiles.length) again(null); } else if (last && (far < 0 || far > 0.4)) again(f); else if (last && far > 0) { add(last, f); send(); }
        last = f;
      }
      const h = f.hole; lumps.visible = !!h; if (!h) { shown = ''; return; }
      const key = `${h.x.toFixed(3)}|${h.deep.toFixed(3)}`; if (key !== shown) { shown = key; settled = -1; launch(h); }
      const age = Math.min(h.age + extra, Math.max(h.time, rest)); if (age !== settled) { fly(age); settled = age; }
    },
    /** Dla testow i narzedzi. */
    get field() { return field; },
    dispose() { fine.dispose(); coarse.dispose(); disposeTree(object); },
  };
}
