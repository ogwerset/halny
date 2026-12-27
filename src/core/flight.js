// Lot. Skoczek i narty to jedno cialo w pradzie powietrza: rownowazy je tylko to, jak mocno skoczek lezy na nartach. Nikt go nie prostuje za gracza.
import { clamp, lerp } from './hill.js';
import { aero, smooth } from './aero.js';
import { spinTrick, trick, trickList, TRICKS } from './arcade.js';
import { emit, fallFrom } from './events.js';
import { stepFall } from './fall.js';
import { digIn, touchDown } from './landing.js';
import { sideInAir } from './pro.js';
import { ARCADE_TUNING, DT, G, MASS, PRO_TUNING, RHO, TUNING } from './tuning.js';

const SHELTER = 25; // m za progiem w strone rozbiegu, na ktorych wiatr z zeskoku slabnie do zera
const CALM_AFTER = 100, CALM_IN = 30; // s lotu, po ktorych chory wiatr cichnie, zeby kazdy skok sie skonczyl
const PREP = 40 * Math.PI / 180, MOST = 3; // o ile cialo wstaje przed ziemia; ile najwyzej wazy polozenie ciala w przod; stojace wazy T.stands

/** Wychylenie ciala od srodka w jednostkach steru, nasycone: stojace cialo nie dziala bez konca. */
const stands = (s) => (s.soft ? lerp(TUNING.stands, s.soft.stands, s.open) : TUNING.stands);
const weight = (s) => { const w = (s.lie - TUNING.midBody) / TUNING.bodyFront, most = w < 0 ? MOST : stands(s); return most * Math.tanh(w / most) + ((TUNING.deepEase * (s.pro ? 0.5 : 1) * s.deep) / TUNING.deep) * (1 - smooth((s.pressT - TUNING.deepHold) / 0.8)) + TUNING.pull * Math.max(0, s.shift); }; // sciagniecie steru do siebie podnosi dzioby od razu, zanim cialo wstanie
const lieFor = (lean) => TUNING.midBody + lean * (lean < 0 ? TUNING.bodyFront : TUNING.bodyBack);
const prepOf = (s) => (s.landing ? clamp(s.landT / 0.35, 0, 1) : 0);
/** Wzorcowy kat natarcia w tej chwili: na poczatku nisko, zeby nie tracic predkosci, potem coraz wyzej, a przed ziemia najwyzej. */
export const idealAttack = (s) => lerp(TUNING.idealStart, TUNING.idealFrom + TUNING.idealPath * clamp(s.calmPath, 0, 0.8), s.open) + TUNING.flare * prepOf(s);
/** Ile trzeba lezec na nartach (ujemne wychylenie ciala), zeby kat stal w miejscu. Rosnie, gdy tor opada: dlatego nacisk trzeba powoli dokladac. */
export const needOf = (s) => clamp(TUNING.needFrom + TUNING.needPath * s.calmPath, lerp(TUNING.needFrom, TUNING.needLow, s.open), TUNING.needMost);

/** Ster, ktory prowadzi do kata natarcia `attack`: tak leca rywale i asysta. */
export function leanFor(s, attack) {
  const T = TUNING, off = s.attack - s.flap - attack, away = s.attack - s.flap - idealAttack(s), turn = (T.idealPath - 1) * s.sinking; // tor opada, wiec narty musza stale isc za nim w dol
  const want = (T.damping * turn - 8 * off - 1.5 * (s.spin - turn) - T.unstable * clamp(away, -T.brakeFrom, T.brakeFrom)) / T.grip - needOf(s), most = want < 0 ? MOST : stands(s);
  if (want > most) return clamp((want - most) / T.pull, 0, 1);
  const w = most * Math.atanh(clamp(want / most, -0.97, 0.97)), ahead = w + 0.4 * (w - (s.lie - T.midBody) / T.bodyFront); // cialo ma mase, wiec reka musi je wyprzedzic
  return clamp(ahead < 0 ? ahead : (ahead * T.bodyFront) / T.bodyBack, -1, 1);
}

