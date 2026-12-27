// Maskotka sponsora: co robi po skoku i kiedy. Czyste liczenie z migawki skoku, wiec powtorka i kazdy ekran w pokoju pokazuja to samo; ruch liczy ruch-maskotki.js, a rysuje world/night/maskotka.js.
import { CHLUST, DOTYK, KONIEC, STOI, TRAFIA } from './ruch-maskotki.js';
import { siteOf } from './sites.js';

export { CHLUST, STOI, TRAFIA };
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); }, part = (x) => x - Math.floor(x);
export const REST = KONIEC - STOI; // s po zatrzymaniu skoczka, ktore dogrywaja sie do powtorki
/** Ile s i ile m zostalo do zatrzymania przy danej predkosci (m/s): hamowanie na wybiegu przebiega zawsze tak samo. */
const HAMUJE = [[0, 0, 0], [0.7, 0.09, 0.03], [2.2, 0.39, 0.46], [3.7, 0.69, 1.35], [5.05, 0.97, 2.6], [6.35, 1.27, 4.3], [7.4, 1.57, 6.4], [8.45, 1.87, 8.75], [9.45, 2.17, 11.45], [10.45, 2.47, 14.4], [11.55, 2.77, 17.7], [12.7, 3.07, 21.3], [13.85, STOI, 25.1]];
const zostalo = (v, n) => { for (let i = 1; i < HAMUJE.length; i++) if (v < HAMUJE[i][0]) { const a = HAMUJE[i - 1], b = HAMUJE[i], k = (v - a[0]) / (b[0] - a[0]); return a[n] + (b[n] - a[n]) * k; } return HAMUJE.at(-1)[n]; };

export const PROBA = { co: null, smaczek: undefined }; // narzedzia ustawiaja tu, co ma zrobic i ktory smaczek ma byc
/** Czy na tej skoczni ktos czeka na skoczka. */
export const czeka = (hill) => !!siteOf(hill).mascot;
const luck = (f, n) => part(Math.sin(f.distance * 12.9898 + f.impact * 78.233 + n * 37.7) * 43758.5453);
/** Co maskotka zrobi: przytuli ('uscisk', 'piatka' albo 'poslizg' z przytuleniem) albo 'oblewa' serem. Im lepszy skok, tym czesciej jest milo, ale pewnosci nie ma nigdy. Po upadku 'martwi' sie z daleka. */
export function zamiar(f, hill) {
  if (f.fall || f.phase === 'crash') return 'martwi'; if (PROBA.co) return PROBA.co;
  const far = (f.distance - hill.K) / (hill.HS - hill.K), chance = Math.min(0.9, Math.max(0.1, 0.45 + 0.42 * far + (f.landing === 'telemark' ? 0.08 : -0.12)));
  if (luck(f, 0) >= chance) return 'oblewa'; const how = luck(f, 1); return how < 0.45 ? 'uscisk' : how < 0.75 ? 'piatka' : 'poslizg';
}
/** Smaczek tego skoku, najwyzej jeden: 'gomolka' toczy sie za skoczkiem, 'mysz' przemyka z serem, a czesto (null) nie ma zadnego. Wybiera go sam skok, wiec powtorka i pokoj pokazuja to samo. */
export function smaczek(f, what) {
  if (!what || what === 'martwi' || f.phase !== 'outrun') return null; if (PROBA.smaczek !== undefined) return PROBA.smaczek;
  const x = luck(f, 2); return x < 0.35 ? (what === 'oblewa' ? null : 'gomolka') : x < 0.65 ? 'mysz' : null; // obok wiadra i plam sera gomolka juz sie nie miesci
}
/** Czy za skoczkiem toczy sie teraz gomolka. */
export const kolo = (f, what) => f.landedT > 0.3 && smaczek(f, what) === 'gomolka';
/** Zegar spotkania w sekundach: 0, gdy skoczek jeszcze jedzie szybko, STOI w chwili, gdy staje. rest: ile s juz stoi. */
export const zegar = (f) => (f.phase === 'outrun' && !f.fall && f.landedT > 1.6 ? STOI - zostalo(f.speed, 1) + (f.rest ?? 0) : 0);
/** Gdzie skoczek stanie (m), znane juz wtedy, gdy hamuje. */
export const stanie = (f) => f.x + zostalo(f.speed, 2);

