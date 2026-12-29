// Cat and teddy with fur. The shape is a set of merged balls and rolls, and the fur is over ten layers above the skin, of which only the hairs remain.
import * as THREE from './three.js';
import { std } from './kitchenFurniture.js';

const odcinek = ([ax, ay, az, ra, bx = ax, by = ay, bz = az, rb = ra]) => { // a roll from A to B, the thickness changes smoothly
  const dx = bx - ax, dy = by - ay, dz = bz - az, dd = dx * dx + dy * dy + dz * dz || 1;
  return (x, y, z) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / dd)); return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - ra - (rb - ra) * t; };
};
const zlej = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
const szum = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };

// czesci: [[roll], how softly it joins the rest, true = cuts a hollow]. Returns a smooth surface mesh ("surface nets" method).
const poleBryly = (czesci) => { const f = czesci.map(([w, k, minus]) => [odcinek(w), k, minus]); return (x, y, z) => { let d = 99; for (const [g, k, minus] of f) d = minus ? -zlej(-d, g(x, y, z), k) : zlej(d, g(x, y, z), k); return d; }; };
function bryla(czesci, [x0, y0, z0, x1, y1, z1], krok) {
  const pole = poleBryly(czesci);
  const nx = Math.ceil((x1 - x0) / krok) + 1, ny = Math.ceil((y1 - y0) / krok) + 1, nz = Math.ceil((z1 - z0) / krok) + 1, w = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) w[id(i, j, k)] = pole(x0 + i * krok, y0 + j * krok, z0 + k * krok);
  const nr = new Int32Array(w.length).fill(-1), poz = [], ind = [], rogi = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]), kraw = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) kraw.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = rogi.map(([a, b, c]) => w[id(i + a, j + b, k + c)]); let n = 0, sx = 0, sy = 0, sz = 0;
    for (const [a, b] of kraw) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]), A = rogi[a], B = rogi[b]; sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t; n++; }
    if (n) { nr[id(i, j, k)] = poz.length / 3; poz.push(x0 + (i + sx / n) * krok, y0 + (j + sy / n) * krok, z0 + (k + sz / n) * krok); }
  }
  const sciana = (a, b, c, d, odwroc) => { if (Math.min(a, b, c, d) < 0) return; if (odwroc) ind.push(a, c, b, a, d, c); else ind.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = w[id(i, j, k)] < 0, q = (a, b, c) => nr[id(i - a, j - b, k - c)];
    if (s !== w[id(i + 1, j, k)] < 0) sciana(q(0, 1, 1), q(0, 0, 1), q(0, 0, 0), q(0, 1, 0), !s);
    if (s !== w[id(i, j + 1, k)] < 0) sciana(q(1, 0, 1), q(1, 0, 0), q(0, 0, 0), q(0, 0, 1), !s);
    if (s !== w[id(i, j, k + 1)] < 0) sciana(q(1, 1, 0), q(0, 1, 0), q(0, 0, 0), q(1, 0, 0), !s);
  }
  const g = new THREE.BufferGeometry(), nor = new Float32Array(poz.length), e = 0.25;
  for (let i = 0; i < poz.length; i += 3) { const [x, y, z] = [poz[i], poz[i + 1], poz[i + 2]], a = pole(x + e, y, z) - pole(x - e, y, z), b = pole(x, y + e, z) - pole(x, y - e, z), c = pole(x, y, z + e) - pole(x, y, z - e), d = Math.hypot(a, b, c) || 1; nor[i] = a / d; nor[i + 1] = b / d; nor[i + 2] = c / d; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ind); return g;
}

