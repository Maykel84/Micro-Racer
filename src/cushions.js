// Sofa and cushions: rounded furniture shapes and pillows with a stuffed middle, folds at the corners and piping.
import * as THREE from './three.js';
import { siatka, std } from './kitchenFurniture.js';
import { v, v2, plotno, powtarzaj } from './drawings.js';

// Furniture shape of size a x h x b, with edges rounded by radius r. It stands on y = 0.
export function miekki(a, h, b, r = 4) {
  const geo = new THREE.BoxGeometry(2, 2, 2, 18, 18, 18), q = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, R = Math.min(r, a / 2, h / 2, b / 2), pol = [a / 2, h / 2, b / 2], p = [0, 0, 0], s = [0, 0, 0];
  for (let i = 0; i < q.count; i++) {
    const w = [q.getX(i), q.getY(i), q.getZ(i)], sciana = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))].indexOf(1);
    for (let k = 0; k < 3; k++) { const t = Math.round(Math.abs(w[k]) * 9), z = Math.sign(w[k]); p[k] = t > 1 ? z * (pol[k] - R) : z * t * (pol[k] - R); s[k] = t > 1 ? z * Math.tan(((t - 1) / 8) * (Math.PI / 4)) : 0; } // the last eight steps are the arc of the edge
    const d = Math.hypot(...s) || 1; q.setXYZ(i, p[0] + (s[0] / d) * R, h / 2 + p[1] + (s[1] / d) * R, p[2] + (s[2] / d) * R); n.setXYZ(i, s[0] / d, s[1] / d, s[2] / d);
    const [x, y, z] = [q.getX(i), q.getY(i), q.getZ(i)]; uv.setXY(i, sciana === 0 ? z : x, sciana === 1 ? z : y);
  }
  return geo;
}

// A cushion standing on its lower edge, facing -z. "pelna" says how full it is towards the edges.
export function jasiek(szer, wys, grub, material, wypustka, { pelna = 0.42, wciecie = 0.07, zagniecenie = 0.1, guzik = null } = {}) {
  const g = new THREE.Group(), N = 48, A = szer / 2, B = wys / 2;
  const obrys = (u, w) => [u * A * (1 - wciecie * (1 - w * w) * u * u), w * B * (1 - wciecie * (1 - u * u) * w * w) - zagniecenie * B * Math.exp(-((u / 0.32) ** 2)) * Math.max(0, w) ** 3];
  const wypchanie = (u, w) => { const k = (Math.max(0, 1 - u * u) * Math.max(0, 1 - w * w)) ** pelna, rog = Math.abs(u * w), kat = Math.atan2(1 - Math.abs(w), 1 - Math.abs(u) + 1e-4); return (grub / 2) * k * (1 - (guzik ? 0.55 * Math.exp(-(u * u + w * w) / 0.02) : 0)) + 0.03 * grub * Math.sin(kat * 14) * Math.max(0, rog - 0.25) * k ** 0.5; };
  for (const str of [1, -1]) {
    const geo = new THREE.PlaneGeometry(2, 2, N, N), q = geo.attributes.position;
    for (let i = 0; i < q.count; i++) { const f = (t) => Math.sin((t * Math.PI) / 2), u = f(q.getX(i)), w = f(q.getY(i)), [x, y] = obrys(u, w); q.setXYZ(i, x, y + B, str * wypchanie(u, w)); } // denser near the edges
    if (str < 0) geo.index.array.reverse(); geo.computeVertexNormals(); g.add(siatka(geo, material));
  }
  const szew = []; for (let i = 0; i < 120; i++) { const f = (i / 120) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), k = Math.max(Math.abs(c), Math.abs(s)), [x, y] = obrys(c / k, s / k); szew.push(v(x, y + B, 0)); }
  g.add(siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(szew, true), 240, 0.34, 8, true), wypustka));
  if (guzik) for (const str of [1, -1]) { const m = siatka(new THREE.SphereGeometry(1, 20, 12).scale(1.25, 1.25, 0.5), guzik); m.position.set(0, B, str * grub * 0.25); g.add(m); }
  return g;
}

// Tassels on the corner of a cushion.
export function chwost(kolor) {
  const g = new THREE.Group(), m = std(kolor, 1), kula = siatka(new THREE.SphereGeometry(0.62, 16, 12), m); g.add(kula);
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.12 + 0.04 * i, n = siatka(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 5).translate(0, -1.3, 0), m); n.position.set(Math.cos(a) * r * 0.5, -0.3, Math.sin(a) * r * 0.5); n.rotation.set(Math.sin(a) * r * 0.5, 0, -Math.cos(a) * r * 0.5); g.add(n); }
  return g;
}

const nic = (c, W, H) => { for (let i = 0; i < W; i += 3) { c.fillStyle = i % 2 ? 'rgb(255 255 255 / .06)' : 'rgb(30 15 0 / .08)'; c.fillRect(i, 0, 1.5, H); c.fillRect(0, i, W, 1.5); } };
const WZORY = {
  liscie: (c) => { c.fillStyle = '#f4ead4'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 25; i++) { const x = (i % 5) * 104 + 48, y = Math.floor(i / 5) * 104 + 48; c.save(); c.translate(x, y); c.rotate(i * 1.9); c.fillStyle = ['#d9733f', '#2f6d73', '#e0a72e'][i % 3]; for (const [d, s] of [[-26, 1], [-26, -1], [-4, 1], [-4, -1], [18, 1], [18, -1]]) { c.beginPath(); c.ellipse(s * 13, d, 15, 7, s * -0.6, 0, 7); c.fill(); } c.fillRect(-2, -38, 4, 76); c.restore(); } },
  prazki: (c) => { c.fillStyle = '#d9733f'; c.fillRect(0, 0, 512, 512); for (const [x, s, k] of [[40, 26, '#fff3dc'], [96, 8, '#fff3dc'], [150, 44, '#8f3f22'], [236, 40, '#fff3dc'], [318, 44, '#8f3f22'], [408, 8, '#fff3dc'], [446, 26, '#fff3dc']]) { c.fillStyle = k; c.fillRect(x, 0, s, 512); } },
};

// All cushions on the sofa: three back cushions and two decorative pillows.
export function poduszkiSofy(dodaj, y, tekstury) {
  const splot = powtarzaj(tekstury.splot, 2.2, 2.2), plusz = new THREE.MeshPhysicalMaterial({ color: '#5fa3a8', normalMap: powtarzaj(tekstury.splot, 6, 4), normalScale: v2(0.7, 0.7), roughness: 0.95, sheen: 0.8, sheenRoughness: 0.5 });
  for (let i = 0; i < 3; i++) { const o = jasiek(83, 37, 12.5, plusz, std('#2c5f65', 0.9), { pelna: 0.16, wciecie: 0.02, zagniecenie: 0.05 }); o.rotation.x = 0.06; dodaj(o, 192 + i * 84, y - 0.6, 420.5); }
  const wzor = (n) => new THREE.MeshPhysicalMaterial({ map: plotno(512, 512, (c) => { WZORY[n](c); nic(c, 512, 512); }), normalMap: splot, normalScale: v2(0.5, 0.5), roughness: 0.95, sheen: 0.6 });
  for (const [x, z, n, brzeg, obrot, bok, sz] of [[167, 410.5, 'prazki', '#fff3dc', 0.28, 0.06, 27], [297, 411, 'liscie', '#2f6d73', -0.12, -0.05, 23]]) { const o = jasiek(sz, sz, 9, wzor(n), std(brzeg, 0.9)); o.rotation.set(0.24, obrot, bok, 'YXZ'); dodaj(o, x, y - 0.5, z); }
}
