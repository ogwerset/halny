// Co slychac w tej chwili skoku i jak glosno. Czyste liczenie, bez WebAudio: gra je index.js, a sprawdza test.
export { reaction } from './trybuny.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Petle i ich dlugosc w sekundach; pliki maja po obu stronach zakladke (tools/dzwiek.py). */
export const LOOPS = { tor: 6, powietrze: 10, kombinezon: 5, szur: 5, las: 10, gwar: 13, ciag: 8, ziii: 7, ryk: 9, dzwonki: 9 };
/** Tla skoczni z miejsca.js: wczytuja sie dopiero tam, gdzie graja. */
export const BEDS = { wicher: 10, morze: 9, miasto: 9, smiglowiec: 5, huta: 9, chlewnia: 9, budowa: 5 };
export const FILE = { las: 'powietrze' };
export const SHOTS = ['wybicie', 'ladowanie1', 'ladowanie2', 'ladowanie3', 'cialo1', 'cialo2', 'cialo3', 'trzask', 'deski', 'start', 'stuk', 'oddech', 'wiwat', 'brawa', 'jek', 'hej', 'uuu', 'klask', 'beben', 'trabka', 'dzwonek', 'gwizd'];
/** Jak blisko skoczka stoi mikrofon przy tej kamerze. */
const NEAR = { visor: 1, chase: 0.9, side: 0.8, tower: 0.55, runout: 0.5 };

/** state: { mode, view, rate, hill, fans: ilu kibicow (0-1), cheer: jak dobry byl skok (0-1), near: jak blisko skoczka jest mikrofon (ucho.js; bez niego wedlug nazwy kamery), mood: nastroj z trybuny.js, place: opis z miejsca.js, t: czas, od ktorego faluje powietrze (0: rowno) }
 * -> { nazwa: [glosnosc, tempo, filtr dolnoprzepustowy w Hz] } */
