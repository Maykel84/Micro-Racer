// Wheels of the MM84 cars: a tyre with its own tread and a rim with its own pattern, different for every car.
import * as THREE from './three.js';
import { LEKKO } from './device.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
// Materials shared by all cars.
const mk = {};
export const M = (kolor, metal = 0, szorst = 0.45, extra = {}) => (mk[kolor + metal + szorst + JSON.stringify(extra)] ??= new THREE.MeshStandardMaterial({ color: kolor, metalness: metal, roughness: szorst, ...extra }));
export const KARBON = () => M('#141518', 0.1, 0.55), ZLOTO = () => M('#b98d3e', 0.9, 0.3), ORANZ = () => M('#ee5a0a', 0.1, 0.35), CHROM = () => M('#e2e5e9', 1, 0.12), STAL = () => M('#7e848c', 0.9, 0.38), CZERN = () => M('#0d0d0f', 0, 0.75), GUMA = () => M('#141415', 0, 0.85);

// r: rim radius as a share of the wheel, gleb: how far out the spokes sit, rant: colour of the lip.
const FELGI = {
  apex: { r: 0.74, kolor: '#23252a', rant: '#2c2f35', wzor: 'ramiona', opona: 'gladka', gleb: 0.62 }, hauler: { r: 0.76, kolor: '#c9ced4', rant: '#e9ecef', metalR: 1, metal: 0.9, wzor: 'siatka', opona: 'gladka', gleb: 0.28 }, wagon: { r: 0.74, kolor: '#b98d3e', metal: 0.85, metalR: 0.95, rant: '#d2a655', wzor: 'siatka', opona: 'gladka', gleb: 0.34 },
  rally: { r: 0.72, kolor: '#f3f2ee', metal: 0, metalR: 0, rant: '#f3f2ee', wzor: 'dziury', opona: 'gladka', gleb: 0.6 }, beast: { r: 0.55, kolor: '#1c1d20', rant: '#f0600c', wzor: 'teren', opona: 'teren', gleb: 0.55 }, madbus: { r: 0.54, kolor: '#33363b', rant: '#4a4e55', wzor: 'teren', opona: 'teren', gleb: 0.5 },
  monster: { r: 0.5, kolor: '#86cf1a', metal: 0.3, rant: '#86cf1a', wzor: 'teren', opona: 'potwor', gleb: 0.35 }, buggy: { r: 0.55, kolor: '#1d1e21', rant: '#f0600c', wzor: 'teren', opona: 'zebra', gleb: 0.5 }, buggyTyl: { r: 0.52, kolor: '#1d1e21', rant: '#f0600c', wzor: 'teren', opona: 'lopaty', gleb: 0.5 },
};

// Merges meshes, also repeated ones, into one shape. `scalona` lets phones pack it tighter (device.js).
export function scal(czesci) {
  const lista = [], m = new THREE.Matrix4();
  for (const o of czesci) {
    o.updateMatrix(); const g = o.geometry; for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); // some parts come without an index, and only equal kinds can be merged
    for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) { if (o.isInstancedMesh) o.getMatrixAt(i, m); else m.identity(); lista.push(g.clone().applyMatrix4(m.premultiply(o.matrix))); }
    g.dispose();
  }
  const geo = mergeGeometries(lista); geo.userData.scalona = true; return geo;
}

// Equal wheels share their shapes. Only the materials belong to one car.
const ksztalty = {};
export function kolo(r, w, mat, styl) {
  const g = new THREE.Group(), klucz = `${styl} ${r} ${w}`, nazwa = (m) => Object.keys(mat).find((k) => mat[k] === m) ?? m;
  if (!ksztalty[klucz]) { const grupy = new Map(); for (const o of zbudujKolo(r, w, mat, styl).children) { const n = nazwa(o.material); grupy.set(n, [...(grupy.get(n) ?? []), o]); } ksztalty[klucz] = [...grupy].map(([n, czesci]) => [n, scal(czesci)]); for (const [, g] of ksztalty[klucz]) g.userData.wspolny = true; } // equal wheels of other cars use it too
  for (const [n, geo] of ksztalty[klucz]) g.add(new THREE.Mesh(geo, mat[n] ?? n));
  return g;
}

