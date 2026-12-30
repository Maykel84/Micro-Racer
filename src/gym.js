// How the gym looks: hall, running track surface, machines, posters and moving gear. The route is in tracks/gym.js and gymEquipment.js computes the movement.
import * as THREE from './three.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TOR, TRASA, BRAMKI, naBandzie, podpora } from './track.js';
import { siatka, std, lakier, scal } from './kitchenFurniture.js';
import { v, v2, szum, plotno, kostka, kaczuszka } from './drawings.js';
import { ubranie } from './laundry.js';
import { kaczka } from './bathroom.js';
import { linaSkakanki, wysFali } from './gymEquipment.js';
import { nowePlotno } from './device.js';

const H = 262, BARWY = ['#e23b2e', '#1f6fd0', '#f2b90f', '#2f9e5b', '#e8ecef', '#ef7a1a'];
const Q = new THREE.Quaternion(), GORA = v(0, 1, 0), napis = (c, tekst, x, y, rozmiar, kolor = '#fff', wyrownaj = 'center', szer) => { c.fillStyle = kolor; c.font = `900 ${rozmiar}px system-ui, sans-serif`; c.textAlign = wyrownaj; c.fillText(tekst, x, y, szer); };
const jakie = (typ) => TOR.powierzchnie.filter((p) => p.typ === typ);
const stal = std('#c3c9cf', 0.28, { metalness: 1 }), czarny = std('#1b1d20', 0.55), guma = std('#25272b', 0.85), rama = lakier('#f2b90f');

// A cylinder between two points.
const pret = (a, b, r, mat, boki = 16) => { const m = siatka(new THREE.CylinderGeometry(r, r, a.distanceTo(b), boki), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(GORA, b.clone().sub(a).normalize()); return m; };
// A barbell plate: a flat disc with a rim and a hole, axis up.
const talerzGeo = (r, gr) => new THREE.LatheGeometry([v2(Math.min(1.3, r * 0.2), 0), v2(r * 0.4, 0), v2(r * 0.46, gr * 0.22), v2(r * 0.8, gr * 0.22), v2(r * 0.86, 0), v2(r * 0.96, 0), v2(r, gr * 0.15), v2(r, gr * 0.85), v2(r * 0.96, gr), v2(r * 0.86, gr), v2(r * 0.8, gr * 0.78), v2(r * 0.46, gr * 0.78), v2(r * 0.4, gr), v2(Math.min(1.3, r * 0.2), gr), v2(Math.min(1.3, r * 0.2), 0)], 44);
const talerze = {}, farba = (k) => (talerze[k] ??= std(k, 0.5));

function kettle(kolor, kg) { // kettlebell
  const g = new THREE.Group(), zeliwo = std('#2a2c30', 0.5, { metalness: 0.35 });
  const kula = siatka(new THREE.SphereGeometry(6.4, 40, 28), zeliwo); kula.position.y = 5.7; g.add(kula, siatka(new THREE.CylinderGeometry(4, 4.3, 1, 36).translate(0, 0.5, 0), zeliwo));
  const pas = siatka(new THREE.TorusGeometry(6.1, 0.55, 12, 48).rotateX(Math.PI / 2), farba(kolor)); pas.position.y = 6.6; g.add(pas);
  g.add(siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(-3.4, 9.6, 0), v(-4.7, 13, 0), v(-3.2, 16, 0), v(0, 16.7, 0), v(3.2, 16, 0), v(4.7, 13, 0), v(3.4, 9.6, 0)]), 40, 1.05, 14), stal));
  const t = plotno(128, 128, (c) => { c.fillStyle = kolor; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); napis(c, kg, 64, 76, 46); napis(c, 'KG', 64, 104, 22); });
  for (const s of [1, -1]) { const m = siatka(new THREE.CircleGeometry(2.5, 28), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5 }), false); m.rotation.y = s * Math.PI / 2; m.position.set(s * 6.78, 6.4, 0); g.add(m); }
  return g;
}
function sztanga(dl, r, kolory) { // axis along x
  const g = new THREE.Group(); g.add(pret(v(-dl / 2, 0, 0), v(dl / 2, 0, 0), 1.1, stal));
  for (const s of [1, -1]) kolory.forEach((k, i) => { const m = siatka(talerzGeo(r * (1 - i * 0.16), 2.6).rotateZ(-Math.PI / 2), farba(k)); m.position.x = s * (dl / 2 - 11 + i * 2.8) - 1.3; g.add(m); });
  return g;
}

