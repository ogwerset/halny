// Miejsce i architektura skoczni jako dane: teren wokol, na czym stoi rozbieg, domek, wieza sedziow, trybuny, bandy. Buduja to ground.js, night/towers.js i night/arena.js.
// Kazda skocznia ma wlasny typ budowli, jakie spotyka sie na swiecie; zadna nie jest kopia prawdziwego obiektu.

/** Brzeg stoku. off: ile m od bandy zaczyna sie zmieniac, span: na ilu m, rise: o ile m rosnie od razu, grow: ile m na kazdy nastepny metr, drop: jaka czesc wysokosci traci w strone doliny na odcinku reach. */
const SIDE = { off: 0, span: 26, rise: 4, grow: 0.2, drop: 0, reach: 90 };
const BASE = {
  /** lean: jak stromo rosnie grunt pod rozbiegiem. Malo: rozbieg stoi na wiezy, duzo: lezy na stoku, under m pod torem. back: teren za gora rozbiegu */
  lean: 0.36, back: 0.36, under: 1.25, left: SIDE, right: SIDE, bumps: 1, bowl: 16,
  /** crag: wysokosc zeber i zlebow na zboczach (m) */
  /** raw: skocznia usypana ze sniegu (waly zamiast band, bez schodow, telebimu i podestu), lumps: wysokosc zasp w dolinie w m */
  raw: false, lumps: 16,
  /** net: barwa siatki nad banda, lampy: lampy ostrzegawcze na bandach (world/night/lampy.js) */
  /** ui: barwy sponsora w interfejsie treningu, klasa na <html>: 'ser', 'pig' albo 'dzo' (ui/ser.css, ui/pig.css, ui/dzo.css) */
  ui: null,
  /** water: poziom wody wzgledem dna doliny, valley: poziom terenu za wybiegiem, cliff: barwa odslonietej sciany */
  water: null, valley: 14, crag: 0, cliff: [0.2, 0.19, 0.19], ice: 0,
  /** wall: z czego sa scianki, tint: ich barwa, print: barwa nazwy malowanej z boku (null: bez napisu), left/right: wysokosc scianek, skirt: jak nisko siega bok, steel: barwa konstrukcji */
  run: { style: 'slupy', wall: 'concrete', tint: '#e2dcd4', left: 0.62, right: 0.34, skirt: 0.7, steel: '#5c6670', print: '#1b3a5a' },
  house: 'domek', judges: 'wieza',
  /** Rzedy trybun po lewej i po prawej, cover: dach nad lewa */
  stands: [14, 14], cover: false,
  /** Barwy band: [tlo, napis] na zmiane; planks: zwykly plot z desek miedzy nadrukami */
  boards: { inks: [['#e9ecee', '#14304c'], ['#12331f', '#e6ebe4'], ['#e9ecee', '#a3231b'], ['#14304c', '#eef1f3'], ['#e9ecee', '#c25a1c'], ['#12331f', '#e6ebe4'], ['#e9ecee', '#1c5a38'], ['#a3231b', '#f2efe9']], planks: false, brands: ['termavik', 'nordrak', 'telvika', 'helvard', 'oknovar'] },
};

