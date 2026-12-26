// Maskotka sponsora: co robi po skoku i kiedy. Czyste liczenie z migawki skoku, wiec powtorka i kazdy ekran w pokoju pokazuja to samo; rysuje ja world/night/maskotka.js.
import { siteOf } from './sites.js';

const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
export const REST = 9; // s po zatrzymaniu skoczka, ktore dogrywa sie do powtorki
const NOTICE = 10, SEEN = 2; // m/s, od ktorych maskotka rusza, i ile s mija stad do zatrzymania

export const PROBA = { co: null }; // narzedzia ustawiaja tu, co ma zrobic
/** Czy na tej skoczni ktos czeka na skoczka. */
export const czeka = (hill) => !!siteOf(hill).mascot;
/** Co maskotka zrobi: 'tuli' albo 'oblewa' serem. Im lepszy skok, tym czesciej przytula, ale pewnosci nie ma nigdy. Po upadku 'martwi' sie z daleka. */
export function zamiar(f, hill) {
  if (PROBA.co) return PROBA.co;
  if (f.fall || f.phase === 'crash') return 'martwi';
  const far = (f.distance - hill.K) / (hill.HS - hill.K), chance = Math.min(0.9, Math.max(0.1, 0.45 + 0.42 * far + (f.landing === 'telemark' ? 0.08 : -0.12))), luck = Math.sin(f.distance * 12.9898 + f.impact * 78.233) * 43758.5453;
  return luck - Math.floor(luck) < chance ? 'tuli' : 'oblewa';
}
/** Zegar spotkania w sekundach: 0, gdy skoczek jeszcze jedzie szybko, 2 w chwili, gdy staje. rest: ile s juz stoi. */
export const zegar = (f) => (f.phase === 'outrun' && !f.fall && f.landedT > 1.6 ? Math.max(0, 1 - f.speed / NOTICE) * SEEN + (f.rest ?? 0) : 0);

export const DOBIEGA = { tuli: 3.1, oblewa: 2.9 }, CHLUST = 3.5, TRAFIA = CHLUST + 0.24; // s na zegarze spotkania
/** Jak mocno trwa uscisk (0-1). */
export const uscisk = (t) => smooth((t - 2.95) / 0.45) * (1 - smooth((t - 7.4) / 0.6));
/** Ile sera splynelo na skoczka (0-1). */
export const oblanie = (t) => smooth((t - TRAFIA) / 0.35);

/** Ile miejsca w kadrze trzeba obok skoczka: 0 (jest sam) do 1 (przytulanie) albo 1,5 (chlust z wiadra). */
export const goscie = (f, hill) => (czeka(hill) && !f.fall ? smooth((zegar(f) - 0.8) / 1.4) * (zamiar(f, hill) === 'tuli' ? 1 : 1.5) : 0);

/** Stan spotkania w tej klatce, wspolny dla maskotki, ruchu skoczka i tkaniny jego stroju. hug: uscisk, wet: ile sera na skoczku, age: s od trafienia. */
export const SPOTKANIE = { hug: 0, wet: 0, age: 0, t: 0 };
/** Ten sam ser jako zmienna programu karty: ile i od jak dawna splywa. */
export const OBLANY = { value: [0, 0] };
export function spotkanie(f, hill) {
  const what = f && czeka(hill) ? zamiar(f, hill) : null, t = what ? zegar(f) : 0;
  SPOTKANIE.t = t; SPOTKANIE.hug = what === 'tuli' ? uscisk(t) : 0; SPOTKANIE.wet = what === 'oblewa' ? oblanie(t) : 0; SPOTKANIE.age = SPOTKANIE.wet ? t - TRAFIA : 0;
  OBLANY.value[0] = SPOTKANIE.wet; OBLANY.value[1] = SPOTKANIE.age; return { what, t };
}
/** Skoczek juz stoi, a skok sie skonczyl: ta sama migawka, tylko czas plynie dalej. */
export const postoj = (f, rest) => ({ ...f, t: f.t + rest, landedT: f.landedT + rest, rest });
/** Dopisuje do nagrania postoj, zeby powtorka pokazala cale spotkanie. frames zmienia sie w miejscu. */
export function dogrywka(frames, hill) {
  const end = frames.at(-1); if (!end || !czeka(hill) || end.phase !== 'outrun' || end.fall || end.speed > 0.3) return frames;
  const from = end.rest ?? 0, base = { ...end, t: end.t - from, landedT: end.landedT - from }; for (let r = from + 1 / 60; r <= REST; r += 1 / 60) frames.push(postoj(base, r)); return frames;
}