// Fur on any mesh. barwa(x, y, z) gives the colour, wlos(x, y, z) the share of full length. czesanie = which way the hair lies.
const WARSTW = 14;
function futro(geo, { barwa, wlos = () => 1, dlugosc = 0.9, gestosc = 5.5, czesanie = [-0.6, -0.5, 0.1], sprezyste = 0 }) {
  const p = geo.attributes.position, kolor = [], dl = [], c = new THREE.Color(); for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)]; barwa(c, ...q); kolor.push(c.r, c.g, c.b); dl.push(wlos(...q)); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(kolor, 3)); geo.setAttribute('wlos', new THREE.Float32BufferAttribute(dl, 1)); geo.setAttribute('korzen', p.clone());
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), dane = { dlugosc: { value: dlugosc }, gestosc: { value: gestosc }, czesanie: { value: new THREE.Vector3(...czesanie) }, loczki: { value: sprezyste } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, dane);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float warstwa; attribute float wlos; attribute vec3 korzen; uniform float dlugosc; uniform vec3 czesanie; varying float vW; varying float vL; varying vec3 vK;')
      .replace('#include <begin_vertex>', 'vW = warstwa; vL = wlos; vK = korzen; vec3 pochyl = czesanie - normal * dot(czesanie, normal); vec3 transformed = position + (normal * warstwa * 0.8 + pochyl * warstwa * warstwa) * dlugosc * wlos;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float gestosc; uniform float loczki; varying float vW; varying float vL; varying vec3 vK;
float los3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float gladki(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(los3(i), los3(i + vec3(1,0,0)), f.x), mix(los3(i + vec3(0,1,0)), los3(i + vec3(1,1,0)), f.x), f.y), mix(mix(los3(i + vec3(0,0,1)), los3(i + vec3(1,0,1)), f.x), mix(los3(i + vec3(0,1,1)), los3(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 q = vK * gestosc + loczki * vec3(sin(vW * 7.0 + vK.y * 5.0), 0.0, cos(vW * 7.0 + vK.x * 5.0)); float w = gladki(q) * 0.75 + gladki(q * 0.37 + 9.0) * 0.4;
if (vW > 0.0 && w < 0.22 + 0.62 * vW) discard;
diffuseColor.rgb *= (0.5 + 0.6 * vW) * (0.82 + 0.36 * los3(floor(q * 0.8)));`);
  };
  const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const [k, a] of Object.entries(geo.attributes)) g.setAttribute(k, a); g.instanceCount = WARSTW;
  g.setAttribute('warstwa', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: WARSTW }, (_, i) => i / (WARSTW - 1))), 1));
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false;
  const cien = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); cien.castShadow = true; m.add(cien); return m; // only the skin casts a shadow
}

const RUDY = ['#d98a45', '#8f4a1c', '#f6e6cd'].map((k) => new THREE.Color(k));
const pregi = (c, s, bialy) => { c.copy(RUDY[0]).lerp(RUDY[1], Math.max(0, Math.min(1, s))).lerp(RUDY[2], Math.max(0, Math.min(1, bialy))); };
const gladko = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const GLOWA = { x: 18, y: 10.6, z: -6, obrot: -0.8 }; // turned slightly towards the oncoming cars
const OKO = { x: 2.02, y: 0.85, z: -3.2, r: 1.36 };

// Iris drawn in the shader: fibres, a dark rim and a vertical pupil. szer = width of the pupil.
function galka() {
  const szer = { value: 0.12 }, m = new THREE.MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 });
  m.onBeforeCompile = (s) => {
    s.uniforms.szer = szer;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = normalize(position);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float szer; varying vec3 vO;').replace('#include <color_fragment>', `#include <color_fragment>
float d = length(vO.xy), k = atan(vO.y, vO.x), wl = 0.5 + 0.5 * sin(k * 37.0 + 3.0 * sin(k * 5.0) + d * 6.0); wl = mix(wl, 0.5 + 0.5 * sin(k * 83.0 + d * 11.0), 0.4);
vec3 t = mix(vec3(0.62, 0.40, 0.07), vec3(0.24, 0.32, 0.07), smoothstep(0.2, 0.75, d)); t *= 0.62 + 0.6 * wl; t *= 1.0 - 0.85 * smoothstep(0.74, 0.9, d); t *= mix(1.15, 0.6, smoothstep(-0.2, 0.7, vO.y)); // shadow of the upper eyelid
float y = vO.y / 0.74, zr = abs(vO.x) - szer * sqrt(max(0.0, 1.0 - y * y)); t = mix(t, vec3(0.004), 1.0 - smoothstep(-0.02, 0.025, abs(y) < 1.0 ? zr : 1.0));
diffuseColor.rgb = vO.z > 0.1 ? vec3(0.02) : t;`);
  };
  return { m, szer };
}

// Head in its own coordinates: front towards -z.
function glowaKota() {
  const g = new THREE.Group(), dwa = (f) => [1, -1].flatMap(f), cz = [
    [[0, 0.2, 0.6, 4.7, 0, 0.3, -0.8, 4.35], 2], ...dwa((s) => [[[s * 2.6, -1.1, -1.2, 2.7], 1.8]]), // skull and cheeks
    [[0, 1.5, -3.9, 1.05, 0, -0.35, -5.2, 0.72], 1.5], ...dwa((s) => [[[s * 0.95, -1.35, -4.75, 1.28], 0.9]]), [[0, -2.55, -4.3, 0.95], 0.9], // nose, muzzle pads and chin
    ...dwa((s) => [[[s * 2.75, 3, 0.2, 1.9, s * 3.75, 7, 0.4, 0.3], 0.9], [[s * 2.95, 3.9, -1.75, 1.15, s * 3.7, 6.5, -0.55, 0.22], 0.35, true], [[s * OKO.x, OKO.y, -4.35, 0.98], 0.6, true]]), // ears with insides, and eye sockets
  ];
  const pole = poleBryly(cz), przod = (x, y) => { let z = -8; while (z < 0 && pole(x, y, z) > 0) z += 0.03; return z; };
  const ucho = (x, y, z) => { const t = gladko(3.4, 6.6, y), sx = 2.95 + 0.75 * t; return y > 3.2 && z < 0.2 && Math.abs(Math.abs(x) - sx) < 1.25 * (1 - 0.75 * t) ? 1 : 0; };
  const kreskaM = (x, y) => gladko(0.55, 0.9, Math.cos((Math.abs(x) - 0.25 * (y - 2)) * 3.4)) * gladko(2.2, 3, y); // letter M on the forehead
  const ciemne = (x, y, z) => ucho(x, y, z) ? 0 : Math.max(z < 1 ? kreskaM(x, y) : gladko(0.4, 0.8, Math.sin(z * 1.7)) * gladko(1, 3, y), gladko(0.6, 0.95, Math.sin(y * 2.5 + Math.abs(x) * 0.7 + 0.6)) * gladko(3, 3.8, Math.abs(x)) * gladko(1.4, 0.4, y), 0.18 * gladko(0.2, 0.9, Math.sin(x * 5 + y * 3)));
  const jasne = (x, y, z) => { const ax = Math.abs(x), oczy = Math.hypot((ax - OKO.x) * 0.9, y - OKO.y); return Math.max(gladko(-3.5, -4.5, z) * gladko(-0.35, -1.1, y) * gladko(3.2, 2.2, ax), gladko(-1.7, -2.9, y), 0.75 * gladko(2, 1.45, oczy) * (z < -2 ? 1 : 0)); };
  const wlos = (x, y, z) => { if (ucho(x, y, z)) return y < 4.6 ? 0.9 : 0.12; const oczy = Math.hypot(Math.abs(x) - OKO.x, y - OKO.y); if (z < -2 && oczy < 1.9) return 0.05 + 0.12 * gladko(1.4, 1.9, oczy); if (z < -4.8 && Math.abs(x) < 0.9 && y > -1.1) return 0.05; return z < -3.4 ? 0.2 : y > 3.4 ? 0.3 : 0.45 + 0.75 * gladko(2.8, 4.6, Math.abs(x)) * gladko(1, -1, y); };
  const rozowe = new THREE.Color('#d99a8a');
  g.add(futro(bryla(cz, [-7.2, -5.6, -7, 7.2, 8, 6.2], 0.3), { barwa: (c, x, y, z) => { pregi(c, ciemne(x, y, z), jasne(x, y, z)); if (ucho(x, y, z)) c.lerp(rozowe, 0.75); }, wlos, dlugosc: 1.05, gestosc: 8.5, czesanie: [0, -0.35, 0.75] }));
  const dodaj = (geo, mat, x, y, z, r = [0, 0, 0], do_ = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(...r); do_.add(m); return m; };
  const ciemna = new THREE.MeshStandardMaterial({ color: '#2a1710', roughness: 0.6 }), skora = new THREE.MeshPhysicalMaterial({ color: '#b86f62', roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 });
  // nose with nostrils, a groove below it and a thin mouth line that follows the surface of the fur
  const zn = przod(0, -0.45); dodaj(bryla([[[-0.52, 0.12, 0, 0.34, 0.52, 0.12, 0, 0.34], 0.3], [[0, -0.35, 0, 0.26], 0.4], ...dwa((s) => [[[s * 0.46, -0.1, -0.34, 0.13, s * 0.66, 0.02, -0.2, 0.1], 0.08, true]])], [-1.2, -0.9, -0.7, 1.2, 0.8, 0.7], 0.07), skora, 0, -0.5, zn - 0.1);
  const linia = (punkty, r) => dodaj(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkty.map(([x, y]) => new THREE.Vector3(x, y, przod(x, y) - 0.17))), 20, r, 6), ciemna, 0, 0, 0);
  linia([[0, -0.9], [0, -1.25], [0, -1.75]], 0.045); for (const s of [1, -1]) linia([[0, -1.75], [s * 0.45, -2.12], [s * 1, -2.22], [s * 1.6, -2.05], [s * 2.1, -1.7]], 0.05);
  const pysk = new THREE.Group(); g.add(pysk); pysk.visible = false; const zp = przod(0, -2.3); // hisses with its teeth
  dodaj(new THREE.SphereGeometry(1, 24, 16).scale(1.15, 0.85, 0.5), std('#4a0f18'), 0, -2.45, zp + 0.05, [0, 0, 0], pysk); dodaj(new THREE.SphereGeometry(1, 18, 12).scale(0.62, 0.28, 0.4), new THREE.MeshPhysicalMaterial({ color: '#d77c7c', roughness: 0.4 }), 0, -2.85, zp - 0.25, [0, 0, 0], pysk);
  for (const s of [1, -1]) { dodaj(new THREE.ConeGeometry(0.13, 0.75, 10).rotateX(Math.PI), std('#fffaf0'), s * 0.62, -2.05, zp - 0.42, [0, 0, 0], pysk); dodaj(new THREE.ConeGeometry(0.09, 0.4, 8), std('#fffaf0'), s * 0.5, -2.95, zp - 0.4, [0, 0, 0], pysk); }
  // whiskers: thin, curved, with a dark dot at the base. Three hairs above each eye too.
  const was = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.4 });
  const wlosek = (x, y, dl, bok, gora) => { const s = Math.sign(x), z = przod(x, y), w = new THREE.CylinderGeometry(0.006, 0.032, dl, 5, 14).translate(0, dl / 2, 0), q = w.attributes.position; for (let i = 0; i < q.count; i++) { const t = q.getY(i) / dl, a = q.getX(i), b = q.getZ(i); q.setXYZ(i, s * bok * dl * t + a * 0.3, dl * (gora * t - 0.22 * t * t) + a, b - dl * (0.22 * t - 0.42 * t * t)); } w.computeVertexNormals(); dodaj(w, was, x, y, z - 0.08); if (y < 0) dodaj(new THREE.SphereGeometry(0.075, 8, 6), ciemna, x, y, z - 0.16); };
  for (const s of [1, -1]) { [[1.05, -1.05, 5.2, 0.24], [1.5, -1.2, 5.8, 0.12], [1.1, -1.4, 5.6, 0.02], [1.55, -1.6, 5.2, -0.08], [1.1, -1.75, 4.4, -0.16]].forEach(([x, y, dl, gora]) => wlosek(s * x, y, dl, 0.92, gora)); [[1.5, 2.75, 2.6], [1.9, 2.85, 3], [2.3, 2.7, 2.5]].forEach(([x, y, dl], i) => wlosek(s * x, y, dl, 0.25 + i * 0.2, 0.95)); }
  // the eyes sit in their sockets, and two eyelids leave an almond-shaped gap
  const blysk = new THREE.MeshBasicMaterial({ color: '#ffffff' }), powieki = [], dolne = [], zrenice = [], pol = (dol) => new THREE.SphereGeometry(OKO.r + 0.09, 32, 12, 0, Math.PI * 2, dol ? Math.PI / 2 : 0, Math.PI / 2);
  for (const s of [1, -1]) {
    const o = new THREE.Group(); o.position.set(s * OKO.x, OKO.y, OKO.z); o.rotation.set(0, -s * 0.34, s * 0.2); g.add(o);
    const { m, szer } = galka(), kula = dodaj(new THREE.SphereGeometry(OKO.r, 48, 32), m, 0, 0, 0, [0, 0, 0], o); kula.userData.szer = szer; zrenice.push(kula);
    dodaj(new THREE.SphereGeometry(0.13, 10, 8).scale(1, 1.2, 0.4), blysk, 0.36, 0.42, -OKO.r + 0.16, [0, 0, 0], o);
    for (const dol of [false, true]) { const pw = futro(pol(dol), { barwa: (c) => pregi(c, 0.1, dol ? 0.8 : 0.5), dlugosc: 0.3, gestosc: 9, czesanie: [0, dol ? -0.4 : 0.6, 0] }); o.add(pw); dodaj(new THREE.TorusGeometry(OKO.r + 0.1, 0.075, 8, 48).rotateX(Math.PI / 2), ciemna, 0, 0, 0, [0, 0, 0], pw); (dol ? dolne : powieki).push(pw); }
  }
  return { g, powieki, dolne, zrenice, pysk };
}

// The cat's front paw. The foot is stiff, and the forearm bends in an arc from the wrist through the elbow to the shoulder hidden in the fur.
const NADGARSTEK = 4, KONIEC = 40; // cm from the middle of the foot
function lapaKota() {
  const g = new THREE.Group(), stopa = new THREE.Group(), skala = 1.4; g.add(stopa);
  const siatka = futro(bryla([[[0, 5.5, 29, 3.4, 0, 0.6, 16, 2.6], 2], [[0, 0.6, 16, 2.6, 0, 0, 2, 2.1], 1], [[0, -0.1, 0, 2.5], 1.6], ...[-1.3, 0, 1.3].map((x) => [[x, -0.5, -1.7, 1.05], 0.7])], [-4.4, -4, -4, 4.4, 10, 33.5], 0.5), { barwa: (c, x, y, z) => pregi(c, gladko(0.3, 0.8, Math.sin(z * 1.1)), gladko(5, 3, z)), wlos: (x, y, z) => (z < 3 ? 0.4 : 0.8), dlugosc: 1.1, gestosc: 5.5, czesanie: [0, -0.3, -0.6] });
  g.add(siatka); const { position: poz, normal: nor } = siatka.geometry.attributes, p0 = Float32Array.from(poz.array, (v) => v * skala), n0 = nor.array.slice(); poz.setUsage(THREE.DynamicDrawUsage); nor.setUsage(THREE.DynamicDrawUsage);
  const os = (z) => (z < 16 * skala ? (0.6 * Math.max(0, z - 2 * skala)) / 14 : 0.6 * skala + (4.9 * (z - 16 * skala)) / 13); // height of the paw's axis in the shape
  const pazur = new THREE.MeshPhysicalMaterial({ color: '#f3ead8', roughness: 0.2, clearcoat: 0.6 }), pazury = [-1.3, 0, 1.3].map((x) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.5, 8).translate(0, 0.75, 0).rotateX(-Math.PI / 2 - 0.4), pazur); m.userData.x = x * skala; stopa.add(m); return m; });
  const V = () => new THREE.Vector3(), krzywa = new THREE.CubicBezierCurve3(V(), V(), V(), V()), N = 20, ramki = Array.from({ length: N + 1 }, () => ({ c: V(), t: V(), x: V(), y: V() })), gora = new THREE.Vector3(0, 1, 0), macierz = new THREE.Matrix4(), a = V(), b = V();
  return {
    g,
    // x, y, z: middle of the foot. kat: direction of the forearm. nadgarstek: bend of the foot (minus = toes down). bark: [x, y, z]. napiecie 0-1: spread toes and claws. splaszcz: squash after the swat.
    uloz({ x, y, z, kat, nadgarstek, bark, lokiec, napiecie, splaszcz }) {
      stopa.position.set(x, y, z); stopa.rotation.set(nadgarstek, kat, 0, 'YXZ'); stopa.updateMatrix(); macierz.copy(stopa.matrix);
      const e = macierz.elements, [v0, v1, v2, v3] = [krzywa.v0, krzywa.v1, krzywa.v2, krzywa.v3];
      v0.set(0, 0, NADGARSTEK).applyMatrix4(macierz); v3.set(...bark); const d = v0.distanceTo(v3);
      v1.set(0, 0, NADGARSTEK + d * 0.3).applyMatrix4(macierz); v1.y = Math.max(v0.y + (v1.y - v0.y) * 0.5, 2.6); v2.copy(v3).lerp(v0, 0.38); v2.y += lokiec;
      ramki.forEach((r, i) => { krzywa.getPoint(i / N, r.c); krzywa.getTangent(i / N, r.t); r.x.crossVectors(gora, r.t).normalize(); r.y.crossVectors(r.t, r.x); });
      const palce = 1 + 0.3 * napiecie, P = poz.array, M = nor.array;
      for (let i = 0; i < P.length; i += 3) {
        const X = p0[i], Y = p0[i + 1], Z = p0[i + 2], nx = n0[i], ny = n0[i + 1], nz = n0[i + 2];
        if (Z <= NADGARSTEK) {
          const s = Z < 0 ? 1 + ((palce - 1) * Math.min(1, -Z / 2.5)) : 1, k = splaszcz * Math.min(1, (NADGARSTEK - Z) / 3); a.set(X * s * (1 + 0.5 * k), Y * (1 - k) - 2.4 * k, Z).applyMatrix4(macierz);
          P[i] = a.x; P[i + 1] = a.y; P[i + 2] = a.z; M[i] = e[0] * nx + e[4] * ny + e[8] * nz; M[i + 1] = e[1] * nx + e[5] * ny + e[9] * nz; M[i + 2] = e[2] * nx + e[6] * ny + e[10] * nz; continue;
        }
        const u = Math.min(1, (Z - NADGARSTEK) / (KONIEC - NADGARSTEK)) * N, j = Math.min(N - 1, u | 0), f = u - j, A = ramki[j], B = ramki[j + 1], h = Y - os(Z);
        a.copy(A.c).lerp(B.c, f); b.copy(A.x).lerp(B.x, f); a.addScaledVector(b, X); M[i] = b.x * nx; M[i + 1] = b.y * nx; M[i + 2] = b.z * nx;
        b.copy(A.y).lerp(B.y, f); a.addScaledVector(b, h); M[i] += b.x * ny; M[i + 1] += b.y * ny; M[i + 2] += b.z * ny;
        b.copy(A.t).lerp(B.t, f); M[i] += b.x * nz; M[i + 1] += b.y * nz; M[i + 2] += b.z * nz; P[i] = a.x; P[i + 1] = a.y; P[i + 2] = a.z;
      }
      poz.needsUpdate = nor.needsUpdate = true;
      for (const m of pazury) { m.position.set(m.userData.x * palce, -0.8, -3.4); m.visible = napiecie > 0.05; m.scale.setScalar(Math.max(0.01, napiecie)); }
    },
  };
}

export function kotek() { // lies on its belly, curled up, head raised. Also returns the head, eyelids, pupils, mouth and paw to be moved
  const g = new THREE.Group(), cz = [
    [[-12, 8.2, 2, 8.4, 8, 8.4, 1.5, 7.4], 3], [[-13, 7, -1.5, 7.6], 4], [[9.5, 7.6, -0.5, 6.8], 4], [[9, 9, 0, 5.4, 16.6, 9.6, -4.6, 4.1], 3.5], // torso, rump, shoulder and neck
    [[-14, 2.4, -7.5, 2.4, -5, 2, -10, 1.9], 1.6], [[15, 4, -5, 2.6, 18.5, 1.9, -12, 1.9], 1.8], // hind foot and front paw
  ];
  const ciemne = (x, y, z) => gladko(0.15, 0.75, Math.sin(x * 0.95 + 1.6 * Math.sin(y * 0.35 + z * 0.2) + 0.7 * Math.sin(z * 0.6))) * gladko(3, 7, y) * 0.95;
  const jasne = (x, y, z) => Math.max(gladko(3, 1.6, y) * gladko(-4, -7, z), gladko(8.5, 5, y) * gladko(9, 13, x) * gladko(-3, -5, z));
  g.add(futro(bryla(cz, [-24, -1, -16, 27, 20, 13], 0.62), { barwa: (c, x, y, z) => pregi(c, ciemne(x, y, z), jasne(x, y, z)), wlos: (x, y, z) => (y < 3 && z < -6 ? 0.4 : 1), dlugosc: 1.25, gestosc: 6.5, czesanie: [-0.75, -0.45, 0.25] }));
  const { g: glowa, powieki, dolne, zrenice, pysk } = glowaKota(); glowa.position.set(GLOWA.x, GLOWA.y, GLOWA.z); glowa.rotation.y = GLOWA.obrot; glowa.scale.setScalar(1.08); g.add(glowa);
  const dodaj = (geo, mat, x, y, z, r, do_) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(...r); do_.add(m); };
  const lapa = lapaKota(); g.add(lapa.g);
  return { g, glowa, powieki, dolne, zrenice, pysk, lapa, obrot: GLOWA.obrot };
}

// The tail is a tube with fur, laid along the points every frame.
export function ogonKota(dl) {
  const N = 44, M = 12, poz = new Float32Array(N * M * 3), ind = [], geo = new THREE.BufferGeometry(), promien = (t) => (1.8 - 0.4 * t) * Math.min(1, Math.sqrt(Math.max(0, 1 - ((t - 0.93) / 0.07) ** 2 * (t > 0.93))) + 0.02);
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = (j / M) * Math.PI * 2, r = promien(i / (N - 1)); poz.set([Math.cos(a) * r, Math.sin(a) * r, (i / (N - 1)) * dl], (i * M + j) * 3); if (i < N - 1) { const q = i * M + j, w = i * M + (j + 1) % M; ind.push(q, w, q + M, w, w + M, q + M); } }
  geo.setAttribute('position', new THREE.BufferAttribute(poz, 3)); geo.setIndex(ind); geo.computeVertexNormals();
  const m = futro(geo, { barwa: (c, x, y, z) => pregi(c, gladko(0.1, 0.7, Math.sin(z * 1.05)) + gladko(dl - 5, dl - 3, z), 0), dlugosc: 1.5, gestosc: 4.8, czesanie: [0, -0.35, 0] }), P = geo.attributes.position, Q = geo.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(), bok = new THREE.Vector3(), gora = new THREE.Vector3();
  return { m, uloz(krzywa) { for (let i = 0; i < N; i++) { const t = i / (N - 1), r = promien(t); krzywa.getPoint(t, a); krzywa.getTangent(t, b); bok.set(b.z, 0, -b.x).normalize(); gora.crossVectors(b, bok); for (let j = 0; j < M; j++) { const k = (j / M) * Math.PI * 2, c = Math.cos(k), s = Math.sin(k), q = i * M + j, nx = bok.x * c + gora.x * s, ny = bok.y * c + gora.y * s, nz = bok.z * c + gora.z * s; P.setXYZ(q, a.x + nx * r, a.y + ny * r, a.z + nz * r); Q.setXYZ(q, nx, ny, nz); } } P.needsUpdate = Q.needsUpdate = true; } };
}

export function mis() { // a plush teddy, sits facing -z
  const g = new THREE.Group(), cz = [[[0, 6.4, 0.6, 5.2, 0, 10, 0.6, 4], 2], [[0, 16, 0, 4.7], 1.2], [[0, 15, -3.6, 2.2], 1], ...[1, -1].flatMap((s) => [[[s * 3.9, 19.4, 0.4, 1.75], 0.7], [[s * 4.2, 11, 0, 2, s * 6.6, 6.6, -2.6, 1.9], 1], [[s * 3.4, 2.7, -1.5, 2.6, s * 4.4, 2.5, -6.2, 2.3], 1.2], [[s * 4.5, 3, -7.4, 2.4], 0.8]])];
  const brazowy = new THREE.Color('#a9713d'), jasny = new THREE.Color('#ead0a2');
  g.add(futro(bryla(cz, [-10.5, -0.8, -11.5, 10.5, 22.5, 7.5], 0.6), { barwa: (c, x, y, z) => c.copy(brazowy).lerp(jasny, y > 12 ? gladko(-3.4, -4.4, z) * gladko(17.5, 16.4, y) : gladko(-3.2, -4.2, z) * gladko(3.4, 2.6, Math.abs(x)) * gladko(3, 5, y) + gladko(-8.4, -9.2, z)), dlugosc: 0.7, gestosc: 3.6, czesanie: [0, -0.2, 0], sprezyste: 0.35 }));
  const czarny = new THREE.MeshPhysicalMaterial({ color: '#120d0a', roughness: 0.08, clearcoat: 1 }), wstazka = new THREE.MeshPhysicalMaterial({ color: '#c9304a', roughness: 0.4, sheen: 1 }), d = (geo, mat, x, y, z, r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.position.set(x, y, z); m.rotation.set(...r); g.add(m); };
  for (const s of [1, -1]) d(new THREE.SphereGeometry(0.62, 18, 14), czarny, s * 1.75, 16.9, -4.55); d(new THREE.SphereGeometry(1, 18, 12).scale(0.95, 0.65, 0.6), czarny, 0, 15.8, -6); d(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 6), czarny, 0, 14.9, -6.1); for (const s of [1, -1]) d(new THREE.TorusGeometry(0.7, 0.08, 6, 14, Math.PI * 0.8), czarny, s * 0.66, 14.4, -5.95, [0, 0, Math.PI * 1.1]);
  d(new THREE.TorusGeometry(3.7, 0.55, 10, 30).rotateX(Math.PI / 2), wstazka, 0, 12.3, 0.2); for (const s of [1, -1]) d(new THREE.SphereGeometry(1, 18, 12).scale(1.7, 1.05, 0.5), wstazka, s * 1.8, 11.9, -4.3, [0, 0, s * 0.25]); d(new THREE.SphereGeometry(0.65, 14, 10), wstazka, 0, 11.9, -4.6);
  return g;
}
