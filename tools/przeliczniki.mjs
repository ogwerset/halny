// Przeliczniki za wiatr i belke ta sama metoda, ktora licza je prawdziwe arkusze: skok na polowe miedzy K i HS, potem ten sam przy 3 m/s i z rozbiegu krotszego o 3 m. node tools/przeliczniki.mjs
import { HILLS } from '../src/core/hills.js';
import { factors } from '../src/core/scoring.js';
import { sheet } from '../tests/sheet.js';

for (const hill of HILLS) {
  const s = sheet(hill), now = factors(hill);
  console.log(hill.name.padEnd(14), `wzorcowy skok ${s.distance} m z belki ${s.gate}`.padEnd(38), `pod narty ${s.head.toFixed(1)} (gra ${now.head})`.padEnd(28), `w plecy ${s.tail.toFixed(1)} (gra ${now.tail.toFixed(1)})`.padEnd(28), `metr rozbiegu ${s.run.toFixed(1)} (gra ${(now.gate / hill.gateStep).toFixed(1)})`);
}
