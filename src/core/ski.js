// Narty: kat kazdej z nich do poziomu i ugiecie obu koncow w metrach wzgledem buta, plus w gore. Czyta stan skoku i nigdy w nim nie pisze.
// Koniec narty to tlumiona sprezyna z wlasna masa: but nia szarpie, powietrze ja podpiera, a snieg nie wpuszcza pod siebie i odbija tylko troche.
import { DT, G, RAD } from './tuning.js';
import { smooth } from './aero.js';
import { clamp } from './hill.js';

const TAU = Math.PI * 2, FLOW = 26, FULL = 34 * RAD; // m/s i kat natarcia ze zwyklego lotu na duzej skoczni

export const SKI = {
  tip: { hz: 6.2, damping: 0.13, wet: 0.2, limit: 0.26 },    // Hz, ulamek tlumienia krytycznego w powietrzu i na sniegu, m
  tail: { hz: 14, damping: 0.13, wet: 0.4, limit: 0.12 },    // tyl o polowe krotszy, wiec duzo sztywniejszy
  below: 0.05,     // m, najwiecej w dol w locie; na sniegu narta nie wejdzie pod podloze
  press: 0.004,    // m na kazde 1 g nacisku ponad ciezar
  ice: 0.0035,     // m, drzenie w torach przy predkosci FLOW
  air: { tip: 0.112, tail: 0.012 }, // m, napor powietrza przy dobrym kacie i predkosci FLOW
  airMax: 1.5,     // najwyzsza wielokrotnosc tego naporu, takze na gigantach
  calm: 0.003,    // m, drzenie w spokojnym locie
  shake: 0.034,    // m, dochodzi przy utracie rownowagi
  gust: 0.004,    // m na kazdy m/s podmuchu ponad srednia
  // przed ziemia kostki opuszczaja dzioby prawie do kata zeskoku; tyly zostaja o tyle nizej, wiec dotykaja pierwsze
  set: { from: 0.5, done: 0.13, hand: 0.2, lag: 0.09, clear: 0.062, tails: { l: 6 * RAD, r: 7.2 * RAD } }, // s do ziemi: poczatek i koniec ruchu; s od wcisniecia ladowania; s spoznienia kostki; m zapasu pod tylem; rad
  ankle: 22, flat: 75, // 1/s: jak szybko idzie za kostka w powietrzu i jak szybko ciezar kladzie ja na sniegu
  reach: { tip: 1.42, tail: 0.817 }, share: { tip: 0.78, tail: 1 }, // m od buta do punktu, ktory dotyka sniegu, i ile z ugiecia konca ma ten punkt
  give: { tip: 0.12, tail: 0.045 }, // m: tyle konca wygnie sie najwyzej, zanim snieg obroci cala narte
  bounce: { tip: 0.5, tail: 0.5 }, // jaka czesc predkosci oddaje snieg
};
const PARTS = ['tip', 'tail'], SIDES = ['l', 'r'];
const PHASE = { l: 0.7, r: 3.9 }; // narty nie drza rowno
const STILL = 0.3; // m/s: wolniejsze uderzenie konca snieg polyka

const end = () => ({ tip: 0, tail: 0, turn: 0 });
export const createSki = () => ({ l: end(), r: end(), speed: { l: end(), r: end() }, was: null });

/** Szum -1..1 z samego czasu, wiec powtorka i ogladanie rywala daja to samo. */
const noise = (t, hz, p) => (Math.sin(TAU * hz * t + p) + 0.7 * Math.sin(TAU * hz * 1.37 * t + p * 2.3) + 0.5 * Math.sin(TAU * hz * 0.61 * t + p * 4.1)) / 2.2;

