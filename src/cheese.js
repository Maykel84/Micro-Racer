// Yellow cheese with holes. The holes are spheres cut out in the shader: a ray from the camera falls through the surface and hits their bottom,
// so they have real depth while the mesh stays light. dziury: [x, y, z, radius] in the shape's coordinates.
import * as THREE from './three.js';
import { dodajSwiatlo } from './bakedLight.js';

export function materialSera(dziury) {
  const mat = new THREE.MeshPhysicalMaterial({ color: '#f3bd45', roughness: 0.5, clearcoat: 0.15 }), n = dziury.length;
  mat.customProgramCacheKey = () => `ser ${n}`;
  mat.onBeforeCompile = (s) => {
    dodajSwiatlo(s);
    s.uniforms.dziury = { value: dziury.map((d) => new THREE.Vector4(...d)) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSer, vOko; varying mat3 vObrot;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        mat4 mSer = modelMatrix;
        #ifdef USE_INSTANCING
          mSer = modelMatrix * instanceMatrix;
        #endif
        vSer = position; vOko = (inverse(mSer) * vec4(cameraPosition, 1.)).xyz; vObrot = mat3(viewMatrix * mSer);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSer, vOko; varying mat3 vObrot; uniform vec4 dziury[${n}];`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 dno = vec3(0.); float wDziurze = 0.; vec3 kier = normalize(vSer - vOko);
        for (int i = 0; i < ${n}; i++) {
          vec3 q = vSer - dziury[i].xyz; float r = dziury[i].w, c = dot(q, q) - r * r;
          if (c < 0.) { float b = dot(q, kier), t = -b + sqrt(b * b - c); dno = -(q + kier * t) / r; wDziurze = smoothstep(0., .22, -c / (r * r)); diffuseColor.rgb *= mix(vec3(1.), vec3(.78, .62, .42), smoothstep(0., 1.5, t / r)); }
        }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (wDziurze > 0.) normal = normalize(mix(normal, normalize(vObrot * dno), wDziurze));');
  };
  return mat;
}
// A cube of side 1: two or three holes on each face, away from the edges.
export const DZIURY_KOSTKI = [
  [0.53, 0.14, -0.16, 0.19], [0.52, -0.2, 0.18, 0.14], [0.51, 0.24, 0.24, 0.08], [-0.53, -0.1, 0.12, 0.2], [-0.51, 0.24, -0.2, 0.12], [-0.51, -0.27, -0.24, 0.08],
  [0.16, -0.14, 0.53, 0.19], [-0.2, 0.18, 0.52, 0.14], [-0.24, -0.26, 0.51, 0.08], [-0.12, 0.12, -0.53, 0.2], [0.22, -0.2, -0.52, 0.13], [0.25, 0.25, -0.51, 0.08],
  [0.26, 0.52, 0.2, 0.13], [-0.25, 0.52, -0.2, 0.15], [-0.22, -0.52, 0.22, 0.13], [0.25, -0.52, -0.22, 0.13],
];
