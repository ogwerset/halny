// Rozbieg i wybicie. Wybic sie mozna w kazdej chwili, a co z tego wyjdzie, liczy ruch: troche za wczesnie skoczek wisi nad stolem i opada, zanim
// skonczy sie prog; duzo za wczesnie wypada z torow, przewraca sie i zjezdza z progu; za pozno nogi prostuja sie juz bez oparcia i cala sila idzie w obrot na glowe.
import { clamp, lerp } from './hill.js';
import { extension, hung, takeoffQuality, takeoffSpin } from './aero.js';
import { emit, fallFrom } from './events.js';
import { slideFall } from './fall.js';
import { ARCADE_TUNING, DT, G, MASS, PRO_TUNING, RAD, RHO, TUNING } from './tuning.js';

export function push(s) {
  if (s.phase === 'inrun' && s.pushT === null) {
    s.pushT = s.t; s.aim = s.lean;
    emit(s, 'push', { tau: s.u / Math.max(s.v, 1) }); // przewidywany czas do progu
  } else if (s.phase === 'flight' && s.pushT === null && s.airTime < TUNING.pushAfter) {
    // za progiem nie ma sie od czego odbic, zostaje sam obrot do przodu
    s.pushT = s.t; s.tau = -s.airTime; s.unfolding = s.airTime + TUNING.pushIdeal;
    s.spin += (takeoffSpin(s.tau) - takeoffSpin(null)) * (1 - s.airTime / TUNING.pushAfter);
    emit(s, 'push', { tau: s.tau });
  }
}

export function stepInrun(s) {
  if (s.fall) return slideFall(s);
  const T = TUNING, p = s.hill.inrunAt(s.u), since = s.pushT === null ? 0 : s.t - s.pushT, up = s.pushT === null ? 0 : extension(since);
  const free = s.hop > 0, press = G * Math.cos(p.angle) + (p.curved ? (s.v * s.v) / s.hill.inrunRadius : 0), normal = free ? 0 : press;
  const area = lerp(s.loadT === null ? T.highArea : T.crouchArea, T.standArea, up);
  s.v += (G * Math.sin(p.angle) - T.inrunFriction * normal - (0.5 * RHO * area * s.v * s.v) / MASS) * DT;
  s.v = Math.max(s.v, 0.2); s.u -= s.v * DT;
  s.body = T.takeoffBody * up;
  // nacisk: sciana luku na rozbiegu, potem odepchniecie nogami
  s.load = normal / G + (since > 0 && since < T.pushIdeal ? Math.sin((Math.PI * since) / T.pushIdeal) * 1.3 : 0);
  if (s.pushT !== null && since >= T.pushIdeal) {
    if (!s.flung) { s.flung = true; s.hopV = T.pushSpeed; }
    s.hopV -= press * DT; s.hop += s.hopV * DT;
    if (s.hop <= 0) s.hop = 0; // z powrotem na stole, ale juz obok torow
  }
  if (s.u <= 0) return leaveTable(s);
  const q = s.hill.inrunAt(s.u);
  s.x = q.x + s.hop * Math.sin(q.angle); s.y = q.y + s.hop * Math.cos(q.angle); s.pitch = -q.angle;
  s.vx = s.v * Math.cos(q.angle); s.vy = -s.v * Math.sin(q.angle);
  if (s.flung && s.hop === 0) {
    s.tau = s.t - s.pushT + s.u / Math.max(s.v, 1); s.takeoffSpeed = s.v; s.spin = T.trip;
    s.vx += 0.6 * s.hopV * Math.sin(q.angle); s.vy += 0.6 * s.hopV * Math.cos(q.angle);
    fallFrom(s, 'early');
  }
}

function leaveTable(s) {
  const T = TUNING, a = s.hill.inrunAt(0).angle;
  s.tau = s.pushT === null ? null : s.t - s.pushT;
  // predkosc prostopadla do stolu w chwili, gdy sie konczy: niedokonczone odbicie albo podskok, ktory juz opada
  const lift = s.pushT === null ? 0 : s.flung ? T.pushSpeed * hung(s.hopV / T.pushSpeed) : T.pushSpeed * takeoffQuality(s.tau);
  s.takeoff = clamp(lift / T.pushSpeed, 0, 1);
  if (s.pro) s.takeoff **= PRO_TUNING.sharp;
  const jump = (lift < 0 ? lift : T.pushSpeed * s.takeoff) * (s.arcade ? ARCADE_TUNING.push : 1) * (1 + T.aimLift * s.aim);
  s.takeoffSpeed = s.v;
  s.x = 0; s.y = s.hop * Math.cos(a);
  s.vx = s.v * Math.cos(a) + jump * Math.sin(a);
  s.vy = -s.v * Math.sin(a) + jump * Math.cos(a);
  s.pitch = 6 * RAD;
  s.spin = takeoffSpin(s.tau) + T.aimSpin * s.aim * (s.tau === null ? 0 : 1);
  s.lie = T.takeoffBody; s.lieV = 0;
  s.unfolding = s.tau === null ? 0.05 : Math.max(0, T.pushIdeal - s.tau); // s: kto nie zdazyl sie wyprostowac na stole, prostuje sie w powietrzu i pozniej kladzie sie na narty
  if (s.arcade && s.takeoff >= ARCADE_TUNING.great) s.gusts = 1;
  s.phase = 'flight';
  emit(s, 'takeoff', { quality: s.takeoff, speed: s.takeoffSpeed });
  if (s.tau > T.pushIdeal + T.tooEarly) { s.spin = T.trip; fallFrom(s, 'early'); } // opada juz z powrotem na stol, a stolu pod nim nie ma
}
