// Wyglad skoczni jako dane: niebo, swiatlo, mgla, gory, las. Silnik obrazu jest jeden (world/night/), a skocznie roznia sie tylko tym plikiem.
// Kolory nieba i swiatla to jasnosci w scenie (przed przyslona z exposure), nie kolory na ekranie. Czego brakuje w opisie, bierze sie z BASE.

const BASE = {
  /** Maszty z lampami. Bez nich swieci samo slonce albo ksiezyc. */
  masts: true,
  /** dir: skad swieci (z ujemne = z lewej strony skoczka), color: barwa razem z moca */
  sun: { dir: [0.2, 0.62, -0.76], color: [0, 0, 0] },
  sky: { zenith: [0.011, 0.0135, 0.02], horizon: [0.042, 0.04, 0.043], cloud: [0.055, 0.058, 0.062], cover: 0.45, glow: [0.03, 0.021, 0.013], glowDir: [0.96, 0, 0.28], stars: 0, aurora: 0, disk: 0 },
  /** Ile swiatla nieba dochodzi tam, gdzie nie siegaja lampy: 0,04 noc, 1 dzien */
  open: 0.04,
  /** Swiatlo nieba na drzewach i ludziach */
  ambient: [0.11, 0.115, 0.125],
  /** Odbicia: niebo i snieg wokol, w tej samej mierze co sky */
  around: { sky: [0.03, 0.033, 0.04], low: [0.05, 0.052, 0.056], snow: [0.55, 0.55, 0.56] },
  fog: { color: [0.021, 0.025, 0.031], density: 0.0016, sun: [0, 0, 0] },
  haze: 0.000007, exposure: 0.54,
  /** Jak ciemno robi sie za bandami: 1 noc, 0 dzien */
  veil: 0.72,
  /** Listwa na rozbiegu i swiatlo w oknach */
  led: 1, window: [0.95, 0.68, 0.42],
  /** high: wysokosc szczytow w m, rough: poszarpanie, trees: do jakiej wysokosci siega las, clouds: poziom morza chmur nad dnem doliny, sea: jego barwa */
  peaks: { high: 420, rough: 0.55, trees: 220, light: [0.021, 0.025, 0.034], drop: 0, clouds: null },
  /** Latarnie, okna i iluminacja w okolicy: 0 dzien, 1 wieczor */
  lights: 1,
  forest: { dense: 1, tone: 1 },
  flakes: 140,
};

