// Final image treatment on every track: fine normal maps on materials, shadows in corners, motion blur and colours.
import * as THREE from 'three';
import { dodajSwiatlo, dodajSzklo } from './bakedLight.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

THREE.Texture.DEFAULT_ANISOTROPY = 16; // patterns stay sharp at grazing angles too, e.g. on the worktop far ahead of the car

// Strength of each effect. Zero turns it off.
const CIENIE = 1.15, ROZMYCIE = 0.75, NIEROWNOSCI = 1;
// Track colours: contrast, saturation, tint of shadows and highlights, darkening of the corners.
const BARWY = {
  kuchnia: { kontrast: 1.07, nasycenie: 1.1, cienie: [0.985, 1, 1.02], swiatla: [1.025, 1.005, 0.97], rogi: 0.2 },
  lazienka: { kontrast: 1.06, nasycenie: 1.08, cienie: [0.97, 1.005, 1.03], swiatla: [0.99, 1.005, 1.015], rogi: 0.17 },
  salon: { kontrast: 1.08, nasycenie: 1.08, cienie: [0.99, 0.995, 1.03], swiatla: [1.035, 1.005, 0.955], rogi: 0.25 },
  silownia: { kontrast: 1.12, nasycenie: 1.05, cienie: [0.96, 1, 1.04], swiatla: [1.01, 1.005, 0.985], rogi: 0.27 },
  pokoj: { kontrast: 1.06, nasycenie: 1.13, cienie: [1.01, 0.99, 1.02], swiatla: [1.02, 1.005, 0.98], rogi: 0.17 },
};
BARWY.rozgrzewka = BARWY.kuchnia;

// --- Normal maps. One image holds two patterns: smooth bumps of plastic (RG) and fabric weave (BA).
function mapaNierownosci() {
  const N = 256, los = (x, y, k) => { const s = Math.sin(((x + k) % k) * 127.1 + ((y + k) % k) * 311.7 + k) * 43758.5453; return s - Math.floor(s); };
  const g = (t) => t * t * (3 - 2 * t);
  const szum = (x, y, k) => { const u = (x / N) * k, v = (y / N) * k, i = Math.floor(u), j = Math.floor(v), a = g(u - i), b = g(v - j); return (los(i, j, k) * (1 - a) + los(i + 1, j, k) * a) * (1 - b) + (los(i, j + 1, k) * (1 - a) + los(i + 1, j + 1, k) * a) * b; };
  const plastik = new Float32Array(N * N), splot = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    plastik[y * N + x] = szum(x, y, 24) * 1.1 + szum(x, y, 48) * 0.7 + szum(x, y, 96) * 0.4;
    const u = (x / N) * 24, v = (y / N) * 24, gora = (Math.floor(u) + Math.floor(v)) % 2, n = Math.sin((u % 1) * Math.PI), m = Math.sin((v % 1) * Math.PI);
    splot[y * N + x] = (gora ? n * (0.55 + 0.45 * m) : m * (0.55 + 0.45 * n)) * 1.3 + szum(x, y, 64) * 0.5;
  }
  const dane = new Uint8Array(N * N * 4), w = (p, x, y) => p[((y + N) % N) * N + ((x + N) % N)], b = (v) => Math.max(0, Math.min(255, 127.5 + v * 127.5));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) [plastik, splot].forEach((p, i) => { dane[(y * N + x) * 4 + i * 2] = b((w(p, x - 1, y) - w(p, x + 1, y)) * 1.1); dane[(y * N + x) * 4 + i * 2 + 1] = b((w(p, x, y - 1) - w(p, x, y + 1)) * 1.1); });
  const t = new THREE.DataTexture(dane, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
const wspolne = { nieMapa: { value: null }, nieSila: { value: NIEROWNOSCI } };

// Kind of bumps by material: [strength, share of weave, size of the pattern in centimetres].
function rodzaj(m) {
  if (m.transmission > 0 || (m.transparent && m.opacity < 0.7) || m.roughness < 0.06) return [0, 0, 3]; // glass, water and mirrors
  const k = m.normalMap ? 0.25 : 1;
  if (m.sheen > 0) return [0.5 * k, 1, 1.6];
  if (m.metalness > 0.5) return [0.07 * k, 0, 2.5];
  if (m.roughness > 0.82) return [0.42 * k, 0, 4.5];
  return [(0.012 + 0.2 * m.roughness ** 1.6) * k, 0, 3]; // glaze almost smooth, plastic slightly rough
}
export function dodajNierownosci(sh, cechy) {
  dodajSwiatlo(sh);
  wspolne.nieMapa.value ??= mapaNierownosci();
  Object.assign(sh.uniforms, wspolne, { nieCechy: { value: new THREE.Vector3(...cechy) } });
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 nieP; varying vec3 nieN; flat varying vec3 nieX; flat varying vec3 nieY; flat varying vec3 nieZ;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 nieM = modelMatrix;
      #ifdef USE_INSTANCING
        nieM = modelMatrix * instanceMatrix;
      #endif
      vec3 nieS = vec3(length(nieM[0].xyz), length(nieM[1].xyz), length(nieM[2].xyz)); // the pattern has a constant size in centimetres
      nieP = position * nieS; nieN = normal / max(nieS, vec3(1e-4));
      mat3 nieV = mat3(viewMatrix) * mat3(nieM[0].xyz / max(nieS.x, 1e-4), nieM[1].xyz / max(nieS.y, 1e-4), nieM[2].xyz / max(nieS.z, 1e-4)); nieX = nieV[0]; nieY = nieV[1]; nieZ = nieV[2];`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 nieP; varying vec3 nieN; flat varying vec3 nieX; flat varying vec3 nieY; flat varying vec3 nieZ;
      uniform sampler2D nieMapa; uniform float nieSila; uniform vec3 nieCechy;
      vec2 niePrzechyl(vec2 uv) { vec4 t = texture2D(nieMapa, uv) * 2. - 1.; return mix(t.xy, t.zw, nieCechy.y); }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (nieSila * nieCechy.x > 0.) {
        vec3 nieW = pow(abs(normalize(nieN)), vec3(4.)); nieW /= nieW.x + nieW.y + nieW.z; vec3 nieQ = nieP / nieCechy.z;
        vec2 a = niePrzechyl(nieQ.zy) * nieW.x, b = niePrzechyl(nieQ.xz) * nieW.y, c = niePrzechyl(nieQ.xy) * nieW.z;
        vec3 nieD = vec3(b.x + c.x, a.y + c.y, a.x + b.y);
        normal = normalize(normal + (nieX * nieD.x + nieY * nieD.y + nieZ * nieD.z) * nieCechy.x * nieSila);
      }`);
}
THREE.MeshStandardMaterial.prototype.onBeforeCompile = function (sh) { dodajNierownosci(sh, rodzaj(this)); if (this.isMeshPhysicalMaterial && this.transparent) dodajSzklo(sh, this.userData.woda); };
THREE.MeshStandardMaterial.prototype.customProgramCacheKey = function () { return `${this.onBeforeCompile}${this.isMeshPhysicalMaterial && this.transparent ? (this.userData.woda ? 'w' : 's') : ''}`; };