/** Jak mocno trwa uscisk (0-1). */
export const uscisk = (t, what = 'uscisk') => (what === 'oblewa' ? 0 : smooth((t - DOTYK[what][0] + 0.25) / 0.35) * (1 - smooth((t - DOTYK[what][1]) / 0.4)));
/** Ile sera splynelo na skoczka (0-1). */
export const oblanie = (t) => smooth((t - TRAFIA) / 0.3);

/** Ile miejsca w kadrze trzeba obok skoczka: 0 (jest sam) do 1 (przytulanie) albo 1,5 (chlust z wiadra i poslizg). */
export const goscie = (f, hill) => { if (!czeka(hill) || f.fall) return 0; const what = zamiar(f, hill), t = zegar(f); return smooth((t - 1.8) / 1.5) * (what === 'uscisk' ? 1 : what === 'poslizg' ? 1.5 - 0.5 * smooth((t - 5) / 1) : 1.45); };

// --- gejzer ---
export const PO_UPADKU = 4; // s, ktore dogrywaja sie po upadku, zeby gejzer zdazyl wybuchnac i opasc
const ZMIERZCH = 3.4; // m/s: tak wolno sunie juz cialo, gdy ser wybucha pod nim
/** Ser pod sniegiem: tryska tam, gdzie cialo uderza, i drugi raz tam, gdzie sie zatrzymuje. */
export const tryska = (f, hill) => czeka(hill) && !!f.fall && f.fall.cause !== 'early' && f.phase === 'crash' && f.distance > 0;
export const lezy = (f) => f.speed < ZMIERZCH && f.landedT > 1.2;
/** Ile miejsca nad cialem trzeba w kadrze (0-1): rosnie, gdy cialo staje, a slup jest tuz-tuz. */
export const slup = (f, hill) => (tryska(f, hill) && lezy(f) ? smooth((ZMIERZCH - f.speed) / ZMIERZCH) : 0);

/** Stan spotkania w tej klatce (cialo: skoczek z jumper/body.js, wytryski: kiedy tryska ser spod sniegu, z gejzer.js), wspolny dla maskotki, ruchu skoczka i tkaniny jego stroju. what: numer, hug: uscisk, wet: ile sera na skoczku, age: s od trafienia. */
export const SPOTKANIE = { cialo: null, wytryski: null, what: null, hug: 0, wet: 0, age: 0, t: 0 };
/** Ten sam ser jako zmienna programu karty: ile i od jak dawna splywa. */
export const OBLANY = { value: [0, 0] };
export function spotkanie(f, hill, geyser = 0) {
  const what = f && czeka(hill) ? zamiar(f, hill) : null, t = what ? zegar(f) : 0;
  Object.assign(SPOTKANIE, { what, t, hug: what && what !== 'martwi' ? uscisk(t, what) : 0, wet: what === 'oblewa' ? oblanie(t) : 0 }); SPOTKANIE.age = SPOTKANIE.wet ? t - TRAFIA : 0;
  OBLANY.value[0] = Math.max(SPOTKANIE.wet, geyser > 0 ? smooth(geyser / 0.5) : 0); OBLANY.value[1] = Math.max(SPOTKANIE.age, geyser); return { what, t };
}
/** Skok sie skonczyl, a obraz plynie dalej: ta sama migawka, tylko czas idzie naprzod. */
export const postoj = (f, rest) => ({ ...f, t: f.t + rest, landedT: f.landedT + rest, rest });
/** Ile s obrazu dochodzi po koncu tego skoku. */
export const ileDogrywa = (f, hill) => (!czeka(hill) ? 0 : f.phase === 'outrun' && !f.fall ? REST : tryska(f, hill) ? PO_UPADKU : 0);
/** Dopisuje do nagrania postoj, zeby powtorka pokazala cale spotkanie albo caly gejzer. frames zmienia sie w miejscu. */
export function dogrywka(frames, hill) {
  const end = frames.at(-1), long = end ? ileDogrywa(end, hill) : 0; if (!long || (!end.fall && end.speed > 0.3)) return frames;
  const from = end.rest ?? 0, base = { ...end, t: end.t - from, landedT: end.landedT - from }; for (let r = from + 1 / 60; r <= long; r += 1 / 60) frames.push(postoj(base, r)); return frames;
}
