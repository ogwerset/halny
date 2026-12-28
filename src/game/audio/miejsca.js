// Czym jedna skocznia brzmi inaczej niz druga, jako dane: otoczenie, echo doliny, tory i kibice. Gra to index.js, a kibicow prowadzi trybuny.js.
/** echo: tail: s wybrzmiewania, back: powroty od scian [s, sila], wet: ile echa, bright: barwa ogona (0 las, 1 lod)
 * run: joint: co ile m narty stukaja o laczenie toru, knock: jak mocno, tone: tempo szumu torow, cut: jego barwa (stare deski glucho, ceramika jasno, lod syczy)
 * beds: tla w petli [plik, glosnosc, tempo, filtr w Hz, wind: ile glosniej przy wietrze, orbit: s jednego okrazenia (smiglowiec)]
 * calls: pojedyncze glosy [plik, co ile s od, do, glosnosc, tempo od, do]
 * fans: ile czego maja kibice (0-1), shout: 0 "ooo", 1 "ziii", pitch: wysokosc glosow, pulse: czym wybijaja rytm przez caly skok [plik, glosnosc], fire: fajerwerki po zwyciestwie */
const BASE = {
  echo: { tail: 1.1, back: [[0.11, 0.5], [0.19, 0.35], [0.34, 0.4], [0.52, 0.22], [0.83, 0.13]], wet: 0.3, bright: 0.25 },
  run: { joint: 3.2, knock: 0.5, tone: 1, cut: 1 }, beds: [], calls: [],
  fans: { horns: 0.6, bells: 0.4, drum: 0.4, claps: 0.4, whistles: 0.5, shout: 0, pitch: 1, pulse: null, fire: false },
};
const OWN = {
  // szkolna skocznia przy blokach: psy, dzwon z kosciola, garstka ludzi i dzieci, echo od scian blokow
  'zajecza-gorka': {
    echo: { tail: 0.45, back: [[0.17, 0.6], [0.31, 0.35]], wet: 0.24, bright: 0.3 }, run: { joint: 1.9, knock: 1, tone: 1.12, cut: 1.1 },
    calls: [['pies', 7, 20, 0.2, 0.94, 1.08], ['dzwon', 26, 55, 0.16, 1, 1], ['sowa', 30, 60, 0.07, 1, 1.05]], fans: { horns: 0.2, bells: 0.25, drum: 0, claps: 0.5, whistles: 0.4, pitch: 1.14 },
  },
  // mgla w swierkach: miekko i glucho, kruki, stare deski pod nartami
  'mglawy-zleb': {
    echo: { tail: 0.8, back: [[0.23, 0.2]], wet: 0.3, bright: 0.05 }, run: { joint: 2.3, knock: 1.1, tone: 0.86, cut: 0.55 },
    beds: [{ name: 'wicher', vol: 0.05, rate: 0.8, cut: 700, wind: 0.6 }], calls: [['kruk', 9, 24, 0.12, 0.9, 1.05], ['sowa', 18, 40, 0.1, 0.92, 1]], fans: { horns: 0.1, bells: 0.8, drum: 0, claps: 0.4, whistles: 0.3, pitch: 0.95 },
  },
  // dolina huty: buczenie hal, blacha w oddali, syrena, pociag towarowy, bebny
  'hutniczy-garb': {
    echo: { tail: 1.3, back: [[0.26, 0.55], [0.41, 0.4], [0.67, 0.25]], wet: 0.34, bright: 0.45 }, run: { joint: 2.8, knock: 0.9, tone: 0.94, cut: 0.8 },
    beds: [{ name: 'huta', vol: 0.3, rate: 1, cut: 1500, wind: 0 }], calls: [['pociag', 16, 40, 0.13, 0.85, 1], ['syrena', 28, 60, 0.09, 0.72, 0.72]], fans: { horns: 0.6, bells: 0.1, drum: 1, claps: 0.6, whistles: 0.9, pitch: 0.88, pulse: ['beben', 1.1] },
  },
  // zatoka: fale o brzeg, mewy, basowa syrena promu
  sorholm: {
    echo: { tail: 1.6, back: [[0.72, 0.16]], wet: 0.18, bright: 0.2 }, run: { joint: 3.4, knock: 0.6, tone: 1.08, cut: 1.25 },
    beds: [{ name: 'morze', vol: 0.24, rate: 0.9, cut: 5200, wind: 0.5 }], calls: [['mewa', 5, 15, 0.13, 0.9, 1.1], ['syrena', 24, 55, 0.2, 0.33, 0.36]], fans: { horns: 0.1, bells: 1.2, drum: 0.1, claps: 0.9, whistles: 0.3, pitch: 1.05 },
  },
  // miasto pod skocznia: szum ulic, pociag, niski dzwon swiatyni, kolatki i wielki beben
  yukimine: {
    echo: { tail: 0.9, back: [[0.2, 0.25], [0.45, 0.12]], wet: 0.2, bright: 0.4 }, run: { joint: 3.6, knock: 0.45, tone: 1.18, cut: 1.45 },
    beds: [{ name: 'miasto', vol: 0.26, rate: 0.95, cut: 1700, wind: 0 }], calls: [['dzwon', 14, 34, 0.24, 0.46, 0.5], ['pociag', 18, 42, 0.11, 1.05, 1.2]], fans: { horns: 0.05, bells: 0.1, drum: 0.9, claps: 1, whistles: 0.1, pitch: 1.12, pulse: ['klask', 0.75] },
  },
  // wielki wieczorny stadion: trabki, beben, gwizdy, a nad tym kruki z grani
  'krucza-gran': { run: { joint: 3.2, knock: 0.8, tone: 1, cut: 1 }, beds: [{ name: 'wicher', vol: 0.07, rate: 0.95, cut: 1200, wind: 0.8 }], calls: [['kruk', 8, 22, 0.15, 0.94, 1.06]], fans: { horns: 1, bells: 0.3, drum: 0.9, claps: 0.7, whistles: 0.9, fire: true } },
  // kaldera: ziemia mruczy, echo kraze po kraterze
  'monte-ceniza': {
    echo: { tail: 2.4, back: [[0.38, 0.4], [0.81, 0.3], [1.3, 0.2]], wet: 0.42, bright: 0.2 }, run: { joint: 3, knock: 0.8, tone: 0.88, cut: 0.7 },
    beds: [{ name: 'wicher', vol: 0.1, rate: 0.6, cut: 800, wind: 0.6 }], calls: [['grzmot', 8, 22, 0.55, 0.7, 0.95]], fans: { horns: 0.3, bells: 0, drum: 0.9, claps: 1, whistles: 1, pitch: 0.94, pulse: ['klask', 0.55], fire: true },
  },
  // mrozny poranek: dzwony z doliny, dzwonki, "ziii" i echo od wielkiej sciany
  'velika-senca': {
    echo: { tail: 1.9, back: [[0.62, 0.5], [1.24, 0.28], [1.86, 0.14]], wet: 0.4, bright: 0.3 }, run: { joint: 4, knock: 0.7, tone: 1.05, cut: 1.2 },
    beds: [{ name: 'wicher', vol: 0.05, rate: 1.05, cut: 1500, wind: 0.8 }], calls: [['dzwon', 12, 30, 0.2, 0.82, 0.86], ['kruk', 22, 50, 0.08, 1.05, 1.15]], fans: { horns: 0.4, bells: 1.2, drum: 0.1, claps: 0.4, whistles: 0.6, shout: 1, pitch: 1.05, fire: true },
  },
  // mamut w sloncu: smiglowiec telewizji krazy nad stadionem, morze ludzi
  'wielki-orlik': {
    echo: { tail: 1.5, back: [[0.48, 0.3], [0.97, 0.18]], wet: 0.28, bright: 0.3 }, run: { joint: 4.4, knock: 0.55, tone: 0.93, cut: 0.9 },
    beds: [{ name: 'smiglowiec', vol: 0.3, rate: 0.92, cut: 1900, wind: 0, orbit: 46 }, { name: 'wicher', vol: 0.06, rate: 1, cut: 1400, wind: 0.8 }], fans: { horns: 1.1, bells: 0.3, drum: 0.8, claps: 0.6, whistles: 0.8, shout: 0.35, pitch: 0.94, pulse: ['beben', 0.8], fire: true },
  },
  // urwisko: wiatr wyje w szczelinie, kazdy dzwiek wraca kilka razy, czasem poleci kamien
  przepasc: {
    echo: { tail: 2.6, back: [[0.36, 0.6], [0.73, 0.45], [1.1, 0.32], [1.5, 0.2]], wet: 0.5, bright: 0.25 }, run: { joint: 4.2, knock: 0.9, tone: 0.82, cut: 0.65 },
    beds: [{ name: 'wicher', vol: 0.15, rate: 0.82, cut: 2300, wind: 1 }], calls: [['kruk', 14, 34, 0.12, 0.78, 0.86], ['grzmot', 18, 45, 0.35, 1.5, 1.9]], fans: { horns: 0.4, bells: 0.7, drum: 0.2, claps: 0.3, whistles: 0.5, shout: 0.6, pitch: 0.9 },
  },
  // lodowa sciana: tafla strzela i spiewa, ogon jasny i dlugi, prawie nikogo
  lodospad: {
    echo: { tail: 3.2, back: [[0.29, 0.4], [0.58, 0.3], [0.9, 0.22]], wet: 0.55, bright: 0.9 }, run: { joint: 9, knock: 0.3, tone: 1.3, cut: 1.8 },
    beds: [{ name: 'wicher', vol: 0.11, rate: 1.3, cut: 3600, wind: 1 }], calls: [['lod', 4, 13, 0.3, 0.62, 1.15], ['lod', 11, 30, 0.42, 0.36, 0.5]], fans: { horns: 0.2, bells: 0.6, drum: 0, claps: 0.3, whistles: 0.4 },
  },
  // hala: owcze dzwonki, pies pasterski, dzwon z wioski, a trybuny ciagna z dzwonkami i bebnem
  'hala-serowina': {
    echo: { tail: 1.2, back: [[0.31, 0.35], [0.66, 0.2]], wet: 0.28, bright: 0.2 }, run: { joint: 3.5, knock: 0.6, tone: 0.97, cut: 1.1 },
    beds: [{ name: 'wicher', vol: 0.05, rate: 0.9, cut: 1100, wind: 0.8 }], calls: [['dzwonek', 1.6, 5, 0.1, 0.5, 0.72], ['pies', 13, 32, 0.12, 0.8, 0.9], ['dzwon', 30, 60, 0.1, 0.9, 0.95]], fans: { horns: 0.7, bells: 1.4, drum: 0.7, claps: 0.7, whistles: 0.7, pitch: 0.98, pulse: ['beben', 0.7], fire: true },
  },
  // ferma w dolinie: chlewnie slychac z daleka, co jakis czas chrumkniecie, a rzadziej prawdziwy pig squeal; blaszane silosy odbijaja glos jasno i krotko
  'pig-squeal': {
    echo: { tail: 0.8, back: [[0.14, 0.45], [0.29, 0.3], [0.57, 0.14]], wet: 0.26, bright: 0.5 }, run: { joint: 3.3, knock: 0.7, tone: 1.02, cut: 1.15 },
    beds: [{ name: 'chlewnia', vol: 0.12, rate: 0.96, cut: 1500, wind: 0 }, { name: 'wicher', vol: 0.04, rate: 0.9, cut: 1000, wind: 0.8 }], calls: [['chrum', 6, 16, 0.13, 0.86, 1.06], ['kwik', 18, 42, 0.11, 0.92, 1.1], ['pies', 26, 60, 0.07, 0.85, 0.95]], fans: { horns: 0.9, bells: 0.5, drum: 0.6, claps: 0.8, whistles: 0.8, pitch: 0.97, pulse: ['beben', 0.6], fire: true },
  },
  // plac budowy: silniki i stal w oddali, co chwile ktos cofa, mlotek na rusztowaniu, twarde echo od golego betonu
  'budowa-dzokerek': {
    echo: { tail: 1, back: [[0.19, 0.55], [0.33, 0.38], [0.61, 0.2]], wet: 0.32, bright: 0.55 }, run: { joint: 2.9, knock: 1, tone: 0.98, cut: 1.05 },
    beds: [{ name: 'budowa', vol: 0.2, rate: 1, cut: 1700, wind: 0 }, { name: 'wicher', vol: 0.05, rate: 0.95, cut: 1200, wind: 0.8 }], calls: [['cofanie', 12, 30, 0.07, 0.96, 1.04], ['mlotek', 7, 20, 0.12, 0.9, 1.1]], fans: { horns: 0.9, bells: 0.2, drum: 0.9, claps: 0.7, whistles: 1, pitch: 0.93, pulse: ['beben', 0.8], fire: true },
  },
  // las nad jeziorem: dzwonki, "ziii", echo wraca od lasu cicho i pozno
  stormvidda: {
    echo: { tail: 1.4, back: [[0.44, 0.28], [0.9, 0.16]], wet: 0.28, bright: 0.1 }, run: { joint: 4.2, knock: 0.7, tone: 0.98, cut: 0.95 },
    beds: [{ name: 'wicher', vol: 0.1, rate: 0.88, cut: 1000, wind: 1 }], calls: [['kruk', 16, 38, 0.1, 0.85, 0.95], ['sowa', 30, 65, 0.08, 0.85, 0.95]], fans: { horns: 0.5, bells: 1.5, drum: 0.5, claps: 0.5, whistles: 0.6, shout: 0.7, pitch: 0.97, fire: true },
  },
  // gola gora: wiatr, wlasne narty i nikogo
  frostafell: {
    echo: { tail: 2.2, back: [[0.92, 0.3], [1.6, 0.16]], wet: 0.3, bright: 0.35 }, run: { joint: 12, knock: 0.15, tone: 1.1, cut: 1.35 },
    beds: [{ name: 'wicher', vol: 0.18, rate: 1.1, cut: 2600, wind: 1 }], calls: [['mewa', 25, 60, 0.05, 0.8, 0.9], ['lod', 24, 60, 0.12, 0.4, 0.6]], fans: { horns: 0, bells: 0, drum: 0, claps: 0, whistles: 0 },
  },
  // angielska wies: dzwony z koscielnej wiezy, owce, pies, wrony i uprzejme brawa
  mossbury: {
    echo: { tail: 0.5, back: [[0.27, 0.22]], wet: 0.18, bright: 0.12 }, run: { joint: 1.7, knock: 1.1, tone: 1.02, cut: 0.75 },
    beds: [{ name: 'wicher', vol: 0.04, rate: 0.8, cut: 900, wind: 0.6 }], calls: [['dzwon', 9, 22, 0.2, 0.7, 0.98], ['kruk', 10, 26, 0.12, 1.05, 1.2], ['dzwonek', 6, 18, 0.06, 0.45, 0.6], ['pies', 20, 45, 0.1, 1, 1.12]], fans: { horns: 0.1, bells: 0.3, drum: 0, claps: 1, whistles: 0.1, pitch: 1.04 },
  },
  // ponad chmurami: rzadkie powietrze, sam wiatr i wlasny oddech, bez echa
  'koniec-swiata': {
    echo: { tail: 0.6, back: [], wet: 0.05, bright: 0.1 }, run: { joint: 6, knock: 0.7, tone: 0.8, cut: 0.8 },
    beds: [{ name: 'wicher', vol: 0.22, rate: 0.6, cut: 1500, wind: 1 }], fans: { horns: 0.1, bells: 0.5, drum: 0, claps: 0.3, whistles: 0.3 },
  },
};
const PLACES = {};
/** Pelny opis brzmienia skoczni. Skocznia bez wlasnego opisu brzmi jak stadion z BASE. */
export function placeOf(hill) {
  const own = OWN[hill.id] ?? {}; return PLACES[hill.id] ??= { ...BASE, ...own, echo: { ...BASE.echo, ...own.echo }, run: { ...BASE.run, ...own.run }, fans: { ...BASE.fans, ...own.fans }, giant: !!hill.giant };
}
/** Pliki potrzebne tylko tej skoczni: [petle, pojedyncze]. */
export const filesOf = (place) => [[...new Set(place.beds.map((b) => b.name))], [...new Set([...place.calls.map(([name]) => name), ...(place.fans.fire ? ['fajerwerk'] : [])])]];

