// Serwer Halnego na Cloudflare. Pliki gry wychodza same (assets w wrangler.jsonc) i nie zuzywaja zapytan, a tu trafia tylko /api/.
import { cleanCode, newCode } from '../src/core/room.js';
import { PHYSICS } from '../src/core/tuning.js';
import { CONTROLS, isHill } from '../src/core/ranked.js';
import { cleanPerson } from '../src/core/room.js';
import { goodKey, idOf, sign, tableOf } from './rekordy.js';
export { Pokoj } from './pokoj.js';
export { Sedzia } from './sedzia.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });
const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
const MOST = 400_000; // znakow w zapisie jednego skoku
/** Pokoje i sedziowie stoja i pisza tylko w Unii: obszar jest w wrangler.jsonc. Bez niego dziala tylko proba na wlasnym komputerze (tools/serwer.mjs), bo tam obszarow nie ma. */
const at = (space, env, name) => { const all = env.OBSZAR ? space.jurisdiction(env.OBSZAR) : space; return all.get(all.idFromName(name)); }, roomAt = (env, code) => at(env.POKOJE, env, code);

/** Rekordy. GET /api/rekordy/skocznia/sterowanie[?ja=skrot]: tabela. POST /api/skok/ziarno | ruszyl | koniec: skok na rekord, /podpis: nowe imie na moich rekordach. */
async function records(request, env, [place, a, b], url) {
  if (!env.REKORDY) return json({ why: 'baza' }, 503); // bez bazy pokoje dzialaja dalej, a gra zapisuje rekordy tylko u gracza
  if (place === 'rekordy' && request.method === 'GET') { if (!isHill(a) || !CONTROLS.includes(b)) return json({ why: 'brak' }, 404); const me = url.searchParams.get('ja'); return json(await tableOf(env, a, b, /^[0-9a-f]{32}$/.test(me) ? me : null)); }
  if (place !== 'skok' || request.method !== 'POST' || !['ziarno', 'ruszyl', 'koniec', 'podpis'].includes(a)) return json({ why: 'brak' }, 404);
  const text = await request.text(); if (text.length > MOST) return json({ why: 'zle' }, 413); let m; try { m = JSON.parse(text); } catch { return json({ why: 'zle' }, 400); }
  if (!goodKey(m?.key)) return json({ why: 'klucz' }, 400); const id = await idOf(m.key); if (a === 'podpis') { await sign(env, id, cleanPerson(m)); return json({ ok: true }); } const judge = at(env.SEDZIOWIE, env, id), what = { hill: m.hill, control: m.control, seed: m.seed };
  return json(a === 'ziarno' ? await judge.ask(what) : a === 'ruszyl' ? await judge.go(what) : await judge.end(id, { name: m.name, country: m.country }, m.tape));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), { pathname } = url, socket = request.headers.get('Upgrade') === 'websocket';
    // czy serwer zyje i czy ruch nie idzie okrezna droga: cf-worker dopisuje Cloudflare, gdy zapytanie przyszlo z innego programu na koncie
    if (pathname === '/api/stan') return json({ ok: true, physics: PHYSICS, przez: request.headers.get('cf-worker') });
    const [, , place, name] = pathname.split('/');
    if (place === 'rekordy' || place === 'skok') return records(request, env, pathname.split('/').slice(2), url);
    if (place !== 'pokoj') return json({ why: 'brak' }, 404);
    if (!socket) { const code = cleanCode(name); if (!code) return json({ why: 'kod' }, 404); return roomAt(env, code).fetch(`https://pokoj/${code}`); }
    if (name === 'nowy') { // kod losuje serwer; zajety zdarza sie raz na miliony, wtedy losujemy dalej
      for (let i = 0; i < 5; i++) { const code = newCode(random), answer = await roomAt(env, code).fetch(new Request(`https://pokoj/${code}?nowy`, request)); if (answer.status !== 409) return answer; }
      return json({ why: 'zajete' }, 503);
    }
    const code = cleanCode(name); if (!code) return json({ why: 'kod' }, 404);
    return roomAt(env, code).fetch(new Request(`https://pokoj/${code}`, request));
  },
};
