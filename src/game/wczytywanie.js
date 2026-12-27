// Ekran wczytywania: linia postepu ma ksztalt skoczni. Pierwszy raz stoi juz w index.html, zanim doczyta sie kod gry, a potem wraca, gdy trzeba poczekac na inna skocznie.
// Procent i napis mowia o tym, co naprawde teraz trwa. Ciekawostki i puls linii to sama animacja CSS przezroczystosci, wiec ruszaja sie takze wtedy, gdy karta graficzna zatrzyma strone na sekunde.
import { filesNow } from './assets.js';
import { num } from './ui/dom.js';

/** Ile calej drogi zajmuje kazda czesc: kod gry (tyle samo wpisane w index.html), budowa skoczni, pliki i karta graficzna. */
const SHARE = { code: 0.08, hill: 0.12, files: 0.5, card: 0.3 };
const KEYS = ['keydown', 'keyup', 'pointerdown', 'click'];
const HOLD = 800, TURN = 2200, STALL = 12000, GIVE = 30000; // ms: najkrocej jeden napis, co ile zmienia sie plik, o ktorym mowa, po ilu bez zadnych danych mowimy o sieci i po ilu dajemy przycisk

/** Czesci sceny z world/index.js -> co sie wlasnie buduje. */
const BUILDS = { niebo: 'Rozciągam niebo', maszty: 'Stawiam maszty ze światłem', śnieg: 'Usypuję zeskok', jodełki: 'Wtykam jodełki co pięć metrów', rozbieg: 'Układam tory na rozbiegu', stadion: 'Stawiam trybuny i bandy', okolica: 'Buduję okolicę', las: 'Sadzę las', ludzie: 'Otwieram bramy dla kibiców', telebim: 'Podłączam telebim', góry: 'Ustawiam góry' };
/** Foldery z public/assets -> co sie wlasnie pobiera. */
const LOADS = { skoczek: 'Skoczek zakłada kombinezon', las: 'Przywożę świerki', kibice: 'Kibice zajmują miejsca', snieg: 'Ratrak wyrównuje śnieg', skocznia: 'Mrożę tory najazdowe' };
const CARD = { compile: 'Mieszam farby na śnieg i niebo', wait: 'Mieszam farby na śnieg i niebo', draw: 'Zapalam światła i maluję cienie' };

/** Co napisac teraz: { text, more }. part: ile kazdej czesci za nami, name: czesc sceny, files: filesNow(), card: { state, done, of }, now: ms. Czyste liczenie, wiec sprawdza je test. */
export function statusOf({ part, name, files, card, quiet = 0, now = 0, local = false }) {
  if (part.hill < 1) return { text: BUILDS[name] ?? 'Buduję skocznię', more: '' };
  if (part.files < 1) {
    const mb = (b) => num(b / 1e6), more = local ? '' : `${mb(files.got)} z ${mb(files.all)} MB`; if (!local && quiet > STALL) return { text: 'Sieć stoi, czekam na resztę plików', more };
    const names = Object.keys(LOADS).filter((k) => files.open.includes(k)); return { text: names.length ? LOADS[names[Math.floor(now / TURN) % names.length]] : 'Rozpakowuję pliki', more };
  }
  if (part.card < 1) return { text: CARD[card?.state] ?? 'Budzę kartę graficzną', more: card?.of ? `${card.done} z ${card.of}` : '' };
  return { text: 'Zielone światło', more: '' };
}
export const shareOf = (part) => SHARE.code * part.code + SHARE.hill * part.hill + SHARE.files * part.files * (part.hill < 1 ? 0 : 1) + SHARE.card * part.card;

export function createLoading(root = document.querySelector('#start')) {
  const part = { code: 1, hill: 0, files: 0, card: 0 }, put = (q, text) => { const el = root.querySelector(q); if (el && el.textContent !== text) el.textContent = text; };
  let shown = 0, poll = 0, open = true, name = '', card = null, said = '', since = -HOLD, bytes = -1, fresh = 0;
  /** Postep tylko rosnie: nowe pliki dochodza w trakcie, a pasek nie moze sie cofac. */
  function draw(p) { shown = Math.max(shown, Math.min(1, p)); root.style.setProperty('--ile', shown); root.setAttribute('aria-valuenow', Math.round(shown * 100)); put('b', `${Math.round(shown * 100)}%`); }
  /** Napis zostaje chwile, zeby dalo sie go przeczytac. Liczby obok ida na biezaco. */
  function say({ text, more }, now, title = '') { if (text !== said) { if (now - since < HOLD) return; said = text; since = now; } put('i', title ? `${title}: ${text[0].toLowerCase()}${text.slice(1)}` : text); put('small', more); }
  /** Od pol minuty nic nie przyszlo: przycisk, ale czekanie trwa dalej, bo siec moze wrocic. */
  function retry(on) { let b = root.querySelector('p button'); if (!on) return b?.remove(); if (b) return; b = document.createElement('button'); b.textContent = 'Wczytaj od nowa'; b.onclick = () => location.reload(); root.querySelector('p').append(b); }
  function all() {
    const files = filesNow(), now = performance.now(); if (files.got !== bytes) { bytes = files.got; fresh = now; } part.files = part.card > 0 ? 1 : files.all ? files.got / files.all : 0; const quiet = part.hill === 1 && part.files < 1 ? now - fresh : 0;
    draw(shareOf(part)); say(statusOf({ part, name, files, card, quiet, now, local: !!window.__PLIKI }), now); retry(quiet > GIVE);
  }
  const stop = (e) => { if (open && e.isTrusted && e.target.localName !== 'button') { e.stopImmediatePropagation(); if (e.cancelable && e.type === 'keydown' && !e.metaKey && !e.ctrlKey) e.preventDefault(); } }; // pod spodem stoi menu, ktorego jeszcze nie widac
  for (const k of KEYS) addEventListener(k, stop, true);
  function hide() { if (!open) return; draw(1); open = false; clearInterval(poll); retry(false); root.classList.add('znika'); root.inert = true; }
  window.__poczatek?.();
  all(); poll = setInterval(all, 100);
  return {
    /** Budowa pierwszej skoczni, 0-1, i nazwa czesci, ktora wlasnie powstaje. */
    built(p, what = name) { part.hill = p; name = what; all(); },
    /** Karta graficzna sklada materialy i bierze tekstury: { state, done, of, part } z view.prepare. */
    warmed(at) { part.card = Math.max(0.001, at.part); card = at; all(); },
    hide,
    /** Bez skoczka nie ma gry: zamiast paska stoi powod i przycisk. */
    failed() { clearInterval(poll); open = false; window.__klops?.(); },
    /** Czekanie na inna skocznie: jej nazwa, a po niej to samo co przy starcie. */
    wait(title) { open = true; shown = 0; said = ''; since = -HOLD; root.inert = false; root.classList.remove('znika'); draw(0); put('i', title); put('small', ''); },
    /** at: { part, name, card } ze scenes.push */
    set(at, title) { draw(at.part); say(statusOf({ part: { hill: at.card || at.files || at.part >= 1 ? 1 : 0, files: at.files ? 0 : 1, card: at.part >= 1 ? 1 : 0 }, name: at.name, files: filesNow(), card: at.card, now: performance.now(), local: !!window.__PLIKI }), performance.now(), title); },
  };
}