// ---------- Hall
export function zbudujSilownie(tekstury) {
  const g = new THREE.Group(), { x: W, z: D } = TOR.pokoj;
  const dodaj = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
  const pudlo = (x0, x1, y0, y1, z0, z1, mat, r = 0) => dodaj(siatka(r ? kostka(x1 - x0, y1 - y0, z1 - z0, r) : new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate(0, (y1 - y0) / 2, 0), mat), (x0 + x1) / 2, y0, (z0 + z1) / 2);
  const pochylo = (p, gr, mat, szer = p.a, faza = 0) => { const dl = Math.hypot(p.b, p.y1 - p.y), m = siatka(faza ? kostka(szer, gr, dl, faza).translate(0, -gr, 0) : new THREE.BoxGeometry(szer, gr, dl).translate(0, -gr / 2, 0), mat); m.rotation.set(-Math.atan2(p.y1 - p.y, p.b), p.kat, 0, 'YXZ'); return dodaj(m, p.x, (p.y + p.y1) / 2, p.z); };
  const obrazek = (szer, wys, mat) => siatka(new THREE.PlaneGeometry(szer, wys), new THREE.MeshStandardMaterial({ map: mat, roughness: 0.6 }), false);
  const dab = new THREE.MeshPhysicalMaterial({ ...tekstury.dab, color: '#f3dcb8', roughness: 0.6, clearcoat: 0.15 }), skaj = new THREE.MeshPhysicalMaterial({ color: '#b3262c', roughness: 0.42, clearcoat: 0.3 }), granat = std('#24517f', 0.75);

  // Rubber floor with coloured dots and the strip of running track that you drive on.
  const kropki = plotno(1024, 1024, (c) => { c.fillStyle = '#4a4e55'; c.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 9000; i++) { c.fillStyle = ['#5a5f67', '#3d4147', '#63b3c4', '#c9ccd1', '#565b63'][i % 5]; const r = 1 + 2.6 * szum(i + 9); c.fillRect(szum(i) * 1024, szum(i + 4000) * 1024, r, r * 0.8); } c.strokeStyle = '#33363b'; c.lineWidth = 5; c.strokeRect(0, 0, 1024, 1024); });
  kropki.wrapS = kropki.wrapT = THREE.RepeatWrapping; kropki.repeat.set(W / 95, D / 95);
  dodaj(siatka(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), std('#ffffff', 0.82, { map: kropki, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }), false), W / 2, 0, D / 2);
  tartan(g);

  // Walls with an orange band, a ceiling with lamps and windows on the right.
  const mur = plotno(512, 512, (c) => { c.fillStyle = '#dfe3e6'; c.fillRect(0, 0, 512, 512); c.fillStyle = '#51606e'; c.fillRect(0, 300, 512, 212); c.fillStyle = '#ef7a1a'; c.fillRect(0, 282, 512, 20); c.fillStyle = '#f2b90f'; c.fillRect(0, 268, 512, 6);}), sciana = std('#ffffff', 0.9, { map: mur });
  for (const [x, z, dl, kat] of [[W / 2, 0, W, 0], [0, D / 2, D, Math.PI / 2], [W / 2, D, W, Math.PI], [W, D / 2, D, -Math.PI / 2]]) { const m = siatka(new THREE.PlaneGeometry(dl, H), sciana, false); m.rotation.y = kat; dodaj(m, x, H / 2, z); const l = siatka(new THREE.BoxGeometry(dl, 8, 0.5), czarny, false); l.rotation.y = kat; dodaj(l, x, 4, z); }
  dodaj(siatka(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), std('#eef0f2', 1), false), W / 2, H, D / 2);
  const swiatlo = std('#ffffff', 0.5, { emissive: '#fff6e6', emissiveIntensity: 1.5 }); for (const x of [130, 380, 630]) for (const z of [120, 350, 580]) dodaj(siatka(new THREE.BoxGeometry(120, 3, 14), swiatlo, false), x, H - 3, z);
  const niebo = plotno(1024, 512, (c) => { const n = c.createLinearGradient(0, 0, 0, 512); n.addColorStop(0, '#6fb8ea'); n.addColorStop(1, '#f7ead2'); c.fillStyle = n; c.fillRect(0, 0, 1024, 512); for (let i = 0; i < 12; i++) { const h = 90 + 200 * szum(i + 3); c.fillStyle = ['#8fa3b5', '#a9b7c4', '#7f93a6'][i % 3]; c.fillRect(i * 90 - 20, 512 - h, 84, h); c.fillStyle = '#fff1b8'; for (let k = 0; k < 10; k++) if (szum(i * 9 + k) > 0.4) c.fillRect(i * 90 - 8 + (k % 3) * 24, 526 - h + Math.floor(k / 3) * 34, 13, 17); } });
  for (const z of [170, 370, 570]) { const m = siatka(new THREE.PlaneGeometry(150, 92), new THREE.MeshBasicMaterial({ map: niebo, color: '#e4e4e4' }), false); m.rotation.y = -Math.PI / 2; dodaj(m, W - 0.8, 186, z); for (const [a, b, y, zz] of [[156, 5, 233, z], [156, 5, 139, z]]) pudlo(W - 3, W, y - b / 2, y + b / 2, zz - a / 2, zz + a / 2, std('#ffffff', 0.5)); for (const zz of [z - 76, z, z + 76]) pudlo(W - 3, W, 139, 233, zz - 2, zz + 2, std('#ffffff', 0.5)); }
  plakaty(g, W, D);

  // ---------- Treadmill and ramps
  const b = TOR.bieznia; pudlo(b.x0 - 1, b.x1 - 0.5, 1, b.y - 0.35, b.z0, b.z1, czarny, 1);
  for (const z of [b.z0 + 0.6, b.z1 - 0.6]) pudlo(b.x0, b.x1, b.y - 2, b.y + 0.5, z - 0.6, z + 0.6, stal, 0.4);
  for (const z of [37, 83]) pudlo(509, 513, 0, 66, z - 2, z + 2, stal, 1); pudlo(507, 514, 44, 68, 36, 84, czarny, 2);
  const w = jakie('najazd'), ryfle = plotno(128, 256, (c) => { c.fillStyle = '#2b2e33'; c.fillRect(0, 0, 128, 256); c.fillStyle = '#4b5058'; for (let i = 0; i < 16; i++) c.fillRect(0, i * 16, 128, 6); c.fillStyle = '#f2b90f'; c.fillRect(0, 0, 7, 256); c.fillRect(121, 0, 7, 256); }), ryfel = std('#ffffff', 0.75, { map: ryfle });
  for (const p of w) klin(g, p, ryfel, czarny);

  // Row of treadmills: body, steel sides, shaped end of the housing, foam in the gap and a console with a screen
  const garb = plotno(256, 128, (c) => { c.fillStyle = '#33373d'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#f2b90f'; for (let i = -1; i < 9; i++) { c.beginPath(); c.moveTo(i * 32, 128); c.lineTo(i * 32 + 16, 100); c.lineTo(i * 32 + 32, 128); c.lineTo(i * 32 + 32, 112); c.lineTo(i * 32 + 16, 84); c.lineTo(i * 32, 112); c.fill(); } }), wierzchGarbu = std('#ffffff', 0.45, { map: garb }), piankowy = std('#2fa866', 0.9), biala = std('#e9edf0', 0.4);
  for (const p of TOR.rzad) {
    pudlo(p.x0, p.x1, 0, p.y - 0.3, p.z0, p.z1, czarny); for (const z of [p.z0 + 0.5, p.z1 - 0.5]) pudlo(p.x0, p.x1, p.y - 3, p.y + 0.3, z - 0.5, z + 0.5, biala, 0.3);
    const x = p.v > 0 ? p.x1 : p.x0; for (const s of [-1, 1]) pudlo(x - 1.4, x + 1.4, 0, 52, 485 + s * 21.5 - 1.4, 485 + s * 21.5 + 1.4, stal, 0.8); pudlo(x - 2, x + 2, 42, 61, 461, 509, biala, 2);
  }
  for (const p of jakie('obudowa')) klin(g, p, wierzchGarbu, biala); for (const p of jakie('pianka')) klin(g, p, piankowy, piankowy);

  // ---------- Foam mat bends
  for (const p of jakie('banda')) zakret(g, p.banda);

  // ---------- Dumbbell rack: you drive under the bars
  for (const z of [182.5, 217.5]) { pudlo(440, 570, 25, 30, z - 2.5, z + 2.5, rama, 1); for (const x of [443, 505, 567]) pudlo(x - 2.5, x + 2.5, 0, 26, z - 2.2, z + 2.2, rama, 0.8); pudlo(440, 570, 0, 3, z - 2.5, z + 2.5, czarny, 0.8); }
  const glowka = new THREE.CylinderGeometry(7, 7, 11, 6).rotateX(Math.PI / 2);
  for (let i = 0; i < 8; i++) { const x = 449 + i * 16; g.add(pret(v(x, 36, 176), v(x, 36, 224), 1.6, stal)); for (const [z, s] of [[177, -1], [223, 1]]) { dodaj(siatka(glowka, guma), x, 36.2, z); const k = siatka(new THREE.CylinderGeometry(4.4, 4.4, 0.6, 28).rotateX(Math.PI / 2), farba(BARWY[i % 6])); dodaj(k, x, 36.2, z + s * 5.6); } }

  // ---------- Kettlebells, plates and other things on the floor
  for (const k of TOR.kolizje) {
    if (k.odwaznik !== undefined) { const o = kettle(BARWY[k.odwaznik], [16, 24, 32][k.odwaznik]); o.rotation.y = Math.PI / 2 + 0.3 * (k.odwaznik - 1); dodaj(o, k.x, 0, k.z); }
    if (k.talerze) for (let i = 0; i < k.talerze; i++) dodaj(siatka(talerzGeo(k.r, 3), farba(BARWY[(i + Math.round(k.x)) % 6])), k.x + 0.15 * i, i * 3, k.z);
  }

  // ---------- Boxes, plank and cable machine
  const sk = jakie('skrzynie')[0], x0 = sk.x - sk.a / 2, x1 = sk.x + sk.a / 2, z0 = sk.z - sk.b / 2, z1 = sk.z + sk.b / 2, y = sk.y, znak = (t, szer, wys) => obrazek(szer, wys, plotno(256, 128, (c) => { c.fillStyle = '#d9b98a'; c.fillRect(0, 0, 256, 128); napis(c, t, 128, 90, 72, '#3a2a18', 'center', 240); }));
  for (const [a, c, d, e] of [[z0, sk.z - 0.6, 0, y / 2 - 0.5], [sk.z + 0.6, z1, 0, y / 2 - 0.5], [z0, sk.z + 14, y / 2, y], [sk.z + 15, z1, y / 2, y]]) pudlo(x0, x1, d, e, a, c, dab, 1);
  for (const [t, z, yy] of [['SKOK 1', z0 + 42, 17], ['SKOK 2', z0 + 48, 52]]) { const m = znak(t, 34, 17); m.rotation.y = Math.PI / 2; dodaj(m, x1 + 0.6, yy, z); } { const m = znak('NIE SIADAĆ', 40, 18); m.rotation.y = Math.PI; dodaj(m, sk.x + 30, 50, z0 - 0.6); }
  const kl = jakie('kladka')[0]; pochylo(kl, 3.4, skaj, kl.a, 1); for (const s of [-1, 1]) { const p = pochylo({ ...kl, y: kl.y - 3.4, y1: kl.y1 - 3.4 }, 4, stal, 4); p.position.z += s * 13; }
  const pomost = std('#3a4048', 0.6, { metalness: 0.3 }); for (const p of jakie('belka')) pudlo(p.x - p.a / 2, p.x + p.a / 2, p.y - 5, p.y, p.z - p.b / 2, p.z + p.b / 2, pomost, 1);
  for (const [x, z, h, , yy = 0, r = 2.5] of TOR.filary) { pudlo(x - r, x + r, yy, h - 3, z - r, z + r, h > 100 ? rama : stal, 0.8); if (!yy) pudlo(x - r - 2.5, x + r + 2.5, 0, 1.6, z - r - 2.5, z + r + 2.5, czarny, 0.6); }
  const paski = plotno(256, 192, (c) => { c.fillStyle = '#f2b90f'; c.fillRect(0, 0, 256, 192); c.fillStyle = '#1b1d20'; for (let i = -4; i < 10; i++) { c.beginPath(); c.moveTo(i * 48, 0); c.lineTo(i * 48 + 24, 0); c.lineTo(i * 48 - 120, 192); c.lineTo(i * 48 - 144, 192); c.fill(); } c.fillStyle = '#f2b90f'; c.fillRect(18, 18, 220, 156); napis(c, '!', 128, 152, 150, '#1b1d20'); });
  for (const s of TOR.stosy) { // the frame the stack hangs from, and warning stripes under it
    for (const z of [629, 673]) pudlo(s.x - 2, s.x + 2, s.y - 5, s.y + 62, z - 2, z + 2, rama, 0.8); pudlo(s.x - 3, s.x + 3, s.y + 60, s.y + 65, 627, 675, rama, 1); dodaj(siatka(new THREE.CylinderGeometry(3.6, 3.6, 2, 28).rotateZ(Math.PI / 2), czarny), s.x, s.y + 58, s.z);
    const m = siatka(new THREE.PlaneGeometry(s.a + 4, s.b + 4).rotateX(-Math.PI / 2), std('#ffffff', 0.7, { map: paski, polygonOffset: true, polygonOffsetFactor: -2 }), false); m.rotation.y = -Math.PI / 2; m.scale.set((s.b + 4) / (s.a + 4), 1, (s.a + 4) / (s.b + 4)); dodaj(m, s.x, s.y + 0.03, s.z);
  }

  // ---------- Bench with a barbell, mat
  const op = jakie('oparcie')[0], si = jakie('siedzisko')[0], ma = jakie('materac')[0]; pochylo(op, 7, skaj, op.a, 2.2); pudlo(si.x - si.a / 2, si.x + si.a / 2, si.y - 8, si.y, si.z - si.b / 2, si.z + si.b / 2, skaj, 2.2);
  pochylo({ ...op, y: op.y - 7, y1: op.y1 - 7 }, 4, rama, 8);
  for (const x of [640, 680]) { pudlo(x - 2, x + 2, 0, 78, 399.5, 404.5, rama, 0.8); pudlo(x - 2, x + 2, 76, 82, 397, 399.5, rama, 0.6); } dodaj(sztanga(128, 15, ['#e23b2e', '#1f6fd0', '#f2b90f']), 660, 80.5, 402);
  pudlo(ma.x - ma.a / 2, ma.x + ma.a / 2, 0, ma.y, ma.z - ma.b / 2, ma.z + ma.b / 2, granat);

  // ---------- Rower: rail with ramps, and a fan by the wall
  const sz = jakie('szyna')[0]; pudlo(sz.x - sz.a / 2, sz.x + sz.a / 2, sz.y - 3, sz.y, sz.z - sz.b / 2, sz.z + sz.b / 2, std('#aeb6be', 0.4, { metalness: 0.7 }), 0.8); for (const x of [36.5, 53.5]) pudlo(x - 1, x + 1, sz.y - 0.5, sz.y + 0.12, 226, 384, czarny); for (const z of [232, 305, 378]) pudlo(33, 57, 0, 14, z - 4, z + 4, czarny, 1.5);
  { const x = 14; for (const s of [-1, 1]) dodaj(siatka(new THREE.TorusGeometry(17, 1.1, 10, 48).rotateY(Math.PI / 2), czarny), x + s * 5, 20, 250); for (let i = 0; i < 12; i++) { const a = i * 0.524; g.add(pret(v(x, 20, 250), v(x + 5, 20 + 16.5 * Math.sin(a), 250 + 16.5 * Math.cos(a)), 0.4, stal, 6)); const l = siatka(new THREE.BoxGeometry(7, 13, 0.6), rama); l.rotation.x = a; dodaj(l, x, 20 + 9 * Math.cos(a), 250 + 9 * Math.sin(a)); } pudlo(5, 23, 0, 3, 236, 264, czarny, 1); }

  // ---------- Background: scales, a bench with socks, a basket of balls, a flat bench, the coach's boxes, wall bars
  pudlo(130, 170, 0, 5.4, 7, 37, std('#eef1f3', 0.35), 2); pudlo(134, 166, 5.4, 6, 11, 33, guma, 0.4); pudlo(147, 153, 5, 60, 2.4, 6, stal, 0.8);
  pudlo(78, 112, 23, 28, 275, 335, dab, 1.4); for (const z of [281, 329]) for (const x of [82, 108]) pudlo(x - 2, x + 2, 0, 24, z - 2, z + 2, czarny, 0.6);
  [['skarpeta', 86, 292, 0.5, 7, '#f6f2e8', 'paski', '#2f7fb8'], ['skarpeta', 101, 299, -0.7, 7, '#f6f2e8', 'paski', '#2f7fb8'], ['majtki', 95, 321, 0.3, 12, '#fff3f6', 'serduszka', '#e0214f']].forEach(([rodzaj, x, z, obrot, r, kolor, wzor, dodatek], i) => { const u = ubranie(rodzaj, r, kolor, wzor, dodatek, i * 2.3 + 1, plotno); u.rotation.y = obrot; dodaj(u, x, 28.05, z); });
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; g.add(pret(v(320 + 23 * Math.cos(a), 0, 130 + 23 * Math.sin(a)), v(320 + 24 * Math.cos(a), 40, 130 + 24 * Math.sin(a)), 0.5, stal, 8)); } for (const [yy, r] of [[1, 23], [20, 23.5], [40, 24]]) dodaj(siatka(new THREE.TorusGeometry(r, 0.7, 8, 56).rotateX(Math.PI / 2), stal), 320, yy, 130);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i < 6 ? 12 : 6; dodaj(siatka(new THREE.SphereGeometry(9, 30, 20), std(BARWY[i % 6], 0.45)), 320 + r * Math.cos(a), i < 6 ? 14 + 6 * (i % 3) : 37, 130 + r * Math.sin(a)); }
  pudlo(418, 542, 34, 42, 118, 142, skaj, 2.4); for (const x of [436, 524]) { pudlo(x - 3, x + 3, 0, 35, 127, 133, rama, 0.8); pudlo(x - 3, x + 3, 0, 3, 114, 146, rama, 0.8); } { const s = sztanga(96, 13, ['#2f9e5b', '#f2b90f']); s.rotation.y = Math.PI / 2; dodaj(s, 446, 56, 130); for (const z of [116, 144]) pudlo(444, 448, 0, 55, z - 1.6, z + 1.6, rama, 0.6); }
  for (const [a, c, d, e] of [[345, 419, 0, 30], [421, 495, 0, 30], [352, 488, 30.5, 60]]) pudlo(a, c, d, e, 555, 595, dab, 1.2); { const m = znak('TRENER', 60, 20); m.rotation.y = Math.PI; dodaj(m, 420, 45, 554.2); }
  for (const x of [250, 330, 410, 490]) pudlo(x - 2.5, x + 2.5, 0, 220, D - 16, D - 3, dab, 1); for (let i = 0; i < 13; i++) g.add(pret(v(250, 20 + i * 15.5, D - 10), v(490, 20 + i * 15.5, D - 10), 1.7, dab, 12));
  { const m = siatka(new THREE.CylinderGeometry(22, 22, 3, 48).rotateX(Math.PI / 2), czarny); dodaj(m, 60, 200, 2); const t = obrazek(40, 40, plotno(256, 256, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(128, 128, 128, 0, 7); c.fill(); for (let i = 1; i < 13; i++) napis(c, i, 128 + 98 * Math.sin(i * 0.5236), 138 - 98 * Math.cos(i * 0.5236), 28, '#222'); c.strokeStyle = '#e23b2e'; c.lineWidth = 9; c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 60); c.moveTo(128, 128); c.lineTo(170, 150); c.stroke(); })); t.geometry = new THREE.CircleGeometry(20, 48); dodaj(t, 60, 200, 3.7); }

  porecze(g);
  return scal(g);
}