/** Kat nart do poziomu, ktory ma skoczek z samej fizyki skoku (rad). */
const steered = (s) => s.pitch + (s.phase === 'flight' ? s.flap : 0);
const toGround = (s, slope) => { const closing = -(s.vy + s.vx * Math.tan(slope)); return closing > 0.2 ? s.height / closing : 99; };
/** Kat, do ktorego skoczek prowadzi narte: w locie ten z fizyki, przed ziemia prawie rownolegly do zeskoku. */
export function skiAim(s, side = 'r') {
  const angle = steered(s); if (s.phase !== 'flight' || !s.landing || s.fall) return angle;
  const slope = s.hill.floorSlope(s.x), t = toGround(s, slope), hand = smooth(s.landT / SKI.set.hand), end = SKI.set.tails[side] - slope;
  const calm = angle + (end - angle) * smooth((SKI.set.from - t) / (SKI.set.from - SKI.set.done)) * hand;
  // tyl ma byc nad sniegiem az do ostatniej chwili: im nizej but, tym bardziej plasko stoi narta. Kostka spoznia sie o lag, wiec liczy sie wysokosc za te chwile
  const low = s.height * Math.cos(slope) * Math.max(0, 1 - SKI.set.lag / t) - SKI.set.clear, most = Math.max(end, Math.asin(clamp(low / SKI.reach.tail, 0, 1)) - slope);
  return Math.min(calm, angle + (Math.min(angle, most) - angle) * hand);
}

/** Ugiecie, ktore trzyma dany koniec w tej chwili: napor powietrza, drzenie, nacisk. off: o ile narta stoi inaczej niz uklad w fizyce. */
function pull(s, side, part, off) {
  const tip = part === 'tip', p = PHASE[side] + (tip ? 0 : 1.9), hz = SKI[part].hz;
  if (s.phase === 'flight') {
    const speed = Math.hypot(s.vx, s.vy), flow = (speed / FLOW) ** 2;
    const angle = clamp((s.attack + off) / FULL, -0.8, 1.6);
    const air = SKI.airMax * Math.tanh((flow * angle) / SKI.airMax) * (0.55 + 0.45 * s.open);
    const lost = Math.min(1, Math.abs(s.balance)), gust = Math.min(12, Math.abs(s.windNow - s.wind.mean) + Math.abs(s.windUp) * 0.3);
    const rough = (SKI.calm + SKI.shake * lost ** 2 + SKI.gust * gust) * Math.min(1.6, speed / FLOW) * (tip ? 1 : 0.15) * (1 - 0.6 * (s.landing ? smooth(s.landT / 0.35) : 0)); // przed ziemia skoczek usztywnia kostki
    return SKI.air[part] * air + rough * noise(s.t, hz * 0.94, p);
  }
  const v = s.phase === 'inrun' ? s.v : Math.min(s.v, 45), pressed = SKI.press * (tip ? 1 : 0.4) * clamp(s.load - 1, -1, 3);
  return pressed + SKI.ice * (tip ? 1 : 0.5) * (s.phase === 'outrun' ? 1.8 : 1) * Math.min(1.6, v / FLOW) * noise(s.t, hz * 1.21, p);
}

