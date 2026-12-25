// Okna z wnetrzem: za szyba jest pokoj z glebia (sufit z lampa, sciany, blat z monitorami), policzony z promienia, bez dodatkowych bryl. Na szybie odbija sie niebo i snieg.
import * as THREE from 'three';

/** gain: ile jasniejsze niz look.window. Siatka musi miec uv w metrach i atrybut high (wysokosc szyby), czyli pochodzic z batch(null, true). */
export function createGlass(look, gain = 1) {
  const v = (a) => ({ value: new THREE.Vector3(...a) }), { around } = look;
  return new THREE.ShaderMaterial({
    uniforms: { uRoom: v(look.window.map((c) => c * gain)), uSky: v(around.sky), uLow: v(around.low), uSnow: v(around.snow.map((c, i) => c * around.low[i])) },
    vertexShader: 'attribute float high; varying vec3 at, n; varying vec2 vUv; varying float vHigh; void main(){ at = (modelMatrix * vec4(position, 1.)).xyz; n = normal; vUv = uv; vHigh = high; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.); }',
    fragmentShader: /* glsl */`
      varying vec3 at, n; varying vec2 vUv; varying float vHigh; uniform vec3 uRoom, uSky, uLow, uSnow;
      const float WIDE = 3.3, DEEP = 3.1;
      float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      void main(){
        vec3 N = normalize(n), D = normalize(at - cameraPosition), T = normalize(cross(vec3(0., 1., 0.), N) + 1e-5);
        vec3 d = vec3(dot(D, T), D.y, max(1e-3, -dot(D, N))); d.xy += sign(d.xy) * 1e-4;
        float cell = floor(vUv.x / WIDE), x = vUv.x - cell * WIDE, y = vUv.y, top = vHigh + .2, low = -.85;
        float k = hash(vec2(cell, floor(vHigh * 7.) + floor(at.y / 3.))), tz = DEEP / d.z, ty = ((d.y > 0. ? top : low) - y) / d.y, tx = ((d.x > 0. ? WIDE : 0.) - x) / d.x, t = min(tz, min(ty, tx));
        vec3 p = vec3(x, y, 0.) + d * t; float deep = p.z / DEEP, up = (p.y - low) / (top - low);
        // sciany jasniejsze u gory, sufit ze swietlowka wzdluz okna, podloga ciemna
        vec3 c = uRoom * vec3(1., .97, .92) * (.3 + .55 * up) * (tx < min(tz, ty) ? .72 : 1.) * (1. - .28 * deep);
        if (ty < min(tz, tx)) c = d.y > 0. ? uRoom * (.62 + 2.4 * smoothstep(.16, .1, abs(p.z - 1.5)) * smoothstep(.2, .32, min(x + d.x * t, WIDE - x - d.x * t))) : uRoom * .16;
        if (tz < min(tx, ty)) { vec2 w = vec2(p.x - WIDE * (.3 + .4 * k), p.y - vHigh * .55); c *= 1. - .45 * step(abs(w.x), .5) * step(abs(w.y), .34); }
        // blat przy szybie, na nim monitory
        float td = .55 / d.z; vec2 desk = vec2(x, y) + d.xy * td;
        if (td < t && desk.x > .12 && desk.x < WIDE - .12) {
          float at0 = abs(fract(desk.x * .92 + k) - .5) * 1.087, screen = step(at0, .27) * step(desk.y, .47) * step(.12, desk.y);
          if (desk.y < .09) c = uRoom * .1; else if (screen > .5) c = mix(uRoom * .07, vec3(.16, .24, .36) * (.25 + dot(uRoom, vec3(.33))), step(at0, .245) * step(desk.y, .445) * step(.15, desk.y) * step(.35, hash(vec2(cell, floor(desk.x * .92 + k)))));
        }
        c *= .45 + .75 * hash(vec2(cell + 3., floor(at.y / 3.)));
        // szyba: przyciemnia, a pod katem lustro
        vec3 R = reflect(D, N); float f = .13 + .87 * pow(1. - d.z, 5.);
        vec3 sky = R.y > 0. ? mix(uLow, uSky, smoothstep(.02, .55, R.y)) : mix(uLow, uSnow, smoothstep(0., -.25, R.y));
        gl_FragColor = vec4(mix(c * .88, sky, f), 1.);
      }`,
  });
}
