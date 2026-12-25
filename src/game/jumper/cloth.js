// Wyglad materialow skoczka z bliska: splot, zalamania w mocno zgietych stawach, szwy ze stebnowaniem, meszek pod swiatlo, skora.
// Wszystko liczy sie z polozenia na kroju (przed ugieciem), wiec wzor trzyma sie ciala i nie potrzebuje dodatkowych tekstur.
import * as THREE from 'three';

// Miejsce na kroju: odwrotnosc cialo.warp z tools/blender/skoczek/cialo.py, bo wzory ponizej, brzeg plastronu i szwy licza sie w ukladzie kroju
const CUT = /* glsl */`
  float raised(float y){ return y < .552 ? .028 * smoothstep(.152, .552, y) : y < .972 ? .028 + .009 * smoothstep(.552, .972, y) : .037 * (1. - smoothstep(.972, 1.493, y)); }
  vec3 onCut(vec3 p){
    float arm = smoothstep(.07, .17, abs(p.z) + (p.y - 1.49) * .36) * step(.847, p.y), y = p.y - raised(p.y); y = p.y - raised(y); y = p.y - raised(y); y = mix(y, p.y, arm);
    return vec3(p.x, y, p.z + sign(p.z) * .004 * min(1., abs(p.z) / .194) * smoothstep(1.2, 1.4, y) * (1. - smoothstep(1.547, 1.597, y)));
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
// Pianka ma kilka milimetrow, wiec nie marszczy sie drobno, tylko lamie: szerokie wybrzuszenia i ostre doliny miedzy nimi. Najmocniej w zgieciu lokcia i kolana, promieniscie od kroku, pod pacha i nad butem
const FOLDS = /* glsl */`
  uniform vec4 uArm; // zgiecie lokcia L i P, reka uniesiona L i P
  /** Miejsce na rece: x od barku (0) przez lokiec (.288) do nadgarstka (.543), y na zewnatrz (+) albo od strony ciala, z do przodu od osi. */
  vec3 onArm(vec3 p){ vec2 g = vec2(abs(p.z) - .198, p.y - 1.446); float s = dot(g, vec2(.569, -.823)); return vec3(s, dot(g, vec2(.823, .569)), p.x + .014 - .03 * smoothstep(.288, .543, s)); }
  float buckle(float n){ n = n * 2. - 1.; return sqrt(n * n + .012); }
  /** Wysokosc zalaman (m). deep: ile cienia w dolinie. */
  float folds(vec3 p, out float deep){
    float side = p.z < 0. ? 0. : 1., knee = mix(uBend.x, uBend.y, side), hip = mix(uBend.z, uBend.w, side), elbow = mix(uArm.x, uArm.y, side), z = abs(p.z), arm = smoothstep(.2, .27, z) * smoothstep(.9, 1.0, p.y), leg = 1. - arm;
    vec3 a = onArm(p), slow = vec3(noise3(p * 9.), noise3(p * 9. + 7.), noise3(p * 9. + 19.)) - .5;
    // w poprzek reki: w zgieciu lokcia od srodka, a slabiej na calym przedramieniu i przy barku, gdzie rekaw schodzi z ramienia
    float inside = smoothstep(-.035, .03, a.z), bent = bell(a.x - .285, .055) * (.16 + elbow * inside), sleeve = bell(a.x - .43, .08) * .2 + bell(a.x - .09, .06) * .32 * smoothstep(.03, -.03, a.y);
    float cross = buckle(noise3(vec3(a.x * 34. + slow.x * 1.6 + a.z * 7., a.y * 9., a.z * 9.) + 3.)), h = arm * (bent * .011 + sleeve * .0062) * cross;
    deep = arm * (bent + sleeve) * (1. - cross);
    // w kroku: linie rozchodza sie od srodka ku biodrom
    vec2 g = vec2(z + .012, p.y - .85); float way = atan(g.y, g.x), far = length(g), front = smoothstep(-.03, .04, p.x);
    float fan = buckle(noise3(vec3(way * 4.2 + slow.y * 1.4, far * 8., 5.))), fanned = leg * smoothstep(.02, .06, far) * smoothstep(.2, .09, far) * (.3 + .5 * hip) * (.35 + .65 * front);
    h += fanned * .0105 * fan; deep += fanned * (1. - fan);
    // pod kolanem i nad pieta material sie sklada, z przodu kolana jest napiety
    float back = smoothstep(.02, -.045, p.x), ham = leg * bell(p.y - .5, .06) * back * (.14 + knee), stack = leg * bell(p.y - .2, .075) * .26, seat = leg * bell(p.y - .8, .045) * back * .22;
    float line = buckle(noise3(vec3(p.x * 8., p.y * 30. + slow.z * 1.8 + z * 6., z * 8.) + 11.)); h += (ham * .0115 + stack * .0062 + seat * .008) * line; deep += (ham + stack + seat) * (1. - line);
    deep = clamp(deep, 0., 1.);
    // duza, plytka fala: pianka nigdzie nie lezy jak odlana, wiec polysk sie na niej lamie
    return h + (noise3(p * vec3(17., 9., 17.)) + .4 * noise3(p * vec3(34., 20., 34.) + 5.)) * .0034;
  }
  float weave(vec3 p){ vec3 w = p * 3600.; return (sin(w.y + w.x * .5) * sin(w.x + w.z)) * seen(.0013); }
  /** Szwy i zamek na rekawie. x: rowek szwu (m, ujemny), y: ile czarnej tasmy zamka, z: gdzie nitka. */
  vec3 sewn(vec3 p){
    vec3 a = onArm(p); float on = smoothstep(.215, .24, abs(p.z)) * smoothstep(.93, .96, p.y), out_ = step(0., a.y), rear = step(p.x, .0) * smoothstep(.1, .08, abs(p.z)) * smoothstep(.79, .8, p.y) * step(p.y, 1.5);
    float top = abs(a.z + .014), low = abs(a.z - .004), zip = on * out_ * smoothstep(.352, .355, a.x), mid = abs(p.z);
    float groove = bell(top, .0016) * on * out_ + bell(low, .0016) * on * (1. - out_) + bell(mid, .0016) * rear, thread = max(smoothstep(.0008, .0004, abs(top - .0046)) * on * out_, smoothstep(.0007, .0003, abs(mid - .004)) * rear);
    return vec3(-groove, zip * smoothstep(.0036, .003, top), thread * smoothstep(.12, .3, abs(fract((on > .5 ? a.x : p.y) * 280.) - .5)) * seen(.0022));
  }