function zbudujKolo(r, w, mat, styl) {
  const g = new THREE.Group(), h = w / 2, o = FELGI[styl], fr = r * o.r, v = (x, y) => new THREE.Vector2(x, y), jasna = M(o.kolor, o.metal ?? 0.6, 0.32), rant = M(o.rant ?? o.kolor, o.metalR ?? 0.6, 0.28), t4 = new THREE.Matrix4(), m4 = new THREE.Matrix4();
  const d = (geo, m, x = 0) => { const s = new THREE.Mesh(geo, m); s.position.x = x; g.add(s); return s; }, obrot = (p, n = 56) => new THREE.LatheGeometry(p.map(([a, b]) => v(a, b)).reverse(), n).rotateZ(-Math.PI / 2);
  const wokol = (geo, m, ile, x, R, kat = 0, f) => { const k = new THREE.InstancedMesh(geo, m, ile); for (let i = 0; i < ile; i++) { t4.makeTranslation(x, R, 0); if (f) t4.multiply(f(i)); k.setMatrixAt(i, m4.makeRotationX((i / ile) * TAU + kat).multiply(t4)); } g.add(k); };
  const gum = GUMA(), baloniasta = o.opona !== 'gladka', b = baloniasta ? 1.05 : 1.02;
  d(obrot([[fr, -h * 0.9], [fr + 0.05, -h * b], [(fr + r) / 2, -h * (b + 0.03)], [r * 0.93, -h * 0.98], [r * 0.985, -h * 0.8], [r, -h * 0.4], [r, h * 0.4], [r * 0.985, h * 0.8], [r * 0.93, h * 0.98], [(fr + r) / 2, h * (b + 0.03)], [fr + 0.05, h * b], [fr, h * 0.9]].reverse(), 72), gum);
  if (o.opona === 'gladka') for (const x of [-0.5, -0.17, 0.17, 0.5]) d(new THREE.TorusGeometry(r + 0.002, 0.013, 6, 72).rotateY(Math.PI / 2), gum, x * h);
  const obr = (x, y, z) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z));
  if (o.opona === 'teren') { for (const s of [1, -1]) { wokol(new THREE.BoxGeometry(w * 0.34, 0.12, r * 0.15), gum, 22, s * w * 0.3, r + 0.01, s > 0 ? 0 : TAU / 44, () => obr(0, s * 0.3, 0)); wokol(new THREE.BoxGeometry(w * 0.1, r * 0.16, r * 0.1), gum, 22, s * h * 0.99, r * 0.9, s > 0 ? 0 : TAU / 44); } wokol(new THREE.BoxGeometry(w * 0.2, 0.1, r * 0.13), gum, 22, 0, r + 0.01, TAU / 88, (i) => obr(0, i % 2 ? 0.5 : -0.5, 0)); }
  if (o.opona === 'potwor') for (const s of [1, -1]) wokol(new THREE.BoxGeometry(w * 0.52, 0.15, r * 0.12), gum, 18, s * w * 0.24, r - 0.01, s > 0 ? 0 : TAU / 36, () => obr(0, s * 0.62, 0)), wokol(new THREE.BoxGeometry(0.06, r * 0.2, r * 0.09), gum, 18, s * h * 1.0, r * 0.88, (s > 0 ? 0 : TAU / 36) - 0.16, () => obr(0.3, 0, 0));
  if (o.opona === 'lopaty') { wokol(new THREE.BoxGeometry(w * 0.92, 0.17, 0.08), gum, 16, 0, r + 0.02, 0, () => obr(0.25, 0, 0)); }
  if (o.opona === 'zebra') for (const x of [-0.62, -0.31, 0, 0.31, 0.62]) d(new THREE.TorusGeometry(r, 0.035, 8, 64).rotateY(Math.PI / 2), gum, x * h);
  // Rim: a deep barrel with a lip, a dark well and the pattern of the given style. Phones skip the tiny bolts, which only flicker on a small screen.
  const gl = o.gleb ?? 0.35; d(obrot([[fr - 0.05, h * gl - 0.05], [fr - 0.045, h * 0.9], [fr - 0.01, h * 1.04], [fr + 0.05, h * 1.03], [fr + 0.05, h * 0.85]]), rant); d(obrot([[0, h * (gl - 0.45)], [fr - 0.03, h * (gl - 0.45)]]), mat.ciemny); d(obrot([[fr - 0.04, -h * 0.9], [fr - 0.04, h * gl]]), M('#3a3d42', 0.5, 0.5)); if (o.opona === 'gladka') d(obrot([[0.08, h * (gl - 0.3)], [fr * 0.78, h * (gl - 0.3)]]), mat.tarcza);
  const ramie = (a, c, wa, wb, gr = 0.05) => { const k = new THREE.Shape(); k.moveTo(-wa, a); k.lineTo(wa, a); k.lineTo(wb, c); k.lineTo(-wb, c); k.closePath(); return new THREE.ExtrudeGeometry(k, { depth: gr, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2 }).rotateY(Math.PI / 2); }, x0 = h * gl;
  const piasta = (R, m) => d(obrot([[0, x0 + 0.1], [R * 0.6, x0 + 0.1], [R, x0 + 0.04], [R, x0 - 0.05]], 28), m);
  if (o.wzor === 'ramiona') { wokol(ramie(0.06, fr - 0.03, 0.03, 0.045), jasna, 5, x0, 0, 0.13); wokol(ramie(0.06, fr - 0.03, 0.03, 0.045), jasna, 5, x0, 0, -0.13); piasta(0.13, jasna); d(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 6).rotateZ(Math.PI / 2), M('#c4120c', 0.4, 0.3), x0 + 0.12); }
  if (o.wzor === 'siatka') { for (const s of [1, -1]) wokol(ramie(0, fr * 0.86, 0.016, 0.02, 0.03).rotateX(s * 0.5).translate(0, fr * 0.2, 0), jasna, 14, x0, 0); d(obrot([[fr * 0.2, x0 - 0.02], [fr * 0.27, x0 + 0.05], [fr * 0.34, x0 - 0.01]]), jasna); piasta(0.12, jasna); if (!LEKKO) wokol(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 6).rotateZ(Math.PI / 2), mat.chrom, 24, h * 0.6, fr - 0.055); }
  if (o.wzor === 'dziury') { d(obrot([[0.1, x0 + 0.06], [fr * 0.5, x0 + 0.04], [fr * 0.62, x0 + 0.09], [fr - 0.03, x0]]), jasna); wokol(new THREE.CapsuleGeometry(0.035, 0.05, 4, 10).scale(0.35, 1, 1).rotateX(0), mat.ciemny, 12, x0 + 0.07, fr * 0.77); piasta(0.13, jasna); wokol(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 6).rotateZ(Math.PI / 2), mat.tarcza, 5, x0 + 0.08, 0.17); }
  if (o.wzor === 'teren') { wokol(ramie(0.1, fr - 0.05, 0.075, 0.11, 0.07), jasna, 8, x0, 0); d(obrot([[fr * 0.78, x0 + 0.02], [fr * 0.9, x0 + 0.1], [fr - 0.03, x0 + 0.04]]), jasna); piasta(0.19, jasna); wokol(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 6).rotateZ(Math.PI / 2), mat.chrom, 6, x0 + 0.1, 0.13); d(new THREE.TorusGeometry(fr + 0.0, 0.055, 8, 56).rotateY(Math.PI / 2), M(o.rant, 0.2, 0.35), h * 1.02); if (!LEKKO) wokol(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 6).rotateZ(Math.PI / 2), mat.chrom, 20, h * 1.02 + 0.05, fr); }
  return g;
}
