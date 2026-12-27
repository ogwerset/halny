// Material oswietlony masztami. Zwykly MeshStandardMaterial, w ktorym lampy Three.js zastepuje wzor z masts.js,
// a dwa swiatla kierunkowe sceny oddaja tylko swoj cien (lewy i prawy).
import * as THREE from 'three';

const BEGIN = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )', AFTER = '#if ( NUM_RECT_AREA_LIGHTS > 0 )';
const source = THREE.ShaderChunk.lights_fragment_begin, from = source.indexOf(BEGIN), to = source.indexOf(AFTER);
if (from < 0 || to < 0) throw new Error('Zmienil sie shader Three.js: popraw night/lit.js');
const END = '// koniec masztow\n';
const LIGHTS = `${source.slice(0, from).replace('NUM_SUN_LIGHTS > 0 ||', '1 > 0 ||')}
  vec3 dL, cL, dR, cR; mastLight(vWorld, dL, cL, dR, cR);
  float shadeL = 1., shadeR = 1.;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 1
    if (receiveShadow) shadeL = castBy(directionalShadowMap[0], directionalLightShadows[0], vDirectionalShadowCoord[0]);
  #elif defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
    if (receiveShadow) {
      shadeL = castBy(directionalShadowMap[0], directionalLightShadows[0], vDirectionalShadowCoord[0]);
      shadeR = castBy(directionalShadowMap[1], directionalLightShadows[1], vDirectionalShadowCoord[1]);
    }
  #endif
  #ifdef USE_SHADOWMAP
    if (uDeck.w > 0. && receiveShadow) { shadeL = max(shadeL, behindDeck(vWorld, dL)); shadeR = max(shadeR, behindDeck(vWorld, dR)); }
  #endif
  #ifdef MAST_SHADE
    MAST_SHADE
  #endif
  { float k = length(dL); directLight.color = cL * k * shadeL; directLight.direction = normalize((viewMatrix * vec4(dL, 0.)).xyz); directLight.visible = true; }
  LAMP(directLight);
  #ifndef ONE_SUN
  { float k = length(dR); directLight.color = cR * k * shadeR; directLight.direction = normalize((viewMatrix * vec4(dR, 0.)).xyz); }
  LAMP(directLight);
  #endif
${END}${source.slice(to)}`;
// Zawodnik od przodu: nad bula swiatlo z doliny jest pelne, na wybiegu slabnie, na rozbiegu go nie ma
const VALLEY = `{ directLight.color = vec3(.95, 1., 1.) * uValley.y * smoothstep(-3., 14., vWorld.x) * mix(1., .2, smoothstep(uValley.x * .45, uValley.x * .95, vWorld.x)); directLight.direction = normalize((viewMatrix * vec4(.9, .3, .3, 0.)).xyz); }
  LAMP(directLight);
`;

/**
 * Co stoi miedzy kamera z boku a skoczkiem, znika z obrazu, a jego cien i swiatlo zostaja: maszt, statyw, obsluga przy bandzie.
 * x i z kamery, x skoczka i ile metrow od linii wzroku sprzatac (0: nic).
 */
export const FRONT = { value: new THREE.Vector4() };
export const inFront = (p) => `(uFront.w > 0. && ${p}.z * sign(uFront.y) > 2.2 && ${p}.z / uFront.y < 1.04 && abs(${p}.x - mix(uFront.z, uFront.x, ${p}.z / uFront.y)) < uFront.w)`;

/** Wyrwa w bandzie: strona (0: banda cala), od i do ktorego metra, polowa szerokosci stoku. Brzeg jest poszarpany. */
export const BREACH = { value: new THREE.Vector4() };
export const GONE = `uniform vec4 uBreach;
  bool gone(vec3 p){ float d = p.z * uBreach.x - uBreach.w; if (uBreach.x == 0. || d < -1.2 || d > 2.2) return false;
    float jag = .3 * sin(p.y * 7.3) + .16 * sin(p.y * 19.1 + 1.) + .07 * sin(p.y * 47.); return p.x > uBreach.y + jag && p.x < uBreach.z - .3 * sin(p.y * 8.7 + 2.) - .16 * sin(p.y * 23.); }\n`;

/**
 * Tory i czolo progu zatrzymuja swiatlo, wiec cien skoczka nie moze przez nie przejsc. Mapa cienia zna samego skoczka, dlatego pilnuje tego wzor: ponizej toru i za krawedzia progu jego cienia nie ma.
 * DECK: punkt toru przy skoczku, spadek toru, 1 gdy skoczek jest na rozbiegu albo tuz za progiem.
 */
export const DECK = { value: new THREE.Vector4() };
const DECK_HEAD = `uniform vec4 uDeck;
  float behindDeck(vec3 p, vec3 to) { if (p.x < -.08) return step(p.y, uDeck.y - (p.x - uDeck.x) * uDeck.z - .42);
    return to.x < 0. && abs(p.z - to.z / to.x * p.x) < 1.8 ? step(p.y - to.y / to.x * p.x, -.03) : 0.; }\n`;

