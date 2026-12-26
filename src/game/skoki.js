// Moje skoki: lista zapisana przez gracza. Skok to ruchy z core/tape.js, a obraz liczy sie z nich od nowa, wiec zajmuje od 1 kB (klawisze) do 60 kB (mysz i palec).
import { createSki, stepSki } from '../core/ski.js';
import { frameOf } from '../core/frame.js';
import { hillById } from '../core/hills.js';
import { checkTape, playTape } from '../core/tape.js';
import { DT } from '../core/tuning.js';
import { app } from './store.js';

const KEY = 'halny-skoki-v1', SHOW = 4; // co ile krokow fizyki migawka: 60 na sekunde
export const MOST = 40; // skokow: przegladarka daje stronie ok. 5 MB

/** Sredni wiatr w locie z klatek skoku: [wzdluz stoku (+ pod narty), w gore, w bok], m/s; null, gdy lotu nie bylo. */
export function airOf(frames) {
  const fly = frames.filter((f) => f.phase === 'flight'); if (!fly.length) return null;
  return ['wind', 'windUp', 'windSide'].map((k) => Math.round(fly.reduce((sum, f) => sum + (f[k] ?? 0), 0) / fly.length * 100) / 100);
}
/** Warunki, w ktorych skok powstal: sredni wiatr, sila wlasnego wiatru (null: pogoda skoczni) i czy byly zniszczenia. */
export const termsOf = ({ tape, air = null }) => ({ air, force: tape.wind.custom ? (tape.wind.custom.wild?.on ? (tape.wind.custom.wild.mad ? 'ultra' : 'mocny') : 'zwykly') : null, ruin: Object.values(tape.ruin ?? {}).some(Boolean) });
/** Skok do listy. Wyglad skoczka i wynik sa zapisane obok ruchow, bo gracz moze pozniej zmienic stroj, a noty zaleza od konkursu. */
export const jumpOf = (tape, r, { name, look, bib = null, yellow = false, kind, place = null, mood = null, air = null, at = Date.now() }) => ({ id: `${at.toString(36)}-${Math.round(r.distance * 10)}`, at, name, look, bib, yellow, kind, place, mood, air, distance: r.distance, total: r.total, fall: !!r.fall, tape });
const whole = (it) => !!it && typeof it.id === 'string' && Number.isFinite(it.distance) && Number.isFinite(it.total) && Number.isFinite(it.at) && !!it.look && Array.isArray(it.tape?.moves);
export function read(json) { try { const all = JSON.parse(json); return Array.isArray(all) ? all.filter(whole).slice(0, MOST) : []; } catch { return []; } }
/** Czego nie da sie juz odtworzyc: po zmianie fizyki te same ruchy daja inny skok. null, gdy wszystko gra. */
export const stale = (it) => checkTape(it.tape);
export const hillOf = (it) => hillById(it.tape.hill);

/** Klatki powtorki policzone z ruchow. -> { jump: stan po skoku, frames } */
export function framesOf(tape) {
  const ski = createSki(), frames = []; let n = 0;
  const jump = playTape(tape, (s) => { stepSki(ski, s, DT); if (++n % SHOW === 0 || n === tape.steps) frames.push(frameOf(s, ski)); });
  return { jump, ski, frames };
}

export function createJumps() {
  let list; try { list = read(app() ? app().skoki : localStorage.getItem(KEY)); } catch { list = []; }
  /** -> czy sie zapisalo; pelna pamiec przegladarki nie moze zepsuc gry ani tego, co juz jest na liscie */
  const keep = (next) => { const json = JSON.stringify(next); try { if (app()) window.webkit.messageHandlers.skoki.postMessage(json); else localStorage.setItem(KEY, json); } catch { return false; } list = next; return true; };
  return {
    get list() { return list; }, get full() { return list.length >= MOST; },
    has: (id) => list.some((it) => it.id === id),
    add: (it) => list.length < MOST && keep([it, ...list]),
    remove: (id) => keep(list.filter((it) => it.id !== id)),
  };
}