export function stepFlight(s) {
  const { hill, wind } = s, T = TUNING;
  if (!s.fall) s.airTime += DT;
  const shelter = clamp(1 + s.x / SHELTER, 0, 1) * clamp(1 - (s.airTime - CALM_AFTER) / CALM_IN, 0, 1), along = s.windNow * shelter;
  s.windUp = wind.up ? wind.up(s.clock, s.x, s.height) * shelter : 0; s.windSide = wind.side ? wind.side(s.clock, s.x, s.height) * shelter : 0;
  if (s.fall) return fallInAir(s, along);
  s.alongMean = s.alongMean === null ? along : s.alongMean + (along - s.alongMean) * 0.8 * DT; // rzuca zmiana wiatru, a do rownego podmuchu cialo sie uklada
  const slope = hill.slope(Math.max(s.x, 1)), gust = s.gust = along - s.alongMean;
  const ax = s.vx + along * Math.cos(slope), still = s.vy - along * Math.sin(slope), ay = still - s.windUp;
  const speed = clamp(Math.hypot(ax, ay), 1e-3, 95), speed2 = speed * speed;
  const path = Math.atan2(-still, Math.max(ax, 1));
  if (s.airTime > 0.1) s.sinking += ((path - s.calmPath) / DT - s.sinking) * 3 * DT;
  s.gamma = Math.atan2(-ay, ax); s.calmPath = path;
  // pionowy prad obraca narty jak choragiewke, z malym opoznieniem
  const vane = (s.soft ?? T).follow * (s.gamma - s.calmPath), turn = (vane - s.vane) * (s.soft ?? T).turnRate * DT;
  s.vane += turn; s.pitch -= turn;
  if (s.landing) s.landT += DT;
  const prep = prepOf(s);
  s.open = smooth(s.airTime / (T.openTime * (s.tau === null ? 1.5 : 1)));
  layBody(s); sinkBetween(s, prep);
  flapSkis(s, gust, prep);
  s.attack = s.pitch + s.flap + s.gamma;
  s.body = s.lie - s.deep + prep * PREP - 0.8 * s.flap + T.yields * s.open * clamp(s.attack - s.flap - idealAttack(s), -s.front, s.back);

  const spread = spreadSkis(s, along, gust, speed, prep);

  const q = (0.5 * RHO * speed2) / MASS;
  let { lift, drag } = aero(s.attack, s.body, s.open, prep, { deep: s.deep / T.deep, spread: s.trick ? 0 : spread });
  const hand = handOn(s, prep); lift += hand.lift; drag += hand.drag;
  drag += T.dragMove * Math.abs(s.lieV) * s.open + T.dragLay * s.press * clamp(-s.lieV - T.layRate, 0, 1) * (1 - smooth(s.airTime - 0.5)); // kazdy ruch ciala psuje oplyw, a gwaltowne kladzenie sie zaraz za progiem najbardziej
  if (s.side) lift *= Math.cos(PRO_TUNING.bank * s.side);
  if (hill.updraft) lift *= hill.updraft; // nad urwiskiem powietrze samo nosi
  if (!s.wind.wild) lift *= 1 + T.low.lift * clamp(125 / hill.K, 0.6, 1.4) * clamp(along - Math.max(0, wind.mean), 0, T.low.most) * smooth((s.x / hill.n - T.low.from) / (T.low.full - T.low.from));
  if (s.soft) lift *= 1 + s.soft.sail * clamp(s.windUp / 25, 0, 1);
  let heavy = G;
  if (s.arcade) {
    const A = ARCADE_TUNING;
    heavy *= A.gravity; lift *= A.lift;
    if (s.trick) { const { pose } = TRICKS[s.trick.kind]; lift *= pose ? A.poseLift : A.trickLift; drag += A.trickDrag * (pose ? 0.5 : 1); } else s.linkT = Math.max(0, s.linkT - DT);
    if (s.gustT > 0) { const k = Math.sin((Math.PI * s.gustT) / A.gustTime); s.gustT -= DT; heavy -= A.gustUp * k; s.vx += A.gustOn * k * DT; }
  }
  const pullX = (-q * drag * ax - q * lift * ay) / speed, pullY = (-q * drag * ay + q * lift * ax) / speed - heavy;
  s.vx += pullX * DT;
  s.vy += pullY * DT;
  s.pullX += (pullX - s.pullX) * 7 * DT; s.pullY += (pullY - s.pullY) * 7 * DT; // usrednione, tylko dla groundIn(): lotu nie ruszaja
  s.x += s.vx * DT;
  s.y += s.vy * DT;
  s.load = (q * lift) / G;

  if (s.trick) turnInAir(s); else pitchInAir(s, speed, gust, prep);

  s.windSum += along * DT;
  s.height = s.y - hill.floor(s.x);
  s.maxHeight = Math.max(s.maxHeight, s.height);
  s.distance = hill.distanceAt(s.x);
  if (s.x < 0 && s.airTime > 0.3) fallFrom(s, 'blown');
  if (s.fall || s.height > 0) return;
  land(s);
}

