// Serwer Halnego na Cloudflare. Pliki gry wychodza same (assets w wrangler.jsonc) i nie zuzywaja zapytan, a tu trafia tylko /api/.
import { cleanCode, newCode } from '../src/core/room.js';
import { PHYSICS } from '../src/core/tuning.js';
export { Pokoj } from './pokoj.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });
const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
/** Pokoje stoja i pisza tylko w Unii: obszar jest w wrangler.jsonc. Bez niego dziala tylko proba na wlasnym komputerze (tools/serwer.mjs), bo tam obszarow nie ma. */
const roomAt = (env, code) => { const rooms = env.OBSZAR ? env.POKOJE.jurisdiction(env.OBSZAR) : env.POKOJE; return rooms.get(rooms.idFromName(code)); };

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url), socket = request.headers.get('Upgrade') === 'websocket';
    // czy serwer zyje i czy ruch nie idzie okrezna droga: cf-worker dopisuje Cloudflare, gdy zapytanie przyszlo z innego programu na koncie
    if (pathname === '/api/stan') return json({ ok: true, physics: PHYSICS, przez: request.headers.get('cf-worker') });
    const [, , place, name] = pathname.split('/');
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