/** Skocznia -> to, czym rozni sie od BASE. */
const OWN = {
  // mglisty poranek w swierkach: swiatlo z kazdej strony, dalsze drzewa gina w bieli
  'mglawy-zleb': {
    masts: false, sun: { dir: [0.42, 0.44, 0.7], color: [1.5, 1.38, 1.2] },
    sky: { zenith: [0.62, 0.68, 0.74], horizon: [0.94, 0.93, 0.89], cloud: [0.8, 0.82, 0.84], cover: 0.5, glow: [0.5, 0.4, 0.26], glowDir: [0.42, 0.44, 0.7] },
    open: 1, ambient: [1.5, 1.6, 1.7], around: { sky: [0.8, 0.84, 0.88], low: [0.9, 0.9, 0.88], snow: [0.8, 0.82, 0.84] },
    fog: { color: [0.84, 0.87, 0.9], density: 0.0058, sun: [0.55, 0.4, 0.22] }, haze: 0, exposure: 0.74, veil: 0, led: 0.25, window: [0.5, 0.36, 0.22],
    lights: 0.15, peaks: { high: 260, rough: 0.35, trees: 400, light: [0.8, 0.84, 0.88] }, forest: { tone: 1.7 }, flakes: 420,
  },
  // czysta noc nad zatoka: maszty, gwiazdy i zorza
  sorholm: {
    sun: { dir: [-0.3, 0.6, -0.74], color: [0.05, 0.075, 0.11] },
    sky: { zenith: [0.004, 0.009, 0.021], horizon: [0.018, 0.042, 0.052], cloud: [0.02, 0.035, 0.042], cover: 0.15, glow: [0.03, 0.03, 0.02], stars: 1, aurora: 1 },
    ambient: [0.1, 0.21, 0.2], around: { sky: [0.02, 0.09, 0.075], low: [0.04, 0.1, 0.09], snow: [0.5, 0.56, 0.58] },
    fog: { color: [0.012, 0.03, 0.036], density: 0.0009 }, open: 0.16,
    peaks: { high: 520, rough: 0.8, trees: 130, light: [0.03, 0.07, 0.072] }, flakes: 60, forest: { dense: 0.42 },
  },
  'krucza-gran': {},
  // zmierzch nad kaldera: resztka czerwieni za graniami, fiolet nad glowa, maszty juz swieca
  'monte-ceniza': {
    sun: { dir: [0.8, 0.12, -0.59], color: [0.5, 0.2, 0.13] },
    sky: { zenith: [0.034, 0.03, 0.082], horizon: [0.5, 0.2, 0.13], cloud: [0.34, 0.12, 0.11], cover: 0.75, glow: [1.1, 0.42, 0.14], glowDir: [0.85, 0.05, -0.5], stars: 0.35 },
    open: 0.2, ambient: [0.3, 0.24, 0.34], around: { sky: [0.12, 0.08, 0.15], low: [0.42, 0.2, 0.16], snow: [0.56, 0.53, 0.58] },
    fog: { color: [0.135, 0.075, 0.095], density: 0.0011, sun: [0.3, 0.11, 0.05] }, haze: 0.000006, exposure: 0.49, veil: 0.75,
    peaks: { high: 720, rough: 0.62, trees: 220, light: [0.085, 0.062, 0.1] }, flakes: 160, forest: { dense: 0.45 },
  },
  // wielki mamut w pelnym sloncu. Slonce stoi za kamera z boku, jak na transmisjach: las i skoczek sa oswietlone od frontu
  'wielki-orlik': {
    masts: false, sun: { dir: [0.24, 0.6, 0.72], color: [5.3, 4.95, 4.4] },
    sky: { zenith: [0.115, 0.27, 0.62], horizon: [0.8, 1.02, 1.24], cloud: [1.5, 1.52, 1.55], cover: 0.35, glow: [0.7, 0.62, 0.5], glowDir: [0.24, 0.6, 0.72], disk: 1 },
    open: 1, ambient: [0.95, 1.12, 1.36], around: { sky: [0.36, 0.48, 0.7], low: [0.74, 0.84, 0.95], snow: [1.25, 1.24, 1.24] },
    fog: { color: [0.55, 0.74, 0.98], density: 0.0011, sun: [0.3, 0.26, 0.18] }, haze: 0, exposure: 0.56, veil: 0, led: 0, window: [0.05, 0.07, 0.09],
    lights: 0, peaks: { high: 1250, rough: 0.95, trees: 300, light: [0.46, 0.6, 0.8] }, forest: { dense: 0.5, tone: 2 }, flakes: 0,
  },
  // urwisko w ostatnim sloncu: dlugie cienie, zloto na szczytach, blekit w dolinie
  przepasc: {
    masts: false, sun: { dir: [0.34, 0.46, 0.76], color: [5.6, 3.9, 2.45] },
    sky: { zenith: [0.09, 0.15, 0.36], horizon: [0.98, 0.7, 0.52], cloud: [1.25, 0.7, 0.5], cover: 0.6, glow: [1.3, 0.72, 0.3], glowDir: [0.34, 0.46, 0.76], disk: 1 },
    open: 1, ambient: [0.72, 0.78, 1.02], around: { sky: [0.32, 0.38, 0.56], low: [0.8, 0.66, 0.56], snow: [1, 0.92, 0.9] },
    fog: { color: [0.54, 0.54, 0.66], density: 0.0009, sun: [0.75, 0.42, 0.18] }, haze: 0, exposure: 0.56, veil: 0, led: 0.4, window: [0.9, 0.6, 0.32],
    lights: 0.22, peaks: { high: 1400, rough: 1, trees: 360, light: [0.3, 0.34, 0.52] }, forest: { dense: 0.35, tone: 2.6 }, flakes: 40,
  },
  // niebieska godzina nad osiedlem: niebo jeszcze swieci, w oknach juz jasno
  'zajecza-gorka': {
    sun: { dir: [-0.5, 0.5, -0.7], color: [0.05, 0.07, 0.12] },
    sky: { zenith: [0.03, 0.055, 0.14], horizon: [0.2, 0.23, 0.34], cloud: [0.13, 0.14, 0.21], cover: 0.5, glow: [0.42, 0.24, 0.13], glowDir: [0.7, 0.05, -0.7], stars: 0.25 },
    open: 0.2, ambient: [0.2, 0.25, 0.38], around: { sky: [0.07, 0.1, 0.2], low: [0.19, 0.21, 0.3], snow: [0.55, 0.57, 0.62] },
    fog: { color: [0.075, 0.09, 0.14], density: 0.0014, sun: [0.12, 0.07, 0.04] }, exposure: 0.52, veil: 0.6,
    peaks: { high: 230, rough: 0.35, trees: 330, light: [0.05, 0.065, 0.11] }, flakes: 200, forest: { dense: 0.8 },
  },
  // pochmurny dzien w dolinie huty: niskie chmury, sypie, w halach pali sie swiatlo
  'hutniczy-garb': {
    masts: false, sun: { dir: [0.35, 0.72, 0.6], color: [0.72, 0.7, 0.68] },
    sky: { zenith: [0.42, 0.45, 0.5], horizon: [0.66, 0.66, 0.67], cloud: [0.56, 0.57, 0.6], cover: 0.8, glow: [0.16, 0.12, 0.08], glowDir: [0.35, 0.5, 0.6] },
    open: 1, ambient: [1.05, 1.1, 1.2], around: { sky: [0.56, 0.59, 0.64], low: [0.64, 0.64, 0.65], snow: [0.8, 0.81, 0.83] },
    fog: { color: [0.6, 0.62, 0.66], density: 0.0031, sun: [0.06, 0.05, 0.04] }, haze: 0, exposure: 0.8, veil: 0, led: 0.4, window: [1.1, 0.72, 0.36],
    lights: 0.4, peaks: { high: 340, rough: 0.4, trees: 330, light: [0.56, 0.59, 0.64] }, forest: { tone: 1.5, dense: 0.85 }, flakes: 380,
  },
  // zimowe popoludnie na hali: niskie, miodowe slonce, dlugie cienie, w bacowkach juz pala
  'hala-serowina': {
    masts: false, sun: { dir: [0.46, 0.4, 0.79], color: [5.5, 4.35, 2.95] },
    sky: { zenith: [0.12, 0.27, 0.6], horizon: [0.94, 0.93, 0.9], cloud: [1.5, 1.3, 1.05], cover: 0.4, glow: [1.15, 0.78, 0.36], glowDir: [0.46, 0.4, 0.79], disk: 1 },
    open: 1, ambient: [0.84, 0.9, 1.06], around: { sky: [0.36, 0.44, 0.6], low: [0.86, 0.76, 0.62], snow: [1.1, 1.03, 0.96] },
    fog: { color: [0.6, 0.71, 0.86], density: 0.0009, sun: [0.62, 0.42, 0.2] }, haze: 0, exposure: 0.56, veil: 0, led: 0.2, window: [0.9, 0.6, 0.3],
    lights: 0.2, peaks: { high: 520, rough: 0.5, trees: 300, light: [0.47, 0.57, 0.75] }, forest: { dense: 0.34, tone: 2.3 }, flakes: 30,
  },
  // rozowy zimowy zmierzch nad lasem i jeziorem: maszty juz swieca, sypie drobny snieg
  stormvidda: {
    sun: { dir: [0.78, 0.16, 0.6], color: [0.3, 0.17, 0.2] },
    sky: { zenith: [0.045, 0.06, 0.15], horizon: [0.46, 0.27, 0.34], cloud: [0.3, 0.19, 0.27], cover: 0.5, glow: [0.62, 0.3, 0.26], glowDir: [0.9, 0.05, 0.42], stars: 0.12 },
    open: 0.22, ambient: [0.36, 0.34, 0.5], around: { sky: [0.13, 0.12, 0.24], low: [0.36, 0.23, 0.28], snow: [0.56, 0.54, 0.62] },
    fog: { color: [0.14, 0.105, 0.16], density: 0.0013, sun: [0.2, 0.09, 0.08] }, haze: 0.000006, exposure: 0.5, veil: 0.6,
    peaks: { high: 300, rough: 0.35, trees: 420, light: [0.085, 0.075, 0.13] }, flakes: 260, forest: { dense: 1.15 },
  },
  // gole gory nad fiordem: ciemnoblekitne niebo, ostre slonce z boku i dlugie cienie
  frostafell: {
    masts: false, sun: { dir: [0.88, 0.4, -0.2], color: [7, 6.3, 5.3] },
    sky: { zenith: [0.02, 0.06, 0.24], horizon: [0.42, 0.66, 0.98], cloud: [1.2, 1.24, 1.3], cover: 0.3, glow: [0.7, 0.62, 0.5], glowDir: [0.88, 0.4, -0.2], disk: 1 },
    open: 1, ambient: [0.5, 0.7, 1.08], around: { sky: [0.17, 0.3, 0.6], low: [0.74, 0.86, 1], snow: [1.22, 1.22, 1.24] },
    fog: { color: [0.36, 0.55, 0.86], density: 0.00032, sun: [0.3, 0.26, 0.2] }, haze: 0, exposure: 0.43, veil: 0, led: 0, window: [0.05, 0.06, 0.08],
    lights: 0, peaks: { high: 760, rough: 0.85, trees: -500, light: [0.42, 0.56, 0.8] }, forest: { dense: 0.004, tone: 1.2 }, flakes: 0,
  },
  // szare popoludnie na wsi: cienki snieg, mzawka ze sniegiem, w oknach pala sie cieple swiatla
  mossbury: {
    masts: false, sun: { dir: [0.4, 0.6, 0.68], color: [0.95, 0.88, 0.76] },
    sky: { zenith: [0.36, 0.41, 0.46], horizon: [0.7, 0.68, 0.62], cloud: [0.5, 0.52, 0.55], cover: 0.75, glow: [0.34, 0.26, 0.15], glowDir: [0.6, 0.18, 0.7] },
    open: 1, ambient: [0.98, 1.02, 1.08], around: { sky: [0.5, 0.54, 0.58], low: [0.66, 0.65, 0.6], snow: [0.78, 0.78, 0.76] },
    fog: { color: [0.6, 0.62, 0.62], density: 0.0026, sun: [0.12, 0.09, 0.05] }, haze: 0, exposure: 0.78, veil: 0, led: 0.2, window: [1.3, 0.82, 0.4],
    lights: 0.5, peaks: { high: 130, rough: 0.2, trees: 90, light: [0.56, 0.6, 0.6] }, forest: { tone: 1.5, dense: 0.12 }, flakes: 260,
  },
  // bezchmurna noc nad wielkim miastem: luna od dolu, na dole tysiace swiatel
  yukimine: {
    sun: { dir: [-0.4, 0.55, -0.7], color: [0.035, 0.045, 0.07] },
    sky: { zenith: [0.007, 0.009, 0.02], horizon: [0.075, 0.056, 0.05], cloud: [0.05, 0.04, 0.04], cover: 0.25, glow: [0.2, 0.115, 0.055], glowDir: [1, 0, 0.05], stars: 0.45 },
    ambient: [0.13, 0.12, 0.135], around: { sky: [0.03, 0.03, 0.045], low: [0.12, 0.085, 0.07], snow: [0.55, 0.54, 0.56] },
    fog: { color: [0.05, 0.042, 0.05], density: 0.00055 }, open: 0.07,
    peaks: { high: 560, rough: 0.6, trees: 260, light: [0.036, 0.035, 0.046] }, flakes: 90, forest: { dense: 0.8 },
  },
  // rozowy swit nad zamarznietymi polami: niskie slonce, szron, para nad ferma, w oknach jeszcze swiatlo
  'pig-squeal': {
    masts: false, sun: { dir: [0.5, 0.29, 0.82], color: [6.6, 4.75, 3.7] },
    sky: { zenith: [0.2, 0.36, 0.68], horizon: [1.24, 0.94, 0.88], cloud: [1.6, 1.16, 1.08], cover: 0.34, glow: [1.3, 0.72, 0.5], glowDir: [0.5, 0.29, 0.82], disk: 1 },
    open: 1, ambient: [0.94, 0.94, 1.08], around: { sky: [0.42, 0.48, 0.66], low: [1, 0.82, 0.76], snow: [1.06, 0.98, 0.99] },
    fog: { color: [0.86, 0.78, 0.82], density: 0.0013, sun: [0.7, 0.4, 0.28] }, haze: 0, exposure: 0.5, veil: 0, led: 0.4, window: [0.95, 0.66, 0.36],
    lights: 0.35, peaks: { high: 70, rough: 0.1, trees: 4, light: [0.9, 0.84, 0.94] }, forest: { dense: 0.16, tone: 2.2 }, flakes: 20,
  },
  // popoludnie po sniezycy nad budowa: stalowe chmury, pod nimi pas zlotego nieba i niskie slonce, na placu pala sie juz lampy
  'budowa-dzokerek': {
    masts: false, sun: { dir: [0.62, 0.25, 0.74], color: [7, 5, 3.1] },
    sky: { zenith: [0.14, 0.2, 0.32], horizon: [0.68, 0.66, 0.68], cloud: [0.36, 0.41, 0.52], cover: 0.74, glow: [1.9, 0.98, 0.3], glowDir: [0.62, 0.2, 0.74], disk: 0.6 },
    open: 1, ambient: [0.64, 0.72, 0.9], around: { sky: [0.26, 0.31, 0.42], low: [0.72, 0.66, 0.62], snow: [0.95, 0.94, 0.96] },
    fog: { color: [0.47, 0.5, 0.58], density: 0.0012, sun: [0.62, 0.34, 0.12] }, haze: 0, exposure: 0.61, veil: 0, led: 0.5, window: [1.15, 0.8, 0.42],
    lights: 0.6, peaks: { high: 130, rough: 0.2, trees: 6, light: [0.42, 0.42, 0.5] }, forest: { dense: 0.24, tone: 2 }, flakes: 60,
  },
  // mrozny poranek w cieniu wielkiej sciany: slonce na szczytach i na zeskoku, dolina jeszcze niebieska
  'velika-senca': {
    masts: false, sun: { dir: [0.52, 0.42, 0.74], color: [5.2, 4.5, 3.6] },
    sky: { zenith: [0.13, 0.27, 0.58], horizon: [0.92, 0.98, 1.06], cloud: [1.4, 1.34, 1.3], cover: 0.18, glow: [0.95, 0.72, 0.46], glowDir: [0.52, 0.42, 0.74], disk: 1 },
    open: 1, ambient: [0.86, 1.02, 1.32], around: { sky: [0.34, 0.47, 0.72], low: [0.78, 0.82, 0.9], snow: [1.15, 1.12, 1.12] },
    fog: { color: [0.62, 0.74, 0.92], density: 0.0014, sun: [0.5, 0.38, 0.24] }, haze: 0, exposure: 0.56, veil: 0, led: 0, window: [0.2, 0.15, 0.1],
    lights: 0, peaks: { high: 1150, rough: 0.9, trees: 420, light: [0.4, 0.52, 0.74] }, forest: { dense: 0.75, tone: 2 }, flakes: 0,
  },
  // sciana zorzy: ksiezyc, wielka zorza, zadnych lamp
  lodospad: {
    masts: false, sun: { dir: [0.1, 0.66, -0.74], color: [4.5, 4.8, 5.25] },
    sky: { zenith: [0.008, 0.02, 0.05], horizon: [0.05, 0.13, 0.16], cloud: [0.06, 0.12, 0.15], cover: 0.1, glow: [0.05, 0.1, 0.1], stars: 1, aurora: 2.2 },
    open: 1, ambient: [0.5, 0.66, 0.8], around: { sky: [0.1, 0.2, 0.25], low: [0.18, 0.28, 0.34], snow: [0.86, 0.93, 1.02] },
    fog: { color: [0.06, 0.115, 0.16], density: 0.0005 }, haze: 0, exposure: 0.56, veil: 0.06, led: 1,
    lights: 1, peaks: { high: 1100, rough: 1, trees: 420, light: [0.13, 0.19, 0.26] }, forest: { dense: 0.3, tone: 3 }, flakes: 80,
  },
  // swit ponad chmurami: niskie slonce i morze chmur zamiast doliny
  'koniec-swiata': {
    masts: false, sun: { dir: [0.5, 0.36, -0.79], color: [5, 3.7, 2.55] },
    sky: { zenith: [0.06, 0.13, 0.38], horizon: [1.05, 0.88, 0.78], cloud: [1.3, 0.98, 0.8], cover: 0.3, glow: [1.4, 0.9, 0.45], glowDir: [0.5, 0.36, -0.79], disk: 1 },
    open: 1, ambient: [0.66, 0.76, 1.06], around: { sky: [0.26, 0.36, 0.62], low: [0.86, 0.76, 0.72], snow: [1, 0.96, 1] },
    fog: { color: [0.62, 0.68, 0.86], density: 0.00026, sun: [0.75, 0.5, 0.26] }, haze: 0, exposure: 0.55, veil: 0, led: 0, window: [0.3, 0.26, 0.24],
    lights: 0.1, peaks: { high: 1000, rough: 1, trees: 300, light: [0.36, 0.42, 0.62], drop: 420, clouds: -90, sea: [1.75, 1.6, 1.55] }, forest: { dense: 0.1, tone: 2.8 }, flakes: 0,
  },
};

const merge = (a, b) => Object.fromEntries(Object.keys({ ...a, ...b }).map((k) => [k, b?.[k] === undefined ? a[k] : a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) ? merge(a[k], b[k]) : b[k]]));
/** Pelny opis wygladu. Skocznia bez wlasnego opisu wyglada jak wieczor pod masztami. */
export const lookOf = (hill) => merge(BASE, OWN[hill.id] ?? {});