// A strip of running track with light arrows under the route, wherever you drive on the floor.
function tartan(g) {
  const nit = plotno(256, 256, (c) => { c.fillStyle = '#c95a3e'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 5000; i++) { c.fillStyle = ['#d96b4d', '#b04a32', '#e07f62'][i % 3]; c.fillRect(szum(i) * 256, szum(i + 333) * 256, 2.5, 2.5); } }); nit.wrapS = nit.wrapT = THREE.RepeatWrapping;
  const n = TRASA.length, poz = [], uv = [], idx = [], nor = [], naZiemi = (t) => t.y < 0.7, strzalki = []; let droga = 0;
  TRASA.forEach((t, i) => { // a tiny height difference, so that crossing strips do not flicker
    const d = TRASA[(i + 1) % n], s = Math.hypot(d.x - t.x, d.z - t.z), pol = t.pol + 1.5, y = 0.014;
    for (const k of [1, -1]) { poz.push(t.x + Math.cos(t.kat) * pol * k, y, t.z - Math.sin(t.kat) * pol * k); uv.push(k * pol / 40, droga / 40); nor.push(0, 1, 0); }
    if (naZiemi(t) && naZiemi(d) && i < n - 1) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    if (Math.floor(droga / 45) !== Math.floor((droga + s) / 45) && naZiemi(t) && !TOR.powierzchnie.some((p) => p.banda && naBandzie(p.banda, t.x, t.z).h > 0) && !TOR.powierzchnie.some((p) => p.typ === 'materac' && Math.abs(t.x - p.x) < p.a / 2 && Math.abs(t.z - p.z) < p.b / 2)) strzalki.push(t); droga += s;
  });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  g.add(siatka(geo, std('#ffffff', 0.9, { map: nit, side: THREE.DoubleSide }), false));
  const s = new THREE.Shape([[-6, -4], [0, 3], [6, -4], [6, 0], [0, 7], [-6, 0]].map(([x, y]) => v2(x, y))), m = new THREE.InstancedMesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).rotateY(Math.PI), std('#f4e3cf', 0.9), strzalki.length), o = new THREE.Object3D();
  strzalki.forEach((t, i) => { o.position.set(t.x, 0.032, t.z); o.rotation.y = t.kat; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.receiveShadow = true; g.add(m);
}

// A solid wedge under the ramp, so that there is no empty space beneath it.
function klin(g, p, wierzch, bok) {
  const c = Math.cos(p.kat), s = Math.sin(p.kat), P = (lx, y, lz) => [p.x + lx * c + lz * s, y, p.z - lx * s + lz * c], a = p.a / 2, b = p.b / 2, A = P(-a, p.y, -b), B = P(a, p.y, -b), C = P(a, p.y1, b), D = P(-a, p.y1, b), z = ([x, , zz]) => [x, 0, zz];
  const lica = (l, mat) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(l.flatMap(([q, w, e, r]) => [q, e, w, q, r, e]).flat(), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(l.flatMap(() => [0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1]), 2)); geo.computeVertexNormals(); g.add(siatka(geo, mat)); };
  lica([[A, B, C, D]], wierzch); lica([[z(A), A, D, z(D)], [z(C), C, B, z(B)], [z(D), D, C, z(C)], [z(B), B, A, z(A)]], Object.assign(bok.clone(), { side: THREE.DoubleSide }));
}

