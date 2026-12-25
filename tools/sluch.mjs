// Dzwiek calego skoku do pliku i wykres glosnosci. node tools/sluch.mjs --hill krucza-gran [--camera side] [--bot '{"early":0.6}'] [--save zapis.json] [--out out/sluch] [--tag a]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { args, openGame } from './page.mjs';

const o = args(), dir = o.out ?? 'out/sluch', tag = o.tag ?? 'skok';
const game = await openGame({ save: { hill: o.hill ?? 'krucza-gran', camera: o.camera ?? 'side', ...(o.save ? JSON.parse(readFileSync(o.save)) : {}) }, width: 160, height: 90 });
await game.click('[data-do=train]'); await game.tick(40);
// tasma: wszystko, co gra powiedziala modulowi dzwieku, klatka po klatce
await game.page.evaluate(() => {
  const { audio } = __halny, tape = window.__tape = []; const { update, event } = audio;
  audio.update = (dt, f, s) => { tape.push({ dt, f: structuredClone(f), s: { ...s, hill: null }, ev: tape.next ?? [] }); tape.next = []; update(dt, f, s); };
  audio.event = (e) => { (tape.next ??= []).push(structuredClone(e)); event(e); };
});
await game.bot(o.bot ? JSON.parse(o.bot) : {}); await game.tick(9000, "j.phase==='outrun'||j.phase==='crash'"); await game.tick(420);
const { wav, rows, peak } = await game.page.evaluate(async () => {
  const { createAudio } = await import('/src/game/audio/index.js'), tape = window.__tape, rate = 44100, STEP = 1 / 60, off = new OfflineAudioContext(2, Math.ceil(tape.length * STEP * rate), rate), hill = __halny.jump.hill;
  const audio = createAudio({ open: () => off }); audio.unlock(); await audio.ready;
  tape.forEach((t, i) => { const go = () => { for (const e of t.ev) audio.event(e); audio.update(t.dt, t.f, { ...t.s, hill }); }; if (!i) go(); else off.suspend(i * STEP).then(() => { go(); off.resume(); }); });
  const out = await off.startRendering(), l = out.getChannelData(0), r = out.getChannelData(1), rows = []; let peak = 0;
  for (let i = 0; i < l.length; i++) peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
  for (let a = 0; a + rate / 5 <= l.length; a += rate / 5) { let s = 0, top = 0; for (let i = a; i < a + rate / 5; i++) { s += l[i] ** 2 + r[i] ** 2; top = Math.max(top, Math.abs(l[i]), Math.abs(r[i])); } const f = tape[Math.min(tape.length - 1, Math.round(a / rate / STEP))].f; rows.push([a / rate, 10 * Math.log10(s / (rate / 5) / 2 + 1e-9), f.phase, Math.round(f.x), f.speed, 20 * Math.log10(top + 1e-6)]); }
  const pcm = new Int16Array(l.length * 2); for (let i = 0; i < l.length; i++) { pcm[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767; pcm[i * 2 + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; }
  let text = ''; const bytes = new Uint8Array(pcm.buffer); for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768)); return { wav: btoa(text), rows, peak };
});
mkdirSync(dir, { recursive: true }); const pcm = Buffer.from(wav, 'base64'), h = Buffer.alloc(44);
h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
writeFileSync(`${dir}/${tag}.wav`, Buffer.concat([h, pcm]));
for (const [t, db, phase, x, v, top] of rows) console.log(`${t.toFixed(1).padStart(5)} s ${phase.padEnd(7)} ${String(x).padStart(5)} m ${v.toFixed(0).padStart(3)} m/s ${db.toFixed(1).padStart(6)} dB, szczyt ${top.toFixed(1).padStart(5)} ${'#'.repeat(Math.max(0, Math.round((db + 60) / 1.2)))}`);
console.log(`${dir}/${tag}.wav, szczyt ${(20 * Math.log10(peak)).toFixed(1)} dBFS, bledy: ${JSON.stringify(game.errors.slice(0, 3))}`); await game.close();
