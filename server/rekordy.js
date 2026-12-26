// Rekordy skoczni wszystkich graczy w bazie D1 (obszar UE). Jeden gracz ma na skoczni i w danym sterowaniu jeden wiersz: swoj najdluzszy ustany skok.
import { PHYSICS } from '../src/core/tuning.js';

const TABLE = `CREATE TABLE IF NOT EXISTS rekordy (skocznia TEXT NOT NULL, sterowanie TEXT NOT NULL, gracz TEXT NOT NULL, imie TEXT NOT NULL, kraj TEXT NOT NULL, odleglosc REAL NOT NULL, punkty REAL NOT NULL, wiatr REAL NOT NULL, belka INTEGER NOT NULL, sprzet TEXT NOT NULL, skad TEXT NOT NULL, fizyka INTEGER NOT NULL, kiedy INTEGER NOT NULL, zapis TEXT NOT NULL, PRIMARY KEY (skocznia, sterowanie, fizyka, gracz)) WITHOUT ROWID`;
const ORDER = 'CREATE INDEX IF NOT EXISTS rekordy_kolejnosc ON rekordy (skocznia, sterowanie, fizyka, odleglosc DESC, punkty DESC, kiedy)';
export const TOP = 50;
let made = false; // tabela zaklada sie sama przy pierwszym uzyciu. Sama flaga, bez wspolnej obietnicy: Cloudflare nie pozwala jednemu zapytaniu czekac na prace innego
const db = async (env) => { if (!made) { await env.REKORDY.batch([env.REKORDY.prepare(TABLE), env.REKORDY.prepare(ORDER)]); made = true; } return env.REKORDY; };

/** Klucz gracza zna tylko jego przegladarka i serwer w tej chwili. W bazie stoi skrot, z ktorego klucza nie da sie odtworzyc. */
export async function idOf(key) { const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`halny:${key}`)); return [...new Uint8Array(sum)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join(''); }
export const goodKey = (key) => typeof key === 'string' && key.length >= 8 && key.length <= 64;

const BETTER = '(odleglosc > ?4 OR (odleglosc = ?4 AND (punkty > ?5 OR (punkty = ?5 AND kiedy < ?6))))';
/** Zapisuje skok, jesli jest lepszy od poprzedniego tego gracza. who: { name, country }. -> { better, place, distance } */
export async function saveRecord(env, { id, who, tape, r, from, now }) {
  const base = await db(env), wind = Math.round((r.wind ?? 0) * 10) / 10, { meta } = await base.prepare(`INSERT INTO rekordy (skocznia, sterowanie, gracz, imie, kraj, odleglosc, punkty, wiatr, belka, sprzet, skad, fizyka, kiedy, zapis) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)
    ON CONFLICT DO UPDATE SET imie = excluded.imie, kraj = excluded.kraj, odleglosc = excluded.odleglosc, punkty = excluded.punkty, wiatr = excluded.wiatr, belka = excluded.belka, sprzet = excluded.sprzet, skad = excluded.skad, kiedy = excluded.kiedy, zapis = excluded.zapis WHERE excluded.odleglosc > rekordy.odleglosc OR (excluded.odleglosc = rekordy.odleglosc AND excluded.punkty > rekordy.punkty)`)
    .bind(tape.hill, tape.control, id, who.name, who.country, r.distance, r.total, wind, tape.gate, tape.by, from, PHYSICS, now, JSON.stringify(tape)).run();
  const mine = await mineOf(base, tape.hill, tape.control, id); return { better: meta.changes > 0, place: mine?.place ?? null, distance: mine?.distance ?? r.distance };
}
export async function sign(env, id, who) { const base = await db(env); await base.prepare('UPDATE rekordy SET imie = ?2, kraj = ?3 WHERE gracz = ?1').bind(id, who.name, who.country).run(); }
const view = (row, place) => ({ place, name: row.imie, country: row.kraj, distance: row.odleglosc, total: row.punkty, wind: row.wiatr, gate: row.belka, by: row.sprzet, at: row.kiedy });
const FIELDS = 'imie, kraj, odleglosc, punkty, wiatr, belka, sprzet, kiedy';
async function mineOf(base, hill, control, id) {
  const row = await base.prepare(`SELECT ${FIELDS} FROM rekordy WHERE skocznia = ?1 AND sterowanie = ?2 AND fizyka = ?3 AND gracz = ?4`).bind(hill, control, PHYSICS, id).first(); if (!row) return null;
  const { n } = await base.prepare(`SELECT COUNT(*) AS n FROM rekordy WHERE skocznia = ?1 AND sterowanie = ?2 AND fizyka = ?3 AND ${BETTER}`).bind(hill, control, PHYSICS, row.odleglosc, row.punkty, row.kiedy).first(); return view(row, n + 1);
}
/** Tabela skoczni. id: skrot klucza pytajacego albo null. -> { rows, mine, count } */
export async function tableOf(env, hill, control, id) {
  const base = await db(env), at = [hill, control, PHYSICS], [{ results }, { results: [{ n }] }] = await base.batch([base.prepare(`SELECT ${FIELDS}, gracz FROM rekordy WHERE skocznia = ?1 AND sterowanie = ?2 AND fizyka = ?3 ORDER BY odleglosc DESC, punkty DESC, kiedy LIMIT ${TOP}`).bind(...at), base.prepare('SELECT COUNT(*) AS n FROM rekordy WHERE skocznia = ?1 AND sterowanie = ?2 AND fizyka = ?3').bind(...at)]);
  return { rows: results.map((row, i) => ({ ...view(row, i + 1), ...(row.gracz === id ? { me: true } : {}) })), mine: id ? await mineOf(base, hill, control, id) : null, count: n };
}
