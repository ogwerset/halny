// Palety scen. Kolory i pogoda sa danymi, nie kodem.
export const THEMES = {
  mist:   { top: 0x5f7f8c, horizon: 0xe9dfcf, fog: 0xd3d6cf, far: 620, sun: 0xfff0d6, sunI: 2.1, amb: 1.5, snow: 0xf3f5f0, shade: 0xb9cbcf, tree: 0x2f5148, rock: 0x7f979b, accent: 0xff6a3d, sunPos: [-0.5, 0.7, 0.6], flakes: 500, stars: 0 },
  aurora: { top: 0x07122b, horizon: 0x1f5a66, fog: 0x17394a, far: 760, sun: 0xa9d8ff, sunI: 1.5, amb: 1.25, snow: 0xc9e2ee, shade: 0x6d9bb5, tree: 0x0f2c33, rock: 0x2c5262, accent: 0x5dffc0, sunPos: [0.4, 0.8, 0.6], flakes: 250, stars: 1, aurora: 1 },
  dusk:   { top: 0x2b2a5e, horizon: 0xff9d6b, fog: 0xb98795, far: 820, sun: 0xffe2cc, sunI: 1.9, amb: 1.5, sky: 0xc9c4f0, snow: 0xf3f0fa, shade: 0x9a97cf, tree: 0x2a2b4d, rock: 0x6a5f8f, accent: 0xffd23f, sunPos: [0.55, 0.42, -0.7], flakes: 200, stars: 0.35 },
  // wieczor pod masztami dla Kruczej Grani: look 'night' wlacza osobny zestaw czesci swiata z world/night/
  evening: { look: 'night', top: 0x2b2a5e, horizon: 0xff9d6b, fog: 0xb98795, far: 820, sun: 0xffe2cc, sunI: 1.9, amb: 1.5, sky: 0xc9c4f0, snow: 0xf3f0fa, shade: 0x9a97cf, tree: 0x2a2b4d, rock: 0x6a5f8f, accent: 0xffd23f, sunPos: [0.55, 0.42, -0.7], flakes: 140, stars: 0.35 },
  ember:  { top: 0x1d1024, horizon: 0xd1495b, fog: 0x6e3347, far: 800, sun: 0xffd9cd, sunI: 1.7, amb: 1.45, sky: 0xcdb2d6, snow: 0xf2e9f0, shade: 0x94759f, tree: 0x2b1626, rock: 0x4c2438, accent: 0x35e0d0, sunPos: [-0.5, 0.5, -0.6], flakes: 350, stars: 0.6 },
  day:    { top: 0x2f7fc4, horizon: 0xd9f0f7, fog: 0xc7e2ee, far: 1300, sun: 0xffffff, sunI: 2.6, amb: 1.45, snow: 0xffffff, shade: 0xa9cbe6, tree: 0x245446, rock: 0x7196b5, accent: 0xff3d6e, sunPos: [0.35, 0.8, 0.5], flakes: 120, stars: 0 },
};

/** Kolory fikcyjnych klubow: kombinezon i kask z dodatkami. */
export const CLUBS = {
  Kosy: { suit: '#d8485f', trim: '#1d2530' }, Fiord: { suit: '#2f6fd0', trim: '#f2f5f7' }, Lawa: { suit: '#f2b134', trim: '#7a1f2b' },
  'Żuraw': { suit: '#f4f1e8', trim: '#c2273d' }, Orlik: { suit: '#1fa97a', trim: '#13263a' }, Granit: { suit: '#7b8794', trim: '#e9c46a' },
  Zorza: { suit: '#6a4fd0', trim: '#5dffc0' }, Kojot: { suit: '#c9803a', trim: '#22303c' }, Halny: { suit: '#ff6a3d', trim: '#16324f' },
};