/** Cien tuz pod skoczkiem: tam, gdzie cialo i narty zaslaniaja niebo i lampy rozbiegu. x, y, kat stoku, sila (0: leci wysoko). */
export const UNDER = { value: new THREE.Vector4() }, UNDER_TURN = { value: new THREE.Vector3(0, 1, 0) }; // UNDER_TURN: skret nart w poprzek jazdy (rad), ile widac samych nart (0 w upadku), ile m od osi lezy cialo
export const UNDER_HEAD = `uniform vec4 uUnder; uniform vec3 uUnderTurn;
  float under(vec3 p) { if (uUnder.w < .01) return 1.;
    vec2 d = p.xy - uUnder.xy; float s0 = d.x * cos(uUnder.z) - d.y * sin(uUnder.z), c = cos(uUnderTurn.x), t = sin(uUnderTurn.x), w = p.z - uUnderTurn.z, s = s0 * c + w * t, z = abs(w * c - s0 * t), off = abs(d.x * sin(uUnder.z) + d.y * cos(uUnder.z)); // off: ile m od powierzchni, po ktorej jedzie; grunt pod konstrukcja rozbiegu tego cienia nie dostaje
    float body = exp(-(s * s) / .5 - z * z / .55), ski = smoothstep(1.7, 1.2, abs(s - .35)) * exp(-pow((z - .17) / .085, 2.));
    return 1. - uUnder.w * smoothstep(1.1, .6, off) * min(.8, .68 * body + .4 * ski * uUnderTurn.y); }\n`;

/** Nadruk na cienkim brzegu: bez tego piksel na krawedzi czyta teksture spoza bryly i mruga obca barwa. */
const inside = (name) => THREE.ShaderChunk[name].replace('varying vec2 vMapUv', 'centroid varying vec2 vMapUv');
/**
 * Oszczedny obraz: niska i srednia jakosc skladaja te same wzory z #define LITE, czyli krocej. Osobny program, a nie warunek w srodku: krotszy jest naprawde i da sie to zmierzyc (tools/koszt.mjs).
 * Wyglad zmienia sie tylko w spokojnej chwili (quality.js), wiec w skoku nic sie od tego nie sklada.
 */
let lite = false; export const isLite = () => lite;
/** root: scena, ktorej materialy maja przejsc na drugi program. */
export function setLite(on, root = null) { lite = on; root?.traverse((o) => { for (const m of [o.material].flat()) if (m && live.has(m)) m.needsUpdate = true; }); }
/** Cien skoczka: na oszczednym obrazie cztery czytania w stalym ukladzie zamiast pieciu losowo obroconych. Losowanie przy malej liczbie pikseli strzepilo brzeg w zabki. */
const CAST = `
#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF ) && NUM_DIR_LIGHT_SHADOWS > 0
  float castBy(sampler2DShadow map, DirectionalLightShadow l, vec4 at) {
    #ifdef LITE
      vec3 p = at.xyz / at.w; p.z += l.shadowBias; if (any(lessThan(p.xy, vec2(0.))) || any(greaterThan(p, vec3(1.)))) return 1.;
      vec2 a = vec2(.9, .35) * l.shadowRadius / l.shadowMapSize, b = vec2(-a.y, a.x);
      return .25 * (texture(map, vec3(p.xy + a, p.z)) + texture(map, vec3(p.xy - a, p.z)) + texture(map, vec3(p.xy + b, p.z)) + texture(map, vec3(p.xy - b, p.z)));
    #else
      return getShadow(map, l.shadowMapSize, l.shadowIntensity, l.shadowBias, l.shadowRadius, at);
    #endif
  }
#endif\n`;
/** Snieg, kora, sukno: polysk lampy jest tak szeroki, ze zlewa sie z samym swiatlem, wiec na oszczednym obrazie zostaje samo swiatlo. */
const LAMP = (matte) => (matte && lite ? '#define LAMP(l) reflectedLight.directDiffuse += saturate(dot(geometryNormal, l.direction)) * l.color * BRDF_Lambert(material.diffuseContribution)\n' : '#define LAMP(l) RE_Direct(l, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight)\n');
/** To samo dla swiatla z nieba: bez rozdzielania na odbicia wielokrotne, ktorych na takiej powierzchni nie widac. */
const PLAIN = 'reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert(material.diffuseContribution); reflectedLight.indirectSpecular += radiance * .04;\n';
const live = new WeakMap(); // material -> zmienne, ktore teraz czyta jego program
/** Zmienne programu tego materialu, dla narzedzi z tools/. */
export const uniformsOf = (m) => live.get(m);
const SOFT = 'varying vec3 vdL, vcL, vdR, vcR;\n';

