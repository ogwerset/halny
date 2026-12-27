// Wyglad materialow skoczka z bliska: pianka kombinezonu z walkami w zgieciach, plastron, skora, rekawice.
// Wszystko liczy sie z polozenia na kroju (przed ugieciem), wiec wzor trzyma sie ciala i nie potrzebuje dodatkowych tekstur.
import * as THREE from 'three';
import { OBLANY } from '../maskotka.js';
import { STROJE, ktoryStroj } from '../kombinezony.js';
import { createStyk, STYK_HEAD, stykGlsl } from './styk.js';

// Miejsce na kroju: odwrotnosc cialo.warp z tools/blender/skoczek/cialo.py, bo wzory ponizej, brzeg plastronu i szwy licza sie w ukladzie kroju
const CUT = /* glsl */`
  float raised(float y){ return y < .552 ? .028 * smoothstep(.152, .552, y) : y < .972 ? .028 + .009 * smoothstep(.552, .972, y) : .037 * (1. - smoothstep(.972, 1.493, y)); }
  vec3 onCut(vec3 p){
    float arm = smoothstep(.07, .17, abs(p.z) + (p.y - 1.49) * .36) * step(.847, p.y), y = p.y - raised(p.y); y = p.y - raised(y); y = p.y - raised(y); y = mix(y, p.y, arm);
    return vec3(p.x, y, p.z - sign(p.z) * .014 * mix(min(1., abs(p.z) / .212) * smoothstep(1.2, 1.4, y) * (1. - smoothstep(1.547, 1.597, y)), 1., arm)); // barki szersze niz w kroju
  }
`;
const VERTEX = 'vRest = onCut(position);\n', PASS = /* glsl */`${CUT}varying vec3 vRest;
  uniform vec2 uAir; // jak mocno wieje po kombinezonie (1: zwykly lot przy 27 m/s bez wiatru) i czas skoku
  /** Pianka ledwo drga w pedzie powietrza: dluga, plytka fala biegnie od przodu do tylu po nogawkach, plecach i rekawach. -> m */
  float flap(vec3 p){
    float side = abs(p.z), arm = smoothstep(.24, .34, side) * smoothstep(.95, 1.05, p.y), leg = smoothstep(.95, .75, p.y) * smoothstep(.09, .2, p.y), back = smoothstep(.03, -.06, p.x);
    float loose = leg * (.35 + .65 * back) * (.6 + .4 * smoothstep(.5, .25, p.y)) + arm * .55 + (1. - leg) * (1. - arm) * back * .45, t = uAir.y;
    float wave = sin(p.y * 24. + t * 74. + p.z * 11.) + .7 * sin(p.y * 15. - p.z * 19. + t * 53. + p.x * 16.), ripple = sin(p.y * 71. + t * 158. + sin(p.z * 31. + t * 21.) * 1.3) * back * (leg + .4 * arm);
    return loose * (uAir.x * (.0015 * wave + .0006 * ripple * uAir.x) + (uAir.x - 1.) * .0045 * back); // im mocniej wieje, tym pelniejszy tyl kombinezonu
  }
`;
const TOOLS = /* glsl */`
  uniform vec4 uBend; // zgiecie: kolano L i P, biodro L i P
  float hash3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float noise3(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.);
    return mix(mix(mix(hash3(i), hash3(i + e.yxx), f.x), mix(hash3(i + e.xyx), hash3(i + e.yyx), f.x), f.y),
               mix(mix(hash3(i + e.xxy), hash3(i + e.yxy), f.x), mix(hash3(i + e.xyy), hash3(i + e.yyy), f.x), f.y), f.z);
  }
  float crease(vec3 p){ return 1. - abs(noise3(p) * 2. - 1.); }
  float fold(vec3 p){ float n = noise3(p) * 2. - 1.; return 1.1 - sqrt(n * n + .035); } // jak crease, ale z zaokraglonym grzbietem: tkanina, nie papier
  float bell(float x, float w){ x /= w; return exp(-x * x); }
  /** Ile szczegolu wielkosci s (m) zmiesci sie jeszcze w pikselu. */
  float seen(float s){ return clamp(1.6 - length(fwidth(vRest)) / s * 1.6, 0., 1.); }
  /** Normalna z wysokosci h w metrach. */
  vec3 dent(vec3 n, float h){
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), a = cross(py, n), b = cross(n, px); float d = dot(px, a);
    vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b), r = abs(d) * n - g; return dot(r, r) > 1e-20 ? normalize(r) : n;
  }
`;
// Zgiecia pianki (tools/blender/skoczek/pianka.py): grube walki sa w ksztalcie siatki, a dokladne w trzech mapach - lot, dojazd i telemark. Mieszaja sie jak klucze ksztaltu w faldy.py split_up. W staniu z telemarku sa same nogawki: wyzej jego mapa ma pachwine wykrocznej nogi, ktora na prostym biodrze robila brudna plame
const SHEET = 'varying vec2 vSheet;\n', CRUMPLE = /* glsl */`
  uniform vec4 uSpread; // reka odwiedziona L i P, stopa pod kolanem jak w staniu L i P
  uniform sampler2D tFlight, tCrouch, tSpread;
  /** xy: odchylenie normalnej w ukladzie mapy, z: ile swiatla dochodzi do dna faldy. */
  vec3 crumple(vec3 p){
    float side = p.z < 0. ? 0. : 1., wide = abs(p.z), arm = smoothstep(.1, .2, wide + (p.y - 1.443) * .36) * smoothstep(.9, 1.02, p.y) * smoothstep(.1, .3, wide), high = smoothstep(.68, .8, p.y);
    float crouch = (1. - arm) * mix(mix(uBend.x, uBend.y, side), mix(uBend.z, uBend.w, side) * smoothstep(1.26, 1.12, p.y), high), open = mix(uSpread.x, uSpread.y, side) * mix(smoothstep(1.14, 1.28, p.y), 1., arm);
    vec3 up = texture2D(tSpread, vSheet).xyz, m = mix(texture2D(tFlight, vSheet).xyz, up, (1. - arm) * smoothstep(.72, .6, p.y) * mix(uSpread.z, uSpread.w, side)); m = mix(mix(m, texture2D(tCrouch, vSheet).xyz, min(crouch, 1.)), up, min(open, 1.)); return vec3(m.xy * 2. - 1.004, m.z);
  }
  vec3 pleated(vec3 n, vec2 m){
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 sx = dFdx(vSheet), sy = dFdy(vSheet); vec3 a = cross(py, n), b = cross(n, px), t = a * sx.x + b * sy.x, u = a * sx.y + b * sy.y;
    float d = max(dot(t, t), dot(u, u)); return d < 1e-20 ? n : normalize((t * m.x + u * m.y) * inversesqrt(d) + n * sqrt(max(.05, 1. - dot(m, m))));
  }
`;
const FOLDS = /* glsl */`
  /** Miejsce na rece: x od barku (0) przez lokiec (.288) do nadgarstka (.543), y na zewnatrz (+) albo od strony ciala, z do przodu od osi. */
  vec3 onArm(vec3 p){ vec2 g = vec2(abs(p.z) - .198, p.y - 1.446); float s = dot(g, vec2(.569, -.823)); return vec3(s, dot(g, vec2(.823, .569)), p.x + .014 - .03 * smoothstep(.288, .543, s)); }
  float weave(vec3 p){ vec3 w = p * 3600.; return (sin(w.y + w.x * .5) * sin(w.x + w.z)) * seen(.0013); }
`;
// satyna: przy krawedzi tylko troche jasniej, a polysk robia swiatla
const SATIN = /* glsl */`{ float rim = 1. - abs(dot(normal, normalize(vViewPosition))); rim *= rim * rim; diffuseColor.rgb += rim * diffuseColor.rgb * .3; }\n`;
const FUZZ = /* glsl */`{ float rim = 1. - abs(dot(normal, normalize(vViewPosition))); rim *= rim * rim; diffuseColor.rgb += rim * (diffuseColor.rgb * 1.1 + .05); }\n`;