/** Cialo idzie za reka gracza. Zaraz za progiem jest wyprostowane i kladzie sie tylko tak szybko, jak pozwala prad. */
function layBody(s) {
  const T = TUNING, w = 2 * Math.PI * T.bodyHz, auto = s.assist > 0 || s.trick ? leanFor(s, idealAttack(s)) : 0, lean = s.trick ? auto : s.lean * (1 - 0.6 * s.assist) + auto * s.assist; // z obrotu skoczek wychodzi od razu w pozycji
  s.shift = clamp(lean, -1, 1);
  if (s.airTime < s.unfolding) return;
  const free = smooth((s.airTime - 0.5) / (T.layFree - 0.5)), most = lerp(T.layRate * (0.7 + 0.3 * s.takeoff) + T.layPress * clamp(-s.shift, -1, 1) + T.layHard * s.press * (1 - smooth(s.airTime - 0.5)), 8, free);
  s.lieV += (w * w * (lieFor(s.shift) - s.lie) - 2 * T.bodyDamping * w * s.lieV) * DT;
  s.lieV = clamp(s.lieV, -most, 8); s.lie += s.lieV * DT;
}

/** Za gleboko: ster dalej w przod, choc cialo lezy juz na nartach. Tulow schodzi miedzy narty, a wstaje, gdy gracz odpusci. Kto nic nie wciska, ten leci na glowe w calosci, bez skladania. */
function sinkBetween(s, prep) {
  const T = TUNING, free = !s.trick && !s.arcade && !s.hill.giant && prep === 0 && s.airTime > 1 && s.idle < 0.1 && s.shift < -T.deepFrom; // arcade i giganty maja za krawedzia wlasne zasady
  // wejscie: cialo juz lezy, narty nie stoja za wysoko, a gracz i tak ciagnie wyraznie mocniej, niz trzeba do rownowagi
  const low = free && (s.deep > 0 || (s.balance < 0.1 && s.lie < T.midBody - 0.7 * T.bodyFront && s.shift < leanFor(s, idealAttack(s)) - T.deepOver));
  s.pressT = low ? s.pressT + DT : Math.max(0, Math.min(T.deepHold, s.pressT) - 3 * DT);
  const to = low && s.pressT > T.deepAfter ? T.deep : 0, rate = (to ? T.deepIn * smooth((s.pressT - T.deepAfter) / 0.4) : T.deepOut * (1 + prep)) * T.deep * DT;
  const move = clamp(to - s.deep, -rate, rate); s.deep += move; s.pitch += T.deepFold * move; // tulow w dol, wiec narty w gore: moment pedu ukladu sie nie zmienia
}

/** Powolny szum -1..1 z zegara skoku, wiec powtorka daje to samo. */
const sway = (t, p) => (Math.sin(2.1 * t + p) + 0.6 * Math.sin(3.7 * t + 2.3 * p)) / 1.6;
/** V: kazda narta wisi na swojej kostce i sama szuka miejsca w pradzie. Zwraca, o ile rad V jest szersze niz po czystym wybiciu bez wiatru: tylko to zmienia nosnosc. */
function spreadSkis(s, along, gust, speed, prep) {
  const V = TUNING.vee, w = 2 * Math.PI * V.hz, weak = 1 - clamp(s.takeoff, 0, 1), side = s.pro ? s.side : 0;
  const plain = V.rest + V.flow * (Math.min(speed, 32) ** 2 / 26.5 ** 2 - 1), wide = plain + V.wind * clamp(along, -8, 10) + V.up * clamp(s.windUp, -15, 25) + (V.deep * s.deep) / TUNING.deep + V.stand * clamp((s.balance - 0.4) / 0.6, 0, 1);
  const open = smooth((s.airTime - V.after) / (V.over * (1 + weak))) * (1 - prep); // najpierw prostuja sie nogi, a narty ida w V zaraz za nimi: w pomiarach gotowe pol sekundy za progiem
  const crooked = V.skew * weak * (s.tau === null || s.tau < TUNING.pushIdeal ? 1 : -1) * Math.exp(-0.45 * s.airTime); // spoznione wybicie zostawia z tylu jedna narte, za wczesne druga
  for (const [key, sign, p] of [['veeL', 1, 0.8], ['veeR', -1, 4.4]]) {
    const live = V.calm + V.gust * Math.min(7, Math.abs(gust) + 0.3 * Math.abs(s.windUp - s.upMean)), to = s.trick ? 2 * Math.PI / 180 : open * clamp(wide * (1 - V.push * weak) + sign * (crooked - 3 * Math.PI / 180 * side + V.cross * clamp(s.windSide, -3, 3)) + live * sway(s.clock, p) * 1.2, V.least, V.most);
    s[`${key}V`] += (w * w * (to - s[key]) - 2 * V.damping * w * s[`${key}V`]) * DT; s[key] += s[`${key}V`] * DT;
  }
  return s.open < 0.98 || prep > 0 || s.hill.giant ? 0 : (s.veeL + s.veeR) / 2 - plain;
}

