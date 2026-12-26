// Wszystkie kamery naraz przez jeden skok: arkusze kadrow i licznik tego, co stoi miedzy kamera a skoczkiem.
// node tools/kamery.mjs [--hill krucza-gran,sorholm | wszystkie] [--cam side,chase,...,tape] [--co 0.5] [--od gate|inrun|flight] [--do land|end] [--width 480 --height 270] [--zoom 0.6] [--bot '{"force":-1}'] [--wind '{...}'] [--licz] [--arkusz] [--kolumn 4] [--tag a] [--powtorka: to samo z powtorki, z ujeciami tape]
// Kamera: id[@zoom][:zestaw ujec Rezysera], np. side@0.5 albo director:2. Wiersz arkusza to kamera, kolumna to chwila (co: s gry). licz: % skoczka zaslonietego przez las, % przez reszte sceny i jaka czesc kadru zajmuja drzewa blizsze niz skoczek.
import { openGame, args } from './page.mjs';
import { HILLS } from '../src/core/hills.js';

const o = args(), w = +(o.width ?? 480), h = +(o.height ?? 270), hills = !o.hill ? ['krucza-gran'] : o.hill === 'wszystkie' ? HILLS.map((x) => x.id) : o.hill.split(','), cams = String(o.cam ?? 'side,chase,tower,visor,runout,director').split(','), every = Math.round(+(o.co ?? 0.5) * 60), most = +(o.klatek ?? 40);
const START = { gate: 'true', inrun: "j.phase!=='gate'", prog: "j.phase==='flight'||j.u<18", flight: "j.phase==='flight'", low: "j.phase==='flight'&&j.height<8&&j.x>j.hill.n*.35", land: "j.phase==='outrun'||j.phase==='crash'" }, STOP = { inrun: "j.phase==='flight'", land: "(j.phase==='outrun'||j.phase==='crash')&&j.landedT>1", end: "m==='result'" };

/** W stronie: osobna kamera na kazde ujecie, prowadzona razem z gra. */
async function setup([cams, w, h, zoom, sheet, count]) {
  const { createCameraRig } = await import('/src/game/cameras.js'), THREE = await import('/node_modules/.vite/deps/three.js').catch(() => null), H = window.__halny, v = H.view, rigs = cams.map((id) => { const [label, n] = id.split(':'), [name, z] = label.split('@'), r = createCameraRig(w / h, { [name === 'tape' ? 'director' : name]: +(z ?? zoom ?? 1) }); r.select(name === 'tape' ? 'director' : name); r.label = id; r.tapes = name === 'tape'; r.pick = n === undefined ? null : +n; if (r.pick !== null) r.take = r.pick; return r; });
  const { rig } = H, event = rig.event.bind(rig), follow = v.follow.bind(v); let time = 0;
  rig.event = (ev) => { event(ev); for (const r of rigs) { r.event(ev); if (r.pick !== null) r.take = r.pick; } };
  const world = H.world, turn = world.update.bind(world); let state = null; world.update = (dt, s) => { state = s; turn(dt, s); };
  const head = H.rig.camera.position.clone();
  v.follow = (c, cut) => { follow(c, cut); if (c !== rig.camera || !H.frame || window.__busy) return; time += 1 / 60; H.jumper.head.getWorldPosition(head); for (const r of rigs) r.update(1 / 60, H.frame, H.jump?.hill ?? H.hill, H.world.anchors, head); };
  const cells = [], sheets = document.createElement('canvas');
  const rows = [], g = sheets.getContext('2d');
  window.__kam = {
    rigs, rows, sheets,
    begin(n) { sheets.width = w * n; sheets.height = h * rigs.length; g.fillStyle = '#000'; g.fillRect(0, 0, sheets.width, sheets.height); },
    take(col) {
      const f = H.frame, own = rig.camera; window.__busy = true;
      rigs.forEach((r, row) => {
        const id = r.current.id; H.jumper.setHeadVisible(id !== 'visor');
        turn(0, { ...state, camera: r.camera, streams: false, rate: 0, view: id });
        if (sheet) {
          follow(r.camera, true); follow(r.camera, false); v.__real(H.scene, r.camera, 1 / 60);
          g.drawImage(H.renderer.domElement, col * w, row * h, w, h); g.fillStyle = '#ff0'; g.font = '13px sans-serif'; g.fillText(`${r.label} ${f.phase} x${f.x.toFixed(0)} h${(f.height ?? 0).toFixed(0)} t${f.t.toFixed(1)}`, col * w + 5, row * h + 14);
        }
        if (count) rows.push({ cam: r.label, x: +f.x.toFixed(1), phase: f.phase, ...measure(r.camera, f) });
      });
      H.jumper.setHeadVisible(true); window.__busy = false;
    },
  };
  // --- licznik ---
  const R = H.renderer, tw = 240, th = Math.round((240 * h) / w); let target = null;
  const las = () => H.world.parts.find((p) => p.name === 'las').object;
  function measure(camera, f) {
    const T = H.scene.constructor && window.__THREE_RT; if (!target) target = new T(tw, th);
    const A = new Uint8Array(tw * th * 4), draw = () => { const old = R.getRenderTarget(); R.setRenderTarget(target); R.setClearColor(0xff00ff, 1); R.clear(); R.render(H.scene, camera); const px = new Uint8Array(tw * th * 4); R.readRenderTargetPixels(target, 0, 0, tw, th, px); R.setRenderTarget(old); return px; };
    const keep = R.shadowMap.autoUpdate, bg = H.scene.background; R.shadowMap.autoUpdate = false; H.scene.background = null;
    const all = H.world.parts.map((p) => p.object), vis = (list, on) => { for (const x of list) x.visible = on; }, forest = las(), rest = all.filter((x) => x !== forest);
    // swiatla zostaja, zeby nie skladac programow od nowa
    const meshes = []; for (const x of rest) x.traverse((n) => { if ((n.isMesh || n.isPoints || n.isLine || n.isSprite) && n.visible) meshes.push(n); });
    const full = draw(); vis(meshes, false); const pair = draw(); forest.visible = false; const alone = draw(); forest.visible = true;
    const who = H.jumper.root; who.visible = false; const far = camera.far; camera.far = Math.max(camera.near + 0.1, camera.userData.focus - 1.5); camera.updateProjectionMatrix(); const front = draw(); camera.far = far; camera.updateProjectionMatrix(); who.visible = true;
    vis(meshes, true); R.shadowMap.autoUpdate = keep; H.scene.background = bg;
    let size = 0, wood = 0, other = 0, near = 0; for (let i = 0; i < A.length; i += 4) {
      if (alone[i + 3] === 0) { size++; if (Math.abs(alone[i] - pair[i]) + Math.abs(alone[i + 1] - pair[i + 1]) + Math.abs(alone[i + 2] - pair[i + 2]) > 6) wood++; else if (full[i + 3] !== 0) other++; }
      if (front[i] !== 255 || front[i + 1] !== 0 || front[i + 2] !== 255) near++;
    }
    return { size, wood: Math.round((100 * wood) / Math.max(1, size)), other: Math.round((100 * other) / Math.max(1, size)), near: +((100 * near) / (tw * th)).toFixed(1) };
  }
}