/** Tla tej chwili: { nazwa: [glosnosc, tempo, filtr, strona] }. up: jak wysoko nad stadionem jest mikrofon (0-1), t: czas w s. */
export function bedsOf(place, f, { up = 0, t = 0 } = {}) {
  const out = {}, blow = Math.min(1.6, Math.abs(f.wind ?? 0) / 3 + Math.abs(f.gust ?? 0) / 4), sway = 1 + 0.35 * Math.sin(t * 0.31) + 0.2 * Math.sin(t * 0.83 + 1); // wiatr oddycha, wiec nigdy nie stoi w miejscu
  for (const b of place.beds) {
    const round = b.orbit ? (2 * Math.PI * t) / b.orbit : 0, close = b.orbit ? 0.35 + 0.65 * (0.5 + 0.5 * Math.cos(round)) ** 2 : 1;
    out[b.name] = [b.vol * (b.wind ? (1 - 0.45 * b.wind + 0.9 * b.wind * blow) * sway * (0.7 + 0.5 * up) : 1) * close, b.rate * (b.orbit ? 1 - 0.035 * Math.sin(round) : 1 + 0.05 * b.wind * (sway - 1)), b.cut * (b.orbit ? 0.5 + close : 1 + 0.5 * b.wind * blow), b.orbit ? 0.8 * Math.sin(round) : 0];
  }
  return out;
}

/** Glosy otoczenia: kazdy odzywa sie co jakis czas, za kazdym razem z innej strony i troche inaczej. step -> [{ name, vol, rate, pan }] */
export function createCalls(place, rng = Math.random) {
  const span = (a, b) => a + (b - a) * rng(), wait = place.calls.map(([, a, b]) => span(0.25 * a, 0.7 * b)); // pierwszy raz szybciej, zeby od razu bylo wiadomo, gdzie jestesmy
  return { step(dt) {
    const out = [];
    place.calls.forEach(([name, a, b, vol, low, high], i) => { if ((wait[i] -= dt) > 0) return; wait[i] = span(a, b); out.push({ name, vol: vol * span(0.6, 1.1), rate: span(low, high), pan: span(-0.9, 0.9) }); });
    return out;
  } };
}