/** Wolane w petli 240 Hz zaraz po step(). */
export function stepSki(ski, s, dt = DT) {
  const { phase } = s, base = steered(s), flying = phase === 'flight', before = ski.was;
  if (s.doll) { fallen(ski, s, dt); return; }
  const slope = phase === 'inrun' || phase === 'gate' ? -base : s.hill.floorSlope(s.x);
  // but nad sniegiem, prostopadle do stoku; za progiem tyly sa jeszcze nad stolem
  const over = flying && s.x < 0.9, low = flying ? (over ? 9 : s.height * Math.cos(slope)) : 0;
  ski.was = { phase, base, low };
  if (!before || phase === 'gate') { for (const side of SIDES) ski[side].turn = base; if (!before || phase === 'gate') return; }
  const fresh = before.phase !== phase, landed = fresh && before.phase === 'flight', sink = flying && !fresh && low < 2 ? Math.min(0, (low - before.low) / dt) : 0;
  const stop = landed ? Math.sqrt(2 * G * s.impact) : 0; // m/s, z jaka snieg zatrzymal but
  for (const side of SIDES) {
    const at = ski[side], v = ski.speed[side], old = at.turn - before.base, rate = v.turn;
    let off = fresh ? at.turn - base : old, spin = fresh ? 0 : rate;
    if (phase === 'inrun') { off = 0; spin = 0; }
    else {
      const w = flying ? SKI.ankle : SKI.flat, z = flying ? 1 : 0.85, to = flying ? skiAim(s, side) - base : 0;
      spin += (w * w * (to - off) - 2 * z * w * spin) * dt; off += spin * dt;
      if (over) { const table = Math.atan2(s.y + (s.x - SKI.reach.tail) * Math.tan(s.hill.inrunAt(0).angle), SKI.reach.tail), most = Math.max(-s.hill.inrunAt(0).angle, table); if (s.x < SKI.reach.tail && base + off > most) { off = most - base; spin = Math.min(spin, 0); } }
      else if (low < 1.5) {
        const lean = base + off + slope, part = lean > 0 ? 'tail' : 'tip', far = SKI.reach[part], deep = far * Math.sin(Math.abs(lean)) - low;
        if (!flying && lean < 0) { off = -slope - base; spin = Math.max(0, spin); }
        else if (flying && deep > 0) { const allowed = Math.sign(lean) * Math.asin(clamp((low + deep / (1 + deep / SKI.give[part])) / far, 0, 1)), next = allowed - slope - base; spin = clamp(spin + (next - off) / dt, -25, 25); off = next; }
      }
    }
    // szarpniecie: koniec narty zostaje w miejscu, kiedy but nagle obraca narte albo staje
    const turned = fresh ? 0 : (base - before.base) / dt + spin - (v.whole ?? 0), lean = base + off + slope; v.whole = fresh ? spin : (base - before.base) / dt + spin;
    at.turn = base + off; v.turn = spin;
    for (const part of PARTS) {
      const { hz, damping, wet, limit } = SKI[part], w = TAU * hz, far = SKI.reach[part] * (part === 'tip' ? 1 : -1), share = SKI.share[part];
      v[part] -= clamp(stop + far * turned, -8, 8) / share;
      v[part] += (w * w * (pull(s, side, part, off) - at[part]) - 2 * (flying ? damping : wet) * w * v[part]) * dt;
      at[part] += v[part] * dt;
      if (at[part] > limit) { at[part] = limit; v[part] = Math.min(0, v[part]); }
      if (at[part] < -SKI.below) { at[part] = -SKI.below; v[part] = Math.max(0, v[part]); }
      const deep = -(low + far * Math.sin(lean) + share * at[part]); if (deep <= 0 || phase === 'inrun' && at[part] > -0.004) continue;
      const hit = sink + far * spin + share * v[part], back = hit < -STILL ? -hit * SKI.bounce[part] * (s.landing === 'telemark' && (side === 'r') === (part === 'tip') ? 0.8 : 1.1) : 0; // na narcie z przodu stoi ciezar
      at[part] = phase === 'inrun' ? -0.004 : Math.min(limit, at[part] + deep / share); if (hit < 0) v[part] = (back - sink - far * spin) / share;
    }
  }
}

/** W upadku narty prowadzi ragdoll.js: snieg wygina koniec, a puszczony drga jeszcze chwile i cichnie. */
function fallen(ski, s, dt) {
  SIDES.forEach((side, i) => PARTS.forEach((part, k) => {
    const { hz, damping, wet, limit } = SKI[part], at = ski[side], v = ski.speed[side], w = TAU * hz, to = s.doll.flex[i * 2 + k], old = at[part];
    v[part] += (-w * w * at[part] - 2 * (to ? wet : damping) * w * v[part]) * dt; at[part] = clamp(at[part] + v[part] * dt, -limit, limit);
    if (to && at[part] * Math.sign(to) < Math.abs(to)) { at[part] = to; v[part] = clamp((to - old) / dt, -6, 6); }
  }));
  ski.was = null;
}
