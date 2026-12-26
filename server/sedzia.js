// Sedzia skokow na rekord: jeden Durable Object na gracza. Wydaje ziarno wiatru, pilnuje czasu i przelicza skok z zapisu ruchow, bo zwykly Worker ma w darmowym planie 10 ms, a skok potrafi zajac 27 ms.
import { DurableObject } from 'cloudflare:workers';
import { arrive, createSheet, depart, ticket } from '../src/core/ranked.js';
import { cleanPerson } from '../src/core/room.js';
import { saveRecord } from './rekordy.js';

const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32, LIFE = 30 * 24 * 3600 * 1000; // ms, po ktorych nieuzywana karta znika

export class Sedzia extends DurableObject {
  async #sheet(work) { const sheet = await this.ctx.storage.get('karta') ?? createSheet(), out = work(sheet); await this.ctx.storage.put('karta', sheet); if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + LIFE); return out; }
  ask(what) { return this.#sheet((s) => ticket(s, what, random) ?? { why: 'zle' }); }
  go(what) { return this.#sheet((s) => depart(s, what, Date.now(), random)); }
  async end(id, who, tape) {
    const now = Date.now(), { r, why } = await this.#sheet((s) => arrive(s, tape, now)); if (why) return { why };
    return { ...(await saveRecord(this.env, { id, who: cleanPerson(who), tape, r, from: 'trening', now })), jump: r.distance };
  }
  alarm() { return this.ctx.storage.deleteAll(); }
}
