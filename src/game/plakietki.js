// Podpisy nad duchami: kazdy stoi nad swoim skoczkiem, a gdy dwa by na siebie zaszly, drugi idzie w gore. Sama geometria w ukladzie obrazu (-1 do 1), bez kamery i bez three.
const AIR = 1.06, KEEP = 1.14; // odstep miedzy podpisami; kto juz stoi wyzej, schodzi dopiero wtedy, gdy ma troche wiecej miejsca, wiec napis nie skacze tam i z powrotem

/**
 * list: [{ key, x, y: srodek podpisu, w, h: jego rozmiar, near: jak daleko od gracza }], most: ile podpisow najwyzej, up: Set kluczy podniesionych w poprzedniej klatce (funkcja go odswieza).
 * -> Map klucz -> nowe y. Kto nie dostal miejsca (za daleko od gracza albo poza obrazem), tego w niej nie ma.
 */
export function layOut(list, { most = 8, up = new Set() } = {}) {
  const inside = list.filter((e) => Math.abs(e.x) - e.w / 2 < 1 && e.y > -1.1 && e.y < 1.05).sort((a, b) => a.near - b.near).slice(0, most), out = new Map(), placed = [], raised = new Set();
  for (const e of inside.sort((a, b) => (a.key < b.key ? -1 : 1))) {
    const wide = up.has(e.key) ? KEEP : 1; let { y } = e, hit;
    while ((hit = placed.find((p) => Math.abs(p.x - e.x) < ((p.w + e.w) / 2) * AIR * wide && Math.abs(p.y - y) < ((p.h + e.h) / 2) * AIR * 0.999))) { y = hit.y + ((hit.h + e.h) / 2) * AIR; raised.add(e.key); }
    if (y > 1.05) continue; placed.push({ ...e, y }); out.set(e.key, y);
  }
  up.clear(); for (const k of raised) up.add(k); return out;
}
