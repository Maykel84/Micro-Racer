// Precomputed ambient light: a grid of points across the whole room. Every point remembers how much light reaches it
// (from the window, the sky and bounced off walls and furniture) and from which side. So it is really darker under the table and behind a can,
// and a bright worktop lights up the underside of a cabinet. Moving things, meaning the cars, use it too. tools/bake-light.js makes the files.
import * as THREE from 'three';
import { wczytajBufor } from './files.js';
import { LEKKO } from './device.js';

const pusta = () => { const t = new THREE.Data3DTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, 1); t.needsUpdate = true; return t; };
export const swiatlo = {
  swBarwa: { value: pusta() }, swStrona: { value: pusta() }, swOd: { value: new THREE.Vector3() }, swRozmiar: { value: new THREE.Vector3(1, 1, 1) },
  swKrok: { value: 1 }, swSkala: { value: 1 }, swSila: { value: 0 }, swCzas: { value: 0 }, swBarwnosc: { value: 1.45 },
};
const wczytane = new Map();

// File header: x, y, z of the grid corner, point spacing, number of points in x, y, z and the brightness scale. Then two RGBA blocks.
// barwnosc: how strongly colours bounced off furniture show (less in rooms with colourful walls, so that white stays white).
export function plikSwiatla(nazwa) {
  if (!wczytane.has(nazwa)) wczytane.set(nazwa, wczytajBufor(`./assets/lighting/${nazwa}.bin.gz`).then((dane) => {
    const n = new Float32Array(dane, 0, 8), ile = n[4] * n[5] * n[6] * 4;
    const mapa = (od) => { const t = new THREE.Data3DTexture(new Uint8Array(dane, od, ile), n[4], n[5], n[6]); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
    return { n, barwa: mapa(32), strona: mapa(32 + ile) };
  }).catch((e) => { wczytane.delete(nazwa); throw e; }));
  return wczytane.get(nazwa);
}
export async function wczytajSwiatlo(nazwa, barwnosc = 0.6) {
  if (LEKKO) for (const [n, plik] of wczytane) if (n !== nazwa) { wczytane.delete(n); plik.then((s) => { s.barwa.dispose(); s.strona.dispose(); }, () => {}); } // a phone keeps the light of one room only
  swiatlo.swBarwnosc.value = barwnosc;
  if (!nazwa) { swiatlo.swSila.value = 0; return; }
  const { n, barwa, strona } = await plikSwiatla(nazwa);
  swiatlo.swBarwa.value = barwa; swiatlo.swStrona.value = strona; swiatlo.swOd.value.set(n[0], n[1], n[2]); swiatlo.swKrok.value = n[3]; swiatlo.swRozmiar.value.set(n[4], n[5], n[6]); swiatlo.swSkala.value = n[7]; swiatlo.swSila.value = 1;
}

// Adds the grid to a material's shading. swP is the position in the room.
export function dodajSwiatlo(sh) {
  Object.assign(sh.uniforms, swiatlo);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 swP;').replace('#include <project_vertex>', `#include <project_vertex>
    vec4 swQ = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      swQ = instanceMatrix * swQ;
    #endif
    swP = (modelMatrix * swQ).xyz;`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 swP; uniform highp sampler3D swBarwa, swStrona; uniform vec3 swOd, swRozmiar; uniform float swKrok, swSkala, swSila, swCzas, swBarwnosc;`)
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if defined( RE_IndirectDiffuse ) && defined( USE_ENVMAP )
      if (swSila > 0.) {
        vec3 swN = inverseTransformDirection(geometryNormal, viewMatrix), swU = ((swP + swN * swKrok * .8 - swOd) / swKrok + .5) / swRozmiar;
        vec3 swBrzeg = abs(swU - .5); /* above the grid the light of its last layer stays */ float swW = swSila * (1. - smoothstep(.46, .5, max(swBrzeg.x, swBrzeg.z)));
        vec4 swB = texture(swBarwa, swU), swS = texture(swStrona, swU);
        vec3 swL = swB.rgb * swB.rgb * swSkala * max(0., 1. + dot(swS.xyz * 2. - 1., swN) * 1.6);
        swL = max(vec3(0.), mix(vec3(dot(swL, vec3(.3, .59, .11))), swL, swBarwnosc)) * PI; /* colours bounced off furniture */ vec3 swMin = irradiance * .42; // the darkest places stay readable
        irradiance = mix(irradiance, sqrt(swL * swL + swMin * swMin), swW);
        #if defined( RE_IndirectSpecular )
          float swO = mix(1., .22 + .78 * swB.a, swW); radiance *= swO;
          #ifdef USE_CLEARCOAT
            clearcoatRadiance *= swO;
          #endif
        #endif
      }
      #endif`);
}

// Glass and liquids: at an angle they reflect the room more and let less through, and small waves run across water.
export function dodajSzklo(sh, woda) {
  if (woda) sh.fragmentShader = sh.fragmentShader.replace('#include <clearcoat_normal_fragment_begin>', `
      if (swSila > 0.) { vec2 q = swP.xz * 1.7; float t = swCzas * 2.2;
        vec2 f = vec2(cos(q.x * 1.3 + q.y * .7 + t) + .6 * cos(q.x * 2.9 - q.y * 1.1 - t * 1.4), cos(q.y * 1.5 - q.x * .6 + t * .9) + .6 * cos(q.y * 2.7 + q.x * 1.6 + t * 1.3));
        normal = normalize(normal + (viewMatrix * vec4(f.x, 0., f.y, 0.)).xyz * .11); diffuseColor.rgb *= vec3(.72, .93, 1.06); }
      #include <clearcoat_normal_fragment_begin>`).replace('vec3 clearcoatNormal = nonPerturbedNormal;', 'vec3 clearcoatNormal = normal;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      if (swSila > 0.) { float swF = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 3.); vec3 swX = totalSpecular;
        diffuseColor.a = min(1., mix(diffuseColor.a, 1., swF * .75) + max(swX.r, max(swX.g, swX.b)) * .35); }
      #include <opaque_fragment>`);
}
