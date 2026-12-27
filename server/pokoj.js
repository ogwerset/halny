// Jeden pokoj to jeden Durable Object: trzyma polaczenia, zapisuje stan i budzi sie na terminy. Zasady sa w src/core/room.js.
import { DurableObject } from 'cloudflare:workers';
import { ranked } from '../src/core/tape.js';
import { counts } from '../src/core/ranked.js';
import { idOf, saveRecord } from './rekordy.js';
import { act, createRoom, currentId, join, leave, tick, wakeAt } from '../src/core/room.js';

const MOST = 400_000; // znakow w jednej wiadomosci: caly skok palcem zajmuje do 60 kB
const SILENT = 13_000; // ms bez jednego „ping” (gra pyta co 5 s): karta jest uspiona albo telefon stracil zasieg, choc polaczenie jeszcze wisi
const RATE = { most: 60, every: 1000 }; // wiadomosci na sekunde od jednej osoby; gra wysyla najwyzej 11

export class Pokoj extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.room = null; this.pace = new WeakMap(); this.heard = new WeakMap();
    ctx.blockConcurrencyWhile(() => this.load());
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // podtrzymanie polaczenia nie budzi pokoju
  }
  /** Zapisy skokow (tapes) leza osobno, bo potrafia wazyc 60 kB, a stan pokoju zapisuje sie po kazdej zmianie. */
  async load() { const room = await this.ctx.storage.get('room') ?? null; if (room) room.tapes = Object.fromEntries([...await this.ctx.storage.list({ prefix: 'skok:' })].map(([k, v]) => [k.slice(5), v])); this.room = room; this.kept = { ...room?.tapes }; }
  async fetch(request) {
    const url = new URL(request.url), code = url.pathname.slice(1), fresh = url.searchParams.has('nowy');
    if (request.headers.get('Upgrade') !== 'websocket') return Response.json(this.room ? this.card() : { why: 'brak' }, { status: this.room ? 200 : 404, headers: { 'access-control-allow-origin': '*', 'cache-control': 'no-store' } });
    if (fresh && this.room) return new Response(null, { status: 409 });
    const [client, server] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(server);
    if (fresh) { this.room = createRoom(code, crypto.getRandomValues(new Uint32Array(1))[0]); await this.save(); }
    if (!this.room) { server.send(JSON.stringify({ t: 'no', why: 'brak' })); server.close(4004, 'brak'); }
    return new Response(null, { status: 101, webSocket: client });
  }
  /** Zaproszenie dla kogos, kto ma link, a jeszcze nie wszedl. */
  card() { const { code, hill, seats, stage, people, host } = this.room; return { code, hill, seats, stage, people: people.length, host: people.find((p) => p.id === host)?.name ?? null }; }
  /** Zla wiadomosc nie moze zepsuc pokoju innym: po bledzie wraca ostatni zapisany stan, a nadawca wypada. */
  async webSocketMessage(ws, text) { try { await this.hear(ws, text); } catch (e) { console.error('wiadomosc', e?.stack ?? e); await this.load(); try { ws.close(4008, 'blad'); } catch { /* juz zamkniete */ } } }
  async hear(ws, text) {
    this.heard.set(ws, Date.now());
    if (typeof text !== 'string' || text.length > MOST || !this.calm(ws)) return ws.close(4008, 'za duzo');
    let m; try { m = JSON.parse(text); } catch { return; }
    if (!m || typeof m !== 'object' || !this.room) return;
    const now = Date.now(), { id } = ws.deserializeAttachment() ?? {};
    if (!id) {
      if (m.t !== 'hello') return;
      const r = join(this.room, m, now); if (!r.id) { ws.send(JSON.stringify(r.out[0])); return ws.close(4003, r.out[0].why); }
      // druga karta z tym samym kluczem przejmuje miejsce
      for (const other of this.ctx.getWebSockets()) if (other !== ws && other.deserializeAttachment()?.id === r.id) { other.serializeAttachment({}); other.close(4009, 'drugie okno'); }
      ws.serializeAttachment({ id: r.id }); return this.tell(r.out, now);
    }
    const out = act(this.room, id, m, now); await this.tell(out, now); if (m.t === 'end') this.ctx.waitUntil(this.record(id, m.tape, out.find((x) => x.t === 'jump' && x.id === id)?.r)); if (m.t === 'bye') { ws.serializeAttachment({}); ws.close(1000, 'bye'); }
  }
  /** Skok z pokoju w pogodzie skoczni tez jest rekordem. Klopot z baza nie zatrzymuje konkursu. */
  async record(id, tape, r) {
    if (!this.env.REKORDY || r?.gap || !counts(r) || !ranked(tape)) return; const p = this.room.people.find((q) => q.id === id); if (!p) return;
    try { const done = await saveRecord(this.env, { id: await idOf(p.key), who: p, tape, r, from: 'pokoj', now: Date.now() }); if (done.better) for (const ws of this.ctx.getWebSockets()) if (ws.deserializeAttachment()?.id === id) ws.send(JSON.stringify({ t: 'record', place: done.place, distance: done.distance })); } catch (e) { console.error('rekord', e?.stack ?? e); }
  }
  async webSocketClose(ws) { await this.gone(ws); }
  async webSocketError(ws) { await this.gone(ws); }
  async gone(ws) { const { id } = ws.deserializeAttachment() ?? {}; if (!id || !this.room) return; ws.serializeAttachment({}); const now = Date.now(); await this.tell(leave(this.room, id, now), now); }
  async alarm() {
    if (!this.room) return; const now = Date.now(), out = this.asleep(now) ?? tick(this.room, now);
    if (this.room.over) { for (const ws of this.ctx.getWebSockets()) ws.close(1000, 'koniec'); this.room = null; await this.ctx.storage.deleteAlarm(); return this.ctx.storage.deleteAll(); }
    await this.tell(out, now, true);
  }
  /** Zawodnik nie rusza z belki, bo jego telefon spi: to zerwanie, a nie przegapione zielone. */
  asleep(now) {
    if (this.room.stage !== 'gate' || now < this.room.due) return null; const id = currentId(this.room), ws = this.ctx.getWebSockets().find((w) => w.deserializeAttachment()?.id === id); if (!ws) return null;
    const last = Math.max(this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0, this.heard.get(ws) ?? 0); if (!last || now - last < SILENT) return null;
    ws.serializeAttachment({}); try { ws.close(4000, 'cisza'); } catch { /* juz zamkniete */ } return leave(this.room, id, now, false, last);
  }
  /** Rozsyla wiadomosci i zapisuje stan. Same ruchy skoku (quiet) nie sa warte zapisu. */
  async tell(out, now, always = false) {
    const all = this.ctx.getWebSockets();
    for (const { to, quiet, ...m } of out) { const text = JSON.stringify(m); for (const ws of all) { const { id } = ws.deserializeAttachment() ?? {}; if (!id || (to && to !== id)) continue; if (quiet && m.id === id) continue; try { ws.send(text); } catch { /* wlasnie sie zamyka */ } } }
    if (always || out.some((m) => !m.quiet)) await this.save(now);
  }
  async save(now = Date.now()) {
    const { tapes = {}, ...room } = this.room, old = this.kept ?? {}, gone = Object.keys(old).filter((id) => !tapes[id]); this.kept = { ...tapes };
    for (const id in tapes) if (tapes[id] !== old[id]) await this.ctx.storage.put(`skok:${id}`, tapes[id]); if (gone.length) await this.ctx.storage.delete(gone.map((id) => `skok:${id}`));
    await this.ctx.storage.put('room', room); const at = wakeAt(this.room, now); if (at) await this.ctx.storage.setAlarm(at); else await this.ctx.storage.deleteAlarm();
  }
  calm(ws) { const now = Date.now(), p = this.pace.get(ws) ?? { from: now, n: 0 }; if (now - p.from > RATE.every) { p.from = now; p.n = 0; } p.n++; this.pace.set(ws, p); return p.n <= RATE.most; }
}
