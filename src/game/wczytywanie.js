// Ekran wczytywania: linia postepu ma ksztalt skoczni. Pierwszy raz stoi juz w index.html, zanim doczyta sie kod gry, a potem wraca, gdy trzeba poczekac na inna skocznie.
import { filesDone } from './assets.js';

/** Ile calej drogi zajmuje kazda czesc: kod gry, budowa skoczni i pliki. Ostatnie setne to pierwszy obraz na karcie. */
const SHARE = { code: 0.12, hill: 0.26, files: 0.6 };
const KEYS = ['keydown', 'keyup', 'pointerdown', 'click'];

export function createLoading(root = document.querySelector('#start')) {
  const part = { code: 1, hill: 0, files: 0 }, put = (q, text) => { const el = root.querySelector(q); if (el.textContent !== text) el.textContent = text; };
  let shown = 0, poll = 0, open = true;
  /** Postep tylko rosnie: nowe pliki dochodza w trakcie, a pasek nie moze sie cofac. */
  function draw(now, text) { shown = Math.max(shown, Math.min(1, now)); root.style.setProperty('--ile', shown); root.setAttribute('aria-valuenow', Math.round(shown * 100)); put('b', `${Math.round(shown * 100)}%`); if (text) put('i', text); }
  const all = () => { part.files = filesDone(); draw(SHARE.code * part.code + SHARE.hill * part.hill + SHARE.files * part.files * part.hill, part.hill < 1 ? 'Buduję skocznię' : part.files < 1 ? 'Wczytuję śnieg, las i skoczka' : 'Zaraz start'); };
  const stop = (e) => { if (open && e.isTrusted) { e.stopImmediatePropagation(); if (e.cancelable && e.type === 'keydown' && !e.metaKey && !e.ctrlKey) e.preventDefault(); } }; // pod spodem stoi menu, ktorego jeszcze nie widac
  for (const k of KEYS) addEventListener(k, stop, true);
  function hide() { if (!open) return; open = false; clearInterval(poll); root.classList.add('znika'); root.inert = true; }
  window.__poczatek?.();
  all(); poll = setInterval(all, 100);
  return {
    /** Budowa pierwszej skoczni, 0-1. */
    built(p) { part.hill = p; all(); },
    hide,
    /** Bez skoczka nie ma gry: zamiast paska stoi powod i przycisk. */
    failed() { clearInterval(poll); open = false; window.__klops?.(); },
    /** Czekanie na inna skocznie: jej nazwa zamiast opisu. */
    wait(name) { open = true; shown = 0; root.inert = false; root.classList.remove('znika'); root.classList.add('zmiana'); draw(0, name); },
    set: (p) => draw(p),
  };
}
