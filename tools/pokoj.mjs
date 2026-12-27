// Sztuczni gracze w prawdziwym pokoju przez siec: node tools/pokoj.mjs --n 3 --seats 4 --hill zajecza-gorka [--url http://...] [--speed 4] [--kod ABCDE] [--tryb turns]. Bez --url stawia wlasny serwer. Z --kod wchodza do istniejacego pokoju i tylko skacza.
import { args } from './page.mjs';
import { startServer } from './serwer.mjs';
import { roomJump } from './gracze.mjs';
import { PHYSICS, DT } from '../src/core/tuning.js';
import { ranking } from '../src/core/competition.js';

const NAMES = ['Kuba', 'Ola', 'Marek', 'Zuza', 'Bartek', 'Iga', 'Tomek', 'Hania'], LANDS = ['POL', 'NOR', 'SLO', 'AUT', 'JPN', 'GER', 'FIN', 'POL'], SUITS = ['#1f4fa8', '#1c7a45', '#c9401b', '#7a2fa0', '#111827', '#d08b12', '#0f7f86', '#b3123b'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Jeden sztuczny gracz. -> { you, room, jumps, late: opoznienia ruchow u ogladajacego w ms, code, done: Promise } */
export async function player(url, code, i, { speed = 1, asleep = false, nods = 0, set = null, start = 0, log = () => {}, ready = true } = {}) {
  const ws = new WebSocket(`${url.replace('http', 'ws')}/api/pokoj/${code ?? 'nowy'}`), me = { you: null, room: null, jumps: [], heard: 0, why: null }, send = (m) => ws.readyState === 1 && ws.send(JSON.stringify(m)); let end, begun = false, begins = Infinity, called = ''; me.done = new Promise((r) => { end = r; }); me.send = send; me.close = () => ws.close();
  ws.onopen = () => send({ t: 'hello', key: `sztuczny-gracz-${process.pid}-${i}-${Math.random()}`, physics: PHYSICS, all: true, led: true, name: NAMES[i % 8], country: LANDS[i % 8], by: ['key', 'touch', 'mouse'][i % 3], look: { suit: SUITS[i % 8], trim: '#15263d', helmet: SUITS[i % 8], helmetArt: 'fala', goggles: 'zar', skis: 'r1' } });
  ws.onclose = () => end(me); let turn = '';
  ws.onmessage = async ({ data }) => {
    const m = JSON.parse(data); if (m.t === 'you') me.you = m.id; if (m.t === 'no') me.why = m.why; if (m.t === 'jump') me.jumps.push(m); if (m.t === 'mv') { me.heard++; } me.bytes = (me.bytes ?? 0) + data.length;
    if (m.t !== 'room') return; me.room = m.room;
    if (m.room.stage === 'lobby') { if (ready) send({ t: 'ready', hill: m.room.hill }); if (set && !begun) { send({ t: 'set', ...set }); } if (start && !begun && m.room.people.length >= start && (!set || m.room.hill === set.hill)) { begun = true; me.began = Date.now(); send({ t: 'start' }); } else if (set) { begun = begun || false; set = null; } }
    if (m.room.stage === 'race') { const round = `${m.room.source.seed}:${m.room.round}`; if (called !== round) { called = round; begins = Infinity; if (m.room.led && !asleep) setTimeout(() => { if (me.room.host === me.you) send({ t: 'launch' }); }, 1500); } begins = Math.min(begins, Date.now() + m.room.go); }
    if (nods && ['notes', 'half'].includes(m.room.stage) && !m.room.people.find((p) => p.id === me.you)?.ok && !me.nodding) { me.nodding = true; setTimeout(() => { me.nodding = false; send({ t: 'ok' }); }, nods); } // nods: po tylu ms od tabeli daje znac „Gotowe”
    if (m.room.stage === 'done') { me.took ??= Date.now() - me.began; log(`${NAMES[i % 8]}: koniec`); return end(me); }
    const key = `${m.room.source?.seed}:${m.room.round}`, all = m.room.stage === 'race' && m.room.entries.some((e) => e.id === me.you && e.jumps.length < m.room.round); if (!(all || (m.room.stage === 'gate' && m.room.order[m.room.index] === me.you)) || turn === key) return; turn = key; 
    const tape = roomJump(m.room, { skill: 0.6 + 0.05 * i, seed: i * 10 + m.room.round }), { moves, steps, hands, by } = tape; if (all) while (Date.now() < begins + 20) await sleep(Math.min(100, Math.max(1, begins + 20 - Date.now()))); else await sleep(1500 / speed); send({ t: 'go', hands, by, at: all ? 20 : undefined }); const from = Date.now(); let at = 0;
    for (let n = 24; n < steps; n += 24) { await sleep(Math.max(0, from + (n * DT * 1000) / speed - Date.now())); const part = moves.slice(at).filter(([k]) => k <= n); send({ t: 'mv', n, at, m: part }); at += part.length; }
    send({ t: 'end', tape });
  };
  for (let k = 0; k < 100 && !me.room && !me.why; k++) await sleep(50); me.code = me.room?.code; return me;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const o = args(), n = +(o.n ?? 3), seats = +(o.seats ?? 4), speed = +(o.speed ?? 4), server = o.url ? null : await startServer({ port: +(o.port ?? 8791) }), url = o.url ?? server.url, began = Date.now();
  try {
    const all = []; let code = o.kod ?? null; for (let i = 0; i < n; i++) { const p = await player(url, code, i + (o.kod ? 1 : 0), { speed, ...(o.kod || i ? {} : { set: { seats, hill: o.hill ?? 'zajecza-gorka', mode: o.tryb ?? 'all' }, start: n }), log: console.log }); if (p.why) throw new Error(`nie wpuszcza: ${p.why}`); code ??= p.code; all.push(p); }
    console.log('pokoj', code); await Promise.all(all.map((p) => p.done)); const same = new Set(all.map((p) => JSON.stringify(p.room.entries))).size === 1;
    for (const e of ranking(all[0].room)) console.log(`${e.total.toFixed(1).padStart(6)}  ${e.name}${e.bot ? ' (komputer)' : ''}  ${e.jumps.map((r) => (r.void ? r.void : `${r.distance} m${r.fall ? ' upadek' : ''}`)).join(', ')}`);
    console.log(`tabela ${same ? 'ta sama u wszystkich' : 'ROZNA'}, ${((Date.now() - began) / 1000).toFixed(0)} s, od startu do podium ${(all[0].took / 1000).toFixed(0)} s, ruchy innych: ${all.map((p) => p.heard)}, na osobe ${Math.round(Math.max(...all.map((p) => p.bytes)) / 1000)} kB`); for (const p of all) p.close(); if (!same) process.exitCode = 1;
  } finally { if (/error/i.test(server?.log() ?? '')) console.log(server.log().split('\n').filter((l) => /error/i.test(l)).slice(0, 8).join('\n')); server?.stop(); }
  process.exit();
}
