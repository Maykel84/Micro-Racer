// Finds where a straight line along one axis meets the car body. Lamps and small parts are placed this way.
// Triangles are sorted once into a grid of small squares, so one query looks at a dozen of them instead of all.
import * as THREE from './three.js';

const OCZKO = 0.12, siatki = new WeakMap(), klucz = (a, b) => (Math.floor(a / OCZKO) + 512) * 1024 + Math.floor(b / OCZKO) + 512;

function siatka(geo, os) {
  if (!siatki.has(geo)) siatki.set(geo, []); const gotowe = siatki.get(geo); if (gotowe[os]) return gotowe[os];
  const p = geo.attributes.position.array, t = geo.index.array, u = (os + 1) % 3, v = (os + 2) % 3, kratki = new Map();
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
    const u0 = Math.min(p[a + u], p[b + u], p[c + u]), u1 = Math.max(p[a + u], p[b + u], p[c + u]), v0 = Math.min(p[a + v], p[b + v], p[c + v]), v1 = Math.max(p[a + v], p[b + v], p[c + v]);
    for (let x = Math.floor(u0 / OCZKO); x <= Math.floor(u1 / OCZKO); x++) for (let y = Math.floor(v0 / OCZKO); y <= Math.floor(v1 / OCZKO); y++) { const k = (x + 512) * 1024 + y + 512; let l = kratki.get(k); if (!l) kratki.set(k, l = []); l.push(i); }
  }
  return (gotowe[os] = { p, t, u, v, kratki });
}

// od: starting point, kier: a unit vector along x, y or z. Returns { point, normal } of the nearest outer face, or null.
export function trafWBryle(geo, od, kier) {
  const o = od.toArray(), k = kier.toArray(), os = k.findIndex((x) => Math.abs(x) > 0.5), znak = Math.sign(k[os]), { p, t, u, v, kratki } = siatka(geo, os);
  let blisko = Infinity, trojkat = -1;
  for (const i of kratki.get(klucz(o[u], o[v])) ?? []) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3, bu = p[b + u] - p[a + u], bv = p[b + v] - p[a + v], cu = p[c + u] - p[a + u], cv = p[c + v] - p[a + v], pole = bu * cv - bv * cu;
    if (pole * znak >= 0) continue; // seen from the inside
    const du = o[u] - p[a + u], dv = o[v] - p[a + v], s = (du * cv - dv * cu) / pole, r = (bu * dv - bv * du) / pole; if (s < 0 || r < 0 || s + r > 1) continue;
    const d = (p[a + os] + s * (p[b + os] - p[a + os]) + r * (p[c + os] - p[a + os]) - o[os]) * znak; if (d >= 0 && d < blisko) { blisko = d; trojkat = i; }
  }
  if (trojkat < 0) return null;
  const w = [0, 1, 2].map((n) => new THREE.Vector3().fromArray(p, t[trojkat + n] * 3));
  return { point: od.clone().addScaledVector(kier, blisko), normal: w[1].sub(w[0]).cross(w[2].sub(w[0])).normalize() };
}