// Foam puzzle mats, 4 x 2 tiles in the image. Every tile interlocks with its neighbour, and the grid in the image repeats seamlessly.
const PIANKA = ['#1f7fd6', '#f2b90f', '#e8483a', '#2fa866'];
function matyPuzzle() {
  const K = 256, ZAB = 25, kolor = (i, j) => PIANKA[(((i % 4) + 4) % 4 + j * 2) % 4];
  return plotno(K * 4, K * 2, (c) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { c.fillStyle = kolor(i, j); c.fillRect(i * K, j * K, K, K); }
    // tooth: wider at the end than at the base, alternately from one tile and the other
    const zab = (x, y, kat, barwa) => { c.save(); c.translate(x, y); c.rotate(kat); c.beginPath(); c.moveTo(-15, 2); c.lineTo(-15, 0); c.lineTo(-22, -ZAB + 5); c.quadraticCurveTo(-22, -ZAB, -16, -ZAB); c.lineTo(16, -ZAB); c.quadraticCurveTo(22, -ZAB, 22, -ZAB + 5); c.lineTo(15, 0); c.lineTo(15, 2); c.closePath(); c.fillStyle = barwa; c.fill(); c.strokeStyle = 'rgb(0 0 0 / .5)'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(-15, 0); c.lineTo(-22, -ZAB + 5); c.quadraticCurveTo(-22, -ZAB, -16, -ZAB); c.lineTo(16, -ZAB); c.quadraticCurveTo(22, -ZAB, 22, -ZAB + 5); c.lineTo(15, 0); c.stroke(); c.restore(); };
    const kreska = (x0, y0, x1, y1) => { c.strokeStyle = 'rgb(0 0 0 / .5)'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
    for (let i = 0; i <= 4; i++) for (let j = 0; j < 2; j++) { kreska(i * K, j * K, i * K, j * K + K); for (let q = 0; q < 5; q++) zab(i * K, j * K + 26 + q * 51, q % 2 ? Math.PI / 2 : -Math.PI / 2, kolor(q % 2 ? i - 1 : i, j)); }
    for (let i = 0; i < 4; i++) { kreska(i * K, K, i * K + K, K); for (let q = 0; q < 4; q++) zab(i * K + 52 + q * 51, K, q % 2 ? Math.PI : 0, kolor(i, q % 2 ? 0 : 1)); }
    for (let y = 0; y < K * 2; y += 8) for (let x = 0; x < K * 4; x += 8) { c.fillStyle = (x + y) % 16 ? 'rgb(255 255 255 / .1)' : 'rgb(0 0 0 / .1)'; c.fillRect(x + 1, y + 1, 5, 5); } // fine foam texture
  });
}