const OWN = {
  // mala, stara skocznia w lesie: rozbieg z desek polozony na stoku, chata z bali, plot zamiast band
  'mglawy-zleb': {
    lean: 0.95, back: 0.22, run: { style: 'kozly', wall: 'wood', tint: '#b8a083', skirt: 0.55, steel: '#6d5a45', print: null }, house: 'chata', judges: 'chata', stands: [0, 5],
    boards: { inks: [['#7a5c3e', '#f3ead9'], ['#e8e2d4', '#4a3421'], ['#2f5a3a', '#f0ead8'], ['#e8e2d4', '#8c2f22']], planks: true, brands: ['serowina', 'bankvara', 'kvikla', 'dachovar', 'pigsqueal'] },
  },
  // czerwona wieza z kratownic nad zamarznieta zatoka: z lewej stok spada prosto do wody
  sorholm: {
    lean: 0.1, back: -0.12, left: { off: 24, rise: 2, grow: 0, drop: 1, reach: 80 }, right: { rise: 7, grow: 0.3 }, bowl: 0, crag: 3, water: -7, valley: -24, cliff: [0.13, 0.14, 0.16],
    run: { style: 'krata', wall: 'paint', tint: '#a9342a', skirt: 0.5, steel: '#b03a2e', print: '#f4efe9' }, house: 'kabina', judges: 'stal', stands: [6, 12],
    boards: { inks: [['#0f2a47', '#eef4f7'], ['#eef4f7', '#0f2a47'], ['#a9342a', '#fff4ec'], ['#eef4f7', '#a9342a']], planks: false, brands: ['nordrak', 'enelvo', 'termavik', 'helvard', 'lumirra'] },
  },
  // duzy stadion: betonowa wieza na slupach i kryta trybuna
  'krucza-gran': { cover: true },
  // zbocze wulkanu: najdluzszy rozbieg wmurowany w stok z ciemnego kamienia, schron zamiast wiezy
  'monte-ceniza': {
    lean: 0.95, back: 0.3, left: { off: 18, rise: -2, grow: -0.05, drop: 0.75, reach: 170 }, right: { rise: 9, grow: 0.42 }, crag: 6, cliff: [0.11, 0.075, 0.07],
    run: { style: 'mur', wall: 'concrete', tint: '#8d7a70', left: 0.7, skirt: 2.6, steel: '#3c3431', print: '#d9c3a8' }, house: 'bunkier', judges: 'bunkier', stands: [10, 10],
    boards: { inks: [['#1d1716', '#e9a13b'], ['#c9501f', '#fff1e2'], ['#e9ddd0', '#5a1f14'], ['#5a1f14', '#f3dcc2']], planks: false, brands: ['bankvara', 'kafetora', 'lakukaracza', 'granvolt', 'dachovar'] },
  },
  // mamut w gorach: biale zebra i wielopietrowa glowica
  'wielki-orlik': {
    lean: 0.5, back: 0.5, left: { off: 6, span: 40, rise: 16, grow: 0.34 }, right: { rise: 6, grow: 0.24 }, crag: 9, cliff: [0.27, 0.27, 0.29],
    run: { style: 'zebra', wall: 'paint', tint: '#a3adb6', left: 0.7, skirt: 1.5, steel: '#aeb7bf', print: '#0b5aa6' }, house: 'korona', judges: 'szklo', stands: [18, 18],
    boards: { inks: [['#f2c530', '#1d2530'], ['#ffffff', '#0b5aa6'], ['#0b5aa6', '#ffffff'], ['#ffffff', '#c8321f'], ['#c8321f', '#ffffff']], planks: false, brands: ['paczkora', 'nordrak', 'termavik', 'kvikla', 'lakukaracza'] },
  },
  // urwisko: z lewej skalna sciana, z prawej przepasc, rozbieg wisi na linach z jednego pylonu
  przepasc: {
    lean: 0.24, back: 0.7, left: { off: 9, span: 26, rise: 58, grow: 0.7 }, right: { off: 20, rise: 0, grow: 0, drop: 0.85, reach: 130 }, bumps: 1.6, crag: 15, cliff: [0.29, 0.235, 0.2],
    run: { style: 'liny', wall: 'paint', tint: '#c9ced2', skirt: 0.95, steel: '#e2702a', print: '#d9621c' }, house: 'gondola', judges: 'polka', stands: [0, 10],
    boards: { inks: [['#e2702a', '#ffffff'], ['#23272d', '#f2f4f6'], ['#f2f4f6', '#23272d'], ['#23272d', '#e2702a']], planks: false, brands: ['dachovar', 'granvolt', 'dzokerek', 'oknovar', 'nordrak'] },
  },
  // zleb zamarznietego wodospadu: lodowa sciana tuz za bandami, rozbieg wyciety w lodzie
  lodospad: {
    lean: 0.95, back: 0.6, left: { off: 7, span: 17, rise: 46, grow: 0.5 }, right: { off: 34, span: 40, rise: 40, grow: 0.5 }, bumps: 1.3, crag: 9, cliff: [0.17, 0.18, 0.205], ice: 1,
    run: { style: 'lod', wall: 'ice', tint: '#bfe6f5', left: 1.05, skirt: 2, steel: '#7fa9bb', print: null }, house: 'lodowa', judges: 'polka', stands: [0, 8],
    boards: { inks: [['#0d3b4f', '#c9f3ff'], ['#d9f4fb', '#0d3b4f'], ['#13707e', '#eafcff'], ['#d9f4fb', '#13707e']], planks: false, brands: ['helvard', 'wodalia', 'kvikla', 'lumirra', 'enelvo'] },
  },
  // szkolna skocznia przy osiedlu: rozbieg usypany na zboczu, budka startera, niski plot
  'zajecza-gorka': {
    lean: 0.665, back: 0.2, under: 1.1, left: { off: 16, rise: 2, grow: 0.16 }, right: { off: 14, rise: 1.5, grow: 0.1 }, valley: 6, bowl: 5,
    run: { style: 'nasyp', wall: 'wood', tint: '#a88f70', left: 0.5, skirt: 0.8, steel: '#4d5a66', print: null }, house: 'budka', judges: 'chata', stands: [0, 4],
    boards: { inks: [['#2f4a6b', '#f1f4f6'], ['#f1f4f6', '#2f4a6b'], ['#c4252b', '#fff4ec'], ['#f1f4f6', '#c4252b']], planks: true, brands: ['kvikla', 'dzokerek', 'paczkora', 'bankvara', 'oknovar'] },
  },
  // dolina starej huty: rozbieg na ceglanym wiadukcie, wieza wyciagowa zamiast domku
  'hutniczy-garb': {
    lean: 0.28, back: 0.3, left: { off: 12, rise: 6, grow: 0.26 }, right: { off: 10, rise: 1, grow: 0.06 }, valley: 5, bowl: 6, cliff: [0.16, 0.14, 0.13],
    run: { style: 'luki', wall: 'concrete', tint: '#9c6a55', left: 0.66, skirt: 0.9, steel: '#3c4a4c', print: '#ecdcc8' }, house: 'baszta', judges: 'wieza', stands: [0, 9],
    boards: { inks: [['#3a2a24', '#e9c9a0'], ['#ecdcc8', '#5b2b1c'], ['#8c3a22', '#fbeedd'], ['#ecdcc8', '#24343a']], planks: false, brands: ['granvolt', 'dzokerek', 'dachovar', 'wodalia', 'kafetora'] },
  },
  // wzgorze nad miastem: biala wstega na dwoch rozwidlonych slupach i taras widokowy
  yukimine: {
    lean: 0.34, back: 0.42, left: { off: 10, span: 34, rise: 9, grow: 0.3 }, right: { off: 10, span: 34, rise: 5, grow: 0.2 }, valley: -26, bowl: 2, cliff: [0.17, 0.17, 0.18],
    run: { style: 'wstega', wall: 'paint', tint: '#dfe4e8', left: 0.66, skirt: 0.62, steel: '#e6eaed', print: '#c8281e' }, house: 'taras', judges: 'szklo', stands: [12, 6],
    boards: { inks: [['#ffffff', '#c8281e'], ['#c8281e', '#ffffff'], ['#1d2530', '#ffffff'], ['#ffffff', '#1d2530']], planks: false, brands: ['telvika', 'lumirra', 'kvikla', 'lakukaracza', 'fluvik'] },
  },
  // dolina letnia i zimowa skoczni: klejone drewno, drewniana latarnia na szczycie
  'velika-senca': {
    lean: 0.46, back: 0.55, left: { off: 10, span: 40, rise: 12, grow: 0.4 }, right: { off: 16, span: 36, rise: 4, grow: 0.16 }, crag: 7, valley: 4, bowl: 7, cliff: [0.3, 0.29, 0.28],
    run: { style: 'klejonka', wall: 'wood', tint: '#c49a6a', left: 0.7, skirt: 1.1, steel: '#3e464d', print: null }, house: 'latarnia', judges: 'stal', stands: [16, 14],
    boards: { inks: [['#1c5a38', '#f4efe2'], ['#f4efe2', '#1c5a38'], ['#d6b25a', '#20302a'], ['#f4efe2', '#a3231b']], planks: false, brands: ['oknovar', 'helvard', 'linjar', 'termavik', 'serowina'] },
  },
  // hala sponsora: rozbieg na klinie sera z dziurami, na gorze gomolka w czerwonym wosku, a na bandach tylko jedna marka
  'hala-serowina': {
    lean: 0.2, back: 0.24, left: { off: 12, span: 38, rise: 6, grow: 0.17 }, right: { off: 14, span: 34, rise: 1.5, grow: 0.09 }, bumps: 1.2, valley: 6, bowl: 5, cliff: [0.24, 0.22, 0.19],
    mascot: true, ui: 'ser', run: { style: 'klin', wall: 'paint', tint: '#f0b02a', left: 0.66, skirt: 0.62, steel: '#9a2616', print: '#7a1f12' }, house: 'gomolka', judges: 'wieza', stands: [0, 13],
    // title: sponsor tytularny zamiast zwyklego, tones: barwy pol na zmiane, hasla: pole i haslo z hasla.js, accents: druga barwa hasla zaleznie od tla
    boards: { inks: [['#9a2616', '#ffd84a'], ['#ffd84a', '#7a1f12']], planks: false, brands: ['serowina', 'serowina', 'serowina', 'serowina', 'serowina'], title: 'serowina', tones: [['#ffd84a', '#7a1f12'], ['#9a2616', '#ffd84a'], ['#fff3d2', '#7a1f12']], hasla: { 6: 'daleko' }, accents: { '#ffd84a': '#c4161c', '#9a2616': '#ffffff', '#fff3d2': '#c4161c' } },
  },
  // ferma sponsora na rowninie: rozbieg na rzedzie blaszanych silosow, na gorze glowica elewatora, w dolinie chlewnie i wytwornia pasz
  'pig-squeal': {
    lean: 0.12, back: 0.05, left: { off: 16, span: 40, rise: 2, grow: 0.05 }, right: { off: 16, span: 40, rise: 1, grow: 0.03 }, bumps: 0.6, valley: 3, bowl: 3, cliff: [0.22, 0.2, 0.17],
    ui: 'pig', run: { style: 'silosy', wall: 'paint', tint: '#eef1ef', left: 0.66, skirt: 0.7, steel: '#00573a', print: '#00573a' }, house: 'elewator', judges: 'szklo', stands: [0, 11],
    // barwa napisu null: znak w swoich kolorach; bar: tlo nazwy na belce
    boards: { inks: [['#00573a', '#ffffff'], ['#ffffff', '#00573a']], planks: false, brands: ['pigsqueal', 'pigsqueal', 'pigsqueal', 'pigsqueal', 'pigsqueal'], title: 'pigsqueal', tones: [['#ffffff', null], ['#00573a', '#ffffff'], ['#d9386a', '#ffffff']], hasla: { 3: 'trzoda', 6: 'przyrost' }, accents: { '#ffffff': '#d9386a', '#00573a': '#ff9dba', '#d9386a': '#ffd9e4' }, bar: '#00573a' },
  },
  // plac budowy sponsora: caly rozbieg na rusztowaniu, na gorze kontenery i dzwig ze znakiem, w dolinie rosnie osiedle
  'budowa-dzokerek': {
    lean: 0.19, back: 0.1, left: { off: 14, span: 34, rise: 3, grow: 0.07 }, right: { off: 12, span: 30, rise: 2, grow: 0.05 }, bumps: 0.7, valley: 5, bowl: 6, cliff: [0.24, 0.2, 0.16],
    ui: 'dzo', lampy: true, net: '#d9480a', run: { style: 'rusztowanie', wall: 'paint', tint: '#ff6a00', left: 0.66, skirt: 0.7, steel: '#1a1b1d', print: '#141414' }, house: 'kontenery', judges: 'baraki', stands: [10, 13],
    boards: { inks: [['#ff6a00', '#141414'], ['#141414', '#ff6a00']], planks: false, brands: ['dzokerek', 'dzokerek', 'dzokerek', 'dzokerek', 'dzokerek'], title: 'dzokerek', tones: [['#ff6a00', null], ['#141414', '#ff6a00', '#ffffff'], ['#eceeed', null, '#d3201f']], hasla: { 3: 'poziom', 6: 'glebiej' }, accents: { '#ff6a00': '#ffffff', '#141414': '#ffffff', '#eceeed': '#ff6a00' }, bar: '#141414' },
  },
  // norweski mamut w lesie: rozbieg lezy na zboczu na niskich stalowych ramach, wszystko z czarnego drewna
  stormvidda: {
    lean: 0.6, back: 0.34, left: { off: 12, span: 40, rise: 12, grow: 0.3 }, right: { off: 14, span: 36, rise: 5, grow: 0.2 }, crag: 2, water: -9, valley: -34, bowl: 0, cliff: [0.15, 0.15, 0.16],
    run: { style: 'ramy', wall: 'wood', tint: '#5b5049', left: 0.66, skirt: 0.85, steel: '#39424a', print: null }, house: 'skrzynia', judges: 'skrzynie', stands: [16, 16],
    boards: { inks: [['#14304c', '#f1f4f6'], ['#f1f4f6', '#a3231b'], ['#a3231b', '#ffffff'], ['#f1f4f6', '#14304c']], planks: false, brands: ['nordrak', 'telvika', 'fluvik', 'enelvo', 'linjar'] },
  },
  // skocznia ze sniegu na golym zboczu nad fiordem: nic nie stoi, rozbieg i prog sa usypane, zamiast band waly sniegu, wzdluz toru czerwony pas materialu
  frostafell: {
    raw: true, lumps: 3, lean: 0.577, back: 0.2, under: 0.46, left: { off: 18, span: 40, rise: 9, grow: 0.22 }, right: { off: 12, span: 44, rise: 4, grow: 0.12 }, bumps: 0.7, crag: 4.5, water: -64, valley: -96, bowl: 0, cliff: [0.1, 0.085, 0.075],
    run: { style: 'snieg', wall: 'paint', tint: '#e6edf4', left: 0.5, right: 0.16, skirt: 1.2, steel: '#a9b2ba', print: null }, house: 'platforma', judges: 'namiot', stands: [0, 0],
    boards: { inks: [['#f1f5f9', '#a3231b']], planks: false, brands: ['termavik', 'nordrak', 'helvard', 'enelvo', 'telvika'] },
  },
  // wiejska skocznia za pastwiskiem: rozbieg na nasypie obmurowanym na sucho, szopa startera, na zeskok patrzy sie z pawilonu
  mossbury: {
    lean: 0.6, back: 0.12, under: 0.95, left: { off: 14, span: 34, rise: 1.5, grow: 0.1 }, right: { off: 12, span: 34, rise: 0.8, grow: 0.05 }, valley: 4, bowl: 2, bumps: 0.8, cliff: [0.24, 0.22, 0.17],
    run: { style: 'murek', wall: 'wood', tint: '#8f8a78', left: 0.5, skirt: 0.7, steel: '#3c5a46', print: null }, house: 'szopa', judges: 'pawilon', stands: [0, 3],
    boards: { inks: [['#24483a', '#f2ead6'], ['#f2ead6', '#24483a'], ['#7a2430', '#f6ecd8'], ['#f2ead6', '#7a2430']], planks: true, brands: ['kafetora', 'paczkora', 'linjar', 'wodalia', 'pigsqueal'] },
  },
  // grzbiet ponad chmurami: samotna wieza z zebrami, po obu stronach nie ma nic
  'koniec-swiata': {
    lean: -0.16, back: -0.5, left: { off: 14, rise: -3, grow: -0.12, drop: 0.9, reach: 210 }, right: { off: 22, rise: -3, grow: -0.12, drop: 0.9, reach: 230 }, bowl: 0, crag: 17, cliff: [0.25, 0.24, 0.29],
    run: { style: 'pletwy', wall: 'paint', tint: '#c3c4cf', left: 0.7, skirt: 1.1, steel: '#d2d3dc', print: '#4a3fa8' }, house: 'dysk', judges: 'szklo', stands: [0, 6],
    boards: { inks: [['#f4f4f6', '#4a3fa8'], ['#4a3fa8', '#ffffff'], ['#f4f4f6', '#d6456b'], ['#1c1a33', '#f1c86a']], planks: false, brands: ['termavik', 'telvika', 'kafetora', 'helvard', 'paczkora'] },
  },
};

const cache = new WeakMap(), mix = (a, b) => ({ ...a, ...b });
/** Pelny opis miejsca. */
export function siteOf(hill) {
  if (!cache.has(hill)) { const o = OWN[hill.id] ?? {}; cache.set(hill, { ...BASE, ...o, left: mix(SIDE, o.left), right: mix(SIDE, o.right), run: mix(BASE.run, o.run), boards: mix(BASE.boards, o.boards) }); }
  return cache.get(hill);
}