/**
 * Co robi z torem reka gracza, w m2 nosnosci i oporu ponad to, co wynika z samego kata natarcia. off: o ile rad narty sa wyzej niz wzorcowo.
 * Szybko podniesione narty niosa przez chwile mocniej, bo oplyw odrywa sie z opoznieniem, a potem zostaje sam opor. Nizej na nartach skoczek idzie waskim klinem: najpierw schodzi, potem oddaje to predkoscia.
 */
function handOn(s, prep) {
  const H = TUNING.hand, off = clamp(s.attack - s.flap - idealAttack(s), -s.front, H.most), k = !s.led || s.trick || s.wind.wild || s.hill.giant ? 0 : s.open * (1 - prep) * Math.min(1, s.hill.K / H.full) * clamp((H.long - s.hill.K) / (H.long - H.full), H.least, 1); // led: kto niczego nie dotknal, ten nic nie dostaje; im dluzszy lot, tym wiecej z kazdego stopnia zbiera sie samo
  s.flow += ((off - s.flow) * DT) / (H.time * (0.1 + 0.9 * smooth((s.airTime - H.from) / 0.6))); // zaraz za progiem narty podnosza sie same, wiec to sie nie liczy
  const late = clamp(off - s.flow, -H.jerk, H.jerk) * (1 - clamp((s.idle - 0.3) / 0.5, 0, 1)); // kto nic nie trzyma, tego tylko obraca
  const pay = s.touched ? TUNING.touch.drag * clamp((s.hill.K - TUNING.touch.from) / (TUNING.touch.to - TUNING.touch.from), 0, 1) * s.open * (1 - prep) : 0; // palec trzyma kat bez bledu, a klawisz i mysz nie
  return { lift: k * H.lift * (late < 0 ? H.sink * late : late), drag: pay + k * off * (off > 0 ? H.up * Math.min(2, off / H.slack) : H.down) }; // drobna korekta prawie nic nie kosztuje, a zadarte narty hamuja z kwadratem
}

/** Narty na kostkach: podmuch podrywa dzioby, szybki ruch ciala do przodu tez, a kostki sciagaja je z powrotem z lekkim rozkolysaniem. */
function flapSkis(s, gust, prep) {
  const T = TUNING, w = 2 * Math.PI * T.flapHz;
  const to = s.trick ? 0 : clamp((0.3 + 0.7 * s.open) * (1 - 0.6 * prep) * (T.flapGust * gust + T.flapRise * (s.windUp - s.upMean)) - T.flapBody * s.lieV, -T.flapMax, T.flapMax);
  s.upMean += (s.windUp - s.upMean) * DT; // do stalego pradu skoczek sie przyzwyczaja, rzuca nim wejscie i wyjscie
  s.flapV += (w * w * (to - s.flap) - 2 * T.flapDamping * w * s.flapV) * DT; s.flap += s.flapV * DT;
}

