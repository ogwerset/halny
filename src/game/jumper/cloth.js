// Wyglad materialow skoczka z bliska: splot, zagniecenia w stawach, szwy ze stebnowaniem, meszek na pod swiatlo, nadruk kombinezonu, skora.
// Wszystko liczy sie z polozenia na kroju (przed ugieciem), wiec wzor trzyma sie ciala i nie potrzebuje dodatkowych tekstur.
import * as THREE from 'three';

const VERTEX = 'vRest = position;\n', PASS = /* glsl */`varying vec3 vRest;
  uniform vec2 uAir; // jak mocno wieje po kombinezonie (0..1) i czas skoku
  /** Luzny material trzepocze w pedzie powietrza: fala biegnie od przodu do tylu po nogawkach, plecach i rekawach. -> m */
  float flap(vec3 p){
    float side = abs(p.z), arm = smoothstep(.24, .34, side) * smoothstep(.95, 1.05, p.y), leg = smoothstep(.95, .75, p.y) * smoothstep(.09, .2, p.y), back = smoothstep(.03, -.06, p.x);
    float loose = leg * (.35 + .65 * back) * (.6 + .4 * smoothstep(.5, .25, p.y)) + arm * .55 + (1. - leg) * (1. - arm) * back * .45, t = uAir.y;
    return uAir.x * loose * .0032 * (sin(p.y * 62. + t * 88. + p.z * 21.) + .7 * sin(p.y * 37. - p.z * 48. + t * 61. + p.x * 40.) + .5 * sin(p.y * 118. + t * 137.));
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
  float bell(float x, float w){ x /= w; return exp(-x * x); }
  /** Ile szczegolu wielkosci s (m) zmiesci sie jeszcze w pikselu. */
  float seen(float s){ return clamp(1.6 - length(fwidth(vRest)) / s * 1.6, 0., 1.); }
  /** Normalna z wysokosci h w metrach. */
  vec3 dent(vec3 n, float h){
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), a = cross(py, n), b = cross(n, px); float d = dot(px, a);
    vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b), r = abs(d) * n - g; return dot(r, r) > 1e-20 ? normalize(r) : n;
  }
`;
// zagniecenia biegna w poprzek konczyny i zbieraja sie tam, gdzie staw sciska material: pod kolanem, w pachwinie, w lokciu, nad butem
const FOLDS = /* glsl */`
  float folds(vec3 p, out float deep){
    float side = p.z < 0. ? 0. : 1., knee = mix(uBend.x, uBend.y, side), hip = mix(uBend.z, uBend.w, side), z = abs(p.z);
    float arm = smoothstep(.2, .27, z) * smoothstep(.9, 1.0, p.y), run = mix(p.y, dot(vec2(z, p.y), vec2(-.57, .82)), arm);
    vec3 warp = vec3(noise3(p * 9.), noise3(p * 9. + 7.), noise3(p * 9. + 19.)) * .035;
    vec3 q = vec3(p.x, run, z) + warp;
    float back = smoothstep(.04, -.05, p.x);
    float around = (1. - arm) * (bell(p.y - .505, .085) * (.3 + 1.1 * knee) * (.35 + .65 * back) + bell(p.y - .86, .1) * (.35 + .9 * hip) * (1. - .5 * back)
      + bell(p.y - .19, .09) * .75 + bell(p.y - .99, .05) * .5) + arm * (bell(run - .775, .06) * .9 + bell(run - .52, .05) * .5);
    deep = clamp(around, 0., 1.3);
    float big = crease(q * vec3(11., 34., 11.)), fine = crease(q * vec3(24., 78., 24.) + 3.);
    return (big * big * .0085 + fine * fine * .0024) * (.14 + deep);
  }
  float weave(vec3 p){ vec3 w = p * 2700.; return (sin(w.y + w.x * .5) * sin(w.x + w.z)) * seen(.0016); }
`;
const FUZZ = /* glsl */`{ float rim = 1. - abs(dot(normal, normalize(vViewPosition))); rim *= rim * rim; diffuseColor.rgb += rim * (diffuseColor.rgb * 1.1 + .05); }\n`;

