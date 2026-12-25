// Co slychac w tej chwili skoku i jak glosno. Czyste liczenie, bez WebAudio: gra je index.js, a sprawdza test.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Petle i ich dlugosc w sekundach; pliki maja po obu stronach zakladke (tools/dzwiek.py). */
export const LOOPS = { tor: 6, powietrze: 10, kombinezon: 5, szur: 5, las: 10, gwar: 13, ciag: 8, dzwonki: 9, trabki: 11 };
export const FILE = { las: 'powietrze' };
export const SHOTS = ['wybicie', 'ladowanie1', 'ladowanie2', 'ladowanie3', 'cialo1', 'cialo2', 'cialo3', 'trzask', 'deski', 'wiwat', 'brawa', 'jek'];
/** Jak blisko skoczka stoi mikrofon przy tej kamerze. */
const NEAR = { visor: 1, chase: 0.9, side: 0.8, tower: 0.55, runout: 0.5 };

/** state: { mode, view, rate, hill, fans: ilu kibicow (0-1), cheer: jak dobry byl skok (0-1) } -> { nazwa: [glosnosc, tempo, filtr dolnoprzepustowy w Hz] } */
export function mixOf(f, { mode, view, rate = 1, hill, fans = 1, cheer = 0 }) {
  const playing = mode !== 'menu' && mode !== 'table', v = playing ? f.speed : 0, flying = f.phase === 'flight', inrun = f.phase === 'inrun', down = f.phase === 'outrun';
  const near = NEAR[view] ?? 0.8, slow = 0.35 + 0.65 * clamp(rate), live = playing && rate > 0 ? 1 : 0, still = f.fall ? 0 : 1;
  const push = clamp(Math.abs(f.gust ?? 0) / 3 + Math.abs(f.rise ?? 0) / 2), skid = down && still ? Math.abs(Math.sin(f.swerve ?? 0)) * clamp(v / 7) : 0;
  const on = still * live * (inrun ? 1 : down && v > 0.5 ? 0.42 : 0), pace = clamp(v / 27, 0, 1.4), lean = clamp((f.load ?? 1) - 1, 0, 1); // w luku narty dociska do toru
  // ludzie: im dalej leci skoczek, tym glosniejsze "ooo", a po ladowaniu radosc niesie jeszcze trabki i dzwonki
  const far = flying && still ? ease(0.2, 1.02, f.x / hill.K) : 0, happy = down && still ? cheer : 0, quiet = playing ? 1 : mode === 'table' ? 0.8 : 0.5, close = inrun || f.phase === 'gate' ? 0.75 : 1;
  return {
    tor: [near * on * 0.95 * pace ** 1.5 * (1 + 0.35 * lean), slow * (0.62 + 0.5 * pace) * (1 - 0.12 * lean), 1800 + 11000 * pace * near],
    szur: [near * live * (0.5 * skid + (f.fall && f.phase !== 'flight' ? 0.5 * clamp((f.fall.speed ?? 0) / 14) * clamp(1 - (f.fall.up ?? 0) * 2.5) : 0)), slow * (0.8 + 0.3 * pace), 9000],
    powietrze: [near * live * (flying ? 1 : inrun ? 0.5 : 0.35) * 0.42 * clamp(v / 27, 0, 1.5) ** 2.2 * (1 + 0.7 * push) * (flying ? 0.45 + 0.55 * ease(0, 0.9, f.air ?? 1) : 1), slow * (0.75 + 0.35 * pace), 500 + (flying ? 5200 : 2600) * pace ** 1.5 * (1 + 0.6 * push) * near],
    kombinezon: [near * live * (flying ? 1 : inrun ? 0.18 : 0.1) * 0.17 * pace ** 2 * (0.6 + 1.2 * push + (f.fall ? 0.8 : 0)), slow * (0.7 + 0.4 * pace), 7000],
    las: [0.05 + 0.035 * clamp(Math.abs(f.wind ?? 0) / 2.5, 0, 2), 0.6 + 0.1 * clamp(Math.abs(f.wind ?? 0) / 3), 420 + 160 * clamp(Math.abs(f.wind ?? 0) / 2.5, 0, 2)],
    gwar: [fans * quiet * close * (0.20 + 0.16 * happy) * (1 - 0.35 * far), 1, 6500],
    ciag: [fans * live * 0.5 * far ** 1.4, 0.9 + 0.2 * far, 7000],
    dzwonki: [fans * quiet * (f.phase === 'gate' ? 0.10 : inrun ? 0.16 : flying ? 0.08 + 0.10 * far : 0.05 + 0.24 * happy), 1, 9000],
    trabki: [fans * quiet * (f.phase === 'gate' ? 0.05 : inrun ? 0.09 : flying ? 0.05 + 0.15 * far : 0.03 + 0.2 * happy), 1, 4200],
  };
}
/** Reakcja trybun na skok: nazwa dzwieku i glosnosc. */
export function reaction(cheer, fell) { return fell ? ['jek', 0.9] : cheer > 0.5 ? ['wiwat', 0.45 + 0.55 * cheer] : cheer > 0.24 ? ['brawa', 0.35 + 0.6 * cheer] : ['jek', 0.55]; }
/** Co peklo od poprzedniej klatki: narty (kazde pekniecie osobno), banda i lej. In: poprzedni stan i migawka -> [nowy stan, [[nazwa, glosnosc, tempo]]]. Cofniecie powtorki zeruje licznik bez dzwieku. */
export function breaksOf(was, f) {
  const now = { skis: f.fall?.broken?.filter(Boolean).length ?? 0, board: f.fall?.breach ? 1 : 0, pit: f.hole ? 1 : 0 }, out = [];
  if (now.skis > was.skis) out.push(['trzask', 0.95, now.skis > 1 ? 0.92 : 1.04]);
  if (now.board > was.board) out.push(['deski', clamp(f.fall.breach.v / 18, 0.6, 1), 1]);
  if (now.pit > was.pit) out.push(['cialo3', clamp(0.5 + f.hole.deep * 0.5, 0, 1), 0.6]);
  return [now, out];
}
/** Ktore ladowanie slychac: telemark klapie dwa razy, dwie nogi raz, a twarde ladowanie jest najciezsze. */
export const landingOf = (impact, how) => (impact > 5.2 ? 'ladowanie3' : how === 'parallel' ? 'ladowanie2' : 'ladowanie1');