// A banked bend of foam puzzle mats. Plates hold it up: some stand under the outer edge, others on top as the border.
function zakret(g, b) {
  const ile = Math.round((b.kat * 77) / 15), tex = matyPuzzle();
  tex.wrapS = THREE.RepeatWrapping; const NA = ile * 8, NR = 8, poz = [], uv = [], idx = [], bok = [], bidx = [];
  for (let i = 0; i <= NA; i++) {
    const a = b.od + (b.kat * i) / NA, ca = Math.cos(a), sa = Math.sin(a), hh = (r) => { const w = naBandzie(b, b.x + ca * r, b.z + sa * r); return Number.isFinite(w.h) ? w.h : 0; };
    for (let j = 0; j <= NR; j++) { const r = b.r0 + 0.02 + ((b.r1 - b.r0 - 0.04) * j) / NR; poz.push(b.x + ca * r, hh(r) + 0.05, b.z + sa * r); uv.push(((i / NA) * ile) / 4, j / NR); if (i < NA && j < NR) { const q = i * (NR + 1) + j; idx.push(q, q + NR + 1, q + 1, q + 1, q + NR + 1, q + NR + 2); } }
    bok.push(b.x + ca * b.r1, hh(b.r1 - 0.02) + 0.05, b.z + sa * b.r1, b.x + ca * b.r1, 0, b.z + sa * b.r1); if (i < NA) bidx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  const zrob = (p, i, u, mat) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(u ?? new Array((p.length / 3) * 2).fill(0), 2)); geo.setIndex(i); geo.computeVertexNormals(); g.add(siatka(geo, mat)); };
  zrob(poz, idx, uv, std('#ffffff', 0.85, { map: tex, side: THREE.DoubleSide })); zrob(bok, bidx, null, std('#1c5f9f', 0.85, { side: THREE.DoubleSide }));
  const talerz = talerzGeo(7.5, 2.4).translate(0, -1.2, 0).rotateZ(Math.PI / 2), n = Math.round((b.kat * 91) / 14);
  for (let i = 0; i <= n; i++) { const a = b.od + 0.085 + ((b.kat - 0.17) * i) / n, w = naBandzie(b, b.x + Math.cos(a) * 90, b.z + Math.sin(a) * 90), m = siatka(talerz, farba(BARWY[(i * 5 + 1) % 6])); m.position.set(b.x + Math.cos(a) * 91.2, (w.h || 0) + 7, b.z + Math.sin(a) * 91.2); m.rotation.y = -a; g.add(m); }
  const podpora = talerzGeo(1, 0.26).rotateZ(-Math.PI / 2), ileP = Math.round((b.kat * 93) / 12.5); // geometry of radius 1, scaled to the height of the edge
  for (let i = 0; i <= ileP; i++) { const a = b.od + (b.kat * (i + 0.3)) / (ileP + 0.6), h = naBandzie(b, b.x + Math.cos(a) * 91.9, b.z + Math.sin(a) * 91.9).h || 0; if (h < 3) continue; const r = h / 2 - 0.1, m = siatka(podpora, farba(BARWY[(i * 2 + 1) % 6])); m.scale.set(2.2, r, r); m.position.set(b.x + Math.cos(a) * 92.1, r, b.z + Math.sin(a) * 92.1); m.rotation.y = -a; g.add(m); }
}

// Rails: bars in rubber sleeves on small stands. In bends the standing plates play this role.
function porecze(g) {
  const tuleje = [std('#ef7a1a', 0.7), std('#1f6fd0', 0.7), std('#2f9e5b', 0.7)];
  for (const [nr, b] of TOR.barierki.entries()) { if (b[0][3]) continue; let reszta = 0;
    for (let i = 1; i < b.length; i++) {
      const [xa, za, ya] = b[i - 1], [xb, zb, yb] = b[i], A = v(xa, ya + 3, za), B = v(xb, yb + 3, zb), dl = A.distanceTo(B); g.add(pret(A, B, 0.55, stal, 12)); const k = siatka(new THREE.SphereGeometry(0.95, 16, 12), stal); k.position.copy(B); g.add(k);
      for (let d = 12 - reszta; d < dl; d += 24) { const p = A.clone().lerp(B, dl < 10 ? 0.5 : Math.max(4.6, Math.min(dl - 4.6, d)) / dl), /* a sleeve never sticks out past a bend */ q = B.clone().sub(A).normalize().multiplyScalar(4); g.add(pret(p.clone().sub(q), p.clone().add(q), 0.95, tuleje[(nr + Math.round(d / 24)) % 3], 14), pret(p.clone().setY(p.y - 3.1), p, 0.42, czarny, 8)); }
      reszta = (reszta + dl) % 24;
    }
  }
}

// Posters with the coach. The slogans are for cars, not people.
function plakaty(g, W, D) {
  const P = [['BÓL KÓŁ MIJA', 'PUCHAR ZOSTAJE', '#e23b2e', ''], ['JESZCZE JEDNO', 'OKRĄŻENIE!', '#1f6fd0', 'okulary'], ['DZIEŃ NÓG?', 'MAM KOŁA!', '#2f9e5b', 'czapka'], ['PIJ OLEJ', '3 RAZY DZIENNIE', '#ef7a1a', 'kapelusz'], ['NIE POMPUJ EGO', 'POMPUJ OPONY', '#7a4fc0', 'sluchawki'], ['KWACZ GŁOŚNO', 'JEDŹ SZYBKO', '#0f8f96', 'okulary']];
  [[250, 0], [620, 0], [150, 2], [620, 2], [500, 1], [180, 1]].forEach(([d, sciana], i) => {
    const [a, b, tlo, dodatek] = P[i], t = plotno(512, 704, (c) => { c.fillStyle = tlo; c.fillRect(0, 0, 512, 704); c.fillStyle = 'rgb(255 255 255 / .13)'; for (let q = 0; q < 12; q++) { c.beginPath(); c.moveTo(256, 330); c.arc(256, 330, 600, q * 0.5236, q * 0.5236 + 0.26); c.fill(); } kaczuszka(c, 250, 350, 3.5, dodatek); napis(c, a, 256, 100, 62, '#fff', 'center', 470); napis(c, b, 256, 620, 62, '#ffe27a', 'center', 470); });
    const m = siatka(new THREE.PlaneGeometry(66, 91), std('#ffffff', 0.5, { map: t }), false), r = siatka(new THREE.BoxGeometry(70, 95, 1.4), czarny, false), kat = [0, Math.PI / 2, Math.PI][sciana], p = [[d, 1.6], [1.6, d], [d, D - 1.6]][sciana]; for (const [o, w] of [[m, 1], [r, 0]]) { o.rotation.y = kat; o.position.set(p[0] + Math.sin(kat) * w, sciana === 2 ? 178 : 168, p[1] + Math.cos(kat) * w); g.add(o); }
  });
}

