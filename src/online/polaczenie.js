// Polaczenie z pokojem: jedno WebSocket, ktore po zerwaniu wraca samo z tym samym kluczem gracza.
import { PHYSICS } from '../core/tuning.js';

const HOME = 'https://halny.smakuwa.com', WAITS = [500, 1000, 2000, 4000, 4000, 4000, 8000, 8000]; // ms przed kolejna proba
const BEAT = 15000, DEAD = 8000; // co tyle ms pytamy, czy polaczenie zyje, i tyle czekamy na odpowiedz
const FINAL = { 4003: null, 4004: 'brak', 4009: 'okno', 4008: 'siec', 1000: 'koniec' }; // po tych kodach nie wracamy

/** Gdzie stoi serwer: tam, skad przyszla strona, a z pliku i z aplikacji na Maca pod stalym adresem. ?serwer= dziala tylko dla wlasnego komputera, do prob. */
export function serverOf(at = globalThis.location) {
  const own = new URLSearchParams(at.search).get('serwer'); if (own && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(own)) return own;
  return /(^|\.)smakuwa\.com$|^localhost$|^127\.0\.0\.1$/.test(at.hostname) && at.protocol.startsWith('http') ? at.origin : HOME;
}
/** Losowy klucz tej przegladarki. Po nim serwer poznaje gracza, ktory wraca, i nikomu go nie pokazuje. */
export const newKey = () => [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(36).padStart(2, '0')).join('');
/** Zaproszenie bez wchodzenia. -> { hill, seats, people, host, stage } albo { why } */
export async function peek(code) { try { const answer = await fetch(`${serverOf()}/api/pokoj/${code}`), card = await answer.json(); return answer.ok || card.why ? card : { why: 'siec' }; } catch { return { why: 'siec' }; } }

/** code: null zaklada nowy pokoj. who: { key, name, country, look, by }. on: { message(m), lost(), back(), closed(powod) } */
export function connect(code, who, on) {
  let ws = null, room = code, tries = 0, over = false, inside = false, beat = null, dead = null, again = null;
  const stop = () => { clearInterval(beat); clearTimeout(dead); clearTimeout(again); };
  const end = (why) => { if (over) return; over = true; stop(); on.closed(why); };
  function open() {
    let refused = null; const own = ws = new WebSocket(`${serverOf().replace(/^http/, 'ws')}/api/pokoj/${room ?? 'nowy'}`);
    const alive = () => { clearTimeout(dead); dead = null; };
    own.onopen = () => { own.send(JSON.stringify({ t: 'hello', physics: PHYSICS, ...who })); beat = setInterval(() => { if (own.readyState !== 1) return; own.send('ping'); dead ??= setTimeout(() => own.close(), DEAD); }, BEAT); };
    own.onmessage = ({ data }) => {
      alive(); if (data === 'pong' || own !== ws) return; let m; try { m = JSON.parse(data); } catch { return; }
      if (m.t === 'no') { refused = m.why; return; }
      if (m.t === 'room') { room = m.room.code; if (!inside) inside = true; else if (tries) on.back(); tries = 0; }
      on.message(m);
    };
    own.onclose = (e) => {
      clearInterval(beat); alive(); if (over || own !== ws) return;
      if (refused || e.code in FINAL) return end(refused ?? FINAL[e.code] ?? 'siec');
      if (!inside && serverOf() !== location.origin && !globalThis.__APLIKACJA) return end('poza'); // plik albo podglad: przegladarka nie wpuszcza na obcy serwer
      if (!inside || tries >= WAITS.length) return end('siec');
      if (!tries) on.lost(); again = setTimeout(open, WAITS[tries++]);
    };
  }
  open();
  return {
    send(m) { if (ws.readyState !== 1) return false; ws.send(JSON.stringify(m)); return true; },
    close() { if (over) return; over = true; stop(); try { if (ws.readyState === 1) ws.send('{"t":"bye"}'); ws.close(1000); } catch { /* juz zamkniete */ } },
    /** Do prob: zrywa polaczenie tak, jak robi to siec. */
    drop() { ws.close(4000); },
  };
}