// front: przedni panel (suit), a tylny z rekawami to trim; pasy maja kolor drugiego panelu
const SUIT = (front) => ({
  head: `${TOOLS}${FOLDS}uniform vec3 uOther[2];\n`,
  color: /* glsl */`
    vec3 rest = vRest; float deep, wrinkle = folds(rest, deep), seam = (vColor.a - .5) * .05; // m od szwu, z koloru wierzcholkow
    { vec3 c = diffuseColor.rgb; float l = dot(c, vec3(.3, .6, .1)); c = mix(vec3(l), c, .86);
      // nadruk: skosne pasy, ktore ku dolowi nogawki gestnieja i ciemnieja
      float slant = rest.y + rest.x * .55 + abs(rest.z) * .3;
      ${front ? /* glsl */`float t = clamp((.66 - slant) / .52, 0., 1.), cut = fract(slant * 13.), lines = smoothstep(t * 1.12 - .06, t * 1.12 - .06 - max(.04, fwidth(slant) * 13.), 1. - cut) * step(.001, t);
      c = mix(c, uOther[1] * .86, lines);` : /* glsl */`float t = smoothstep(.95, .3, slant), lines = smoothstep(.8, .84, fract(slant * 13.)); c = mix(c, c * 1.55 + .012, lines * t);`}
      c *= .9 + .2 * noise3(rest * 38.) + .05 * weave(rest);
      c *= 1. - .3 * smoothstep(.0021, .0, abs(seam)) ;
      // stebnowanie: dwa rzedy nitek po bokach szwu
      float row = smoothstep(.0009, .0004, abs(abs(seam) - .0042)), stitch = smoothstep(.15, .35, abs(fract(rest.y * 260.) - .5)); c = mix(c, c * .45 + .16, row * stitch * seen(.0022) * .8);
      ${front ? /* glsl */`// kryty suwak na biodrze
      { vec2 g = vec2(abs(rest.z) - .128, rest.y - .9), way = vec2(.2, .98); float along = dot(g, way), off = abs(dot(g, vec2(way.y, -way.x))), on = smoothstep(.062, .058, abs(along)) * step(0., rest.x);
        c = mix(c * (1. - .25 * on * smoothstep(.008, .002, off)), vec3(.012), on * smoothstep(.0026, .0018, off)); }` : ''}
      // wdmuchany snieg na dole nogawek
      c = mix(c, vec3(.75), smoothstep(.2, .06, rest.y) * smoothstep(.56, .8, noise3(rest * 150.) * .6 + noise3(rest * 34.) * .4) * .55);
      diffuseColor.rgb = c * (1. - .3 * min(deep, 1.) * smoothstep(.0035, .0, wrinkle)); }
  `,
  normal: 'normal = dent(normal, wrinkle + flap(rest) - .0011 * bell(seam, .0022) + weave(rest) * .00005);\n', glow: FUZZ,
  rough: 'roughnessFactor = clamp(.8 + .12 * noise3(vRest * 60.) - .1 * step(vRest.y, .2), .5, 1.);\n',
});
// plastron: cienka siatka, ktora marszczy sie skosnie od pach, zbiera nad pasem i sklada miedzy lopatkami, gdy rece ida do tylu
const BIB = {
  head: `${TOOLS}
    float drape(vec3 p){
      vec3 w = vec3(noise3(p * 7.), noise3(p * 7. + 5.), noise3(p * 7. + 11.)) * .05, q = p + w; float z = abs(p.z), pull = bell(z - .15, .07) * bell(p.y - 1.28, .13), low = bell(p.y - 1.05, .075);
      float slant = q.y * .8 - z * .62, a = crease(vec3(slant * 30., (q.y * .6 + z) * 7., q.x * 9.)), b = crease(vec3(q.x * 13., q.y * 36., q.z * 9.));
      float back = smoothstep(.0, -.05, p.x) * bell(p.y - 1.33, .1), pleat = crease(vec3(z * 34. + q.y * 5., q.y * 5., 3.));
      return a * a * .0085 * (.2 + pull) + b * b * .009 * (.18 + low) + pleat * pleat * .006 * back * bell(z - .05, .06);
    }
    /** m od brzegu plastronu, ta sama linia co krawiec.bib_edge. */
    float rim(vec3 p){
      float z = abs(p.z), y = p.y - .047, arm = y < 1.2 ? mix(.26, .24, (y - .9) / .3) : y < 1.31 ? mix(.24, .188, (y - 1.2) / .11) : y < 1.4 ? mix(.188, .167, (y - 1.31) / .09) : mix(.167, .16, (y - 1.4) / .1);
      return min(min(y - 1., arm - z), (length(vec2(z / .086, (y - 1.535 + .018 * clamp(p.x / .05 + .5, 0., 1.)) / .062)) - 1.) * .062);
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
// skora: zaczerwieniona od mrozu na nosie i policzkach, cien zarostu, pory; polysk tylko na czole i nosie
const SKIN = {
  head: TOOLS,
  color: /* glsl */`
    vec3 rest = vRest; { vec3 c = diffuseColor.rgb; float z = abs(rest.z), cold = bell(rest.y - 1.665, .024) * smoothstep(.05, .1, rest.x) * (.45 + .55 * bell(z, .02) + .35 * bell(z - .045, .018));
      float beard = smoothstep(1.652, 1.625, rest.y + z * .12 - (1. - bell(z, .03)) * .012) * smoothstep(1.53, 1.575, rest.y) * smoothstep(-.02, .05, rest.x);
      c = mix(c, c * vec3(1.12, .62, .56), cold * .75); c = mix(c, c * vec3(.62, .62, .66), beard * (.38 + .5 * noise3(rest * 900.) * seen(.002)));
      c *= .94 + .1 * noise3(rest * 160.) + .06 * noise3(rest * 700.); diffuseColor.rgb = c; }
  `,
  normal: 'normal = dent(normal, (noise3(rest * 900.) * .00016 + noise3(rest * 380.) * .00012) * seen(.0022));\n',
  rough: 'roughnessFactor = .5 + .12 * noise3(vRest * 300.);\n',
  glow: '{ float rim = 1. - abs(dot(normal, normalize(vViewPosition))); diffuseColor.rgb += rim * rim * vec3(.10, .035, .025); }\n',
};
const GLOVES = {
  head: TOOLS, color: 'vec3 rest = vRest; float grain = noise3(rest * 420.) * .5 + noise3(rest * 170.) * .5; diffuseColor.rgb *= .8 + .26 * grain;\n',
  normal: 'normal = dent(normal, (crease(rest * vec3(60., 90., 60.)) * .0009 + grain * .0004));\n', glow: FUZZ,
};
const BOOTS = {
  head: TOOLS, color: 'vec3 rest = vRest; float grain = noise3(rest * 700.); { float worn = smoothstep(.5, .8, noise3(rest * 42.)); diffuseColor.rgb *= .8 + .16 * grain - .12 * worn; }\n',
  normal: 'normal = dent(normal, grain * .00022 * seen(.003) + crease(rest * vec3(36., 60., 36.)) * .0011 * bell(rest.y - .13, .06));\n',
};
// lustrzana szyba: barwa plynie z katem patrzenia, od pomaranczu przez czerwien po fiolet
const VISOR = {
  head: TOOLS, glow: '{ float rim = 1. - abs(dot(normal, normalize(vViewPosition))), up = smoothstep(1.62, 1.74, vRest.y); diffuseColor.rgb = mix(mix(diffuseColor.rgb * vec3(1.05, .72, .6), diffuseColor.rgb * vec3(1.1, 1.35, 1.5), up), vec3(.30, .10, .42), smoothstep(.25, .9, rim)); }\n',
};
// lakier: drobne rysy i luska na polysku
const HELMET = {
  head: TOOLS, color: 'vec3 rest = vRest; diffuseColor.rgb *= .95 + .07 * noise3(rest * 45.);\n',
  rough: 'roughnessFactor = .13 + .3 * smoothstep(.62, .9, noise3(vRest * vec3(260., 40., 260.)) * noise3(vRest * 21.) * 1.6);\n',
  normal: 'normal = dent(normal, noise3(rest * 120.) * .00005 * seen(.006));\n',
};
// narty: rysy wzdluz slizgu i szron na wierzchu
const SKI = {
  head: TOOLS, color: 'vec3 rest = vRest; { float scratch = smoothstep(.72, .95, noise3(vec3(rest.x * 5., rest.y * 300., rest.z * 900.))), rime = smoothstep(.6, .85, noise3(rest * vec3(16., 60., 60.)) * .6 + noise3(rest * 230.) * .4); diffuseColor.rgb = mix(diffuseColor.rgb * (.93 + .1 * noise3(rest * 24.)), vec3(.72), scratch * .16 + rime * .3); }\n',
  rough: 'roughnessFactor = .3 + .35 * smoothstep(.45, .8, noise3(vRest * vec3(16., 60., 60.)));\n',
};
const WEAR = { suit: SUIT(true), trim: SUIT(false), bib: BIB, skin: SKIN, gloves: GLOVES, boots: BOOTS, visor: VISOR, helmet: HELMET, ski_top: SKI, ski_base: SKI };

const LOOSE = new Set(['suit', 'trim', 'bib']); // co trzepocze

/** -> { uniforms, of(nazwa materialu): dodatki dla lit(), bend(ile zgiete stawy), colors(suit, trim), blow(migawka) } */
export function createCloth() {
  const uniforms = { uBend: { value: new THREE.Vector4() }, uOther: { value: [new THREE.Color(), new THREE.Color()] }, uAir: { value: new THREE.Vector2() } };
  return {
    of: (name) => (WEAR[name] ? { ...WEAR[name], uniforms, pass: PASS, vertex: VERTEX, shape: LOOSE.has(name) ? 'transformed += objectNormal * flap(position);\n' : '' } : null),
    colors(suit, trim) { uniforms.uOther.value[0].set(suit); uniforms.uOther.value[1].set(trim); },
    /** f: migawka skoku. Ped powietrza rosnie z kwadratem predkosci. */
    blow(f) { uniforms.uAir.value.set(Math.min(1.2, (f.speed / 27) ** 2) * (f.phase === 'flight' ? 1 : f.phase === 'inrun' ? 0.6 : 0.5), f.t % 60); },
    bend(amount) { uniforms.uBend.value.set(amount.kolano_L ?? 0, amount.kolano_R ?? 0, amount.biodro_L ?? 0, amount.biodro_R ?? 0); },
  };
}