/** Pochylenie calego ukladu: ciagnie je polozenie ciala, a kazde odchylenie od wzorcowego kata samo rosnie. */
const BLOWN = 27; // m/s z boku, od ktorych wiatr ponad skale przewraca w powietrzu tego, kto go nie kontruje
function pitchInAir(s, speed, gust, prep) {
  const T = TUNING, W = s.soft, power = Math.min(T.powerMax, speed / 26.5) ** 2, room = (W ? W.room : 1) * (s.pro ? PRO_TUNING.room : 1), hard = (W ? W.kick : 1) * (s.pro ? PRO_TUNING.gust : 1);
  s.front = lerp(T.frontStart, T.frontGap, s.open) * room * (1 + 0.6 * prep) * (1 - (T.deepGap * s.deep) / T.deep); s.back = T.backGap * room;
  const middle = idealAttack(s), attack = s.attack - s.flap, off = attack - middle, brake = T.brakeFrom * room;
  const low = smooth((-off - s.front + T.soft) / T.soft), high = smooth((off - s.back + T.soft) / T.soft);
  const kick = T.kickMax * Math.tanh((gust * T.gustKick + (s.windUp - s.upMean) * 0.12) / T.kickMax) * hard * (1 - 0.6 * s.assist) * (0.3 + 0.7 * s.open); // tuz za progiem stol jeszcze oslania
  // kostki i biodra: zaraz za progiem odruch, potem tylko na zyczenie. Kto z calej sily kladzie sie na narty, ten je polozy, nawet gdy prad zdazyl go juz postawic; kto ciagnie ster do siebie, ten chce wstac
  const reflex = 1 - smooth((s.airTime - T.settleFor[0]) / (T.settleFor[1] - T.settleFor[0]));
  const ankles = s.trick || s.shift > 0.5 ? 0 : Math.max(T.settle * (s.wind.wild ? 0 : reflex) * Math.max(0, off - T.settleOver), T.press * s.press * Math.max(0, off - T.pressOver));
  const air = T.unstable * clamp(off, -brake, brake) - ankles - T.brake * Math.max(0, off - brake) * (1 - high) + (W ?? T).runaway * (high - low);
  s.spin += (power * (air + T.grip * (weight(s) + needOf(s)) + T.flareUp * prep) + kick - T.damping * Math.sqrt(power) * s.spin) * DT;
  s.pitch += s.spin * DT;
  const lead = off + T.lead * s.spin;
  s.balance = clamp(lead / (lead < 0 ? s.front : s.back), -1, 1);
  s.steady += (s.spin - s.steady) * 1.5 * DT;
  if (!s.landing && s.airTime > 1) {
    s.wobble += Math.abs(s.spin - s.steady) * DT; // spokojna zmiana kata nic nie kosztuje, szarpanie tak
    s.deviation += Math.max(0, Math.abs(s.balance) - 0.8) * 0.3 * DT;
  }
  if (s.pro) { sideInAir(s, Math.sqrt(power), W, prep); if (!s.landing && s.airTime > 0.8) s.deviation += Math.max(0, Math.abs(s.side) - 0.3) * 0.35 * DT; }
  else if (s.wind.tilt) { s.sideSpin -= Math.sqrt(power) * PRO_TUNING.sidePull * s.side * DT + PRO_TUNING.sideDamping * s.sideSpin * DT; s.side = clamp(s.side + s.sideSpin * DT, -1.2, 1.2); }
  if (s.wind.tilt) s.sideSpin += Math.sqrt(power) * PRO_TUNING.sidePull * (s.windSide / BLOWN) * DT;
  const tipped = Math.abs(s.side) >= 1;
  s.edgeT = (tipped || Math.abs(s.balance) >= 1) && s.airTime > 0.35 ? s.edgeT + DT : 0;
  if (s.edgeT <= (W ? W.rescue : T.edgeTime)) return;
  if (s.arcade) trick(s, tipped ? (s.side < 0 ? 'left' : 'right') : s.balance < 0 ? 'front' : 'back');
  else fallFrom(s, tipped ? 'side' : s.balance < 0 ? 'tumble' : 'stall');
}

/** Obrot w arcade: narty trzymaja sie toru lotu, a po figurze skoczek wychodzi prosto. */
function turnInAir(s) {
  const calm = Math.exp(-6 * DT);
  s.pitch -= (s.attack - s.flap - idealAttack(s)) * (1 - calm);
  s.spin *= calm; s.side *= calm; s.sideSpin *= calm; s.balance *= calm; s.edgeT = 0;
  const kind = spinTrick(s);
  if (kind) emit(s, 'tricked', { kind, count: s.tricks.length, combo: trickList(s.tricks).at(-1).combo });
}

function land(s) {
  fallFrom(s, touchDown(s)); digIn(s);
  s.phase = s.fall ? 'crash' : 'outrun';
  if (s.fall) s.slip = s.doll.com[0] - s.x; else { s.pitch = -s.hill.floorSlope(s.x); s.flap = s.flapV = 0; }
  emit(s, 'touchdown', { impact: s.impact, landing: s.landing, distance: s.distance });
}
/** Skoczek juz sie przewraca, ale jeszcze nie dotknal sniegu. */
function fallInAir(s, along) {
  const hit = stepFall(s, along, s.windUp);
  s.windSum += along * DT;
  s.height = Math.max(0, s.y - s.hill.floor(s.x)); s.maxHeight = Math.max(s.maxHeight, s.height); s.distance = s.hill.distanceAt(s.x);
  s.pitch += s.fallSpin * DT; s.gamma = Math.atan2(-s.vy, s.vx); s.attack = s.pitch + s.gamma;
  if (hit) land(s);
}
