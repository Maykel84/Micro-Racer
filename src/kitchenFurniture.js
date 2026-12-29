// Furniture of the large track: worktops, wall cabinets, shelves, sink, hob, dresser, table with a tray, chairs, boards and crisp cans.
import * as THREE from './three.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { zbudujPuszki } from './crispCans.js';
import { materialSera } from './cheese.js';
import { TOR, PODLOGA, poziomRzeczy } from './track.js';
import { LEKKO } from './device.js';

export const siatka = (geo, mat, cien = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cien; m.receiveShadow = true; return m; };
export const std = (color, roughness = 0.6, reszta = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...reszta });
export const lakier = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25 });

// A flat shape with rounded corners from a list of points [x, z].
export function ksztalt(punkty, r) {
  const s = new THREE.Shape(), n = punkty.length;
  punkty.forEach((p, i) => {
    const a = punkty[(i + n - 1) % n], b = punkty[(i + 1) % n], da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const w = [p[0] + ((a[0] - p[0]) / da) * r, p[1] + ((a[1] - p[1]) / da) * r], k = [p[0] + ((b[0] - p[0]) / db) * r, p[1] + ((b[1] - p[1]) / db) * r];
    i ? s.lineTo(...w) : s.moveTo(...w); s.quadraticCurveTo(p[0], p[1], ...k);
  });
  s.closePath(); return s;
}
export const prostokat = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
// A slab with a soft edge. Its top is at height y.
export function plyta(s, grubosc, y, mat, faza = 0.5) {
  const g = new THREE.ExtrudeGeometry(s, { depth: grubosc - faza * 2, bevelEnabled: true, bevelThickness: faza, bevelSize: faza, bevelOffset: -faza, bevelSegments: 4, curveSegments: 10 });
  return siatka(g.rotateX(Math.PI / 2).translate(0, y - faza, 0), mat);
}

// Label of made-up crisps. The writing runs along the can.
const SMAKI = [
  { tlo: '#1aa6a0', pas: '#ffd84d', tekst: '#ffffff', smak: 'MORSKA SÓL' }, { tlo: '#7a3fa8', pas: '#ff9a3d', tekst: '#fff3d6', smak: 'SŁODKA PAPRYKA' },
  { tlo: '#f07a2b', pas: '#22306b', tekst: '#ffffff', smak: 'SER I CEBULKA' }, { tlo: '#8cc63f', pas: '#e6397c', tekst: '#ffffff', smak: 'KOPER I LIMONKA' },
];
function etykieta({ tlo, pas, tekst, smak }, obrazek) {
  return obrazek(1024, 704, (c) => {
    c.fillStyle = tlo; c.fillRect(0, 0, 1024, 704);
    for (const o of [0, 512]) { // the same image on both sides of the can
      c.save(); c.translate(o + 256, 352); c.rotate(-Math.PI / 2);
      c.fillStyle = pas; c.beginPath(); c.moveTo(-352, 120); c.bezierCurveTo(-150, 40, 100, 220, 352, 90); c.lineTo(352, 190); c.bezierCurveTo(100, 300, -150, 130, -352, 215); c.fill();
      c.fillStyle = tekst; c.textAlign = 'center'; c.font = '900 92px "Arial Black", system-ui, sans-serif'; c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = 'rgb(0 0 0 / .35)'; c.strokeText('CHRUPOLOTY', 0, -92, 640); c.fillText('CHRUPOLOTY', 0, -92, 640);
      c.font = '700 34px system-ui, sans-serif'; c.fillText(smak, 0, -158);
      // Pilot crisp: a wavy slice with goggles and wings.
      c.fillStyle = '#ffffff'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(s * (108 + i * 22), 48 + i * 16, 54 - i * 9, 13, s * (-0.35 + i * 0.12), 0, 7); c.fill(); }
      c.fillStyle = '#f6c342'; c.strokeStyle = '#b97a12'; c.lineWidth = 7; c.beginPath(); c.ellipse(0, 50, 84, 66, 0, 0, 7); c.fill(); c.stroke();
      c.lineWidth = 4; c.globalAlpha = 0.45; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-66, 50 + i * 21); c.quadraticCurveTo(0, 34 + i * 21, 66, 50 + i * 21); c.stroke(); } c.globalAlpha = 1;
      c.fillStyle = '#4a2f1a'; c.fillRect(-84, 24, 168, 13);
      for (const s of [-1, 1]) { c.fillStyle = '#4a2f1a'; c.beginPath(); c.arc(s * 28, 32, 26, 0, 7); c.fill(); c.fillStyle = '#c9f0ff'; c.beginPath(); c.arc(s * 28, 32, 19, 0, 7); c.fill(); c.fillStyle = '#16232b'; c.beginPath(); c.arc(s * 28 + 4, 35, 8, 0, 7); c.fill(); }
      c.strokeStyle = '#7a3a10'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.arc(0, 70, 25, 0.25, 2.9); c.stroke();
      c.restore();
    }
  });
}