// ---------- Gates: posts of stacked plates and a rubber exercise band
// On the ropes a wave throws the cars up, so the band hangs higher there.
export const wyzszaBramka = (b) => (podpora(b.x, b.z, b.y + 1)?.pow.typ === 'liny' ? 7 : 0);
export function bramkiZTalerzy(wys) {
  const g = new THREE.Group(), o = new THREE.Object3D(), baza = new THREE.Object3D(); baza.add(o);
  const czesci = { talerz: { geo: talerzGeo(2.5, 1.15), mat: std('#ffffff', 0.5), gdzie: [] }, slup: { geo: new THREE.CylinderGeometry(0.6, 0.6, wys, 14).translate(0, wys / 2, 0), mat: stal, gdzie: [] }, tasma: { geo: new THREE.BoxGeometry(1, 1.3, 0.12), mat: std('#ffffff', 0.7), gdzie: [] } };
  const poloz = (typ, x, y, sk = [1, 1, 1], rz = 0, kolor = '#ffffff') => { o.position.set(x, y, 0); o.scale.set(...sk); o.rotation.set(0, 0, rz); baza.updateMatrixWorld(true); czesci[typ].gdzie.push([o.matrixWorld.clone(), kolor]); };
  BRAMKI.forEach((b, nr) => {
    baza.position.set(b.x, b.y, b.z); baza.rotation.y = b.kat; const wyzej = wyzszaBramka(b), p = (t) => [-b.pol + 2 * b.pol * t, wys + wyzej - 1.6 + 1.6 * (2 * t - 1) ** 2];
    for (const s of [1, -1]) { poloz('slup', s * b.pol, 0, [1, 1 + wyzej / wys, 1]); for (let i = 0; i < 5; i++) poloz('talerz', s * b.pol, i * 1.15, [1 - i * 0.12, 1, 1 - i * 0.12], 0, BARWY[(nr + i) % 6]); }
    for (let i = 0; i < 10; i++) { const [xa, ya] = p(i / 10), [xb, yb] = p((i + 1) / 10); poloz('tasma', (xa + xb) / 2, (ya + yb) / 2, [Math.hypot(xb - xa, yb - ya) + 0.1, 1, 1], Math.atan2(yb - ya, xb - xa), BARWY[nr % 6]); }
  });
  for (const { geo, mat, gdzie } of Object.values(czesci)) { const m = new THREE.InstancedMesh(geo, mat, gdzie.length), c = new THREE.Color(); gdzie.forEach(([x, k], i) => { m.setMatrixAt(i, x); m.setColorAt(i, c.set(k)); }); m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}

// ---------- Rolling balls
export function pilkaLekarska(postac) { // leather, with the weight written on it, radius 9
  const kg = postac.replace('lekarska', ''), t = plotno(1024, 512, (c) => { c.fillStyle = kg === '5' ? '#9a5a2c' : '#3a4d63'; c.fillRect(0, 0, 1024, 512); for (let i = 0; i < 14000; i++) { c.fillStyle = i % 2 ? 'rgb(0 0 0 / .1)' : 'rgb(255 255 255 / .06)'; c.fillRect(szum(i) * 1024, szum(i + 55) * 512, 3, 3); } c.strokeStyle = '#f0dcb4'; c.lineWidth = 5; c.setLineDash([13, 9]); for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, 512); c.stroke(); } c.setLineDash([]); c.fillStyle = 'rgb(0 0 0 / .25)'; for (let i = 0; i < 8; i++) c.fillRect(i * 128 + 5, 0, 4, 512); for (const x of [192, 704]) { c.fillStyle = '#f2b90f'; c.beginPath(); c.roundRect(x - 92, 196, 184, 120, 18); c.fill(); napis(c, kg + ' KG', x, 284, 76, '#1b1d20'); } });
  const g = new THREE.Group(), kula = new THREE.Group(); kula.add(siatka(new THREE.SphereGeometry(9, 56, 36), std('#ffffff', 0.62, { map: t }))); g.scale.setScalar((kg === '5' ? 8 : 10) / 9); g.add(kula); g.userData = { kula }; return g;
}
export function pileczka() { // spiky massage ball, radius 1
  const n = 60, geo = [new THREE.SphereGeometry(0.88, 28, 20)], os = v(0, 0, 0); for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; os.set(r * Math.cos(a), y, r * Math.sin(a)); geo.push(new THREE.ConeGeometry(0.12, 0.24, 8).translate(0, 0.97, 0).applyQuaternion(Q.setFromUnitVectors(GORA, os))); }
  const g = new THREE.Group(), kula = new THREE.Group(); kula.add(siatka(mergeGeometries(geo.map((x) => x.toNonIndexed())), std('#ffffff', 0.5))); g.add(kula); g.userData = { kula }; return g;
}