// --- Shadows in corners and motion blur, computed from image depth.
const WIERZCH = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const GLEBIA = `varying vec2 vUv; uniform sampler2D glebia; uniform mat4 odwrotna; uniform vec2 zasieg;
  float odleglosc(float d) { return zasieg.x * zasieg.y / (zasieg.y - d * (zasieg.y - zasieg.x)); }
  vec3 miejsce(vec2 uv) { vec2 w = vec2(textureSize(glebia, 0)); uv = (floor(uv * w) + .5) / w; float d = texture2D(glebia, uv).r; vec4 p = odwrotna * vec4(uv * 2. - 1., d * 2. - 1., 1.); return p.xyz / p.w; }`;
const AUT = 4;

class Glebia extends Pass {
  constructor(kamera) {
    super(); this.kamera = kamera; this.auta = []; this.dt = 1 / 60; this.swieze = false;
    const cel = () => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, format: THREE.RedFormat, type: THREE.UnsignedByteType });
    this.a = cel(); this.b = cel(); this.vp = new THREE.Matrix4(); this.dawneVp = new THREE.Matrix4(); this.gdzie = new THREE.Vector3(); this.pom = new THREE.Matrix4();
    this.dawneAuta = Array.from({ length: AUT }, () => new THREE.Matrix4());
    const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: WIERZCH, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
    const wsp = { glebia: { value: null }, zasieg: { value: new THREE.Vector2(kamera.near, kamera.far) } };
    this.mCienie = mat({ ...wsp, odwrotna: { value: kamera.projectionMatrixInverse }, piksel: { value: new THREE.Vector2() }, rzut: { value: 1 } }, `${GLEBIA}
      uniform vec2 piksel; uniform float rzut;
      void main() {
        if (texture2D(glebia, vUv).r > .99999) { gl_FragColor = vec4(1.); return; }
        vec3 p = miejsce(vUv), l = miejsce(vUv - vec2(piksel.x, 0.)), r = miejsce(vUv + vec2(piksel.x, 0.)), d = miejsce(vUv - vec2(0., piksel.y)), g = miejsce(vUv + vec2(0., piksel.y));
        vec3 dx = abs(l.z - p.z) < abs(r.z - p.z) ? p - l : r - p, dy = abs(d.z - p.z) < abs(g.z - p.z) ? p - d : g - p, n = normalize(cross(dx, dy));
        float promien = clamp(-p.z * .15, 1., 16.), ekran = promien * rzut / -p.z;
        vec2 k = floor(mod(gl_FragCoord.xy, 4.)); float kat = (mod(k.x * 5. + k.y * 11., 16.) + .5) / 16. * 6.2832, suma = 0., ile = .01;
        for (int i = 0; i < 12; i++) {
          float t = (float(i) + .5) / 12., f = kat + float(i) * 2.399963; vec2 uv = vUv + vec2(cos(f) * piksel.x / piksel.y, sin(f)) * ekran * sqrt(t);
          if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) uv = vUv * 2. - uv; if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) continue; // poza kadrem bierzemy punkt po drugiej stronie
          ile += 1.; vec3 v = miejsce(uv) - p; float vv = dot(v, v), z = max(0., 1. - vv / (promien * promien * 2.));
          suma += z * z * max(0., dot(v, n) - promien * .035) / (sqrt(vv) + promien * .05);
        }
        gl_FragColor = vec4(vec3(clamp(1.06 - suma / ile * 5.5, .3, 1.)), 1.);
      }`);
    this.mGladko = mat({ ...wsp, cienie: { value: null }, piksel: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform sampler2D glebia, cienie; uniform vec2 piksel, zasieg;
      float odl(vec2 uv) { float d = texture2D(glebia, uv).r; return zasieg.x * zasieg.y / (zasieg.y - d * (zasieg.y - zasieg.x)); }
      void main() { float z = odl(vUv), s = 0., w = 0.;
        for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) { vec2 uv = vUv + (vec2(x, y) + .5) * piksel; float k = max(1e-3, 1. - abs(odl(uv) - z) / (z * .04 + .1)); s += texture2D(cienie, uv).r * k; w += k; }
        gl_FragColor = vec4(vec3(s / w), 1.); }`);
    this.mRazem = mat({ ...wsp, obraz: { value: null }, cienie: { value: null }, odwrotna: { value: new THREE.Matrix4() }, dawna: { value: this.dawneVp }, sila: { value: 0 }, moc: { value: CIENIE }, proporcja: { value: 1 },
      doAuta: { value: Array.from({ length: AUT }, () => new THREE.Matrix4()) }, dawneAuto: { value: Array.from({ length: AUT }, () => new THREE.Matrix4()) }, ileAut: { value: 0 } }, `${GLEBIA}
      uniform sampler2D obraz, cienie; uniform mat4 dawna, doAuta[${AUT}], dawneAuto[${AUT}]; uniform int ileAut; uniform float sila, moc, proporcja;
      void main() {
        float d = texture2D(glebia, vUv).r; vec4 k = texture2D(obraz, vUv);
        float ao = texture2D(cienie, vUv).r, jasne = dot(k.rgb, vec3(.21, .72, .07));
        vec3 kolor = k.rgb;
        if (sila > 0.) {
          vec4 q = odwrotna * vec4(vUv * 2. - 1., d * 2. - 1., 1.), s = vec4(q.xyz / q.w, 1.), r = dawna * s; // where this point was in the previous frame
          for (int i = 0; i < ${AUT}; i++) { if (i >= ileAut) break; vec3 a = (doAuta[i] * s).xyz; if (abs(a.x) < 2.6 && a.y > .12 && a.y < 4.5 && abs(a.z) < 5.) { r = dawneAuto[i] * s; break; } } // the car moves together with the picture, so it stays sharp
          vec2 v = r.w > 0. ? (vUv - (r.xy / r.w * .5 + .5)) * sila : vec2(0.); vec2 e = v * vec2(proporcja, 1.); float dl = length(e); v *= min(1., .045 / max(dl, 1e-5));
          if (dl > .0012) { float z = odleglosc(d), w = 1., szum = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
            for (int i = 0; i < 7; i++) { vec2 uv = clamp(vUv + v * ((float(i) + .5 + szum) / 7. - .5), vec2(.001), vec2(.999)); float o = odleglosc(texture2D(glebia, uv).r) < z * .88 ? 0. : 1.; kolor += min(texture2D(obraz, uv).rgb, vec3(6.)) * o; w += o; }
            kolor /= w; }
        }
        ao = mix(1., ao, moc * (1. - .45 * smoothstep(.5, 1.6, jasne)));
        gl_FragColor = vec4(kolor * mix(vec3(.05, .045, .06), vec3(1.), clamp(ao, 0., 1.)), k.a);
      }`);
    this.plan = new FullScreenQuad(this.mCienie);
  }
  setSize(w, h) { const a = Math.max(1, w >> 1), b = Math.max(1, h >> 1); this.a.setSize(a, b); this.b.setSize(a, b); this.mCienie.uniforms.piksel.value.set(1 / a, 1 / b); this.mGladko.uniforms.piksel.value.set(1 / a, 1 / b); this.mRazem.uniforms.proporcja.value = w / h; }
  rysuj(renderer, material, cel) { this.plan.material = material; renderer.setRenderTarget(cel); this.plan.render(renderer); }
  render(renderer, zapis, odczyt) {
    const { kamera } = this, u = this.mRazem.uniforms; this.mCienie.uniforms.glebia.value = this.mGladko.uniforms.glebia.value = u.glebia.value = odczyt.depthTexture;
    this.mCienie.uniforms.rzut.value = kamera.projectionMatrix.elements[5] / 2;
    this.rysuj(renderer, this.mCienie, this.a); this.mGladko.uniforms.cienie.value = this.a.texture; this.rysuj(renderer, this.mGladko, this.b);
    this.vp.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse); u.odwrotna.value.copy(this.vp).invert();
    const skok = kamera.position.distanceTo(this.gdzie), ciagle = this.swieze && skok < 14; // after a return to the track the picture does not smear
    u.sila.value = ciagle ? ROZMYCIE * Math.min(1, 1 / 60 / Math.max(this.dt, 1e-3)) : 0; if (!ciagle) this.dawneVp.copy(this.vp);
    u.ileAut.value = Math.min(AUT, this.auta.length);
    this.auta.slice(0, AUT).forEach((a, i) => { const m = a.matrixWorld, dawniej = this.dawneAuta[i]; const o = this.pom.copy(m).invert(); u.doAuta.value[i].copy(o); u.dawneAuto.value[i].copy(this.dawneVp).multiply(dawniej).multiply(o); dawniej.copy(m); });
    u.obraz.value = odczyt.texture; u.cienie.value = this.b.texture; this.rysuj(renderer, this.mRazem, this.renderToScreen ? null : zapis);
    this.dawneVp.copy(this.vp); this.gdzie.copy(kamera.position); this.swieze = true;
  }
}

// --- Colours: the last step, on the finished image.
class Kolory extends Pass {
  constructor() {
    super();
    this.material = new THREE.ShaderMaterial({ uniforms: { obraz: { value: null }, kontrast: { value: 1 }, nasycenie: { value: 1 }, cienie: { value: new THREE.Vector3(1, 1, 1) }, swiatla: { value: new THREE.Vector3(1, 1, 1) }, rogi: { value: 0 } }, vertexShader: WIERZCH, depthTest: false, depthWrite: false, toneMapped: false,
      fragmentShader: `varying vec2 vUv; uniform sampler2D obraz; uniform float kontrast, nasycenie, rogi; uniform vec3 cienie, swiatla;
        void main() { vec3 k = texture2D(obraz, vUv).rgb; float j = dot(k, vec3(.2126, .7152, .0722));
          k *= mix(cienie, swiatla, smoothstep(.12, .8, j)); vec3 s = k * k * (3. - 2. * k); k = mix(k, s, (kontrast - 1.) * 3.);
          j = dot(k, vec3(.2126, .7152, .0722)); float zywe = max(k.r, max(k.g, k.b)) - min(k.r, min(k.g, k.b)); k = mix(vec3(j), k, 1. + (nasycenie - 1.) * (1.5 - zywe)); // strong colours stay unchanged
          vec2 q = vUv - .5; k *= 1. - rogi * smoothstep(.18, .75, dot(q, q) * 1.6);
          k += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
          gl_FragColor = vec4(clamp(k, 0., 1.), 1.); }` });
    this.plan = new FullScreenQuad(this.material);
  }
  plansza(nazwa) { const b = BARWY[nazwa] ?? BARWY.kuchnia, u = this.material.uniforms; u.kontrast.value = b.kontrast; u.nasycenie.value = b.nasycenie; u.cienie.value.set(...b.cienie); u.swiatla.value.set(...b.swiatla); u.rogi.value = b.rogi; }
  render(renderer, zapis, odczyt) { this.material.uniforms.obraz.value = odczyt.texture; renderer.setRenderTarget(this.renderToScreen ? null : zapis); this.plan.render(renderer); }
}

export function utworzWykonczenie(kamera) {
  const glebia = new Glebia(kamera), kolory = new Kolory();
  return { glebia, kolory, jakosc(wysoka) { glebia.enabled = wysoka; glebia.swieze = false; wspolne.nieSila.value = wysoka ? NIEROWNOSCI : 0; } };
}