for (const hill of hills) {
  const game = await openGame({ save: { hill, camera: 'side', ...(o.save ? JSON.parse(o.save) : {}), ...(o.wind ? { wind: JSON.parse(o.wind) } : {}) }, width: w, height: h });
  await game.page.evaluate(() => { __halny.setQuality('high'); });
  await game.page.evaluate(() => { const seen = new Set(); const R = __halny.renderer; const set = R.setRenderTarget.bind(R); R.setRenderTarget = (t, ...x) => { if (t && !window.__THREE_RT && t.constructor.name.includes('RenderTarget')) window.__THREE_RT = t.constructor; return set(t, ...x); }; __halny.setQuality('medium'); __halny.setQuality('high'); });
  await game.click('[data-do=train]'); await game.tick(20);
  await game.page.evaluate(setup, [cams, w, h, o.zoom ? +o.zoom : null, !!o.arkusz || !o.licz, !!o.licz]);
  await game.page.evaluate((n) => __kam.begin(n), most);
  await game.tick(40);
  if (o.od && o.od !== 'gate') { await game.bot(o.bot ? JSON.parse(o.bot) : {}); await game.tick(9000, START[o.od] ?? o.od); }
  if (o.powtorka) { await game.bot(o.bot ? JSON.parse(o.bot) : {}); await game.tick(9000, "m==='result'"); await game.click('[data-do=replay]'); await game.tick(2); await game.page.evaluate(() => { const f = __halny.frames, air = f.findIndex((x) => x.phase === 'flight'), d = f.findIndex((x, i) => i > air && x.phase !== 'flight'); for (const r of __kam.rigs) if (r.tapes) r.tape = { land: d < 0 ? null : { x: f[d].x, y: f[d].y, t: f[d].t } }; }); }
  let n = 0; for (; n < most; n++) {
    await game.page.evaluate((c) => { window.__paint(); __kam.take(c); }, n);
    if (!n && !o.powtorka && (!o.od || o.od === 'gate')) await game.bot(o.bot ? JSON.parse(o.bot) : {});
    if (await game.page.evaluate((s) => { const j = __halny.jump, m = __halny.mode; return new Function('j', 'm', 'return ' + s)(j, m); }, STOP[o.do ?? 'end'] ?? o.do)) { n++; break; }
    await game.tick(every);
  }
  if (o.arkusz || !o.licz) {
    const { mkdirSync, writeFileSync } = await import('node:fs'); mkdirSync('out/kamery', { recursive: true });
    const url = await game.page.evaluate(([n, w, h, per]) => { const s = __kam.sheets, rows = s.height / h, tall = Math.ceil(n / per), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.min(n, per) * w; c.height = rows * tall * h; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) g.drawImage(s, i * w, r * h, w, h, (i % per) * w, (r * tall + Math.floor(i / per)) * h, w, h); return c.toDataURL('image/jpeg', 0.86); }, [n, w, h, +(o.kolumn ?? 4)]);
    writeFileSync(`out/kamery/${o.tag ?? 'a'}-${hill}.jpg`, Buffer.from(url.split(',')[1], 'base64')); console.log(`out/kamery/${o.tag ?? 'a'}-${hill}.jpg`, n, 'kolumn');
  }
  if (o.licz) { const rows = await game.page.evaluate(() => __kam.rows); for (const c of cams) { const r = rows.filter((x) => x.cam === c); console.log(hill.padEnd(13), c.padEnd(9), 'las %:', r.map((x) => x.wood).join(' '), '| inne %:', r.map((x) => x.other).join(' '), '| drzewa przed skoczkiem, % kadru:', r.map((x) => Math.round(x.near)).join(' ')); } }
  const bad = game.errors.filter((e) => !e.includes('GL Driver Message')); if (bad.length) console.log(hill, bad.slice(0, 3));
  await game.close();
}