`;
// satyna: przy krawedzi tylko troche jasniej, a polysk robia swiatla
const SATIN = /* glsl */`{ float rim = 1. - abs(dot(normal, normalize(vViewPosition))); rim *= rim * rim; diffuseColor.rgb += rim * diffuseColor.rgb * .35; }\n`;
const FUZZ = /* glsl */`{ float rim = 1. - abs(dot(normal, normalize(vViewPosition))); rim *= rim * rim; diffuseColor.rgb += rim * (diffuseColor.rgb * 1.1 + .05); }\n`;

// front: przedni panel (suit), a tylny z rekawami to trim. Gladkie pola koloru, jak na prawdziwych strojach
const SUIT = (front) => ({
  head: `${TOOLS}${FOLDS}`,
  color: /* glsl */`
    vec3 rest = vRest, sew = sewn(rest); float deep, wrinkle = folds(rest, deep), seam = (vColor.a - .5) * .05; // m od szwu, z koloru wierzcholkow
    { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(.3, .6, .1)); c = mix(vec3(l), c, .94);
      c *= .96 + .06 * noise3(rest * 14.) + .05 * weave(rest);
      c *= 1. - .34 * deep; c *= 1. - .3 * smoothstep(.0021, .0, abs(seam)) + .28 * sew.x;
      // stebnowanie: dwa rzedy nitek po bokach szwu
      float row = smoothstep(.0009, .0004, abs(abs(seam) - .0042)), stitch = smoothstep(.15, .35, abs(fract(rest.y * 260.) - .5)); c = mix(c, c * .45 + .16, max(row * stitch * seen(.0022), sew.z) * .8); c = mix(c, vec3(.011), sew.y);
      ${front ? /* glsl */`// kryty suwak na biodrze
      { vec2 g = vec2(abs(rest.z) - .128, rest.y - .9), way = vec2(.2, .98); float along = dot(g, way), off = abs(dot(g, vec2(way.y, -way.x))), on = smoothstep(.062, .058, abs(along)) * step(0., rest.x);
        c = mix(c * (1. - .25 * on * smoothstep(.008, .002, off)), vec3(.012), on * smoothstep(.0026, .0018, off)); }` : ''}
      // w siadzie krok chowa sie miedzy udami i pod brzegiem plastronu: wypalony cien jest z pozy wyprostowanej, wiec ten trzeba dolozyc
      { float mid = abs(rest.z), sit = smoothstep(.16, .25, max(uBend.z, uBend.w)); c *= 1. - .66 * sit * smoothstep(-.02, .03, rest.x) * smoothstep(.115, .035, mid + .35 * max(0., rest.y - .93)) * smoothstep(.76, .84, rest.y) * smoothstep(1.06, .98, rest.y); }
      // wdmuchany snieg na dole nogawek
      c = mix(c, vec3(.75), smoothstep(.2, .06, rest.y) * smoothstep(.5, .85, noise3(rest * 420.) * .45 + noise3(rest * 60.) * .55) * .3);
      diffuseColor.rgb = c; }
  `,
  normal: 'normal = dent(normal, wrinkle + flap(rest) - .0011 * bell(seam, .0022) + sew.x * .0011 + sew.y * .0008 + weave(rest) * .000035);\n', glow: SATIN,
  rough: 'roughnessFactor = mix(.5 + .1 * noise3(rest * 23.), .62, sew.y);\n',
});
// plastron: cienka siatka, ktora marszczy sie skosnie od pach, zbiera nad pasem i sklada miedzy lopatkami, gdy rece ida do tylu
const BIB = {
  head: `${TOOLS}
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
    vec3 rest = vRest; float cloth = drape(rest), hem = rim(rest); vec3 hole = fract(rest * 420.) - .5;
    { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(.3, .6, .1)); c = mix(vec3(l), c, .88) * (.93 + .12 * noise3(rest * 30.));
      c *= 1. - .22 * smoothstep(.32, .2, length(vec2(hole.y, hole.x + hole.z))) * seen(.0024);
      // lamowka na brzegu i stebnowanie tuz za nia
      c *= 1. - .3 * smoothstep(.0085, .0075, hem) - .3 * bell(hem - .0085, .0009) * seen(.003); diffuseColor.rgb = c; }
  `,
  normal: 'normal = dent(normal, cloth + flap(rest) * .8 + .0012 * smoothstep(.0095, .0075, hem));\n', glow: FUZZ, rough: 'roughnessFactor = .74;\n',
};
// skora: usta z ostrym konturem i pionowymi zmarszczkami, zarost z pojedynczych wloskow, zaczerwieniony od mrozu nos i policzki, pory. uFace: ile zarostu, odcien skory
const SKIN = {
  head: `${TOOLS}
    uniform vec2 uFace;
    /** x: czerwien wargowa 0..1, y: ile m nad szpara ust (minus: dolna warga), z: polowa szerokosci ust jako ulamek. Szpara: twarz.py seam(). */
    vec3 lips(vec3 p){
      float s = abs(p.z), t = min(s / .0268, 1.), h = p.y - (1.6229 - .9 * pow(s, 1.9));
      float top = .0072 * (1. - pow(t, 2.4)) + .0011 * bell(s - .0058, .0034) - .0007 * bell(s, .0024), low = .0088 * pow(1. - pow(t, 2.2), .85), edge = h > 0. ? top - h : low + h, soft = max(.0005, fwidth(edge));
      return vec3(smoothstep(-soft, soft, edge + (noise3(p * 1100.) - .5) * .0007) * step(s, .0268) * smoothstep(.08, .088, p.x), h, t);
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
const GLOVES = {
  head: TOOLS, color: 'vec3 rest = vRest; float grain = noise3(rest * 420.) * .5 + noise3(rest * 170.) * .5; diffuseColor.rgb *= .8 + .26 * grain;\n',
  normal: 'normal = dent(normal, (crease(rest * vec3(60., 90., 60.)) * .0009 + grain * .0004));\n', glow: FUZZ,
};
const BOOTS = {
  head: TOOLS, color: 'vec3 rest = vRest; float grain = noise3(rest * 700.); { float worn = smoothstep(.5, .8, noise3(rest * 42.)); diffuseColor.rgb *= .8 + .16 * grain - .12 * worn; }\n',
  normal: 'normal = dent(normal, grain * .00022 * seen(.003) + crease(rest * vec3(36., 60., 36.)) * .0011 * bell(rest.y - .13, .06));\n',
};
// lustrzana szyba: odbija snieg u dolu, ciemny pas lasu na wysokosci oczu i niebo nad nim, a barwa plynie z katem patrzenia od zlota po fiolet
const VISOR = {
  head: `${TOOLS} uniform vec3 uLens, uLensEdge;`, glow: /* glsl */`{ vec3 way = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix); float rim = 1. - abs(dot(normal, normalize(vViewPosition))), round = atan(way.z, way.x);
    float trees = .1 + .13 * noise3(vec3(round * 9., 1., 1.)) + .07 * noise3(vec3(round * 41., 2., 1.)), wood = smoothstep(trees, trees - .03, way.y) * smoothstep(-.1, -.05, way.y), sky = smoothstep(.0, .7, way.y);
    vec3 tint = mix(uLens, uLensEdge, smoothstep(.12, .75, rim)); tint = mix(tint, vec3(.2, .16, .42), smoothstep(.6, .95, rim));
    diffuseColor.rgb = tint * mix(mix(.62, .95, smoothstep(.0, -.6, way.y)), .62, sky) * (1. - .86 * wood); }\n`,
};
// lakier: drobne rysy i luska na polysku
const HELMET = {
  head: TOOLS, color: 'vec3 rest = vRest; diffuseColor.rgb *= .95 + .07 * noise3(rest * 45.);\n',
  rough: 'roughnessFactor = .13 + .3 * smoothstep(.62, .9, noise3(vRest * vec3(260., 40., 260.)) * noise3(vRest * 21.) * 1.6);\n',
  normal: 'normal = dent(normal, noise3(rest * 120.) * .00005 * seen(.006));\n',
};
// narty: rysy wzdluz slizgu i szron na wierzchu. Polysk jest szeroki, a drobny wzor znika, gdy nie miesci sie w pikselu: inaczej cala narta blyska przy kazdej mijanej lampie
const SKI = {
  head: TOOLS, color: 'vec3 rest = vRest; { float near = seen(.012), scratch = smoothstep(.72, .95, noise3(vec3(rest.x * 5., rest.y * 300., rest.z * 900.))) * seen(.003), rime = smoothstep(.6, .85, noise3(rest * vec3(16., 60., 60.)) * .6 + mix(.5, noise3(rest * 230.), near) * .4); diffuseColor.rgb = mix(diffuseColor.rgb * (.93 + .1 * noise3(rest * 24.)), vec3(.72), scratch * .16 + rime * .3); }\n',
  rough: 'roughnessFactor = .52 + .24 * smoothstep(.45, .8, noise3(vRest * vec3(16., 60., 60.)));\n',
};
const WEAR = { suit: SUIT(true), trim: SUIT(false), bib: BIB, skin: SKIN, gloves: GLOVES, boots: BOOTS, visor: VISOR, helmet: HELMET, ski_top: SKI, ski_base: SKI };

// powloki szyb: [na wprost, na krawedzi] - pomaranczowa, niebieska, zielona, czerwona, srebrna
const LENSES = [[[0.66, 0.27, 0.06], [0.42, 0.08, 0.2]], [[0.06, 0.2, 0.5], [0.2, 0.08, 0.42]], [[0.2, 0.42, 0.08], [0.5, 0.36, 0.05]], [[0.6, 0.09, 0.05], [0.5, 0.26, 0.05]], [[0.34, 0.37, 0.42], [0.14, 0.17, 0.26]]];
const LOOSE = new Set(['suit', 'trim', 'bib']); // co trzepocze

/** -> { uniforms, of(nazwa materialu): dodatki dla lit(), bend(ile zgiete stawy), blow(migawka) } */
export function createCloth() {
  const uniforms = { uBend: { value: new THREE.Vector4() }, uArm: { value: new THREE.Vector4() }, uAir: { value: new THREE.Vector2() }, uFace: { value: new THREE.Vector2(0.55, 0.12) }, uLens: { value: new THREE.Vector3(0.66, 0.27, 0.06) }, uLensEdge: { value: new THREE.Vector3(0.42, 0.08, 0.2) } };
  return {
    /** Zarost, odcien skory i szyba gogli: od zawodnika, zawsze te same. n: numer rywala, gracz -1. */
    face(n, country) {
      const part = (k) => { const x = Math.sin((n + 2) * k) * 4375.85; return x - Math.floor(x); }, [near, edge] = LENSES[n < 0 ? 0 : Math.floor(part(3.7) * LENSES.length)];
      uniforms.uFace.value.set(n < 0 ? 0.55 : 0.1 + 0.8 * part(12.9), n < 0 ? 0.12 : country === 'JPN' ? 0.3 + 0.12 * part(78.2) : 0.28 * part(78.2)); uniforms.uLens.value.fromArray(near); uniforms.uLensEdge.value.fromArray(edge);
    },
    of: (name) => (WEAR[name] ? { ...WEAR[name], uniforms, pass: PASS, vertex: VERTEX, shape: LOOSE.has(name) ? 'transformed += objectNormal * flap(position);\n' : '' } : null),
    /** f: migawka skoku. Ped powietrza rosnie z kwadratem predkosci wzgledem wiatru: pod narty (plus) kombinezon trzepocze mocniej, z tylu slabiej. */
    blow(f) { uniforms.uAir.value.set(Math.min(1.9, (Math.hypot(f.vx + f.wind, f.vy - f.windUp) / 27) ** 2) * (f.phase === 'flight' ? 1 : f.phase === 'inrun' ? 0.6 : 0.5), f.t % 60); },
    bend(amount) { uniforms.uBend.value.set(amount.kolano_L ?? 0, amount.kolano_R ?? 0, amount.biodro_L ?? 0, amount.biodro_R ?? 0); uniforms.uArm.value.set(amount.lokiec_L ?? 0, amount.lokiec_R ?? 0, amount.reka_L ?? 0, amount.reka_R ?? 0); },
  };
}