// Stroj jest w jednej barwie i z wierzchu bez kresek: szyje sie go od srodka, wiec ani szwow, ani zamka pod plastronem nie widac.
const SUIT = {
  head: `${TOOLS}${CRUMPLE}${FOLDS} uniform vec3 uSuit, uSuitB; uniform float uWzor;
    vec3 rnd3(vec3 p){ return fract(sin(vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)))) * 43758.5453); }
    /** Nadruk sera: kule rozrzucone w siatce przecinaja tkanine, stad okragle dziury roznej wielkosci. Kark, mankiety i lydki sa w wosku. */
    vec3 cheese(vec3 p){
      vec3 c = vec3(.87, .43, .025) * (.93 + .14 * noise3(p * 6.)), q = p * 9.4 + 1.3, base = floor(q - .5); float best = 9., rim = 0.;
      for (int i = 0; i < 8; i++) { vec3 o = base + vec3(i & 1, (i >> 1) & 1, (i >> 2) & 1), r = rnd3(o), d = q - o - .5 - (r - .5) * .42; float size = .2 + .3 * r.x * r.y + .12 * step(.75, r.z), at = length(d) - size + smoothstep(.125, .095, abs(p.z)) * smoothstep(.72, .78, p.y) * smoothstep(1.08, 1.02, p.y); if (at < best) { best = at; rim = d.y / size; } }
      float px = fwidth(best) + .004, hole = smoothstep(px, -px, best); vec3 deep = mix(vec3(.52, .2, .008), vec3(.27, .09, .003), smoothstep(-.35, .95, rim) * smoothstep(-.3, 0., best));
      c = mix(c, vec3(1., .66, .13), smoothstep(.055, .0, best) * smoothstep(.2, -.8, rim) * .8); c = mix(c, deep, hole);
      float wave = .03 * sin(p.x * 34. + p.z * 21.) + .05 * noise3(vec3(p.x * 19., 2., p.z * 19.)), wax = max(smoothstep(-.006, .006, .36 + wave - p.y), smoothstep(-.006, .006, p.y - 1.47 - wave * .6));
      return mix(c, vec3(.34, .022, .01), wax);
    }
    float brzeg(float d){ float w = fwidth(d) * .75 + .0008; return smoothstep(-w, w, d); }
    float pas(float d, float w){ return brzeg(w * .5 - abs(d)); }
    /** Wzor z kombinezony.js w barwach gracza. */
    vec3 wzor(){
      vec3 A = uSuit, B = uSuitB, W = vec3(.86), D = A * .38, J = mix(A, vec3(1.), .32), c = A, p = vec3(vRest.x, vRest.y, abs(vRest.z)); float lewy = vRest.z < 0. ? 1. : -1., rekaw = step(.19 + clamp((1.42 - p.y) * .3, 0., .13), p.z) * step(.9, p.y), wzdluz = max(0., (p.z - .185) * .57 + (1.478 - p.y) * .82);
      ${STROJE.map(({ draw }, i) => (draw ? `if (abs(uWzor - ${i}.) < .5) { ${draw} }` : '')).filter(Boolean).join('\n      ')}
      return c;
    }`, pass: SHEET, vertex: 'vSheet = vec2(uv.x, 1. - uv.y);\n',
  color: /* glsl */`
    vec3 rest = vRest, pressed = crumple(rest); float mid = abs(rest.z);
    { vec3 c = diffuseColor.rgb * (uWzor > .5 ? wzor() : uSuit); float l = dot(c, vec3(.3, .6, .1)); c = mix(vec3(l), c, .95);
      c *= .975 + .035 * noise3(rest * 9.) + .035 * weave(rest);
      c *= 1. - .16 * smoothstep(.3, .16, length(vec2(fract(rest.y * 250. + .5 * step(.5, fract((rest.x + rest.z) * 125.))) - .5, fract((rest.x + rest.z) * 250.) - .5))) * seen(.0032); // naklucia, przez ktore pianka przepuszcza powietrze
      c *= mix(1., pressed.z, .85 - .5 * bell(rest.y - .9, .08)); // przy biodrach cien z lotu na prostej nodze bylby plama
      // w siadzie krok chowa sie miedzy udami i pod brzegiem plastronu: wypalony cien jest z pozy wyprostowanej, wiec ten trzeba dolozyc
      { float sit = smoothstep(.16, .25, max(uBend.z, uBend.w)); c *= 1. - .66 * sit * smoothstep(-.02, .03, rest.x) * smoothstep(.115, .035, mid + .35 * max(0., rest.y - .93)) * smoothstep(.76, .84, rest.y) * smoothstep(1.06, .98, rest.y); }
      // wdmuchany snieg na dole nogawek
      c = mix(c, vec3(.75), smoothstep(.2, .06, rest.y) * smoothstep(.5, .85, noise3(rest * 420.) * .45 + noise3(rest * 60.) * .55) * .3);
      diffuseColor.rgb = c; }
  `,
  normal: 'normal = pleated(normal, pressed.xy); normal = dent(normal, flap(rest) + weave(rest) * .00003);\n', glow: SATIN,
  rough: 'roughnessFactor = .6 + .08 * noise3(rest * 31.);\n', gloss: 'material.specularF90 = .55;\n',
};
// plastron: cienka siatka, ktora marszczy sie skosnie od pach, zbiera nad pasem i sklada miedzy lopatkami, gdy rece ida do tylu
const BIB = {
  attrs: 'attribute vec2 uv1;\n', pass: SHEET, vertex: 'vSheet = vec2(uv1.x, 1. - uv1.y);\n',
  head: `${TOOLS}${CRUMPLE}
    float drape(vec3 p){
      vec3 w = vec3(noise3(p * 7.), noise3(p * 7. + 5.), noise3(p * 7. + 11.)) * .05, q = p + w; float z = abs(p.z), pull = bell(z - .15, .07) * bell(p.y - 1.28, .13), low = bell(p.y - 1.05, .075);
      float slant = q.y * .8 - z * .62, a = fold(vec3(slant * 30., (q.y * .6 + z) * 7., q.x * 9.)), b = fold(vec3(q.x * 13. + z * 4., q.y * 34. + z * 9., q.z * 9.));
      float back = smoothstep(.0, -.05, p.x) * bell(p.y - 1.33, .1), pleat = fold(vec3(z * 34. + q.y * 5., q.y * 5., 3.));
      // brzeg jest na gumce, wiec nad nim material zbiera sie w pionowe faldki, a w przysiadzie klatka schodzi na biodra i sklada go w poprzek
      float hem = fold(vec3(z * 34. + q.x * 22. + w.y * 30., p.y * 9. + q.x * 5., q.x * 12. - z * 8.)), hang = fold(vec3(z * 15. + q.y * 6., q.y * 6., q.x * 15.) + 2.), sit = max(uBend.z, uBend.w);
      return a * a * .012 * pull + b * b * (.007 + .008 * sit) * low + pleat * pleat * .008 * back * bell(z - .05, .06) + hem * hem * .005 * bell(p.y - 1.03, .045) + hang * hang * .0062 * smoothstep(1.42, 1.25, p.y) + noise3(q * vec3(15., 9., 15.)) * .0045;
    }
    /** m od brzegu plastronu, ta sama linia co krawiec.bib_edge. */
    float rim(vec3 p){
      float z = abs(p.z), y = p.y - .047, arm = y < 1.2 ? mix(.26, .22, (y - .9) / .3) : y < 1.235 ? mix(.22, .175, (y - 1.2) / .035) : y < 1.27 ? mix(.175, .16, (y - 1.235) / .035) : y < 1.32 ? mix(.16, .155, (y - 1.27) / .05) : mix(.155, .152, (y - 1.32) / .18);
      return min(min(y - .965, arm - z), (length(vec2(z / .086, (y - 1.535 + .018 * clamp(p.x / .05 + .5, 0., 1.)) / .062)) - 1.) * .062);
    }
  `,
  color: /* glsl */`
    vec3 rest = vRest, pressed = crumple(rest); float cloth = drape(rest), hem = rim(rest); vec3 hole = fract(rest * 420.) - .5;
    { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(.3, .6, .1)); c = mix(vec3(l), c, .88) * (.93 + .12 * noise3(rest * 30.)) * mix(1., pressed.z, .5);
      c *= 1. - .22 * smoothstep(.32, .2, length(vec2(hole.y, hole.x + hole.z))) * seen(.0024);
      // lamowka na brzegu i stebnowanie tuz za nia
      c *= 1. - .3 * smoothstep(.0085, .0075, hem) - .3 * bell(hem - .0085, .0009) * seen(.003); diffuseColor.rgb = c; }
  `,
  normal: 'normal = pleated(normal, pressed.xy); normal = dent(normal, cloth + flap(rest) * .8 + .0012 * smoothstep(.0095, .0075, hem));\n', glow: FUZZ, rough: 'roughnessFactor = .74;\n',
};
// skora: usta z ostrym konturem i pionowymi zmarszczkami, zarost z pojedynczych wloskow, zaczerwieniony od mrozu nos i policzki, pory. uFace: ile zarostu, odcien skory
const SKIN = {
  head: `${TOOLS}
    uniform vec2 uFace;
    /** x: czerwien wargowa 0..1, y: ile m nad szpara ust (minus: dolna warga), z: polowa szerokosci ust jako ulamek. Szpara: twarz.py seam(). */
    vec3 lips(vec3 p){
      float s = abs(p.z), t = min(s / .0268, 1.), h = p.y - (1.6229 - .9 * pow(s, 1.9));
      float top = .0072 * (1. - pow(t, 2.4)) + .0011 * bell(s - .0058, .0034) - .0007 * bell(s, .0024), low = .0088 * pow(max(0., 1. - pow(t, 2.2)), .85), edge = h > 0. ? top - h : low + h, soft = max(.0005, fwidth(edge));
      return vec3(smoothstep(-soft, soft, edge + (noise3(p * 1100.) - .5) * .0007) * step(s, .0268) * smoothstep(.08, .088, p.x), h, t);
    }
    /** Brwi (x) i ogolona glowa (y): brew to waski luk nad oczodolem, a wlosy koncza sie nierowno na czole, za uchem i na karku. */
    vec2 brow(vec3 p){
      float s = abs(p.z), t = clamp((s - .014) / .046, 0., 1.), arc = 1.7135 + .006 * sin(t * 2.4) - .005 * t * t, thick = mix(.0064, .003, t), rag = (noise3(p * vec3(500., 260., 500.)) - .5) * .0035;
      float x = clamp((p.x + .1) / .2, 0., 1.), line = mix(1.655, 1.8, smoothstep(.12, 1., x)) + .006 * sin(p.z * 70.) + (noise3(p * 130.) - .5) * .012;
      return vec2(smoothstep(thick, thick * .1, abs(p.y - arc + rag)) * smoothstep(.009, .017, s) * smoothstep(.062, .052, s) * smoothstep(.055, .07, p.x), smoothstep(-.014, .03, p.y - line));
    }
    /** Ile zarostu rosnie w tym miejscu: szczeka, broda i nad gorna warga. */
    float beard(vec3 p, vec3 lip){
      float s = abs(p.z), jaw = smoothstep(1.646, 1.622, p.y + s * .1 - smoothstep(.034, .06, s) * .024) * smoothstep(1.54, 1.575, p.y), over = bell(p.y - 1.6345, .0062) * smoothstep(.032, .024, s) * (1. - .55 * bell(s, .0035));
      float bare = bell(s - .017, .008) * bell(p.y - 1.608, .006) * .7; // pod kacikami dolnej wargi wloskow prawie nie ma
      return max(jaw * (1. - .8 * bell(s, .03) * smoothstep(1.614, 1.628, p.y)), over) * (1. - lip.x) * (1. - bare) * smoothstep(-.03, .03, p.x);
    }
  `,
  color: /* glsl */`
    vec3 rest = vRest, lip = lips(rest); float hair = beard(rest, lip) * uFace.x;
    { vec3 c = diffuseColor.rgb * mix(vec3(1.03, 1.06, 1.13), vec3(.86, .76, .68), uFace.y); float z = abs(rest.z);
      float cold = bell(rest.y - 1.662, .02) * smoothstep(.05, .1, rest.x) * (.5 * bell(z, .017) + .42 * bell(z - .044, .02)), blood = noise3(rest * 62.) * .6 + noise3(rest * 150.) * .4;
      c *= mix(vec3(1.), vec3(1.04, .72, .68), clamp(cold * (.7 + .5 * blood), 0., 1.));
      c *= mix(vec3(1.03, 1.0, .97), vec3(.99, .91, .88), blood); // plamki: skora nigdzie nie ma rownej barwy
      // zarost: z daleka chlodny cien, z bliska pojedyncze wloski rosnace w dol
      float near = seen(.0011), dots = smoothstep(.6, .78, noise3(vec3(rest.x, rest.y * .55, rest.z) * 1500.)), patchy = .55 + .9 * noise3(rest * 95.);
      c = mix(c, c * vec3(.60, .60, .64), clamp(hair * patchy * mix(.52, .2 + 1.1 * dots, near), 0., 1.));
      vec2 fuzz = brow(rest); float strands = noise3(vec3(rest.x * 700. + rest.y * 500., rest.y * 260., rest.z * 1100.)); // brwi z wloskow i cien po maszynce na czaszce
      c = mix(c, c * vec3(.42, .36, .33), fuzz.x * mix(.7, .3 + .9 * strands, near)); c = mix(c, c * vec3(.66, .67, .71), fuzz.y * mix(.42, .16 + .75 * dots, near) * (.75 + .5 * noise3(rest * 40.)));
      // usta: gorna warga ciemniejsza, zmarszczki pionowe, spierzchniete jasniejsze miejsca
      float line = noise3(vec3(rest.z * 950., rest.y * 130., 3.)), dry = smoothstep(.55, .8, noise3(rest * vec3(200., 420., 200.)));
      vec3 red = c * mix(vec3(.80, .52, .56), vec3(.68, .43, .47), smoothstep(-.001, .001, lip.y)) * (.84 + .26 * mix(.5, line, seen(.0014))); red = mix(red, c * vec3(.92, .70, .72), dry * .35);
      c = mix(c, red, lip.x * .92);
      c *= 1. - .72 * bell(lip.y + .0002, .00075) * smoothstep(1., .93, lip.z) * smoothstep(.07, .08, rest.x) - .3 * bell(length(vec2(z - .0275, rest.y - 1.622)), .0032) * smoothstep(.07, .08, rest.x); // szpara i kaciki
      c *= .95 + .1 * mix(.5, noise3(rest * 700.), seen(.0016)); diffuseColor.rgb = c; }
  `,
  normal: `{ float pores = (noise3(rest * 1150.) * .00009 + noise3(rest * 520.) * .00012 + noise3(rest * 190.) * .00016) * (1. - lip.x), lines = noise3(vec3(rest.z * 950., rest.y * 130., 3.)) * .00022 * lip.x;
    normal = dent(normal, (pores + lines + smoothstep(.5, .8, noise3(vec3(rest.x, rest.y * .55, rest.z) * 1500.)) * .00006 * hair) * seen(.0018)); }\n`,
  // tluste czolo, nos i broda swieca sie mocniej niz policzki; usta najmocniej
  rough: 'roughnessFactor = mix(.56 - .13 * bell(vRest.z, .016) + .1 * noise3(vRest * 300.) + .1 * hair, .4, lip.x);\n',
  // cienka skora przepuszcza swiatlo: na krawedzi cienia robi sie czerwona, a pod swiatlo jasnieje
  glow: '{ float rim = 1. - abs(dot(normal, normalize(vViewPosition))); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.16, .92, .86), rim * .8) + rim * rim * vec3(.07, .026, .02); }\n',
};
// rekawica: skora marszczy sie w poprzek na zgieciach palcow, na grzbiecie sa przeszyte panele, a w szczelinach miedzy palcami siedzi brud
const HAND = /* glsl */`
  vec3 onHand(vec3 p){ vec2 g = vec2(abs(p.z) - .198, p.y - 1.446); return vec3(dot(g, vec2(.569, -.823)) - .543, dot(g, vec2(.823, .569)), p.x); } // x: od nadgarstka ku palcom, y: grzbiet, z: w bok
  float wrinkled(vec3 h){
    float slow = noise3(h * 60.) - .5, joint = bell(h.x - .1, .008) + .8 * bell(h.x - .138, .006) + .6 * bell(h.x - .162, .005) + .7 * bell(h.x - .012, .014), line = fold(vec3((h.x + slow * .006) * 330., h.y * 40., h.z * 40.));
    return line * (.18 + joint) * .0011 + fold(vec3(h.x * 70. + slow, h.y * 95., h.z * 95.)) * .0009;
  }
`;
const GLOVES = {
  head: `${TOOLS}${HAND}`, color: /* glsl */`vec3 rest = vRest, h = onHand(rest); float grain = noise3(rest * 420.) * .5 + noise3(rest * 170.) * .5, wrinkle = wrinkled(h);
    { float panel = abs(h.x - .074 - .012 * cos(h.z * 60.)), row = bell(panel, .0007) * seen(.003), hole = smoothstep(.25, .4, abs(fract(h.z * 330.) - .5)), worn = noise3(rest * 38.);
      diffuseColor.rgb *= (.74 + .2 * grain) * (1. - .35 * row * hole) * (.9 + .1 * smoothstep(.2, .6, worn)); diffuseColor.rgb *= mix(vec3(1.), vec3(.86, .84, .8), smoothstep(.09, .16, h.x) * .7); }\n`,
  normal: 'normal = dent(normal, wrinkle + grain * .0002 - .0008 * bell(abs(h.x - .074 - .012 * cos(h.z * 60.)), .0016));\n', glow: FUZZ, rough: 'roughnessFactor = .62 + .2 * grain;\n',
};
// czarne: golf z dzianiny, dlonie rekawic, lamowki, pasek gogli. Czern ma fakture i kurz, inaczej jest dziura w obrazie
const BLACK = {
  head: `${TOOLS}${HAND}`, color: /* glsl */`vec3 rest = vRest, h = onHand(rest); float neck = smoothstep(.09, .075, abs(rest.z)) * smoothstep(1.47, 1.5, rest.y) * smoothstep(1.64, 1.6, rest.y), palm = smoothstep(.22, .26, abs(rest.z)) * step(rest.y, 1.05);
    float knit = sin(rest.y * 2600.) * sin((rest.x + rest.z) * 2100.) * seen(.0022), slow = noise3(rest * 30.) - .5, wrinkle = palm * wrinkled(h) + neck * (fold(vec3(rest.x * 12., (rest.y + slow * .012) * 74., rest.z * 12.)) * .0042 + knit * .00012);
    { float dust = noise3(rest * 90.) * .6 + noise3(rest * 480.) * .4, dots = palm * smoothstep(.0011, .0007, length(fract(rest.yz * 210.) - .5) / 210.) * seen(.004);
      diffuseColor.rgb = diffuseColor.rgb * (.85 + .7 * dust + .25 * neck * knit) + .006 * dust + .009 * dots; }\n`,
  normal: 'normal = dent(normal, wrinkle + noise3(rest * 900.) * .00006 * seen(.002));\n', glow: FUZZ, rough: 'roughnessFactor = .78 + .12 * noise3(vRest * 60.);\n',
};
const BOOTS = {
  head: TOOLS, color: 'vec3 rest = vRest; float grain = noise3(rest * 700.); { float worn = smoothstep(.5, .8, noise3(rest * 42.)); diffuseColor.rgb *= .8 + .16 * grain - .12 * worn; }\n',
  normal: 'normal = dent(normal, grain * .00022 * seen(.003) + crease(rest * vec3(36., 60., 36.)) * .0011 * bell(rest.y - .13, .06));\n',
};
// lustrzana szyba: odbija snieg u dolu, ciemny pas lasu na wysokosci oczu i niebo nad nim, a barwa plynie z katem patrzenia przez trzy barwy powloki (gogle.js)
const VISOR = {
  head: `${TOOLS} uniform vec3 uLens, uLensEdge, uLensThird; uniform vec4 uLensWay;`, glow: /* glsl */`{ vec3 way = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix); float rim = 1. - abs(dot(normal, normalize(vViewPosition))), round = atan(way.z, way.x);
    float trees = .1 + .13 * noise3(vec3(round * 9., 1., 1.)) + .07 * noise3(vec3(round * 41., 2., 1.)), wood = smoothstep(trees, trees - .03, way.y) * smoothstep(-.1, -.05, way.y), sky = smoothstep(.0, .7, way.y);
    vec3 tint = mix(uLens, uLensEdge, smoothstep(.12, .75, rim)); tint = mix(tint, uLensThird, smoothstep(.55, .95, rim));
    tint = mix(tint, .34 + .34 * cos(6.283 * (vec3(0., .33, .67) + rim * 1.1 + way.y * .55 + .25)), uLensWay.x * .75); // teczowa powloka: barwa krazy z katem
    diffuseColor.rgb = tint * mix(mix(.62, .95, smoothstep(.0, -.6, way.y)), .62, sky) * (1. - .86 * wood) * (1. - .8 * uLensWay.y);
    if (uLensWay.z > 0.) { // nowsze modele: prawdziwe lustro. Snieg u dolu jest jasny, nad nim ostra, ciemna linia lasu i grani, potem niebo ciemniejsze ku gorze, a brzeg szyby tonie w cieniu ramki
      vec4 mark = texture2D(map, vMapUv); float ridge = .045 + .06 * noise3(vec3(round * 5., 7., 1.)) + .035 * noise3(vec3(round * 23., 9., 1.)), land = smoothstep(ridge + .012, ridge - .012, way.y), snow = smoothstep(-.015, -.045, way.y - .012 * noise3(vec3(round * 13., 4., 2.)));
      vec3 above = mix(vec3(1.22, 1.16, 1.1), vec3(.5, .54, .62), smoothstep(ridge, .62, way.y)), below = mix(vec3(.13, .14, .17), mix(vec3(1.12), vec3(.62, .66, .74), smoothstep(-.03, -.75, way.y)), snow);
      vec3 mirror = tint * mix(above, below, land); mirror += .16 * pow(rim, 3.) * mix(vec3(.75, .82, .95), vec3(1.), land * snow); // przy krawedzi szklo odbija wszystko, takze biel
      mirror = mix(mirror, mirror * mirror * .55 + mirror * .2, .55 * smoothstep(.55, .0, mark.r)); mirror *= mix(.16, 1., smoothstep(.0, .5, mark.r)) * (1. - .8 * uLensWay.y);
      diffuseColor.rgb = mix(mirror, vec3(uLensWay.w), mark.g); } }\n`,
};
// skorupa: lakier z drobnymi rysami, mat, platki metalu albo splot karbonu (uShell: chropowatosc, platki, splot). Pola gogli w tej samej teksturze to tasma paska i tworzywo ramki, wiec nie blyszcza jak kask
const HELMET = {
  head: `${TOOLS} uniform vec3 uShell;`, color: `vec3 rest = vRest; float strap = step(abs(vMapUv.x - .5), .092) * step(.73, vMapUv.y) * step(vMapUv.y, .95), frame = step(abs(vMapUv.x - .5), .092) * step(.65, vMapUv.y) * step(vMapUv.y, .73), shell = 1. - max(strap, frame), weave = 0.;
    { float ribs = sin((rest.x * 1.4 + rest.y * 2. + rest.z * 1.4) * 900.) * seen(.004); vec2 cell = floor(vec2(atan(rest.z, rest.x + .008) * 60., rest.y * 480.)); weave = mod(cell.x + cell.y, 2.) * seen(.004) + .5 * (1. - seen(.004)); // dalej niz pojedyncze wlokno splot zlewa sie w jednolita szarosc
      diffuseColor.rgb *= mix(.95 + .07 * noise3(rest * 45.), .84 + .12 * ribs, strap); float flakes = noise3(rest * 1500.) * seen(.0014) + .5 * (1. - seen(.0014)); diffuseColor.rgb *= 1. + shell * uShell.y * (flakes - .5) * .7; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (.7 + 1.1 * weave) + .012 * weave, shell * uShell.z); }\n`,
  rough: 'roughnessFactor = mix(uShell.x + .3 * smoothstep(.62, .9, noise3(vRest * vec3(260., 40., 260.)) * noise3(vRest * 21.) * 1.6) - .1 * weave * uShell.z, .34, frame); roughnessFactor = mix(roughnessFactor, .88, strap); \n',
  normal: 'metalnessFactor = shell * uShell.y * .55; normal = dent(normal, noise3(rest * 120.) * .00005 * seen(.006));\n',
};
const SHELL = { lakier: [0.13, 0, 0], mat: [0.62, 0, 0], metal: [0.24, 1, 0], karbon: [0.3, 0, 1] };
// narty: rysy wzdluz slizgu i szron na wierzchu. Polysk jest szeroki, a drobny wzor znika, gdy nie miesci sie w pikselu: inaczej cala narta blyska przy kazdej mijanej lampie
const SKI = {
  head: TOOLS, color: 'vec3 rest = vRest; { float near = seen(.012), scratch = smoothstep(.72, .95, noise3(vec3(rest.x * 5., rest.y * 300., rest.z * 900.))) * seen(.003), rime = smoothstep(.6, .85, noise3(rest * vec3(16., 60., 60.)) * .6 + mix(.5, noise3(rest * 230.), near) * .4); diffuseColor.rgb = mix(diffuseColor.rgb * (.93 + .1 * noise3(rest * 24.)), vec3(.72), scratch * .16 + rime * .3); }\n',
  rough: 'roughnessFactor = .52 + .24 * smoothstep(.45, .8, noise3(vRest * vec3(16., 60., 60.)));\n',
};
// Po upadku: uHarm.x ile sniegu przykleilo sie do stroju, y jak bardzo jest podarty i popekana szyba gogli
const POWDER = /* glsl */`
  if (uHarm.x > .01) { float n = noise3(vRest * 7.) * .5 + noise3(vRest * 31.) * .32 + noise3(vRest * 170.) * .18, lies = smoothstep(.8 - uHarm.x * .5, .92 - uHarm.x * .5, n); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .94) * (.82 + .3 * noise3(vRest * 420.)), lies * .94); }
`, TORN = /* glsl */`
  if (uHarm.y > .01) { // rozdarcia: dlugie szpary na udach, barkach i bokach, pod nimi ciemna bielizna, a brzeg strzepi sie jasnymi nitkami
    vec3 q = vRest * vec3(9., 5., 9.) + 17., w = vec3(noise3(vRest * 40.), noise3(vRest * 40. + 7.), 0.) * .22; float line_ = abs(noise3(q + w) - .5), where_ = smoothstep(.66 - .14 * uHarm.y, .72 - .14 * uHarm.y, noise3(vRest * 6.1 + 31.)), slit = smoothstep(.05 * uHarm.y, .036 * uHarm.y, line_) * where_, fray = smoothstep(.085 * uHarm.y, .05 * uHarm.y, line_) * where_;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .42, .4), fray * .5 * step(.45, noise3(vRest * 900.))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .02, .024), slit); }
`, CRACKED = /* glsl */`
  if (uHarm.y > .01) { // szyba peka gwiazda od miejsca uderzenia i pierscieniami wokol niego
    vec2 d = vec2(vRest.z - .034, vRest.y - 1.722); float far = length(d), turn_ = atan(d.y, d.x) + .13 * noise3(vec3(far * 34., 3., 1.)), part = turn_ * 1.7507 + .3 * sin(turn_ * 3.), spoke = abs(fract(part) - .5) * far * 1.4, leg = far * cos((fract(part + .5) - .5) / 1.7507) * 38. + .35 * noise3(vec3(floor(part + .5) * 3.7, 1., 5.)), ring = abs(fract(leg) - .5) / 38. + .01 * step(.52, noise3(vec3(floor(part + .5) * 5.3, floor(leg) * 7.1, 2.))), reach = .035 + .16 * uHarm.y;
    float line_ = max(smoothstep(.0011, .0004, spoke), smoothstep(.0009, .0003, ring) * smoothstep(.05, .01, far)) * smoothstep(reach, reach * .6, far) + smoothstep(.007, .003, far); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .84, .88), min(1., line_) * .85); }
`;
/** Plynny ser z wiadra maskotki: plama na piersi i ramionach, z ktorej zacieki schodza w dol. Gruby, gladki i blyszczacy. */
const CHEESE = /* glsl */`
  float ser_ = 0.;
  if (uSer.x > .01) { vec3 q = vRest - vec3(.05, 1.36, -.08); float n = noise3(vRest * 7.) * .65 + noise3(vRest * 19.) * .35, blob = max(n * .8 - .1 - length(q * vec3(.9, .74, .8)), n * .5 - .1 - length((vRest - vec3(.08, 1.72, -.05)) * vec3(.8, 1., 1.)));
    float lane = vRest.z * 23. + vRest.x * 8. + n * .5, drop = fract(sin(floor(lane) * 91.7) * 437.5), mid = abs(fract(lane) - .5), low = 1.22 - (.12 + .95 * drop) * (1. - exp(-uSer.y * (.5 + drop)));
    float run_ = smoothstep(.36 + .08 * n, .26, mid) * smoothstep(low - .012, low + .012, vRest.y) * smoothstep(1.5, 1.36, vRest.y) * step(.34, drop) * smoothstep(.2, -.12, vRest.z - .1); ser_ = uSer.x * max(smoothstep(.0, .035, blob), run_ * smoothstep(.4, .24, length(q.xz)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.905, .423, .0144) * (.86 + .24 * n) * (.8 + .2 * smoothstep(.03, .12, max(blob, run_ * .1))), ser_); }
`;
const AFTER = { suit: TORN + POWDER + CHEESE, bib: POWDER + CHEESE, skin: CHEESE, gloves: POWDER + CHEESE, black: POWDER + CHEESE, boots: POWDER, helmet: POWDER + CHEESE, visor: ' ' };
const SOAKED = Object.keys(AFTER).filter((name) => AFTER[name].includes(CHEESE));
const WEAR = { suit: SUIT, bib: BIB, skin: SKIN, gloves: GLOVES, black: BLACK, boots: BOOTS, visor: VISOR, helmet: HELMET, ski_top: SKI, ski_base: SKI };

