// Turns a shape from bodyShapes.js into a smooth mesh and saves assets/cars/<name>.glb.gz.
// Run only after changing a shape: node tools/build-car-body.js apex-sport
// and once more with the word "light" at the end, for the simpler mesh used on phones.
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { KSZTALTY } from './bodyShapes.js';

const PLIKI = { 'apex-sport': 'apex', 'turbo-hauler': 'hauler', 'drift-wagon': 'wagon', 'rally-storm': 'rally', 'terra-beast': 'beast', 'mad-bus': 'madbus', 'micro-monster': 'monster', 'sand-storm': 'buggy' }; // file name -> name of the shape in the code
const plikAuta = process.argv[2] ?? 'apex-sport', nazwa = PLIKI[plikAuta];
const f = KSZTALTY[nazwa]();
const lekka = process.argv[3] === 'light', krok = lekka ? 0.1 : 0.05; // rival cars are seen from afar, so they have a coarser mesh
const start = [-2.3, 0.05, -4.4], ile = [4.6, ['madbus', 'monster'].includes(nazwa) ? 4.6 : nazwa === 'apex' ? 2.6 : 3.8, 8.84].map((d) => Math.round(d / krok));
const [nx, ny, nz] = ile;
const id = (i, j, k) => i + nx * (j + ny * k);
const pole = new Float32Array(nx * ny * nz);
for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
  pole[id(i, j, k)] = f(start[0] + i * krok, start[1] + j * krok, start[2] + k * krok);

const gradient = (x, y, z, e = 0.02) => {
  const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)];
  const d = Math.hypot(...g) || 1;
  return [g[0] / d, g[1] / d, g[2] / d, d / (2 * e)];
};

// One vertex in every cell the surface passes through.
const nr = new Int32Array(nx * ny * nz).fill(-1);
const poz = [], nor = [], kol = [], tri = [];
// Vertex colour: R = shading in the hollows.
const cien = (p, n) => {
  let s = 0;
  for (const d of [0.1, 0.25, 0.5]) s += Math.min(1, Math.max(0, f(p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d) / d / 0.8)) / 3;
  return s;
};
for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
  let s = [0, 0, 0], n = 0;
  const v = (c) => pole[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
  for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
    if (a & bit) continue;
    const b = a | bit, va = v(a), vb = v(b);
    if ((va < 0) === (vb < 0)) continue;
    const t = va / (va - vb);
    [1, 2, 4].forEach((os, o) => { s[o] += (a & os ? 1 : 0) + (bit === os ? t : 0); });
    n++;
  }
  if (!n) continue;
  let p = [i, j, k].map((c, o) => start[o] + (c + s[o] / n) * krok);
  for (let r = 0; r < 3; r++) { // pull to the exact surface
    const g = gradient(...p), d = Math.max(-0.02, Math.min(0.02, f(...p) / Math.max(g[3], 0.3)));
    p = p.map((c, o) => c - g[o] * d);
  }
  nr[id(i, j, k)] = poz.length / 3;
  const n3 = gradient(...p).slice(0, 3);
  poz.push(...p); nor.push(...n3); kol.push(Math.round(255 * cien(p, n3)), 0, 0, 255);
}
const kw = (a, b, c, d, odwroc) => { if (Math.min(a, b, c, d) < 0) return; odwroc ? tri.push(a, c, b, a, d, c) : tri.push(a, b, c, a, c, d); };
for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
  const w = pole[id(i, j, k)] < 0;
  if (w !== pole[id(i + 1, j, k)] < 0) kw(nr[id(i, j - 1, k - 1)], nr[id(i, j, k - 1)], nr[id(i, j, k)], nr[id(i, j - 1, k)], !w);
  if (w !== pole[id(i, j + 1, k)] < 0) kw(nr[id(i - 1, j, k - 1)], nr[id(i - 1, j, k)], nr[id(i, j, k)], nr[id(i, j, k - 1)], !w);
  if (w !== pole[id(i, j, k + 1)] < 0) kw(nr[id(i - 1, j - 1, k)], nr[id(i, j - 1, k)], nr[id(i, j, k)], nr[id(i - 1, j, k)], !w);
}

// Writing the GLB format.
// Positions and normals are whole numbers (1/6000 cm), which together with gzip makes the file five times smaller.
const SKALA = 6000, n4 = (t, k) => { const w = new Int16Array(t.length / 3 * 4); for (let i = 0, j = 0; i < t.length; i += 3, j += 4) for (let o = 0; o < 3; o++) w[j + o] = Math.round(t[i + o] * k); return w; };
const P = n4(poz, SKALA), N = n4(nor, 32767), I = new Uint32Array(tri), C = new Uint8Array(kol);
const min = [32767, 32767, 32767], max = [-32767, -32767, -32767];
for (let i = 0; i < P.length; i++) if (i % 4 < 3) { min[i % 4] = Math.min(min[i % 4], P[i]); max[i % 4] = Math.max(max[i % 4], P[i]); }
const bin = Buffer.concat([P, N, I, C].map((a) => Buffer.from(a.buffer)));
const json = {
  asset: { version: '2.0', generator: 'micro-racer' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: nazwa, scale: [1 / SKALA, 1 / SKALA, 1 / SKALA] }], extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'],
  meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 3 }, indices: 2 }] }],
  accessors: [
    { bufferView: 0, componentType: 5122, count: P.length / 4, type: 'VEC3', min, max },
    { bufferView: 1, componentType: 5122, normalized: true, count: N.length / 4, type: 'VEC3' },
    { bufferView: 2, componentType: 5125, count: I.length, type: 'SCALAR' },
    { bufferView: 3, componentType: 5121, normalized: true, count: C.length / 4, type: 'VEC4' }],
  bufferViews: [
    { buffer: 0, byteOffset: 0, byteLength: P.byteLength, byteStride: 8, target: 34962 },
    { buffer: 0, byteOffset: P.byteLength, byteLength: N.byteLength, byteStride: 8, target: 34962 },
    { buffer: 0, byteOffset: P.byteLength * 2, byteLength: I.byteLength, target: 34963 },
    { buffer: 0, byteOffset: P.byteLength * 2 + I.byteLength, byteLength: C.byteLength, target: 34962 }],
  buffers: [{ byteLength: bin.length }],
};
let tekst = Buffer.from(JSON.stringify(json)); tekst = Buffer.concat([tekst, Buffer.alloc((4 - tekst.length % 4) % 4, 32)]);
const nagl = Buffer.alloc(20); nagl.write('glTF'); nagl.writeUInt32LE(2, 4); nagl.writeUInt32LE(28 + tekst.length + bin.length, 8);
nagl.writeUInt32LE(tekst.length, 12); nagl.write('JSON', 16);
const n2 = Buffer.alloc(8); n2.writeUInt32LE(bin.length, 0); n2.write('BIN\0', 4);
const plik = new URL(`../assets/cars/${plikAuta}${lekka ? '-light' : ''}.glb.gz`, import.meta.url);
writeFileSync(plik, gzipSync(Buffer.concat([nagl, tekst, n2, bin]), { level: 9 }));
console.log(`${plikAuta}: ${P.length / 4} vertices, ${I.length / 3} triangles`);
