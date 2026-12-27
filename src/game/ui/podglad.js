// Podglad wybranej skoczni w menu: jej zdjecie na caly ekran stoi od razu, a pod nim buduje sie prawdziwa. Zdjecia robi tools/podglady.mjs z tej samej kamery, wiec zmiana na zywy obraz jest prawie niewidoczna.
const spot = (id, tall) => `${import.meta.env?.BASE_URL ?? './'}assets/podglady/${id}${tall ? '-pion' : ''}.webp`;
const FULL = 220; // ms: po tylu zdjecie zaslania juz cala scene (przejscie w plakat.css)

/** box: pusty element pod trescia menu. set(id): ta skocznia ma byc widac, null: prawdziwa juz stoi. */
export function createPreview(box, ahead = () => []) {
  const loaded = new Map(); let now = null, since = 0;
  const load = (id) => { const src = spot(id, innerHeight > innerWidth); if (!loaded.has(src)) { const im = new Image(); im.src = src; loaded.set(src, im.decode().then(() => src)); loaded.get(src).catch(() => loaded.delete(src)); } return loaded.get(src); };
  return {
    set(id) {
      if (id === now) return; now = id;
      if (!id) { since = 0; for (const im of box.children) { im.classList.remove('stoi'); setTimeout(() => im.remove(), 600); } return; }
      load(id).then((src) => {
        if (now !== id || !box.isConnected) return; const im = document.createElement('i'), old = [...box.children]; im.style.backgroundImage = `url("${src}")`; box.append(im); im.getBoundingClientRect(); im.classList.add('stoi'); since ||= performance.now();
        setTimeout(() => old.forEach((o) => o.remove()), FULL); for (const next of ahead(id)) load(next).catch(() => {});
      }).catch(() => {}); // bez zdjecia zostaje poprzednia skocznia, az stanie nowa
    },
    /** Zdjecie zaslania cala scene, wiec nie ma po co jej rysowac: karta i procesor ida w calosci na budowe nowej. */
    get covers() { return since > 0 && performance.now() - since > FULL; },
  };
}
