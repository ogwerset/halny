// Wzory kombinezonow. Gladki bierze barwe gracza, pozostale maja wlasna i rysuje je jumper/cloth.js.
export const STROJE = [
  { id: 'gladki', name: 'Gładki' },
  { id: 'serowina', name: 'Serowina' },
];
export const strojOf = (id) => STROJE.find((m) => m.id === id) ?? STROJE[0];