export function mixOf(f, { mode, view, rate = 1, hill, fans = 1, cheer = 0, near = NEAR[view] ?? 0.8, mood = null, place = null, t = 0 }) {
  const playing = mode !== 'menu' && mode !== 'table', v = playing ? f.speed : 0, flying = f.phase === 'flight', inrun = f.phase === 'inrun', down = f.phase === 'outrun';
  const slow = 0.35 + 0.65 * clamp(rate), live = playing && rate > 0 ? 1 : 0, still = f.fall ? 0 : 1, tone = place?.run.tone ?? 1, zi = place?.fans.shout ?? 0, voice = place?.fans.pitch ?? 1;
  const push = clamp(Math.abs(f.gust ?? 0) / 3 + Math.abs(f.rise ?? 0) / 2), skid = down && still ? Math.abs(Math.sin(f.swerve ?? 0)) * clamp(v / 7) : 0;
  const on = still * live * (inrun ? 1 : down && v > 0.5 ? 0.42 : 0), pace = clamp(v / 27, 0, 1.4), lean = clamp((f.load ?? 1) - 1, 0, 1); // w luku narty dociska do toru
  // ludzie: im dalej leci skoczek, tym glosniejsze "ooo", a po ladowaniu radosc niesie jeszcze dzwonki
  const far = flying && still ? ease(0.2, 1.02, f.x / hill.K) : 0, happy = mood ? mood.joy : down && still ? cheer : 0, quiet = playing ? 1 : mode === 'table' ? 0.6 : 0, hum = mood?.hum ?? 1;
  // powietrze nigdy nie szumi rowno: gestnieje i rzednie w wolnych falach, w locie mocniej
  const wave = t ? 1 + (flying ? 0.38 : 0.12) * (0.55 * Math.sin(t * 1.9) + 0.45 * Math.sin(t * 3.7 + 1.3) + 0.35 * Math.sin(t * 0.61 + 2)) : 1;
  const swell = still * live * (mood?.swell ?? far ** 1.4), bend = voice * (0.84 + 0.3 * swell) * (0.5 + 0.5 * slow);
  return {
    tor: [near * on * 0.95 * pace ** 1.5 * (1 + 0.35 * lean), tone * slow * (0.62 + 0.5 * pace) * (1 - 0.12 * lean), (1800 + 11000 * pace * near) * (place?.run.cut ?? 1)],
    szur: [near * live * (0.5 * skid + (f.fall && f.phase !== 'flight' ? 0.5 * clamp((f.fall.speed ?? 0) / 14) * clamp(1 - (f.fall.up ?? 0) * 2.5) : 0)), slow * (0.8 + 0.3 * pace), 9000],
    powietrze: [near * live * (flying ? 1 : inrun ? 0.5 : 0.35) * 0.33 * wave * clamp(v / 27, 0, 1.5) ** 2.2 * (1 + 0.7 * push) * (flying ? 0.45 + 0.55 * ease(0, 0.9, f.air ?? 1) : 1), slow * (0.75 + 0.35 * pace), 500 + (flying ? 5200 : 2600) * pace ** 1.5 * (1 + 0.6 * push) * near * wave ** 1.5],
    kombinezon: [near * live * (flying ? 1 : inrun ? 0.18 : 0.1) * 0.17 * pace ** 2 * (0.6 + 1.2 * push + (f.fall ? 0.8 : 0)), slow * (0.7 + 0.4 * pace), 7000],
    las: [quiet && 0.04 + 0.035 * clamp(Math.abs(f.wind ?? 0) / 2.5, 0, 2), 0.6 + 0.1 * clamp(Math.abs(f.wind ?? 0) / 3), 420 + 160 * clamp(Math.abs(f.wind ?? 0) / 2.5, 0, 2)],
    gwar: [fans * quiet * hum * (0.24 + 0.1 * happy) * (1 - 0.45 * swell), 0.5 + 0.5 * voice, 6500],
    ciag: [fans * 0.95 * swell * (1 - 0.55 * zi), bend, 7000],
    ziii: [fans * 0.8 * swell * zi, bend, 8000],
    ryk: [fans ** 1.5 * live * 0.95 * (mood?.roar ?? 0), voice * (0.95 + 0.08 * (mood?.roar ?? 0)), 9000],
    dzwonki: [fans * quiet * (place?.fans.bells ?? 0.5) * (f.phase === 'gate' ? 0.05 : inrun ? 0.10 + 0.1 * swell : flying ? 0.16 + 0.28 * far : 0.03 + 0.34 * happy), 1, 9000],
  };
}
/** Co peklo od poprzedniej klatki: narty (kazde pekniecie osobno), banda i lej. In: poprzedni stan i migawka -> [nowy stan, [[nazwa, glosnosc, tempo]]]. Cofniecie powtorki zeruje licznik bez dzwieku. */
export function breaksOf(was, f) {
  const now = { skis: f.fall?.broken?.filter(Boolean).length ?? 0, board: f.fall?.breach ? 1 : 0, pit: f.hole ? 1 : 0, cap: f.fall?.cap ? 1 : 0 }, out = [];
  if (now.skis > was.skis) out.push(['trzask', 0.95, now.skis > 1 ? 0.92 : 1.04]);
  if (now.board > was.board) out.push(['deski', clamp(f.fall.breach.v / 18, 0.6, 1), 1]);
  if (now.pit > was.pit) out.push(['cialo3', clamp(0.5 + f.hole.deep * 0.5, 0, 1), 0.6]);
  if (now.cap > (was.cap ?? 0)) out.push(['stuk', 0.9, 0.62]);
  return [now, out];
}
/** Dzwieki tylko tej skoczni, na ktorej czeka maskotka. */
export const SEROWE = ['chlust', 'gejzer'];
/** Numery maskotki na zegarze spotkania: { numer: [[s, nazwa, glosnosc, tempo], ...] } */
const NUMERY = { uscisk: [[3.8, 'cialo1', 0.5, 0.62], [6.85, 'brawa', 0.5, 1]], piatka: [[4.14, 'klask', 1, 0.86], [4.15, 'cialo1', 0.3, 1.1]], poslizg: [[3.06, 'cialo3', 0.7, 0.7], [3.14, 'uuu', 0.6, 1.04], [5.84, 'cialo1', 0.5, 0.62], [6.3, 'brawa', 0.5, 1]], oblewa: [[4.44, 'chlust', 1, 1], [4.62, 'uuu', 0.6, 1]] };
/** Co zagra maskotka i ser od poprzedniej klatki. was: poprzedni stan, meet: { what, t } spotkania, bursts: chwile wytryskow albo null, now: zegar skoku. Cofniecie powtorki przestawia zegary bez dzwieku. */
export function cheeseOf(was, { what, t }, bursts, now) {
  const out = []; if (what === was.what && t > was.t && t - was.t < 0.5) for (const [at, ...sound] of NUMERY[what] ?? []) if (was.t < at && t >= at) out.push(sound);
  if (bursts && now >= was.now && now - was.now < 0.5) { const fresh = (at) => at !== null && was.now < at && now >= at; bursts.spurts.forEach((at, i) => { if (fresh(at) || (i === 0 && !was.fell)) out.push(['chlust', bursts.powers?.[i] ?? (i ? 0.75 : 1), 0.72 + 0.07 * (i % 3)]); }); if (fresh(bursts.main)) out.push(['gejzer', 1, 1], ['cialo3', 0.8, 0.45]); }
  return [{ what, t, now, fell: !!bursts }, out];
}
/** Ktore ladowanie slychac: telemark klapie dwa razy, dwie nogi raz, a twarde ladowanie jest najciezsze. */
export const landingOf = (impact, how) => (impact > 5.2 ? 'ladowanie3' : how === 'parallel' ? 'ladowanie2' : 'ladowanie1');
