// Pokoj na zlej sieci: prawdziwe zasady (core/room.js), prawdziwe polaczenie i prawdziwy klient (src/online), a miedzy nimi udawana siec, ktora sie spoznia, zatyka i zrywa. Czas jest wirtualny.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DT } from '../src/core/tuning.js';
import { createRng } from '../src/core/rng.js';
import { playTape } from '../src/core/tape.js';
import { CHANCES, TIMES, act, createRoom, currentId, entryOf, join, leave, tick, wakeAt } from '../src/core/room.js';
import { createRoomShow } from '../src/online/konkurs.js';
import { createAwake } from '../src/online/czuwanie.js';
import { T } from '../src/online/teksty.js';
import { roomJump } from '../tools/gracze.mjs';

const FRAME = 25, FAST = 60; // ms klatki; FAST: ms, po ktorych gracz rusza na zielonym
/** Zegar, ktory zastepuje czas przegladarki: setTimeout i performance.now naleza do proby. */
let now = 0, queue = [], serial = 0, whose = null; const at = (ms, run, every = 0) => { queue.push({ id: ++serial, when: now + Math.max(0, ms), run, every, whose }); return serial; }, drop = (id) => { queue = queue.filter((q) => q.id !== id); };
Object.assign(globalThis, { setTimeout: (f, ms = 0) => at(ms, f), clearTimeout: drop, setInterval: (f, ms) => at(ms, f, ms), clearInterval: drop }); performance.now = () => now;
globalThis.WebSocket = class { constructor() { return new whose.Socket(); } }; // whose: czyja przegladarka teraz dziala
const ears = []; globalThis.addEventListener = (what, f) => { if (what === 'online') ears.push([whose, f]); }; globalThis.removeEventListener = () => {};
globalThis.location = { search: '', hostname: 'localhost', protocol: 'http:', origin: 'http://localhost', href: 'http://localhost/' }; globalThis.history = { replaceState() {} }; globalThis.sessionStorage = { setItem() {}, removeItem() {} };
function run(until, each) { for (;;) { queue.sort((a, b) => a.when - b.when || a.id - b.id); const next = queue[0]; if (!next || next.when > until) { now = until; return; } now = Math.max(now, next.when); if (next.every) next.when = now + next.every; else queue.shift(); whose = next.whose; next.run(); each?.(); } }