const LOOSE = new Set(['suit', 'bib']); // co trzepocze

const flat = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); flat.needsUpdate = true; // bez map kombinezon jest po prostu gladszy

/** sheets: mapy zagniecen { lot, dojazd, telemark }, torso: numery kosci tulowia. -> { uniforms, of(nazwa materialu): dodatki dla lit(), bend(ile zgiete stawy), blow(migawka) } */
export function createCloth(sheets = {}, torso = [0, 1, 2]) {
  const uniforms = { tFlight: { value: sheets.lot ?? flat }, tCrouch: { value: sheets.dojazd ?? flat }, tSpread: { value: sheets.telemark ?? flat }, uSpread: { value: new THREE.Vector4() }, uBend: { value: new THREE.Vector4() }, uHarm: { value: new THREE.Vector2() }, uSer: OBLANY, uAir: { value: new THREE.Vector2() }, uFace: { value: new THREE.Vector2(0.55, 0.12) }, uSuit: { value: new THREE.Color('#fff') }, uSuitB: { value: new THREE.Color('#fff') }, uWzor: { value: 0 }, uLens: { value: new THREE.Vector3(0.66, 0.27, 0.06) }, uLensEdge: { value: new THREE.Vector3(0.42, 0.08, 0.2) }, uLensThird: { value: new THREE.Vector3(0.2, 0.16, 0.42) }, uLensWay: { value: new THREE.Vector4() }, uShell: { value: new THREE.Vector3(...SHELL.lakier) } };
  const styk = createStyk(), press = stykGlsl(torso); Object.assign(uniforms, styk.uniforms);
  return {
    styk,
    /** Zarost i odcien skory: od zawodnika, zawsze te same. n: numer rywala, gracz -1. */
    face(n, country) {
      const part = (k) => { const x = Math.sin((n + 2) * k) * 4375.85; return x - Math.floor(x); };
      uniforms.uFace.value.set(n < 0 ? 0.55 : 0.1 + 0.8 * part(12.9), n < 0 ? 0.12 : country === 'JPN' ? 0.3 + 0.12 * part(78.2) : 0.28 * part(78.2));
    },
    /** Szyba wedlug modelu z gogle.js. */
    lens({ lens: [near, edge], third = [0.2, 0.16, 0.42], rainbow = 0, clear = 0, shape, mark = 0.9 }) { uniforms.uLens.value.fromArray(near); uniforms.uLensEdge.value.fromArray(edge); uniforms.uLensThird.value.fromArray(third); uniforms.uLensWay.value.set(rainbow, clear, shape ? 1 : 0, mark); },
    /** Wykonczenie skorupy kasku: lakier, mat, metal albo karbon. */
    shell(finish = 'lakier') { uniforms.uShell.value.fromArray(SHELL[finish]); },
    /** Barwa stroju. art: wzor z kombinezony.js. */
    dye(suit, art, second) { if (suit) uniforms.uSuit.value.set(suit); if (second) uniforms.uSuitB.value.set(second); uniforms.uWzor.value = ktoryStroj(art); },
    of: (name) => (WEAR[name] ? { ...WEAR[name], uniforms, head: WEAR[name].head + (AFTER[name] ? 'uniform vec2 uHarm, uSer;\n' : ''), rough: (WEAR[name].rough ?? '') + (SOAKED.includes(name) ? 'roughnessFactor = mix(roughnessFactor, .2, ser_);\n' : ''), normal: (WEAR[name].normal ?? '') + (SOAKED.includes(name) ? 'normal = dent(normal, ser_ * .007);\n' : ''), color: (WEAR[name].color ?? '') + (AFTER[name] ?? ''), glow: (WEAR[name].glow ?? '') + (name === 'visor' ? CRACKED + POWDER : ''), pass: PASS + (WEAR[name].pass ?? ''), vertex: VERTEX + (WEAR[name].vertex ?? ''), shape: LOOSE.has(name) ? 'transformed += objectNormal * flap(position);\n' : '', attrs: (WEAR[name].attrs ?? '') + (LOOSE.has(name) ? STYK_HEAD : ''), after: LOOSE.has(name) ? press : '' } : null),
    /** f: migawka skoku. Im mocniejsze pierwsze uderzenie, tym wiecej sniegu na stroju; rozdarcia i pekniecia dopiero po takim, ktore lamie narty. */
    harm({ fall, landedT }) { const hit = fall?.slam ?? 0, torn = fall?.torn ?? 0, k = Math.min(1, landedT * 2.2); uniforms.uHarm.value.set(hit ? k * Math.min(0.62, 0.24 + Math.max(0, hit - 3) * 0.028) : 0, torn > 10 ? Math.min(1, 0.35 + (torn - 10) / 10) : 0); },
    /** f: migawka skoku. Ped powietrza rosnie z kwadratem predkosci wzgledem wiatru: pod narty (plus) kombinezon trzepocze mocniej, z tylu slabiej. */
    blow(f) { uniforms.uAir.value.set(Math.min(1.9, (Math.hypot(f.vx + f.wind, f.vy - f.windUp) / 27) ** 2) * (f.phase === 'flight' ? 1 : f.phase === 'inrun' ? 0.6 : 0.5), f.t % 60); },
    bend(amount) { uniforms.uBend.value.set(amount.kolano_L ?? 0, amount.kolano_R ?? 0, amount.biodro_L ?? 0, amount.biodro_R ?? 0); uniforms.uSpread.value.set((amount.bark_L ?? 0) + (amount.reka_L ?? 0), (amount.bark_R ?? 0) + (amount.reka_R ?? 0), amount.kostka_L ?? 0, amount.kostka_R ?? 0); },
  };
}
