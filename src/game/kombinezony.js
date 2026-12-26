// Wzory kombinezonow jako dane, tak jak kaski i narty. Barwy bierze gracz: A to barwa kombinezonu, B to drugi kolor. Nowy wzor to jeden wpis tutaj: ustawienia i stawka rywali biora go same.
/**
 * draw: kod GLSL, ktory zmienia c. Do dyspozycji ma: p (m, polozenie na stroju: x przod, y w gore od podeszwy, z w bok od osi, zawsze dodatnie), lewy (1 po lewej, -1 po prawej), rekaw (1 na rece), wzdluz (m od barku wzdluz reki),
 * barwy A, B, W, ciemna D i jasna J, brzeg(d): 1 tam, gdzie d > 0, z gladka krawedzia, pas(d, w): pasek szerokosci w wokol d = 0, i szum noise3.
 */
export const STROJE = [
  { id: 'gladki', name: 'Gładki', draw: '' },
  { id: 'boki', name: 'Boki', draw: 'float s = mix(p.z - .075 - .055 * smoothstep(.75, 1.2, p.y) + .02 * smoothstep(.7, .2, p.y), .035 - abs(p.x + .02), rekaw); s = min(s, .035 - abs(p.x + .012) + .02 * smoothstep(.9, 1.3, p.y)); c = mix(c, W, brzeg(s + .009)); c = mix(c, B, brzeg(s));' },
  { id: 'raglan', name: 'Raglan', draw: 'float s = max(rekaw > .5 ? .2 : -1., p.y + p.z * 1.15 - 1.545); c = mix(c, W, brzeg(s + .02)); c = mix(c, A, brzeg(s + .011)); c = mix(c, B, brzeg(s)); s = .33 - p.y + .1 * p.x; c = mix(c, W, pas(s + .02, .008)); c = mix(c, B, brzeg(s));' },
  { id: 'pasy', name: 'Pasy', draw: 'float h = rekaw > .5 ? wzdluz - .15 : .74 - p.y; c = mix(c, B, max(pas(h, .034), pas(h - .098, .03))); c = mix(c, W, pas(h - .05, .034));' },
  { id: 'skos', name: 'Skos', draw: 'float h = p.y + lewy * p.z * .62 * (1. - rekaw) + p.x * .25, e = rekaw > .5 ? (lewy > 0. ? .1 : -.1) : max(min(h - 1.16, 1.42 - h), min(h - .42, .6 - h)); c = mix(c, W, brzeg(e + .016)); c = mix(c, B, brzeg(e));' },
  { id: 'fala', name: 'Fala', draw: 'float h = (rekaw > .5 ? .36 - wzdluz : p.y - .62) + .055 * sin(p.x * 21. + lewy * p.z * 13. + 1.) + .02 * sin(p.x * 47. - p.z * 30.); c = mix(c, J, brzeg(.1 - h)); c = mix(c, W, brzeg(.062 - h)); c = mix(c, B, brzeg(.045 - h));' },
  { id: 'blyskawica', name: 'Błyskawica', draw: 'float zig = abs(fract(p.y * 3.4 + .1) - .5) * .19 - .045, h = p.x - zig + (rekaw > .5 ? .06 : .02 - .035 * smoothstep(.8, .3, p.y)), side = brzeg(max(p.z - .055, rekaw - .5)); c = mix(c, W, pas(h, .058) * side); c = mix(c, B, pas(h, .04) * side);' },
  { id: 'gran', name: 'Grań', draw: 'float u = p.x * 9. + lewy * p.z * 7., h = rekaw > .5 ? .52 - wzdluz : p.y - .06; for (int i = 0; i < 4; i++) { float k = float(i), r = .76 - .17 * k + .055 * (abs(fract(u * (.42 + .11 * k) + .37 * k) - .5) * 4. - 1.) + .03 * (abs(fract(u * 1.3 + .61 * k) - .5) * 4. - 1.) - .3 * rekaw; c = mix(c, i == 0 ? W : mix(A, B, (k + .3) / 3.3), brzeg(r - h)); }' },
  { id: 'krysztal', name: 'Kryształ', draw: 'vec3 q = vec3(p.x, p.y, lewy * p.z) * 13., b = floor(q); float f = 9., g = 9., id = 0.; for (int i = 0; i < 27; i++) { vec3 o = b + vec3(i % 3, (i / 3) % 3, i / 9) - 1., r = rnd3(o); float d = length(o + r - q); if (d < f) { g = f; f = d; id = r.y; } else g = min(g, d); } float hi = smoothstep(.15, 1.35, p.y - .35 * rekaw + .3 * (id - .5)); vec3 k = mix(B, A, step(.5, hi)); k *= .78 + .4 * fract(id * 7.3); c = mix(W * .85, k, smoothstep(.0, .07 + fwidth(g - f), g - f));' },
  { id: 'moro', name: 'Moro', draw: 'vec3 q = vec3(p.x, p.y * .8, lewy * p.z); float n = noise3(q * 13.) * .7 + noise3(q * 29.) * .3, m = noise3(q * 11. + 7.) * .7 + noise3(q * 27. + 3.) * .3; c = mix(c, D, brzeg((n - .55) * .1)); c = mix(c, B, brzeg((m - .57) * .1)); c = mix(c, J, brzeg((noise3(q * 21. + 19.) - .72) * .1));' },
  { id: 'raster', name: 'Raster', draw: 'float h = rekaw > .5 ? 1. - wzdluz / .55 : clamp((p.y - .1) / 1.2, 0., 1.), size = .62 * smoothstep(.95, .12, h); vec2 q = vec2((p.x + lewy * p.z) * 46., p.y * 46.); q = vec2(q.x + q.y, q.x - q.y) * .7071; float d = size - length(fract(q) - .5); c = mix(c, B, smoothstep(-.02 - fwidth(d), .02 + fwidth(d), d));' },
  { id: 'serowina', name: 'Serowina', own: true, draw: 'c = cheese(vRest);' },
];
export const strojOf = (id) => STROJE.find((m) => m.id === id) ?? STROJE[0];
export const ktoryStroj = (id) => Math.max(0, STROJE.findIndex((m) => m.id === id));
const RYWALE = STROJE.filter((m) => !m.own);
/** Rywale z jednego kraju maja ten sam wzor, jak prawdziwe druzyny. */
export const strojKraju = (country) => RYWALE[[...country].reduce((n, c) => (n * 7 + c.charCodeAt(0)) % 9973, 3) % RYWALE.length];