/** Serwer jak w server/pokoj.js: te same zasady, gniazda i budzik. */
function createServer(seed) {
  let room = createRoom('ABCDE', seed), alarm = null; const socks = new Set(), log = [];
  const tell = (out) => { room = JSON.parse(JSON.stringify(room)); for (const { to, quiet, ...m } of out) { if (m.t === 'jump') log.push(m); for (const s of socks) if (s.id && (!to || to === s.id) && !(quiet && m.id === s.id)) s.down(JSON.stringify(m)); } if (alarm) drop(alarm); const due = wakeAt(room, now); alarm = due ? at(due - now, () => { alarm = null; tell(tick(room, now)); }) : null; };
  return { get room() { return room; }, log, socks,
    hear(s, text) { const m = JSON.parse(text); if (m.t === 'hello') { const r = join(room, m, now); if (!r.id) return s.kick(4003); for (const o of socks) if (o !== s && o.id === r.id) { o.id = null; o.kick(4009); } s.id = r.id; return tell(r.out); } if (s.id) tell(act(room, s.id, m, now)); if (m.t === 'bye') { s.id = null; s.kick(1000); } },
    gone(s) { socks.delete(s); if (!s.id) return; const { id } = s; s.id = null; tell(leave(room, id, now)); } };
}
/** Siec jednej osoby: lag [od, do] ms, jam: szansa, ze wiadomosc utknie (TCP wysyla ja jeszcze raz, a reszta czeka za nia), cut(ms): zerwanie, w ktorym ginie wszystko, co jest w drodze. hang: proba polaczenia bez zasiegu nie konczy sie bledem, tylko wisi. */
function createNet(server, seed, { lag = [20, 60], jam = 0, stuck = 1200, hang = false } = {}) {
  const rng = createRng(seed); let dark = 0, open = null; const net = {}, mine = (f) => { const was = whose; whose = net; f(); whose = was; };
  const wait = () => rng.range(...lag) + (rng.next() < jam ? rng.range(0.3, 1) * stuck : 0);
  class Socket {
    constructor() { this.readyState = 0; this.up_ = this.down_ = 0; this.id = null; open = this; at(wait() * 2, () => { if (this.readyState) return; if (now < dark || this.mute) { if (!hang) this.end(1006); return; } this.readyState = 1; server.socks.add(this); mine(() => this.onopen()); }); }
    send(text) { if (this.readyState !== 1) return; this.up_ = Math.max(this.up_, now + wait()); const when = this.up_; at(when - now, () => { if (this.lost) return; if (text === 'ping') return this.down('pong'); server.hear(this, text); }); }
    down(text) { this.down_ = Math.max(this.down_, now + wait()); at(this.down_ - now, () => { if (this.readyState === 1 && !this.lost) mine(() => this.onmessage({ data: text })); }); }
    end(code) { if (this.readyState === 3) return; this.readyState = 3; this.lost = true; server.gone(this); mine(() => this.onclose?.({ code })); }
    kick(code) { at(wait(), () => this.end(code)); } close(code = 1005) { if (this.readyState > 1) return; this.readyState = 2; at(Math.max(0, this.up_ - now), () => { server.gone(this); }); at(1, () => { this.readyState = 3; mine(() => this.onclose?.({ code })); }); } // co bylo wyslane przed zamknieciem, jeszcze dochodzi
  }
  return Object.assign(net, { Socket, cut(ms) { dark = now + ms; open?.end(1006); }, silent(ms, tells = true) { dark = now + ms; if (open) open.lost = true; if (tells) at(ms, () => { for (const [n, f] of ears) if (n === net) mine(f); }); } }); // silent: zasieg znika, a przegladarka o tym nie mowi: gniazdo dalej wyglada na otwarte. tells: czy po powrocie sieci przyjdzie zdarzenie „online”
}
/** Gracz: prawdziwy pokoj z src/online, a obraz i rece udawane. sleepy: ile zielonych przesiedzi, lazy: gospodarz nie klika „Start”, late: o ile ms po wspolnym starcie klika „Skacz teraz”, nods: klika „Gotowe”, gdy tylko moze. */
function createPlayer(server, i, net) {
  const said = [], heard = [], me = { said, heard, net, tables: [], ghosts: [], follows: [], fields: new Set(), begun: 0, results: [], sleepy: 0, jump: null, watched: null, id: null };
  const save = { name: `Gracz ${i}`, country: 'POL', wind: {}, key: `klucz-przegladarki-${i}`, ghost: false }; let mode = 'menu', gate = null, sent = null, begunAt = 0;
  const none = () => {}, ui = { toast: (t) => said.push(t), standing: (x) => { me.table = x; if (x) { me.tables.push(x.foot); if (JSON.stringify(x.rows).includes(T.onBar)) me.saw = true; } }, tv: { jumper: none, result: none, hide: none }, board: (which) => { me.board = which; }, boardNote: (x) => { me.note = x; }, room: none, counting: none, clear: none, resultNext: (text, done) => { me.next = text; me.nodded = done; } };
  let start; const flow = { reach: (hill, then) => then(), begin(...a) { mode = 'play'; begunAt = now; me.begun++; sent = null; me.field = a[6] ?? null; gate = me.field ? me.field.start : now; me.watched = null; }, ghost: (g, name) => me.ghosts.push(g && name), follow(live, info) { mode = 'watch'; me.watched = live; me.field = info.all ?? null; me.follows.push(info.id); sent = null; gate = null; }, cut(v) { mode = 'result'; gate = sent = null; me.results.push(v.r); }, table() { mode = 'table'; gate = sent = null; }, lobby: none, stand: none, ready: () => true, records: none, want: (h) => { me.wants = h.id; }, editor: none, leave: none, closed: (why) => { me.closed = why; } };
  const show = () => createRoomShow({ save, store: none, ui, audio: { play: (n) => heard.push(n), cheer: (k) => heard.push(k), event: none }, flow, outfit: () => ({}), touch: false });
  me.save = save; me.show = show();
  me.open = (code) => { whose = net; me.show.open(code); };
  /** Odswiezenie strony: pamiec znika, zostaje kod pokoju i klucz. */
  me.reload = () => { net.cut(0); queue = queue.filter((q) => q.whose !== net); me.show = show(); mode = 'menu'; gate = sent = null; me.open('ABCDE'); };
  me.frame = () => {
    whose = net; const s = me.show; s.tick(); me.id = s.me ?? me.id;
    if (me.field) { me.fields.add(me.field); for (const e of me.field.list) e.run.to(me.field.clock(now) - e.at / 1000, FRAME / 1000); }
    if (mode === 'watch' && me.watched) { const l = me.watched; for (let k = l.due(FRAME / 1000); k > 0; k--) { if (!l.step()) break; l.jump.events.length = 0; } s.seen(l.jump, 5); }
    if (me.nods && now - (me.asked ?? -1e9) > 1000) { me.asked = now; s.net?.send({ t: 'ok' }); }
    if (mode !== 'play') return; if (me.field && !sent && !me.lazy && s.call?.what === 'start' && now - begunAt > 1500) s.launch();
    if (me.field && !sent && me.late) { if (now - me.field.start < me.late) { if (now - me.field.start > 500) (me.calls ??= new Set()).add(s.call?.what); return; } me.late = 0; }
    if (me.field && !sent && me.sleepy) return; // naraz nikt nie przesiaduje zielonego: serwer sam konczy czekanie
    if (!sent && now - (me.field?.start ?? gate) > FAST) { if (me.sleepy > 0) { if (now - gate > 12000) { if (!start || start !== me.begun) { start = me.begun; me.sleepy--; } s.forfeit((v) => { mode = 'result'; me.results.push(v.r); }); } return; } if (start === me.begun) return s.forfeit(none);
      const tape = me.jump = roomJump({ ...s.room, source: s.room.source }, { skill: 0.8, seed: i * 7 + s.room.round }), from = now; sent = { tape, from, get steps() { return Math.min(tape.steps, Math.floor((now - from) / 1000 / DT)); }, since(k) { return tape.moves.slice(k).filter(([n]) => n <= this.steps); }, cut: () => tape }; s.launched(sent, me.field ? now - me.field.start : 0); return; }
    if (!sent) return; if (sent.steps < sent.tape.steps) return s.stream(sent); const { tape } = sent; sent = null; mode = 'result'; s.submit(null, tape, (v) => me.results.push(v.r));
  };
  Object.defineProperty(me, 'flying', { get: () => !!sent && sent.steps });
  return me;
}
/** Pokoj n osob, wszystko jedno z jaka siecia. */
function open(n, { seed = 5, set = {}, nets = {} } = {}) {
  now = 1000; queue = []; const server = createServer(seed), all = Array.from({ length: n }, (_, i) => createPlayer(server, i + 1, createNet(server, 100 + i + seed, nets[i] ?? nets.all)));
  const go = { server, all, get room() { return server.room; }, by: (id) => all.find((p) => p.id === id), wait(ms) { for (const end = now + ms; now < end;) { run(Math.min(end, now + FRAME)); for (const p of all) if (!p.away) p.frame(); } }, until(what, most = 400000) { const end = now + most; while (!what()) { assert.ok(now < end, `nie doczekalem sie: ${what}`); go.wait(FRAME); } return go; },
    jumper: () => go.by(currentId(server.room)), result: (id, round = 1) => entryOf(server.room, id).jumps[round - 1], done() { return go.until(() => server.room.stage === 'done', 900000); } };
  all[0].open('ABCDE'); go.until(() => all[0].id); for (const p of all.slice(1)) p.open('ABCDE'); go.until(() => all.every((p) => p.id)); all[0].show.net.send({ t: 'set', seats: n, hill: 'zajecza-gorka', mode: 'turns', ...set }); go.wait(500); all[0].show.net.send({ t: 'start' }); return go;
}
const fair = (g) => { for (const e of g.room.entries) { assert.equal(e.jumps.length, 2, e.id); for (const r of e.jumps) assert.ok(!r.void, `${e.id}: ${r.void}`); } for (const p of g.all) assert.deepEqual(p.show.room.entries.map((e) => e.total), g.room.entries.map((e) => e.total)); };