// Small can: a stripe and four smiling crisps around it, no writing.
function naklejka({ tlo, pas }, obrazek) {
  return obrazek(1024, 256, (c) => {
    c.fillStyle = tlo; c.fillRect(0, 0, 1024, 256); c.fillStyle = pas; c.fillRect(0, 26, 1024, 26); c.fillRect(0, 204, 1024, 26);
    for (let i = 0; i < 4; i++) {
      c.save(); c.translate(128 + i * 256, 128); c.fillStyle = '#f6c342'; c.strokeStyle = '#b97a12'; c.lineWidth = 6; c.beginPath(); c.ellipse(0, 0, 66, 52, -0.15, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#4a2f1a'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 22, -10, 8, 0, 7); c.fill(); } c.strokeStyle = '#7a3a10'; c.lineCap = 'round'; c.beginPath(); c.arc(0, 8, 20, 0.3, 2.85); c.stroke(); c.restore();
    }
  });
}

export function zbudujMeble(tekstury, obrazek) {
  const g = new THREE.Group(), { x: W, z: D } = TOR.pokoj, jakie = (typ) => TOR.powierzchnie.filter((p) => p.typ === typ);
  const brzegi = (p) => [p.x - p.a / 2, p.x + p.a / 2, p.z - p.b / 2, p.z + p.b / 2];
  const marmur = new THREE.MeshPhysicalMaterial({ ...tekstury.marmur, color: '#e9e6e0', roughness: 0.55, normalScale: new THREE.Vector2(0.25, 0.25), clearcoat: 0.25, clearcoatRoughness: 0.3, specularIntensity: 0.6 });
  const dab = new THREE.MeshPhysicalMaterial({ ...tekstury.dab, color: '#f3dcc0', roughness: 0.72, normalScale: new THREE.Vector2(0.5, 0.5), clearcoat: 0.08, specularIntensity: 0.55 });
  const orzech = new THREE.MeshPhysicalMaterial({ ...tekstury.orzech, color: '#d9b896', roughness: 0.7, clearcoat: 0.12, specularIntensity: 0.5 });
  const metal = std('#b9bdc2', 0.28, { metalness: 1 }), mosiadz = std('#c79a4b', 0.3, { metalness: 1 }), czarny = std('#17181a', 0.45);
  const front = lakier('#4d7f7c'), frontKredensu = lakier('#d9883b'), krem = std('#d8cdb6', 0.62), cokol = std('#2b2d2e', 0.8);
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const pudlo = (x0, x1, y0, y1, z0, z1, mat) => { const m = siatka(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(m); return m; };
  const deskaZ = (punkty, grubosc, y, mat, r = 1.2, faza = 0.5) => g.add(plyta(ksztalt(punkty, r), grubosc, y, mat, faza));

  // ---------- Base cabinets: a shared worktop and bodies with doors
  const { zlew: zl, kuchenka: ku } = TOR, blat = ksztalt(TOR.obrysSzafek, 1.2);
  blat.holes.push(ksztalt(prostokat(zl.x0, zl.x1, zl.z0, zl.z1), 6));
  g.add(plyta(blat, 4, 0, marmur));
  for (const [x0, x1, z0, z1] of [[0, zl.x0 - 2, 0, 66], [zl.x1 + 2, W, 0, 66], [zl.x0 - 2, zl.x1 + 2, 66.5, 68], [400, W, 66, 94], [454, W, 94, 384]]) { pudlo(x0, x1, -80, -4, z0, z1, front); pudlo(x0 + 3, x1, PODLOGA, -80, z0, z1 - 4, cokol); }
  const drzwi = [], uchwyty = [], drzwiKredensu = [], uchwytyKredensu = [], gorne = [], uchwytyG = [], witryna = [], uchwytyW = [];
  const rzad = (x0, z0, x1, z1, kat, d, u, ySr = -42, yU = -11, szer = 58) => { // a row of doors on the front of the furniture
    const dl = Math.hypot(x1 - x0, z1 - z0), ile = Math.max(1, Math.round(dl / szer)), w = dl / ile;
    for (let i = 0; i < ile; i++) {
      const t = (i + 0.5) / ile, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      d.push([x, ySr, z, kat, w - 1.2]); u.push([x + Math.sin(kat) * 2.6, yU, z + Math.cos(kat) * 2.6, kat]);
    }
  };
  rzad(76, 68, ku.x0, 68, 0, drzwi, uchwyty); rzad(400, 94, 454, 94, 0, drzwi, uchwyty); rzad(454, 98, 454, 384, -Math.PI / 2, drzwi, uchwyty);

  // ---------- Dresser and its upper part with a platform
  for (const p of jakie('podest')) { // an extra board widens the dresser in the bend between the cans
    const [x0, x1, z0, z1] = brzegi(p); deskaZ(prostokat(x0, x1, z0, z1), 3, p.y, orzech, 2);
    for (const z of [z0 + 6, z1 - 6]) g.add(siatka(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(v(x0 - 4, -24, z), v(x0 + 2, -5, z), v(x1 - 5, -3, z)), 24, 0.9, 10), mosiadz));
  }
  for (const p of jakie('kredens')) {
    const [x0, x1, z0, z1] = brzegi(p);
    deskaZ(prostokat(x0, x1, z0, z1), 4, 0, orzech); pudlo(x0, x1 - 4, -80, -4, z0 + 1, z1 - 1, frontKredensu); pudlo(x0, x1 - 8, PODLOGA, -80, z0 + 2, z1 - 2, cokol);
    rzad(x1 - 4, z0 + 1, x1 - 4, z1 - 1, Math.PI / 2, drzwiKredensu, uchwytyKredensu);
  }
  const [wa, sz] = jakie('nadstawka').map(brzegi), kr = jakie('nadstawka')[0].y;
  deskaZ([[0, wa[2]], [wa[1], wa[2]], [wa[1], sz[2]], [sz[1], sz[2]], [sz[1], sz[3]], [0, sz[3]]], 3, kr, orzech);
  pudlo(0, wa[1] - 2, 0, kr - 3, wa[2] + 1, sz[3] - 1, frontKredensu); pudlo(wa[1] - 2, sz[1] - 2, 0, kr - 3, sz[2] + 1, sz[3] - 1, frontKredensu);
  rzad(wa[1] - 2, wa[2] + 1, wa[1] - 2, sz[2], Math.PI / 2, witryna, uchwytyW, kr / 2 - 1.5, 5, 46); rzad(sz[1] - 2, sz[2] + 1, sz[1] - 2, sz[3] - 1, Math.PI / 2, witryna, uchwytyW, kr / 2 - 1.5, 5, 34);

  // ---------- Wall cabinets with a gap for the window and light underneath
  const gorneP = jakie('gorna'), gy = gorneP[0].y, gd = gy - gorneP[0].gr, swiatelko = std('#fff3d8', 0.5, { emissive: '#ffe2ae', emissiveIntensity: 1.6 });
  const [ga, gaR, gb, gbR] = gorneP.map(brzegi);
  deskaZ([[0, 0], [ga[1], 0], [ga[1], ga[3]], [gaR[1], ga[3]], [gaR[1], gaR[3]], [0, gaR[3]]], 2.4, gy, krem); deskaZ([[gb[0], 0], [W, 0], [W, gbR[3]], [gbR[0], gbR[3]], [gbR[0], gb[3]], [gb[0], gb[3]]], 2.4, gy, krem);
  for (const [x0, x1, z0, z1] of [ga, [gaR[0], gaR[1], gaR[2] - 3, gaR[3]], gb, [gbR[0], gbR[1], gbR[2] - 3, gbR[3]]]) pudlo(x0 + (x0 ? 1 : 0), x1 - (x1 < W ? 2 : 0), gd, gy - 2.4, z0, z1 - 2, front);
  rzad(gaR[1], ga[3] - 2, ga[1] - 2, ga[3] - 2, 0, gorne, uchwytyG, (gy + gd) / 2 - 1, gd + 5, 46); rzad(gb[0] + 1, gb[3] - 2, gbR[0], gb[3] - 2, 0, gorne, uchwytyG, (gy + gd) / 2 - 1, gd + 5, 46);
  rzad(gaR[1] - 2, gaR[2], gaR[1] - 2, gaR[3] - 2, Math.PI / 2, gorne, uchwytyG, (gy + gd) / 2 - 1, gd + 5, 50); rzad(gbR[0] + 1, gbR[2], gbR[0] + 1, gbR[3] - 2, -Math.PI / 2, gorne, uchwytyG, (gy + gd) / 2 - 1, gd + 5, 50);
  pudlo(10, ga[1] - 8, gd - 0.8, gd, 14, 17, swiatelko); pudlo(gb[0] + 8, W - 14, gd - 0.8, gd, 14, 17, swiatelko);

  // ---------- Shelves above the right worktop
  const [p1, p2, p3, pg] = jakie('polka').map(brzegi), py = jakie('polka')[0].y;
  deskaZ([[p1[0], p1[2]], [W, p1[2]], [W, p1[3]], [p2[1], p1[3]], [p2[1], p3[2]], [W, p3[2]], [W, p3[3]], [p3[0], p3[3]]], 2.6, py, dab); deskaZ(prostokat(...pg), 2.6, gy, dab);
  for (const [x0, y, z] of [[p1[0], py, p1[2] + 6], [p3[0], py, p3[3] - 6], [pg[0], gy, pg[3] - 5], [pg[0], gy, pg[2] + 60]]) { // brackets from the wall
    const dl = W - x0 - 4, m = siatka(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(W, y - 3 - Math.min(26, dl * 0.45), z), new THREE.Vector3(W - 2, y - 4, z), new THREE.Vector3(x0 + 4, y - 3, z)), 24, 0.8, 10), mosiadz); g.add(m);
  }

  // ---------- Retro fridge at the end of the worktop, with magnets facing the track
  if (TOR.lodowka) {
    const { x0, x1, z0, z1, wys } = TOR.lodowka, mietowy = lakier('#8fcabb'), sz2 = z1 - z0, podzial = wys - 58;
    g.add(plyta(ksztalt(prostokat(x0 + 5, x1, z0, z1), 5), wys - PODLOGA - 6, wys, mietowy, 2.5)); pudlo(x0 + 9, x1, PODLOGA, PODLOGA + 7, z0 + 4, z1 - 4, cokol);
    for (const [y0, y1] of [[PODLOGA + 9, podzial - 1], [podzial + 1, wys - 3]]) { // door on the room side
      const d = plyta(ksztalt(prostokat(-(y1 - y0) / 2, (y1 - y0) / 2, -sz2 / 2 + 1, sz2 / 2 - 1), 6), 5, 0, mietowy, 2); d.rotation.z = Math.PI / 2; d.position.set(x0, (y0 + y1) / 2, (z0 + z1) / 2); g.add(d);
      const u = siatka(new THREE.CapsuleGeometry(0.9, 22, 8, 16), metal); u.position.set(x0 - 2.4, y0 > podzial ? y0 + 17 : y1 - 19, z0 + 7); g.add(u);
    }
    const rysunek = obrazek(256, 320, (c) => { // a child's drawing: house, sun and car
      c.fillStyle = '#fffdf6'; c.fillRect(0, 0, 256, 320); c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(200, 60, 28, 0, 7); c.fill();
      c.strokeStyle = '#3f8f3a'; c.beginPath(); c.moveTo(14, 262); c.quadraticCurveTo(120, 246, 244, 264); c.stroke(); c.strokeStyle = '#2f6fb0'; c.strokeRect(48, 150, 84, 100); c.strokeStyle = '#d9372c'; c.beginPath(); c.moveTo(38, 152); c.lineTo(90, 96); c.lineTo(142, 152); c.closePath(); c.stroke();
      c.fillStyle = '#d9372c'; c.fillRect(158, 226, 72, 22); c.fillRect(174, 208, 38, 20); c.fillStyle = '#222'; for (const x of [174, 214]) { c.beginPath(); c.arc(x, 250, 10, 0, 7); c.fill(); }
    });
    const kartka = new THREE.Mesh(new THREE.PlaneGeometry(18, 22), std('#ffffff', 0.9)); kartka.material.map = rysunek; kartka.rotation.y = Math.PI; kartka.position.set(478, 58, z0 - 0.15); kartka.receiveShadow = true; g.add(kartka);
    for (const [x, y, k] of [[478, 68, '#d9372c'], [500, 24, '#f0b323'], [466, 20, '#2f7fb8'], [507, 60, '#4d9a4a'], [488, 16, '#e2703a']]) { const m = siatka(new THREE.CylinderGeometry(1.7, 1.9, 1, 28).rotateX(Math.PI / 2), lakier(k)); m.position.set(x, y, z0 - 0.5); g.add(m); }
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), OSY = new THREE.Vector3(0, 1, 0);
  const ustaw = (geo, mat, lista) => { const s = new THREE.InstancedMesh(geo, mat, lista.length); lista.forEach(([x, y, z, kat, w = 1], i) => s.setMatrixAt(i, m4.compose(v(x, y, z), q.setFromAxisAngle(OSY, kat), v(w, 1, 1)))); s.castShadow = s.receiveShadow = true; g.add(s); };
  const skrzydlo = (wys) => new THREE.BoxGeometry(1, wys, 1.8), ramka = (wys) => new THREE.BoxGeometry(0.78, wys - Math.min(13, wys * 0.34), 0.7).translate(0, 0, 1.1);
  const uchwyt = new THREE.CapsuleGeometry(0.55, 13, 6, 12).rotateZ(Math.PI / 2);
  ustaw(skrzydlo(74), front, drzwi); ustaw(ramka(74), front, drzwi); ustaw(uchwyt, mosiadz, uchwyty);
  ustaw(skrzydlo(74), frontKredensu, drzwiKredensu); ustaw(ramka(74), frontKredensu, drzwiKredensu); ustaw(uchwyt, czarny, uchwytyKredensu);
  ustaw(skrzydlo(gy - gd - 3), front, gorne); ustaw(ramka(gy - gd - 3), front, gorne); ustaw(uchwyt, mosiadz, uchwytyG);
  ustaw(skrzydlo(kr - 4), frontKredensu, witryna); ustaw(ramka(kr - 4), krem, witryna); ustaw(uchwyt, czarny, uchwytyW);

  // ---------- Sink with tap, water and sponge
  const komora = new THREE.Mesh(new THREE.BoxGeometry(zl.x1 - zl.x0 - 1, -zl.dno + 1, zl.z1 - zl.z0 - 1), Array.from({ length: 6 }, (_, i) => new THREE.MeshStandardMaterial({ color: '#c3c7cb', roughness: 0.3, metalness: 0.9, side: THREE.BackSide, visible: i !== 2 })));
  const sx = (zl.x0 + zl.x1) / 2, sr = (zl.z0 + zl.z1) / 2; komora.position.set(sx, (zl.dno - 1) / 2 - 0.4, sr); komora.receiveShadow = true; g.add(komora);
  const rant = ksztalt(prostokat(zl.x0 - 2, zl.x1 + 2, zl.z0 - 2, zl.z1 + 2), 7); rant.holes.push(ksztalt(prostokat(zl.x0 + 0.5, zl.x1 - 0.5, zl.z0 + 0.5, zl.z1 - 0.5), 6));
  g.add(plyta(rant, 0.5, 0.2, metal, 0.1));
  const woda = siatka(new THREE.PlaneGeometry(zl.x1 - zl.x0 - 2, zl.z1 - zl.z0 - 2, 40, 30).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#6fb4d2', roughness: 0.04, transparent: true, opacity: 0.72, clearcoat: 1 }), false), wp = woda.geometry.attributes.position;
  for (let i = 0; i < wp.count; i++) wp.setY(i, 0.14 * Math.sin(wp.getX(i) * 0.42) * Math.cos(wp.getZ(i) * 0.5)); woda.geometry.computeVertexNormals(); woda.position.set(sx, zl.woda, sr); g.add(woda);
  const kx = zl.x1 + 6; // the tap stands beside the sink, between two stretches of the track
  g.add(siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(kx, 0, 35), v(kx, 18, 35), v(kx - 3, 29, 35), v(kx - 12, 34, 35), v(kx - 20, 31, 35), v(kx - 22, 25, 35)]), 48, 1.6, 16), metal));
  const nozka = siatka(new THREE.CylinderGeometry(2.6, 3.2, 3, 28), metal); nozka.position.set(kx, 1.5, 35); g.add(nozka);
  const wajcha = siatka(new THREE.CapsuleGeometry(0.6, 6, 6, 12).rotateZ(-0.9), metal); wajcha.position.set(kx + 3.4, 9, 35); g.add(wajcha);
  deskaZ(prostokat(262, 274, 31, 39), 3.4, zl.woda + 1.6, std('#f4c430', 0.95), 1.4, 0.3);
  for (const [x, z, r] of [[212, 33, 2.6], [216, 36, 1.8], [210, 37, 1.4], [226, 34, 1.2], [270, 28, 2]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 12, 0, 7, 0, 1.7), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, transparent: true, opacity: 0.35, clearcoat: 1 })); b.position.set(x, zl.woda, z); g.add(b); }

  // ---------- Cooker: glass top, cooking zones and oven
  g.add(plyta(ksztalt(prostokat(ku.x0 + 2, ku.x1 - 2, 4, 66), 3), 0.5, 0.14, new THREE.MeshPhysicalMaterial({ color: '#0d0e10', roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.15 }), 0.08));
  const pole = obrazek(256, 256, (c) => {
    const gr = c.createRadialGradient(128, 128, 20, 128, 128, 126); gr.addColorStop(0, '#ff5a1c'); gr.addColorStop(0.8, '#d92a08'); gr.addColorStop(1, '#5a0f04'); c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = gr; c.lineWidth = 7; for (let r = 16; r < 122; r += 13) { c.beginPath(); c.arc(128, 128, r, 0, 7); c.stroke(); }
  });
  for (const [{ x, z, r }, zar] of [...TOR.palniki.map((b) => [b, 2.4]), ...TOR.garnki.map((b) => [{ ...b, r: b.r + 0.8 }, 1.2])]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.4, emissive: '#ffffff', emissiveMap: pole, emissiveIntensity: zar })); m.position.set(x, 0.16, z); g.add(m);
  }
  pudlo(ku.x0 + 1, ku.x1 - 1, -78, -5, 64, 68.5, metal); pudlo(ku.x0 + 9, ku.x1 - 9, -66, -24, 68, 69.2, new THREE.MeshPhysicalMaterial({ color: '#0c0d0f', roughness: 0.1, clearcoat: 1 }));
  const drazek = siatka(new THREE.CapsuleGeometry(1, 38, 6, 16).rotateZ(Math.PI / 2), metal); drazek.position.set((ku.x0 + ku.x1) / 2, -19.5, 72); g.add(drazek);
  for (let i = 0; i < 4; i++) { const p = siatka(new THREE.CylinderGeometry(2.1, 2.4, 3, 28).rotateX(Math.PI / 2), i === 2 ? mosiadz : czarny); p.position.set(ku.x0 + 10 + i * 12, -11, 70); g.add(p); }

  // ---------- Walls: tiles by the worktop, paint above, a window over the sink
  const sciana = (x, z, dl, kat, kafleDo) => {
    const geo = new THREE.PlaneGeometry(dl, kafleDo), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * dl, uv.getY(i) * kafleDo);
    const k = new THREE.Mesh(geo, tekstury.kafle); k.position.set(x, kafleDo / 2, z); k.rotation.y = kat; k.receiveShadow = true;
    const t = new THREE.Mesh(new THREE.PlaneGeometry(dl, 176 - kafleDo), std('#e8dcc4', 0.95)); t.position.set(x, (176 + kafleDo) / 2, z); t.rotation.y = kat; t.receiveShadow = true;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(dl, 90), std('#d8cbb1', 0.95)); d.position.set(x, -45, z); d.rotation.y = kat; d.receiveShadow = true; g.add(k, t, d);
  };
  sciana(W / 2, -0.5, W + 2, 0, 44); sciana(-0.5, D / 2, D + 2, Math.PI / 2, 34); sciana(W + 0.5, (D + 60) / 2, D + 62, -Math.PI / 2, 34);
  const widok = obrazek(512, 512, (c) => {
    const n = c.createLinearGradient(0, 0, 0, 512); n.addColorStop(0, '#8fc7ee'); n.addColorStop(0.6, '#e2f2fb'); n.addColorStop(1, '#cfe3b4'); c.fillStyle = n; c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#ffffffcc'; for (const [x, y, r] of [[110, 110, 34], [150, 100, 44], [196, 114, 32], [380, 170, 30], [416, 160, 38]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    for (const [y, k] of [[370, '#8fb877'], [420, '#6d9c58']]) { c.fillStyle = k; c.beginPath(); c.moveTo(0, 512); for (let x = 0; x <= 512; x += 16) c.lineTo(x, y + 24 * Math.sin(x * 0.013 + y)); c.lineTo(512, 512); c.fill(); }
  });
  const [ox0, ox1] = [ga[1] + 5, gb[0] - 5], okno = new THREE.Mesh(new THREE.PlaneGeometry(ox1 - ox0, 112), new THREE.MeshBasicMaterial({ map: widok, color: '#e6e6e6' })); okno.position.set((ox0 + ox1) / 2, 92, 0.2); g.add(okno);
  for (const [x0, x1, y0, y1] of [[ox0 - 3, ox1 + 3, 34, 37], [ox0 - 3, ox1 + 3, 147, 151], [ox0 - 3, ox0 + 1, 37, 147], [ox1 - 1, ox1 + 3, 37, 147], [(ox0 + ox1) / 2 - 1.2, (ox0 + ox1) / 2 + 1.2, 37, 147], [ox0, ox1, 96, 98]]) pudlo(x0, x1, y0, y1, 0, 2.4, krem);

  // ---------- Table, tray on legs and chairs
  const nogi = (x0, x1, z0, z1, y0, y, r, mat) => { for (const x of [x0, x1]) for (const z of [z0, z1]) { const n = siatka(new THREE.CylinderGeometry(r, r * 0.65, y - y0, 20), mat); n.position.set(x, (y + y0) / 2, z); g.add(n); } };
  const st = jakie('stol')[0], [s0, s1, s2, s3] = brzegi(st);
  deskaZ(prostokat(s0, s1, s2, s3), 4, st.y, dab, 5, 0.8); nogi(s0 + 14, s1 - 14, s2 + 14, s3 - 14, PODLOGA, st.y - 4, 4.5, krem);
  pudlo(s0 + 14, s1 - 14, st.y - 12, st.y - 4, s2 + 13, s2 + 16, krem); pudlo(s0 + 14, s1 - 14, st.y - 12, st.y - 4, s3 - 16, s3 - 13, krem);
  const [t1, t2] = jakie('taca').map(brzegi), ty = jakie('taca')[0].y, matTacy = lakier('#e8654f');
  deskaZ([[t1[0], t1[2]], [t2[1], t1[2]], [t2[1], t2[3]], [t1[1], t2[3]], [t1[1], t1[3]], [t1[0], t1[3]]], 1.8, ty, matTacy, 3, 0.4);
  for (const [x, z] of [[t1[0] + 4, t1[2] + 3], [t1[0] + 4, t1[3] - 3], [t2[1] - 3, t2[2] + 3], [t2[1] - 3, t2[3] - 3], [t1[1] - 3, t1[3] - 3]]) { const n = siatka(new THREE.CylinderGeometry(1.1, 1.1, ty - st.y - 1.8, 16), mosiadz); n.position.set(x, (ty + st.y - 1.8) / 2, z); g.add(n); }

  // The chairs stand close together: [centre x, centre z, width, depth, side of the backrest].
  const ks = jakie('krzesla').map(brzegi), kh = jakie('krzesla')[0].y, KOLORY = ['#d9372c', '#f0b323', '#2f7fb8', '#4d9a4a', '#e2703a', '#8a5bb0'], krzesla = [];
  const kolumna = (x0, x1, z0, z1, ile, strona) => { for (let i = 0; i < ile; i++) krzesla.push([(x0 + x1) / 2, z0 + ((i + 0.5) * (z1 - z0)) / ile, x1 - x0, (z1 - z0) / ile, strona]); };
  kolumna(ks[0][0], ks[0][1], ks[0][2], ks[1][3], 4, 'lewa'); kolumna(ks[2][0], ks[2][1], ks[2][2], ks[1][3], 3, 'prawa');
  const rx0 = ks[0][1], rx1 = ks[2][0]; for (let i = 0; i < 6; i++) krzesla.push([rx0 + ((i + 0.5) * (rx1 - rx0)) / 6, (ks[1][2] + ks[1][3]) / 2, (rx1 - rx0) / 6, ks[1][3] - ks[1][2], 'przod']);
  krzesla.forEach(([x, z, a, b, strona], i) => {
    const mat = lakier(KOLORY[i % 6]), w = a / 2 - 0.3, d = b / 2 - 0.3, o = new THREE.Group(), dodaj = (m, px, py, pz) => { m.position.set(px, py, pz); o.add(m); };
    o.add(plyta(ksztalt(prostokat(-w, w, -d, d), 4), 4, kh, mat, 0.8));
    for (const nx of [-1, 1]) for (const nz of [-1, 1]) dodaj(siatka(new THREE.CylinderGeometry(1.9, 1.3, kh - 4 - PODLOGA, 16), mat), nx * (w - 4), (kh - 4 + PODLOGA) / 2, nz * (d - 4));
    // Backrest on the outer side: two posts, rungs and a top rail.
    const wzdluzX = strona === 'przod', luz = strona === 'prawa' && z - b / 2 < ks[2][2] + 1 ? 8 : 0, dl = (wzdluzX ? w : d) - 2.5 - luz, px = strona === 'lewa' ? -w + 1 : strona === 'prawa' ? w - 1 : 0, pz = wzdluzX ? d - 1 : luz, wys = 28; // gap: the backrest ends before the entry to the cans
    for (const s of [-1, -0.5, 0, 0.5, 1]) dodaj(siatka(new THREE.CylinderGeometry(Math.abs(s) === 1 ? 1.5 : 0.9, Math.abs(s) === 1 ? 1.5 : 0.9, wys, 14), mat), px + (wzdluzX ? s * dl : 0), kh + wys / 2 - 1, pz + (wzdluzX ? 0 : s * dl));
    dodaj(siatka(new THREE.CapsuleGeometry(2, dl * 2, 8, 16).rotateZ(Math.PI / 2).rotateY(wzdluzX ? 0 : Math.PI / 2).scale(wzdluzX ? 1 : 0.7, 1.5, wzdluzX ? 0.7 : 1), mat), px, kh + wys, pz);
    o.position.set(x, 0, z); g.add(o);
  });

  // ---------- Rails: chopsticks resting on slices of cork
  const bambus = lakier('#e3b872'), czerwony = lakier('#d6352b'), stojak = std('#b98a58', 0.95), gora1 = v(0, 1, 0);
  const palka = (a, b, r, mat) => { const m = siatka(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 14), mat); m.position.lerpVectors(a, b, 0.5); m.quaternion.setFromUnitVectors(gora1, b.clone().sub(a).normalize()); g.add(m); };
  for (const b of TOR.barierki ?? []) b.slice(1).forEach(([x, z, y], i) => {
    const a = v(b[i][0], b[i][2], b[i][1]), k = v(x, y, z), ile = Math.max(1, Math.round(a.distanceTo(k) / 23));
    for (let j = 0; j < ile; j++) {
      const p = a.clone().lerp(k, j / ile), q1 = a.clone().lerp(k, (j + 1) / ile);
      for (const h of [1.1, 2.5]) { const p1 = p.clone().setY(p.y + h), q2 = q1.clone().setY(q1.y + h); palka(p1, q2, 0.42, bambus); palka(p1.clone().lerp(q2, 0.72), p1.clone().lerp(q2, 0.97), 0.46, czerwony); }
      const s = siatka(new THREE.CylinderGeometry(0.95, 1.05, 3.4, 18), stojak); s.position.copy(p).setY(p.y + 1.6); g.add(s);
    }
    if (i === b.length - 2) { const s = siatka(new THREE.CylinderGeometry(0.95, 1.05, 3.4, 18), stojak); s.position.copy(k).setY(k.y + 1.6); g.add(s); }
  });

  // ---------- Boards as bridges and ramps
  for (const p of jakie('deska')) {
    const o = new THREE.Group(), y1 = p.y1 ?? p.y, dl = Math.hypot(p.b, y1 - p.y), s = ksztalt(prostokat(-p.a / 2, p.a / 2, -dl / 2, dl / 2), 2);
    const dziura = new THREE.Path(); dziura.absellipse(0, -dl / 2 + 3.4, 2.4, 1, 0, Math.PI * 2); if (p.b > 60) s.holes.push(dziura);
    o.add(plyta(s, 1, 0, orzech, 0.25));
    o.rotation.set(-Math.atan2(y1 - p.y, p.b), p.kat, 0, 'YXZ'); o.position.set(p.x, (p.y + y1) / 2, p.z); g.add(o);
    if (p.y === 0 && y1 > 3) for (const t of [0.35, 0.62, 0.86]) { // the long ramp lies on ever higher stacks of cork
      const d = (t - 0.5) * p.b, h = y1 * t - 1.6, m = siatka(new THREE.CylinderGeometry(3.4, 3.8, h, 28), std('#b98a58', 0.95)); m.position.set(p.x + Math.sin(p.kat) * d, h / 2, p.z + Math.cos(p.kat) * d); g.add(m);
    }
  }

  // ---------- Crisp cans: without a bottom as tunnels, with a lid as decoration
  const etykiety = SMAKI.map((s) => new THREE.MeshPhysicalMaterial({ map: etykieta(s, obrazek), roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 }));
  const naklejki = SMAKI.map((s) => new THREE.MeshPhysicalMaterial({ map: naklejka(s, obrazek), roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 }));
  g.add(zbudujPuszki(etykiety, naklejki, orzech, metal));
  // Cheese wedge between the entries of two cans
  for (const k of TOR.kliny ?? []) {
    const s = new THREE.Shape(); s.moveTo(-0.2, -0.04 * k.b); s.lineTo(0.2, -0.04 * k.b); s.lineTo(1.45, k.b / 2 - 2.4); s.lineTo(-1.45, k.b / 2 - 2.4); s.closePath(); // ends just before the rims of the cans
    const dziury = [[0.1, 4.3, k.b * 0.08, 0.45], [-0.45, 4.3, k.b * 0.2, 0.55], [0.75, 4.3, k.b * 0.27, 0.5]]; // from above and from the sides
    for (const s of [1, -1]) for (const [t, y, r] of [[0.2, 2.5, 0.5], [0.38, 1.4, 0.7], [0.55, 2.8, 0.6]]) dziury.push([s * (0.65 + 1.8 * t), y + 0.4 * s, k.b * (0.54 * t - 0.04), r]);
    const m = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(s, { depth: 3.4, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.25, bevelSegments: 4 }).rotateX(Math.PI / 2).translate(0, 3.8, 0), materialSera(dziury), 1); m.setMatrixAt(0, new THREE.Matrix4()); m.castShadow = m.receiveShadow = true;
    m.position.set(k.x, k.y, k.z); m.rotation.y = k.kat; g.add(m);
  }
  const wieczko = new THREE.MeshPhysicalMaterial({ color: '#f3f6f8', roughness: 0.3, transparent: true, opacity: 0.75, clearcoat: 1 });
  for (const [x, z, smak, pietro] of TOR.puszki ?? []) {
    const y = poziomRzeczy(x, z, pietro), h = 23, dodaj = (geo, mat, py) => { const m = siatka(geo, mat); m.position.set(x, y + py, z); g.add(m); };
    dodaj(new THREE.CylinderGeometry(4, 4, h, 48, 1, true).rotateY(x), etykiety[smak], h / 2 + 0.4); dodaj(new THREE.CylinderGeometry(4.15, 4.15, 0.8, 48), metal, 0.4); dodaj(new THREE.CylinderGeometry(4.25, 4.25, 1, 48), wieczko, h + 0.8);
  }
  return scal(g);
}

