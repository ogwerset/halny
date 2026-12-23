// Dokad prowadzi strzalka na klawiaturze: do najblizszej rzeczy lezacej w te strone.
const ASIDE = 3; // o ile gorzej liczy sie odsuniecie w bok niz odleglosc na wprost
const WRAP = 1e5;

const DIRS = { ArrowRight: ['l', 'r', 't', 'b', 1], ArrowLeft: ['l', 'r', 't', 'b', -1], ArrowDown: ['t', 'b', 'l', 'r', 1], ArrowUp: ['t', 'b', 'l', 'r', -1] };

/** Prostokaty { l, r, t, b }. -> numer nastepnego albo -1. W pionie z konca wraca sie na poczatek. */
export function toward(from, rects, code) {
  const [lo, hi, sideLo, sideHi, way] = DIRS[code], best = (a) => {
    let found = -1, least = Infinity;
    rects.forEach((r, i) => {
      if (r === from) return;
      const ahead = (r[lo] + r[hi] - a[lo] - a[hi]) / 2 * way, gap = way > 0 ? r[lo] - a[hi] : a[lo] - r[hi];
      if (ahead < 1 || gap < -Math.min(r[hi] - r[lo], a[hi] - a[lo]) / 2) return;
      const side = Math.max(0, r[sideLo] - a[sideHi], a[sideLo] - r[sideHi]), score = Math.max(0, gap) + side * ASIDE + Math.abs(r[sideLo] + r[sideHi] - a[sideLo] - a[sideHi]) * 0.02;
      if (score < least) { least = score; found = i; }
    });
    return found;
  };
  const next = best(from);
  return next >= 0 || lo === 'l' ? next : best({ ...from, t: from.t - way * WRAP, b: from.b - way * WRAP });
}
