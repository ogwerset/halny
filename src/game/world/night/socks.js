// Rekaw wiatrowy: dokad ciagnie go wiatr i jak bardzo jest napelniony. Czyste liczenie, rysuje arena.js.
export const SOCK = { parts: 4, long: 0.62, wide: (i) => 0.29 - i * 0.045 };
const FULL = 3.2; // m/s, przy tylu rekaw staje prawie poziomo

/**
 * along: wiatr wzdluz stoku (+ pod narty, czyli w gore zeskoku), up: pionowy, slope: spadek stoku w radianach.
 * -> turn: obrot wokol pionu (0 = koniec rekawa w strone doliny), angles: kat kazdego czlonu wzgledem poziomu, ujemny = zwisa
 */
export function sockPose(along, up, slope, time = 0, seed = 0) {
  // wiatr wieje rownolegle do stoku: w poziomie maleje, a w pionie dochodzi kawalek wznoszenia
  const x = -along * Math.cos(slope), y = along * Math.sin(slope) + up, fast = Math.hypot(x, y), fill = Math.min(1, fast / FULL), calm = 1 - fill;
  const turn = (x < 0 ? Math.PI : 0) + Math.sin(time * 0.9 + seed * 2.1) * (0.12 + 0.5 * calm * calm) * (fast < 0.15 ? 2 : 1), aim = Math.atan2(y, Math.abs(x) + 1e-3);
  const angles = Array.from({ length: SOCK.parts }, (_, i) => {
    // ciezar materialu ciagnie w dol, najmocniej na pustym koncu
    const sag = (1 - fill ** 0.7) * (1.15 + i * 0.13) + 0.05 * i, hang = Math.min(1.5, sag), flap = Math.sin(time * (3 + 6 * fill) - i * 1.1 + seed) * (0.03 + 0.05 * fill * (i + 1) * 0.5);
    return aim * fill - hang + flap;
  });
  return { turn, angles };
}

/** Ustawia wierzcholki czlonu wedlug katow z atrybutu bend. */
export const SOCK_SHAPE = /* glsl */`
  { int n = int(part + .5); vec2 base = vec2(0.); float ang = bend.x;
    for (int i = 0; i < ${SOCK.parts}; i++) { ang = i == 0 ? bend.x : i == 1 ? bend.y : i == 2 ? bend.z : bend.w; if (i == n) break; base += vec2(cos(ang), sin(ang)) * ${SOCK.long.toFixed(2)}; }
    float c = cos(ang), s = sin(ang); transformed = vec3(base.x + transformed.x * c - transformed.y * s, base.y + transformed.x * s + transformed.y * c, transformed.z); }`;