// Merges fixed parts of the same material into one mesh. The graphics card then draws dozens of things instead of hundreds.
// Phones draw materials that differ only in colour as one: the colour moves into the corners of the shape.
// Several hundred separate objects per room become a few dozen, so every frame has far fewer drawing calls.
const wspolne = new WeakMap(); // merged materials and what they were made from
const wspolnyMaterial = (m, podpis) => { const w = Object.assign(m.clone(), { color: new THREE.Color('#ffffff'), vertexColors: true }); wspolne.set(w, podpis); return w; };
function podpisMaterialu(m) {
  if (wspolne.has(m)) return wspolne.get(m);
  if (!LEKKO || !m.isMeshStandardMaterial || m.vertexColors || Object.hasOwn(m, 'onBeforeCompile') || Object.hasOwn(m, 'customProgramCacheKey') || (m.emissive.getHex() && m.emissiveIntensity)) return m.uuid;
  return m.type + Object.entries(m).filter(([n]) => !['uuid', 'id', 'name', 'version', 'color', '_listeners'].includes(n)).map(([n, w]) => `${n}:${w?.isTexture ? w.uuid : w?.isColor ? w.getHex() : typeof w === 'object' ? JSON.stringify(w) : w}`).join('|');
}
export function scal(g) {
  const grupy = new Map(), reszta = new THREE.Group(); g.updateMatrixWorld(true);
  g.traverse((m) => {
    if (!m.isMesh) return;
    if (m.isInstancedMesh || Array.isArray(m.material) || m.material.transparent || (m.material.vertexColors && !wspolne.has(m.material))) { m.matrixWorld.decompose(m.position, m.quaternion, m.scale); reszta.userData[m.uuid] = m; return; }
    const geo = m.geometry.clone(); if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]); // shared corners are stored once
    geo.applyMatrix4(m.matrixWorld); geo.clearGroups(); geo.morphAttributes = {}; if (m.matrixWorld.determinant() < 0) { const i = geo.index.array; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; } // a mirrored part keeps its outer side outside
    for (const n of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(n) && !(n === 'color' && wspolne.has(m.material))) geo.deleteAttribute(n);
    const podpis = podpisMaterialu(m.material), klucz = `${podpis} ${m.castShadow} ${m.receiveShadow}`;
    if (podpis !== m.material.uuid && !wspolne.has(m.material)) { const { r, g: zielen, b } = m.material.color, ile = geo.attributes.position.count, w = new Uint16Array(ile * 4), k = [r, zielen, b, 1].map((x) => Math.round(Math.min(1, x) * 65535)); for (let i = 0; i < ile; i++) w.set(k, i * 4); geo.setAttribute('color', new THREE.BufferAttribute(w, 4, true)); }
    if (!grupy.has(klucz)) grupy.set(klucz, { mat: podpis === m.material.uuid || wspolne.has(m.material) ? m.material : wspolnyMaterial(m.material, podpis), cien: m.castShadow, odbiera: m.receiveShadow, geo: [] }); grupy.get(klucz).geo.push(geo);
  });
  for (const m of Object.values(reszta.userData)) reszta.add(m); reszta.userData = {};
  for (const { mat, cien, odbiera, geo } of grupy.values()) { const m = new THREE.Mesh(mergeGeometries(geo), mat); m.geometry.userData.scalona = true; m.castShadow = cien; m.receiveShadow = odbiera; reszta.add(m); }
  return reszta;
}