test('siec spozniona i zatykajaca sie: konkurs do konca, zaden skok nie przepada, tabela u wszystkich ta sama', () => {
  for (let seed = 1; seed <= 12; seed++) for (const all of Object.values({ telefon: { lag: [60, 260], jam: 0.02 }, pociag: { lag: [120, 600], jam: 0.05, stuck: 3000 }, winda: { lag: [40, 90], jam: 0.012, stuck: 9000 } })) { const g = open(3, { nets: { all }, seed }).done(); g.wait(12000); fair(g); }
});
test('przed startem: kto wroci w 20 s, dostaje swiatla od nowa i skacze normalnie', () => {
  const g = open(2); g.until(() => g.room.stage === 'gate'); const p = g.jumper(), { begun } = p; p.sleepy = 9; p.net.cut(9000); g.wait(14000); assert.equal(g.room.stage, 'gate'); assert.ok(p.begun > begun, 'swiatla ida od nowa'); assert.ok(p.said.includes(T.found)); p.sleepy = 0; p.net.cut(100); g.until(() => g.result(p.id)); assert.ok(!g.result(p.id).void); g.done(); fair(g);
});
test('przed startem: po 20 s idzie raz na koniec kolejki, wraca i skacze, a drugi raz to 0 punktow', () => {
  const g = open(3); g.until(() => g.room.stage === 'gate'); const p = g.jumper(), rest = g.all.filter((q) => q !== p); p.sleepy = 9; p.away = true; p.net.cut(26000); g.wait(3000); assert.ok(rest.some((q) => /^Czekamy na powrót/.test(q.table?.foot ?? '')), 'inni widza, na kogo czekaja');
  g.wait(TIMES.wait); assert.equal(g.room.order.at(-1), p.id); assert.notEqual(currentId(g.room), p.id); assert.equal(entryOf(g.room, p.id).jumps.length, 0); p.away = false; p.sleepy = 0; g.until(() => g.result(p.id)); assert.ok(!g.result(p.id).void); assert.ok(p.said.includes(T.moved));
  g.until(() => g.room.round === 2 && g.room.stage === 'gate' && currentId(g.room) === p.id); p.away = true; p.net.cut(9e5); g.until(() => g.result(p.id, 2)); assert.equal(g.result(p.id, 2).void, 'gone'); g.done(); assert.equal(entryOf(g.room, p.id).jumps.length, 2);
});
test('w locie: krotkie zerwanie nic nie kosztuje, a ogladajacy widza ten sam skok', () => {
  for (const [when, long] of [[300, 1500], [1200, 6000], [900, 14000]]) { const g = open(2); g.until(() => g.room.stage === 'air' && g.jumper().flying > when); const p = g.jumper(), other = g.all.find((q) => q !== p); p.net.cut(long); g.until(() => g.result(p.id)); const r = g.result(p.id), mine = playTape(p.jump); assert.ok(!r.void, `${long}: ${r.void}`); assert.equal(r.distance, mine.distance); assert.ok(long < TIMES.hush || r.gap, 'skok z przerwa nie idzie do rekordow'); g.wait(TIMES.verdict - 300); assert.equal(other.watched?.jump.distance, mine.distance, 'ogladajacy zdazyl zobaczyc ladowanie'); g.done(); fair(g); }
});
test('w locie: tryb samolotowy do konca skoku, wynik dochodzi po powrocie sieci', () => {
  const g = open(2); g.until(() => g.room.stage === 'air' && g.jumper().flying > 1000); const p = g.jumper(), left = (p.jump.steps - p.flying) * DT * 1000; assert.ok(left < 20000); p.net.cut(left + 4000); g.wait(left + 500); assert.equal(g.room.stage, 'air'); assert.equal(p.results.length, 0); g.until(() => g.result(p.id)); assert.ok(!g.result(p.id).void); g.wait(1000); assert.equal(p.results.at(-1).distance, g.result(p.id).distance); g.done(); fair(g);
});
test('proba polaczenia, ktora wisi bez odpowiedzi, nie blokuje powrotu', () => {
  const g = open(2, { nets: { all: { hang: true } } }); g.until(() => g.room.stage === 'air' && g.jumper().flying > 1000); const p = g.jumper(); p.net.cut(9000); g.wait(9000); const from = now; g.until(() => g.result(p.id)); assert.ok(!g.result(p.id).void, g.result(p.id).void); assert.ok(now - from < 13000, `${now - from} ms`); g.done(); fair(g);
});
test('zasieg znika po cichu: gra sama to zauwaza, laczy sie od nowa i dosyla skok', () => {
  for (const [long, tells] of [[4000, true], [9000, true], [9000, false], [15000, true]]) for (const hang of [false, true]) { const g = open(2, { nets: { all: { hang } } }); g.until(() => g.room.stage === 'air' && g.jumper().flying > 1000); const p = g.jumper(); p.net.silent(long, tells); g.until(() => g.result(p.id)); assert.ok(!g.result(p.id).void, `${long} ${tells} ${hang}: ${g.result(p.id).void}`); g.done(); fair(g); }
});
test('w locie: po 30 s bez dosylki skok przepada, konkurs idzie dalej, a po powrocie gracz wie dlaczego', () => {
  const g = open(3); g.until(() => g.room.stage === 'air' && g.jumper().flying > 1000); const p = g.jumper(); p.net.cut(TIMES.air + 9000); const from = now; g.until(() => g.result(p.id)); assert.equal(g.result(p.id).void, 'quit'); assert.ok(now - from < TIMES.air + 1500 && now - from > TIMES.air - 1500); g.done(); assert.ok(p.said.includes(T.lostJump)); assert.ok(!g.result(p.id, 2).void);
});
test('odswiezona strona: na belce skacze sie od nowa, w locie skok przepada od razu i nikt nie czeka', () => {
  const g = open(2); g.until(() => g.room.stage === 'gate'); const p = g.jumper(); p.sleepy = 9; g.wait(1000); p.reload(); p.sleepy = 0; g.until(() => g.result(p.id)); assert.ok(!g.result(p.id).void);
  g.until(() => g.room.stage === 'air' && g.jumper().flying > 900); const q = g.jumper(), from = now; q.reload(); g.until(() => g.result(q.id)); assert.equal(g.result(q.id).void, 'quit'); assert.ok(now - from < 2000, `${now - from} ms`); g.done(); assert.equal(entryOf(g.room, q.id).jumps.length, 2);
});
test('przegapione zielone: jest drugie, dopiero drugie przegapione to 0 punktow', () => {
  const g = open(2); g.until(() => g.room.stage === 'gate'); const p = g.jumper(); p.sleepy = 1; g.until(() => entryOf(g.room, p.id).missed, 14000); assert.equal(g.room.stage, 'gate'); g.wait(60); assert.equal(entryOf(g.room, p.id).missed, 1); assert.ok(p.said.includes(T.again2)); g.until(() => g.result(p.id)); assert.ok(!g.result(p.id).void);
  g.until(() => g.room.stage === 'gate' && g.jumper() !== p); const q = g.jumper(); q.sleepy = CHANCES.lights; g.until(() => g.result(q.id)); assert.equal(g.result(q.id).void, 'late'); g.done();
});
test('kto wyszedl sam, na tego nikt nie czeka; role gospodarza przejmuje nastepny, a konkurs trwa', () => {
  const g = open(3); g.until(() => g.room.stage === 'air'); g.wait(500); const host = g.all[0]; host.show.close(); g.wait(500); assert.notEqual(g.room.host, host.id); g.done(); assert.ok(entryOf(g.room, host.id).jumps.some((r) => r.void)); const next = g.by(g.room.host); assert.ok(next.said.includes(T.newHost)); next.show.net.send({ t: 'again' }); g.wait(500); assert.equal(g.room.stage, 'lobby'); assert.equal(g.room.people.length, 2); assert.equal(g.room.code, 'ABCDE');
});
test('zrywa raz za razem: konkurs nie czeka bez konca', () => {
  const g = open(2); g.until(() => g.room.stage === 'gate'); const p = g.jumper(), from = now; p.sleepy = 99; const id = p.id; while (currentId(g.room) === id && now - from < 200000) { p.net.cut(8000); g.wait(12000); } assert.ok(now - from < 60000, `${(now - from) / 1000} s`);
});
test('Skaczesz nastepny: raz przed kazdym skokiem, z dzwiekiem', () => {
  const g = open(3), firsts = []; g.until(() => g.room.stage === 'gate'); firsts.push(g.room.order[0]); g.until(() => g.room.round === 2 && g.room.stage === 'gate'); firsts.push(g.room.order[0]); g.done(); for (const p of g.all) { const n = p.heard.filter((x) => x === 'next').length; assert.equal(n, 2 - firsts.filter((id) => id === p.id).length, p.id); // kto rusza pierwszy, czyta to z planszy przed seria
    assert.equal(p.said.filter((x) => x === T.soon(1)).length, n); }
});
test('reakcje: slychac je u kazdego, przy imieniu widac kto, a skoczek i nadgorliwy nie zasmiecaja pokoju', () => {
  const g = open(3); g.until(() => g.room.stage === 'air'); const p = g.jumper(), [a, b] = g.all.filter((q) => q !== p); a.show.cheer('trabka'); a.show.cheer('brawa'); g.wait(300); for (const q of g.all) assert.deepEqual(q.heard.filter((x) => ['trabka', 'brawa'].includes(x)), ['trabka']); assert.equal(b.table.rows.find((r) => r.name === a.save.name).cheer, 'trabka'); g.wait(4000); assert.ok(b.table.rows.every((r) => !r.cheer));
  p.show.cheer('ooo'); g.wait(300); assert.ok(!a.heard.includes('ooo')); for (let i = 0; i < 9; i++) a.show.net.send({ t: 'cheer', kind: 'ooo' }); a.show.net.send({ t: 'cheer', kind: 'przeklenstwo' }); g.wait(300); assert.equal(b.heard.filter((x) => x === 'ooo').length, 1);
});
test('duch: prowadzacy albo wybrana osoba, ten sam skok co na serwerze, takze komputer', () => {
  const g = open(2, { set: { seats: 4 } }); for (const p of g.all) p.save.ghost = true; g.until(() => g.room.round === 1 && g.room.entries.filter((e) => !e.bot && e.jumps.length).length === 1); g.until(() => g.room.stage === 'gate'); const p = g.jumper(); p.sleepy = 9; g.wait(600); const seen = new Set(); for (let i = 0; i < 6; i++) { p.show.nextGhost(1); g.wait(300); seen.add(p.show.ghostName); }
  assert.ok(seen.has(T.noGhost)); const other = g.room.entries.find((e) => !e.bot && e.id !== p.id); assert.ok(seen.has(T.ghostOf(other.name)), [...seen].join()); assert.ok(seen.has(T.ghostLead)); assert.ok(p.ghosts.includes(other.name)); p.sleepy = 0; g.done();
});
test('ekran telefonu nie gasnie w pokoju i po powrocie do karty zgoda wraca', async () => {
  let asks = 0, held = null; const doc = { visibilityState: 'visible', addEventListener: (_, f) => { doc.back = f; } }, nav = { wakeLock: { request: async () => { asks++; const l = { release: async () => { held = null; l.off?.(); }, addEventListener: (_, f) => { l.off = f; } }; return (held = l); } } }, rest = () => new Promise((r) => setImmediate(r));
  const a = createAwake(nav, doc); a.set(true); await rest(); assert.ok(a.on); a.set(true); await rest(); assert.equal(asks, 1); await held.release(); assert.ok(!a.on); doc.back(); await rest(); assert.ok(a.on); assert.equal(asks, 2); a.set(false); await rest(); assert.ok(!a.on && !held); doc.back(); await rest(); assert.equal(asks, 2);
  const poor = createAwake({}, doc); poor.set(true); await rest(); assert.ok(!poor.on);
});