/**
 * Przerabia material na nocny. options:
 * uniforms, head (deklaracje i funkcje), color / normal / rough / gloss (kod po odpowiednim kroku; gloss: sila odbicia), shade (kod liczacy shadeL i shadeR), mask: true dla skoczka.
 * attrs: atrybuty siatki (deklaracja), widoczne tylko w wierzcholkach.
 * shape: kod, ktory przesuwa wierzcholek (transformed) przed ugieciem koscmi.
 * after: kod, ktory przesuwa go jeszcze po ugieciu.
 * pass: zmienne przekazywane z wierzcholkow (deklaracja), vertex: kod, ktory je ustawia.
 *   Skoczek dostaje w nocy jeszcze swiatlo z reflektorow, ktore stoja w dole i swieca pod gore.
 * front: to moze stanac przed kamera z boku. torn: czesc bandy, w ktorej moze powstac wyrwa.
 * soft: maszty liczone w wierzcholkach zamiast w kazdym pikselu. Dla siatek gesciejszych niz ok. 2 m, tam roznicy nie widac.
 * matte: snieg, kora, sukno. Odbicie nieba jest tak rozmyte, ze wystarcza jedno czytanie otoczenia zamiast dwoch.
 */
export function lit(material, masts, { uniforms = {}, attrs = '', pass = '', shape = '', after = '', vertex = '', head = '', color = '', rough = '', normal = '', shade = '', glow = '', gloss = '', mask = false, front = false, torn = false, soft = false, matte = false } = {}) {
  if (front) { uniforms = { ...uniforms, uFront: FRONT }; head = `uniform vec4 uFront;\n${head}`; color = `if (${inFront('vWorld')}) discard;\n${color}`; }
  if (torn) { uniforms = { ...uniforms, uBreach: BREACH }; head = `${GONE}${head}`; color = `if (gone(vWorld)) discard;\n${color}`; }
  const key = `${masts.key}|${color}|${rough}|${normal}|${shade}|${glow}|${gloss}|${mask}|${soft}|${matte}|${head.length}|${pass}|${attrs}|${shape}|${after}`;
  material.needsUpdate = true;
  // Three.js trzyma gotowe programy i przy znanym kluczu nie wola onBeforeCompile, a skoczek przechodzi ze skoczni na skocznie
  const now = live.get(material); if (now) Object.assign(now, masts.uniforms, uniforms);
  material.customProgramCacheKey = () => (lite ? `${key}|lite` : key);
  material.onBeforeCompile = (s) => {
    live.set(material, Object.assign(s.uniforms, masts.uniforms, uniforms, { uDeck: DECK }));
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorld, vWorldN;\n${attrs}${pass}${soft ? `${SOFT}${masts.glsl}` : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${shape}`)
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>\n${after}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vec4 wp = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        vWorld = (modelMatrix * wp).xyz; vWorldN = inverseTransformDirection(transformedNormal, viewMatrix);
        ${soft ? 'mastLight(vWorld, vdL, vcL, vdR, vcR);' : ''}
        ${vertex}`);
    if (mask) { s.vertexShader = s.vertexShader.replace('#include <uv_pars_vertex>', inside('uv_pars_vertex')); s.fragmentShader = s.fragmentShader.replace('#include <uv_pars_fragment>', inside('uv_pars_fragment')); }
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorld, vWorldN;\n${lite ? '#define LITE\n' : ''}${LAMP(matte)}${soft ? `${SOFT}uniform float uOpen;${masts.sun ? '\n#define ONE_SUN' : ''}` : masts.glsl}\n${mask && !masts.sun ? 'uniform vec2 uValley;\n' : ''}${DECK_HEAD}${pass}${head}`)
      .replace('#include <shadowmap_pars_fragment>', `#include <shadowmap_pars_fragment>${CAST}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${color}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${normal}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${glow}`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${gloss}`)
      .replace('#include <lights_fragment_begin>', (mask && !masts.sun ? LIGHTS.replace(END, `${VALLEY}${END}`) : LIGHTS).replace(/#ifdef MAST_SHADE[\s\S]*?#endif/, shade).replace('mastLight(vWorld, dL, cL, dR, cR);', soft ? 'dL = vdL; cL = vcL; dR = vdR; cR = vcR;' : '$&'))
      .replace('#include <lights_fragment_end>', matte && lite ? PLAIN : '$&')
      // odbite od sniegu swiatlo jest w nocy tylko tam, gdzie dochodza maszty; w dzien (uOpen 1) wszedzie
      .replace('#include <lights_fragment_maps>', `${matte ? '{ vec3 all = getIBLIrradiance(geometryNormal); irradiance += all; radiance += all * RECIPROCAL_PI; }' : '#include <lights_fragment_maps>'}
        { float near = clamp((cL.g + cR.g) * .32, uOpen, 1.1); irradiance *= near; radiance *= max(near, .25); }`)
      // kanal alfa niesie maske skoczka: jego nie rozmywa ruch kamery
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>${mask ? '\ngl_FragColor.a = 0.;' : ''}`);
  };
  return material;
}