// ---------- Moving gear
const HASLA = ['Plecy prosto!', 'Koła szerzej!', 'Wydech na prostej!', 'Jeszcze dziesięć!', 'Kto pompował opony?'];
const NA_ZDARZENIE = { zgniecenie: 'Naleśnik raz!', worek: 'Garda wyżej!', pilkaLekarska: 'Masa robi swoje!', trampolina: 'Hop, hop, hop!', skakanka: 'Skacz, nie stój!', falaLiny: 'Fala! Trzymaj się!', podwiezienie: 'Ładnie wiosłujesz!', okrazenie: 'I raz! Następne!', upadek: 'To nie był przysiad!' };
const WAGA = ['Po świętach?', 'Same mięśnie!', 'Odejmij spoiler', 'Z kierowcą?', 'To ta felga'];
export function ruchomaSilownia(scena) {
  const { bieznia: b, skakanka: sk, stosy, pilka: pi, worek: wo, siodelko: si } = TOR, dodaj = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); scena.add(m); return m; };
  // treadmill: two belts and a screen with arrows
  const pas = plotno(256, 256, (c) => { c.fillStyle = '#26282c'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#34373c'; for (let i = 0; i < 8; i++) c.fillRect(i * 32, 0, 3, 256); c.strokeStyle = '#f2b90f'; c.lineWidth = 20; c.beginPath(); c.moveTo(92, 66); c.lineTo(158, 128); c.lineTo(92, 190); c.stroke(); }); pas.wrapS = THREE.RepeatWrapping;
  const SZ = (b.z1 - b.z0) / 2, pasy = [0, 1].map((i) => { const map = pas.clone(); map.needsUpdate = true; const DL = b.x1 - b.x0, m = siatka(new THREE.PlaneGeometry(DL, SZ - 0.6).rotateX(-Math.PI / 2), std('#ffffff', 0.8, { map }), false); map.repeat.set(DL / 29, 1); dodaj(m, (b.x0 + b.x1) / 2, b.y + 0.02, b.z0 + SZ * (i + 0.5)); return { map, z: b.z0 + SZ * (i + 0.5) }; });
  const ekran = nowePlotno(512, 224), c = ekran.getContext('2d'), tex = new THREE.CanvasTexture(ekran); tex.colorSpace = THREE.SRGBColorSpace; const mE = new THREE.Mesh(new THREE.PlaneGeometry(45, 20), new THREE.MeshBasicMaterial({ map: tex, color: '#dddddd' })); mE.rotation.y = -Math.PI / 2; dodaj(mE, 506.8, 56, 60);
  const rysujEkran = (kier) => { c.fillStyle = '#0e1a22'; c.fillRect(0, 0, 512, 224); for (const [i, x] of [128, 384].entries()) { const dobry = (i ? 1 : -1) * kier > 0; c.fillStyle = dobry ? '#38d977' : '#ff4b3a'; c.save(); c.translate(x, 92); if (!dobry) c.rotate(Math.PI); c.beginPath(); c.moveTo(0, -74); c.lineTo(66, 0); c.lineTo(26, 0); c.lineTo(26, 70); c.lineTo(-26, 70); c.lineTo(-26, 0); c.lineTo(-66, 0); c.fill(); c.restore(); napis(c, dobry ? 'Z PRĄDEM' : 'POD PRĄD', x, 208, 32, '#fff'); } c.fillStyle = '#3b5260'; c.fillRect(253, 14, 6, 196); tex.needsUpdate = true; }; let dawnyKier = 0;
  // row of treadmills: every belt runs its own way and the screen shows the speed
  const strzalki = (kolor) => { const t = plotno(256, 256, (c) => { c.fillStyle = '#1f2125'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#2d3035'; for (let i = 0; i < 8; i++) c.fillRect(i * 32, 0, 4, 256); c.strokeStyle = kolor; c.lineWidth = 34; c.beginPath(); c.moveTo(70, 24); c.lineTo(178, 128); c.lineTo(70, 232); c.stroke(); }); t.wrapS = THREE.RepeatWrapping; return t; };
  const rzad = TOR.rzad.map((r) => {
    const DL = r.x1 - r.x0, map = strzalki(r.v > 0 ? '#38d977' : '#ff4b3a'); const m = siatka(new THREE.PlaneGeometry(DL, r.z1 - r.z0 - 2).rotateX(-Math.PI / 2), std('#ffffff', 0.8, { map }), false); dodaj(m, (r.x0 + r.x1) / 2, r.y + 0.03, (r.z0 + r.z1) / 2);
    const e = nowePlotno(512, 192), t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; const w = new THREE.Mesh(new THREE.PlaneGeometry(43, 16), new THREE.MeshBasicMaterial({ map: t, color: '#dddddd' })); w.rotation.y = Math.PI / 2; dodaj(w, (r.v > 0 ? r.x1 : r.x0) + 2.1, 51.5, (r.z0 + r.z1) / 2);
    return { ...r, DL, map, k: e.getContext('2d'), t, dawny: 0 };
  });
  const ustawRzad = ({ czas: ile, mnoznik }) => { for (const r of rzad) {
    const k = -Math.sign(r.v); r.map.repeat.x = (k * r.DL) / 24; r.map.offset.x = -((Math.abs(r.v) * mnoznik * ile) / 24) % 1; if (r.dawny === mnoznik) continue;
    r.dawny = mnoznik; const { k: q } = r, dobry = r.v > 0; q.fillStyle = '#0e1a22'; q.fillRect(0, 0, 512, 192); q.fillStyle = dobry ? '#38d977' : '#ff4b3a'; q.save(); q.translate(84, 96); if (!dobry) q.rotate(Math.PI); q.beginPath(); q.moveTo(0, -70); q.lineTo(60, -6); q.lineTo(24, -6); q.lineTo(24, 66); q.lineTo(-24, 66); q.lineTo(-24, -6); q.lineTo(-60, -6); q.fill(); q.restore();
    napis(q, `${dobry ? '+' : '-'}${Math.round(Math.abs(r.v) * mnoznik)}`, 330, 116, 118, dobry ? '#38d977' : '#ff6a5a'); napis(q, 'cm/s', 330, 170, 44); r.t.needsUpdate = true;
  } };
  // skipping rope
  for (const z of [sk.z0 - 2, sk.z1 + 2]) { const s = siatka(new THREE.LatheGeometry([v2(0, 0), v2(3, 0), v2(3, 1.2), v2(1, 2), v2(0.9, sk.os + 1), v2(1.7, sk.os + 1.6), v2(0, sk.os + 2.6)], 28), rama); dodaj(s, sk.x, 0, z); }
  const linaGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => { const t = i / 24; return v(0, Math.sin(Math.PI * t) ** 0.55 * sk.r, (t - 0.5) * (sk.z1 - sk.z0 + 4)); })), 60, 0.55, 10), lina = dodaj(siatka(linaGeo, std('#ff5a36', 0.45)), sk.x, sk.os, (sk.z0 + sk.z1) / 2);
  // ropes: five laid side by side, a wave lifts them as it runs
  const l = jakie('liny')[0], splot = plotno(64, 64, (x) => { x.fillStyle = '#c9a56a'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#8d6c3a'; x.lineWidth = 7; for (let i = -1; i < 3; i++) { x.beginPath(); x.moveTo(i * 32, 64); x.lineTo(i * 32 + 32, 0); x.stroke(); } }); splot.wrapS = splot.wrapT = THREE.RepeatWrapping; splot.repeat.set(4, l.b / 5);
  const SEG = 115, linGeo = mergeGeometries([-2, -1, 0, 1, 2].map((i) => new THREE.CylinderGeometry(3, 3, l.b + 2, 14, SEG, true).rotateX(Math.PI / 2).translate(i * 5.85, -2.9, 0))), wzor = linGeo.attributes.position, liny = dodaj(siatka(linGeo, std('#ffffff', 0.95, { map: splot })), l.x, 0, l.z), wys0 = wzor.array.slice(); liny.frustumCulled = false; let falaByla = true;
  const ustawLiny = (z) => { for (let i = 0; i < wzor.count; i++) { const lz = wys0[i * 3 + 2], g = wysFali(z, lz + l.z); wzor.setY(i, wys0[i * 3 + 1] + (l.y1 - l.y) * (lz / l.b + 0.5) + g); } wzor.needsUpdate = true; linGeo.computeVertexNormals(); };
  // weight stacks on cables
  const plytka = plotno(256, 64, (x) => { x.fillStyle = '#31353b'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#f2b90f'; x.fillRect(84, 12, 88, 40); napis(x, '10 KG', 128, 44, 28, '#1b1d20'); }), zeliwo = std('#ffffff', 0.45, { map: plytka, metalness: 0.2 });
  const wiszace = stosy.map((s) => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const m = siatka(new THREE.BoxGeometry(s.a, 2.5, s.b), zeliwo); m.position.y = 1.3 + i * 2.75; g.add(m); } const lampa = siatka(new THREE.SphereGeometry(1.6, 20, 14), std('#ff3b2a', 0.4, { emissive: '#ff2a18', emissiveIntensity: 0 }), false); lampa.position.set(s.x - 4, s.y + 58, s.z); const linka = siatka(new THREE.CylinderGeometry(0.35, 0.35, 1, 8).translate(0, 0.5, 0), stal); scena.add(g, lampa, linka); return { g, lampa, linka }; });
  // gym ball, punch bag, seat
  const paskowana = plotno(64, 256, (x) => { x.fillStyle = '#12a5b8'; x.fillRect(0, 0, 64, 256); x.fillStyle = '#0d8b9c'; for (let i = 0; i < 16; i++) x.fillRect(0, i * 16, 64, 5); }), duza = dodaj(siatka(new THREE.SphereGeometry(pi.r, 56, 40), new THREE.MeshPhysicalMaterial({ map: paskowana, roughness: 0.35, clearcoat: 0.5 })));
  const skora = plotno(512, 512, (x) => { x.fillStyle = '#c2272d'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#17181a'; x.fillRect(0, 0, 512, 90); x.fillRect(0, 422, 512, 90); for (const q of [128, 384]) { kaczuszka(x, q - 5, 232, 1.4, 'okulary'); napis(x, 'KWAK-BOX', q, 360, 40); } }), worek = new THREE.Group(), DW = 44;
  { const w = siatka(new THREE.CapsuleGeometry(wo.r, DW - wo.r * 2, 14, 40), std('#ffffff', 0.45, { map: skora })); w.position.y = DW / 2; worek.add(w); for (let i = 0; i < 4; i++) worek.add(pret(v(wo.r * 0.8 * Math.cos(i * 1.571), DW - 3, wo.r * 0.8 * Math.sin(i * 1.571)), v(0, DW + 14, 0), 0.35, stal, 8)); worek.add(pret(v(0, DW + 14, 0), v(0, H, 0), 0.7, stal, 10)); scena.add(worek); }
  const siodlo = new THREE.Group(); siodlo.add(siatka(kostka(si.a, 0.7, si.b, 0.6), std('#d23a2c', 0.6))); { const s = new THREE.Shape([[-4, -3], [0, 3], [4, -3], [4, 0], [0, 6], [-4, 0]].map(([x, y]) => v2(x, y))), m = siatka(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), std('#ffffff', 0.7), false); m.position.set(0, 0.74, 1); siodlo.add(m); siodlo.userData.strzalka = m; } scena.add(siodlo);
  // the coach does squats and counts laps, and the scales comment
  const trener = new THREE.Group(), ptak = kaczka('trener'); ptak.scale.setScalar(12); const wysPtaka = -new THREE.Box3().setFromObject(ptak).min.y; trener.add(ptak); trener.rotation.y = Math.PI; trener.position.set(395, 60, 575); scena.add(trener);
  const tablica = (szer, wys, px, x, y, z, kat) => { const e = nowePlotno(px, Math.round((px * wys) / szer)), t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(szer, wys), new THREE.MeshBasicMaterial({ map: t, color: '#dddddd' })), r = siatka(new THREE.BoxGeometry(szer + 3, wys + 3, 2), czarny); m.rotation.y = r.rotation.y = kat; dodaj(m, x + Math.sin(kat) * 1.2, y, z + Math.cos(kat) * 1.2); dodaj(r, x, y, z); return { k: e.getContext('2d'), t, dawny: '' }; };
  const wynik = tablica(52, 26, 512, 456, 77, 575, Math.PI), waga = tablica(40, 22, 512, 150, 68, 5, 0);
  const pisz = (t, gora, dol, kolor) => { if (t.dawny === gora + dol) return; t.dawny = gora + dol; const { width: w, height: h } = t.k.canvas; t.k.fillStyle = '#101820'; t.k.fillRect(0, 0, w, h); napis(t.k, gora, w / 2, h * 0.46, 92, kolor, 'center', w - 30); napis(t.k, dol, w / 2, h * 0.84, 52, '#fff', 'center', w - 30); t.t.needsUpdate = true; };
  let haslo = HASLA[0], doKiedy = 0, czas = 0;
  return {
    zdarzenie(typ) { const t = NA_ZDARZENIE[typ]; if (t) { haslo = t; doKiedy = czas + 4; } },
    ustaw(s) {
      const n = s.niespodzianki; if (!n) return; if (s.czas < czas) doKiedy = 0; czas = s.czas;
      if (czas > doKiedy) { haslo = HASLA[Math.floor(czas / 6) % HASLA.length]; doKiedy = czas + 6; }
      pasy.forEach((p, i) => { const k = (i ? 1 : -1) * n.pas.kier; p.map.repeat.x = (k * (b.x1 - b.x0)) / 29; p.map.offset.x = -n.pas.przesuw / 29; }); if (n.pas.kier !== dawnyKier) rysujEkran(dawnyKier = n.pas.kier);
      ustawRzad(n.pas);
      { const w = linaSkakanki(n); lina.rotation.z = Math.atan2(-(w.x - sk.x), w.y - sk.os); }
      if (n.fala.z !== null || falaByla) ustawLiny(n.fala.z); falaByla = n.fala.z !== null;
      n.stosy.forEach((o, i) => { const { g, lampa, linka } = wiszace[i], t = stosy[i], drzy = o.faza === 'drzy' ? 0.5 * Math.sin(czas * 80) : 0; g.position.set(t.x + drzy, t.y + o.h + 0.05, t.z); linka.position.set(t.x, t.y + o.h + 16, t.z); linka.scale.y = 42 - o.h; lampa.material.emissiveIntensity = o.faza === 'drzy' ? 4 : o.faza === 'spada' || o.faza === 'lezy' ? 2 : 0; });
      { const o = n.pilka, dx = o.x - (duza.userData.x ?? o.x), dz = o.z - (duza.userData.z ?? o.z), d = Math.hypot(dx, dz), zg = o.y < 1 ? Math.min(0.12, Math.abs(o.vy) * 0.002) : 0; if (d > 1e-3 && d < 30) duza.quaternion.premultiply(Q.setFromAxisAngle(v(dz / d, 0, -dx / d), d / pi.r)); duza.position.set(o.x, o.y + pi.r * (1 - zg), o.z); duza.userData.x = o.x; duza.userData.z = o.z; }
      { const o = n.worek; worek.position.set(o.x, 2.5, o.z); worek.quaternion.setFromUnitVectors(GORA, v(wo.x - o.x, H, wo.z - o.z).normalize()); }
      siodlo.position.set(si.x, si.y + 0.05, n.siodelko.z); siodlo.userData.strzalka.rotation.y = n.siodelko.v > 0 ? Math.PI : 0;
      const przysiad = 0.5 - 0.5 * Math.cos(czas * 3.2); ptak.scale.set(12 * (1 + 0.13 * przysiad), 12 * (1 - 0.3 * przysiad), 12 * (1 + 0.13 * przysiad)); trener.position.y = 60 + wysPtaka * (1 - 0.3 * przysiad);
      pisz(wynik, `OKRĄŻENIE ${Math.min(TOR.okrazenia, Math.max(1, s.okrazenie))}/${TOR.okrazenia}`, haslo, '#ffd23a'); pisz(waga, `${48 + Math.max(0, s.okrazenie - 1)} g`, WAGA[Math.max(0, s.okrazenie) % WAGA.length], '#38d977');
    },
  };
}