/** Naraz: kazdy widzial u siebie dokladnie te skoki, ktore policzyl serwer. */
const seenAll = (g) => { for (const p of g.all) for (const f of p.fields) for (const e of f.list) { const r = entryOf(g.room, e.id).jumps[f.round - 1]; if (!r.void && !r.fall && e.run.over) assert.equal(e.run.truth.distance, r.distance, `${p.id} widzi ${e.id} w serii ${f.round}`); } };
const race = (g, n = 0) => g.until(() => g.room.stage === 'race' && g.all.every((p) => p.flying > n));
test('naraz na zlej sieci: wszyscy ruszaja w tej samej chwili, zaden skok nie przepada, a kazdy widzi te same skoki i te sama tabele', () => {
  for (let seed = 1; seed <= 5; seed++) for (const all of Object.values({ telefon: { lag: [60, 260], jam: 0.02 }, pociag: { lag: [120, 600], jam: 0.05, stuck: 3000 } })) {
    const g = open(4, { nets: { all }, seed, set: { mode: 'all', seats: 6 } }), from = now; race(g); const starts = g.all.map((p) => p.field.start); assert.ok(Math.max(...starts) - Math.min(...starts) < (all.jam > 0.03 ? 1500 : 400), `rozrzut startu ${Math.max(...starts) - Math.min(...starts)} ms`);
    g.done(); assert.ok(now - from < 110000, `${(now - from) / 1000} s`); g.wait(4000); fair(g); seenAll(g);
  }
});
test('naraz, zerwanie w locie: krotkie nic nie kosztuje, dlugie to 0 punktow, a reszta nie czeka dluzej niz 8 s', () => {
  for (const [long, lost] of [[1500, false], [5000, false], [60000, true]]) {
    const g = open(3, { set: { mode: 'all' } }); race(g, 900); const [p, ...rest] = g.all; p.net.cut(long); g.until(() => rest.every((q) => g.result(q.id))); const from = now; g.until(() => g.room.stage === 'notes'); assert.ok(now - from < TIMES.quiet + 1000, `${now - from} ms`);
    if (lost) { assert.equal(g.result(p.id).void, 'gone'); assert.ok(rest.every((q) => q.tables.includes(T.stops)), 'reszta widzi, czemu to trwa'); } else assert.ok(!g.result(p.id).void, `${long}: ${g.result(p.id).void}`);
    for (const q of rest) assert.ok(!g.result(q.id).void); g.done(); seenAll(g); if (!lost) fair(g);
  }
});
test('naraz: kto nie ruszyl, ma 0 punktow, a w drugiej serii skacze normalnie', () => {
  const g = open(3, { set: { mode: 'all' } }), p = g.all[1]; p.sleepy = 1; g.until(() => g.room.stage === 'notes'); assert.equal(g.result(p.id).void, 'late'); assert.ok(g.all.filter((q) => q !== p).every((q) => !g.result(q.id).void)); p.sleepy = 0; g.done(); assert.ok(!g.result(p.id, 2).void); assert.equal(entryOf(g.room, p.id).jumps.length, 2);
});
test('naraz, odswiezona strona: na belce wraca i zdazy skoczyc, w locie skok przepada od razu, a oglada reszte', () => {
  const g = open(3, { set: { mode: 'all' } }), p = g.all[1]; g.until(() => g.room.stage === 'race'); g.wait(2000); p.reload(); g.until(() => g.room.stage === 'notes'); assert.ok(!g.result(p.id).void, g.result(p.id).void);
  g.until(() => g.room.round === 2 && g.room.stage === 'race' && p.flying > 900); const from = now; p.reload(); g.until(() => g.result(p.id, 2)); assert.equal(g.result(p.id, 2).void, 'quit'); assert.ok(now - from < 2000, `${now - from} ms`); g.wait(300); assert.ok(p.watched && p.follows.at(-1) !== p.id, 'kamera idzie na kogos, kto jeszcze leci'); g.done();
});
test('naraz, widz w trakcie: wchodzi, oglada tych, ktorzy leca, i ma tabele', () => {
  const g = open(2, { set: { mode: 'all', seats: 3 } }); race(g, 300); const late = createPlayer(g.server, 9, createNet(g.server, 77)); late.open('ABCDE'); g.all.push(late); g.until(() => late.id && late.watched); assert.ok(g.all.slice(0, 2).some((p) => p.id === late.follows[0])); assert.ok(late.table.rows.length === 3); g.done(); assert.equal(entryOf(g.room, late.id), undefined); seenAll(g);
  assert.ok(late.follows.length <= 5, `kamera zaczynala ${late.follows.length} razy: nie wraca do kogos, kto juz wyladowal`);
});
test('rewanz bez poczekalni, oba tryby: odliczanie na podium, wczytywanie skoczni z wyprzedzeniem, widz skacze w nastepnym', () => {
  for (const mode of ['all', 'turns']) {
    const g = open(2, { set: { mode, seats: 3 } }); g.until(() => g.room.stage === (mode === 'all' ? 'race' : 'gate')); const late = createPlayer(g.server, 9, createNet(g.server, 77)); late.open('ABCDE'); g.all.push(late); g.done(); g.wait(1500); const { next } = g.room;
    for (const p of g.all) { assert.equal(p.board, 'podium'); assert.match(p.note, /^.*Następny konkurs: .+, za 1\d s\.$/); assert.equal(p.wants, next); } assert.ok(late.note.startsWith(T.joins)); const old = g.room.source?.seed ?? g.room.seed;
    g.until(() => g.room.stage === 'list'); g.wait(500); assert.equal(g.room.hill, next); assert.ok(g.all.every((p) => p.board === 'start')); assert.notEqual(g.room.seed, old); g.done(); g.wait(3000); assert.equal(entryOf(g.room, late.id).jumps.length, 2); fair({ room: g.room, all: g.all }); if (mode === 'all') assert.ok(late.fields.size >= 2);
    g.all[0].show.net.send({ t: 'hold' }); g.wait(1000); assert.match(g.all[1].note, /Odliczanie stoi/);
  }
});
test('naraz, start gospodarza na zlej sieci: klikniecie rusza wszystkich razem, a gdy spi, belka i tak rusza', () => {
  for (const lazy of [false, true]) for (let seed = 1; seed <= 3; seed++) { const g = open(4, { nets: { all: { lag: [60, 260], jam: 0.02 } }, seed, set: { mode: 'all' } }); g.all[0].lazy = lazy; g.until(() => g.room.stage === 'race'); const from = now; race(g); const starts = g.all.map((p) => p.field.start); assert.ok(Math.max(...starts) - Math.min(...starts) < 400);
    assert.ok(lazy ? now - from > TIMES.arm : now - from < 12000, `${now - from} ms`); g.done(); g.wait(4000); fair(g); seenAll(g); }
});
test('naraz, „Skacz teraz”: spozniony rusza do 15 s po starcie i skok liczy sie jak kazdy inny', () => {
  for (const late of [3000, 13000]) { const g = open(3, { set: { mode: 'all' }, nets: { all: { lag: [40, 200] } } }), p = g.all[1]; p.late = late; g.until(() => g.room.stage === 'race'); const guest = createPlayer(g.server, 9, createNet(g.server, 77)); guest.open('ABCDE'); g.all.push(guest); g.until(() => g.room.stage === 'notes'); assert.ok(!g.result(p.id).void, `${late}: ${g.result(p.id).void}`); assert.deepEqual([...p.calls], ['late']); assert.ok(guest.saw, 'kto oglada, widzi, ze ktos jest jeszcze na belce'); g.done(); g.wait(3000); fair(g); seenAll(g); }
});
test('naraz, „Gotowe” u wszystkich: konkurs trwa krocej, a wyniki sa te same', () => {
  const time = [false, true].map((nods) => { const g = open(3, { set: { mode: 'all' } }), from = now; for (const p of g.all) p.nods = nods; g.until(() => g.room.stage === 'race' && g.room.round === 2); g.until(() => g.room.stage === 'done'); const took = now - from; if (nods) { assert.ok(g.all.every((p) => /^Goto/.test(p.next))); for (const p of g.all) p.nods = false; } g.wait(3000); fair(g); seenAll(g); return took; }); assert.ok(time[0] - time[1] > 12000, `${time.join(' i ')} ms`);
});
