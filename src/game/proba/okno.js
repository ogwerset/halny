// Okienko z porownaniem liczb: Adam otwiera je na telefonie i widzi, czy wyszlo to samo, co na serwerze.
import { compare } from './liczby.js';
import wanted from './tasmy.json';

export function show() {
  const began = performance.now(), { all, same, exact, wrong } = compare(wanted.tapes, wanted.answers), each = (performance.now() - began) / all;
  const box = document.createElement('section'); box.className = 'perf';
  box.innerHTML = '<pre></pre><button>Zamknij</button>';
  box.firstChild.textContent = [same === all ? 'ZGADZA SIĘ' : 'NIE ZGADZA SIĘ', `Ten sam wynik: ${same} z ${all} skoków`, `Co do bitu: ${exact} z ${all}`, ...wrong, '', `Jeden skok: ${each.toFixed(0)} ms`, navigator.userAgent].join('\n');
  box.dataset.wynik = `${same}/${exact}/${all}`; box.lastChild.onclick = () => box.remove(); document.body.append(box);
}
