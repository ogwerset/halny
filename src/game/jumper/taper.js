// Dol nogawki przylega do buta. W modelu rura rozszerzala sie nad butem i kombinezon wygladal jak dres; na zdjeciach z zawodow nogawka zweza sie od kolana.
const CENTRE = 0.12, HALF = 0.046, FRONT = 0.036, BACK = -0.058, TOP = 0.52; // m w pozie stojacej: os i pol szerokosci cholewki z zapasem, jej przod i tyl; powyzej TOP nic sie nie zmienia
const ON = new Set(['suit', 'trim', 'black', 'bib']); // bib: naszywki leza na tej samej tkaninie
const ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const squeeze = (v, lo, hi, k) => (v > hi ? hi + (v - hi) * k : v < lo ? lo + (v - lo) * k : v);

/** Miejsce na kroju po zwezeniu. To, co siedzi w obrysie buta, zostaje na miejscu, wiec material nigdy nie wchodzi w but. -> [x, z] */
export function fitted(x, y, z) {
  if (y > TOP || y < 0) return [x, z];
  const k = 0.35 + 0.65 * ease(0.16, TOP, y), long = 1 + (k - 1) * ease(0.13, 0.22, y); // nad jezykiem buta przod nogawki dalej lezy na podbiciu
  return [squeeze(x, BACK, FRONT, long), Math.sign(z) * squeeze(Math.abs(z), CENTRE - HALF, CENTRE + HALF, k)];
}

/** Zweza nogawki wczytanego modelu razem z faldami (klucze ksztaltu to przesuniecia), zanim czesci zostana sklejone. */
export function taper(model) {
  const done = new Set();
  model.traverse((o) => {
    const g = o.geometry; if (!o.isSkinnedMesh || !ON.has(o.material.name) || done.has(g)) return; done.add(g);
    const p = g.attributes.position, moves = g.morphAttributes.position ?? [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), [X, Z] = fitted(x, y, z); if (X === x && Z === z && y > TOP) continue;
      for (const m of moves) { const [a, b] = fitted(x + m.getX(i), y + m.getY(i), z + m.getZ(i)); m.setX(i, a - X); m.setZ(i, b - Z); }
      p.setX(i, X); p.setZ(i, Z);
    }
    p.needsUpdate = true;
  });
}
