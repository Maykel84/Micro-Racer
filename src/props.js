// How obstacles look: spills, glass, mug, salt shaker, biscuits, fruit, jump and floor.
import * as THREE from './three.js';
import { LEKKO } from './device.js';
import { zbudujPaste } from './toothpaste.js';
import { materialSera, DZIURY_KOSTKI } from './cheese.js';
import { TOR, PLAMY, REKWIZYTY, BRAMKI, PODLOGA, podpora, dnoPod } from './track.js';
import { rozmiarPlamy, srodekPlamy, CIASTKO } from './obstacles.js';
import { MAKS_POMARANCZY } from './world.js';
import { bramkiZeSzczoteczek, ruchomeLazienki, kaczka } from './bathroom.js';
import { bramkiZTalerzy, pileczka, pilkaLekarska, ruchomaSilownia } from './gym.js';
import { bramkiZKlockow, szklanaKula, ruchomyPokoj } from './playroom.js';
import { bramkiZeSzpulek, ruchomySalon, ramka, figurka, wazon, klebek, odkurzacz } from './livingRoom.js';

const v2 = (x, y) => new THREE.Vector2(x, y);
const szum = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const siatka = (geo, mat, cien = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cien; m.receiveShadow = true; return m; };

const MAT = {
  szklo: new THREE.MeshPhysicalMaterial({ color: '#dff0f2', roughness: 0.03, transparent: true, opacity: 0.28, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }),
  mleko: new THREE.MeshPhysicalMaterial({ color: '#fbf8f0', roughness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.1 }),
  woda: new THREE.MeshPhysicalMaterial({ color: '#8fc3da', roughness: 0.02, transparent: true, opacity: 0.42, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 1.5 }),
  kakao: new THREE.MeshPhysicalMaterial({ color: '#5b2f17', roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.08 }),
  ceramika: new THREE.MeshPhysicalMaterial({ color: '#e0523f', roughness: 0.28, clearcoat: 1, side: THREE.DoubleSide }),
  sos: new THREE.MeshPhysicalMaterial({ color: '#b82a12', roughness: 0.55, specularIntensity: 0.4, clearcoat: 0.25, clearcoatRoughness: 0.25 }),
  zupa: new THREE.MeshPhysicalMaterial({ color: '#7fa02c', roughness: 0.55, specularIntensity: 0.4, clearcoat: 0.25, clearcoatRoughness: 0.25 }),
  olej: new THREE.MeshPhysicalMaterial({ color: '#b07a08', roughness: 0.05, transparent: true, opacity: 0.8, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.3 }),
  metal: new THREE.MeshStandardMaterial({ color: '#a4a8ae', roughness: 0.36, metalness: 1 }),
  czarny: new THREE.MeshStandardMaterial({ color: '#1a1a1c', roughness: 0.5 }),
  korek: new THREE.MeshStandardMaterial({ color: '#b98a58', roughness: 0.95 }),
  emalia: new THREE.MeshPhysicalMaterial({ color: '#1d6fa5', roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide }),
  sol: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 }),
  herbatnik: new THREE.MeshStandardMaterial({ color: '#d9a25c', roughness: 0.9 }),
  szampon: new THREE.MeshPhysicalMaterial({ color: '#ec5aa5', roughness: 0.08, transparent: true, opacity: 0.82, clearcoat: 1, clearcoatRoughness: 0.03 }),
  mydliny: new THREE.MeshPhysicalMaterial({ color: '#a9e6c6', roughness: 0.12, transparent: true, opacity: 0.8, clearcoat: 1 }),
  zel: new THREE.MeshPhysicalMaterial({ color: '#25b4dc', roughness: 0.06, transparent: true, opacity: 0.78, clearcoat: 1 }),
  odzywka: new THREE.MeshPhysicalMaterial({ color: '#ffe9c4', roughness: 0.3, clearcoat: 0.7 }),
  mydlo: new THREE.MeshPhysicalMaterial({ color: '#8fd6b4', roughness: 0.32, clearcoat: 0.7 }),
  papier: new THREE.MeshStandardMaterial({ color: '#f6b9cd', roughness: 1, side: THREE.DoubleSide }),
  tektura: new THREE.MeshStandardMaterial({ color: '#b08a5e', roughness: 1, side: THREE.DoubleSide }),
};

// A raised spill with an irregular edge, radius 1. We scale it to the size of the ellipse.
function kaluza(ziarno, wys) {
  const pier = 14, bok = 72, poz = [], idx = [];
  for (let i = 0; i <= pier; i++) for (let j = 0; j < bok; j++) {
    const t = i / pier, k = (j / bok) * Math.PI * 2;
    const brzeg = 0.93 + 0.07 * Math.sin(k * 3 + ziarno) + 0.05 * Math.sin(k * 5 + ziarno * 2.3) + 0.03 * Math.sin(k * 9 - ziarno);
    poz.push(Math.cos(k) * t * brzeg, wys * (1 - t ** 6) + 0.02, Math.sin(k) * t * brzeg);
    if (i < pier) { const a = i * bok + j, b = i * bok + ((j + 1) % bok); idx.push(a, b, a + bok, b, b + bok, a + bok); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// Liquid poured from a vessel: narrow at the mouth, wider at the front, with tongues at the edge and drops ahead of it. It flows towards +x.
function rozlewisko(ziarno, wys) {
  const pier = 16, bok = 96, poz = [], idx = [];
  const obrys = (k) => {
    const przod = (Math.cos(k) + 1) / 2;
    const jezyki = 0.2 * Math.max(0, Math.sin(k * 4 + ziarno)) ** 3 + 0.13 * Math.max(0, Math.sin(k * 7 + ziarno * 1.9)) ** 4 + 0.04 * Math.sin(k * 11 - ziarno);
    const r = 0.8 + jezyki * (0.35 + 0.65 * przod); return [Math.cos(k) * r * 1.04, Math.sin(k) * r * (0.42 + 0.62 * przod ** 0.8)];
  };
  for (let i = 0; i <= pier; i++) for (let j = 0; j < bok; j++) {
    const t = i / pier, [x, z] = obrys((j / bok) * Math.PI * 2);
    poz.push(x * t, wys * (1 - t ** 5) * (0.8 + 0.2 * Math.sin(x * t * 5 + ziarno)) + 0.02, z * t);
    if (i < pier) { const a = i * bok + j, b = i * bok + ((j + 1) % bok); idx.push(a, b, a + bok, b, b + bok, a + bok); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const kropelka = new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2);
function kropleObok(plama, mat, nr) {
  const s = new THREE.InstancedMesh(kropelka, mat, 16), o = new THREE.Object3D();
  for (let i = 0; i < 16; i++) { const k = (szum(nr + i * 3) - 0.5) * 2.2, d = 1.02 + 0.32 * szum(nr + i * 7), r = 0.18 + 0.6 * szum(nr + i * 11) ** 2; o.position.set(Math.cos(k) * d * plama.rx, 0, Math.sin(k) * d * plama.rz * 1.1); o.scale.set(r * 1.25, r * 0.3, r); o.updateMatrix(); s.setMatrixAt(i, o.matrix); }
  s.receiveShadow = true; return s;
}

// Scattered grains in an ellipse of radius 1.
function ziarna(ile, geo, mat, wielkosc, plama, barwy) {
  const s = new THREE.InstancedMesh(geo, mat, ile), o = new THREE.Object3D();
  for (let i = 0; i < ile; i++) {
    const k = szum(i + 1) * Math.PI * 2, d = Math.sqrt(szum(i + 500)) * (0.4 + 0.6 * szum(i + 900)), r = wielkosc * (0.5 + szum(i + 300) ** 2);
    o.position.set(Math.cos(k) * d * plama.rx, r * 0.5, Math.sin(k) * d * plama.rz);
    o.rotation.set(szum(i) * 6, szum(i + 50) * 6, 0); o.scale.setScalar(r); o.updateMatrix(); s.setMatrixAt(i, o.matrix);
    if (barwy) s.setColorAt(i, new THREE.Color(barwy[i % barwy.length]));
  }
  s.castShadow = s.receiveShadow = true;
  return s;
}
const kostka = new THREE.BoxGeometry(1, 1, 1), okruch = new THREE.IcosahedronGeometry(0.8, 1);
const MAT_OKRUCH = new THREE.MeshStandardMaterial({ roughness: 0.95 });
const KRUSZENIE = [[90, 0.42, 1], [180, 0.32, 0.72], [300, 0.24, 0.46], [460, 0.17, 0]]; // how many crumbs, how large, scale of the pieces
const BARWY_OKRUCHOW = ['#c98a45', '#e0b070', '#a8642c', '#eccb94'];

// A ribbon of toilet paper along x. A torn one has a ragged gap in the middle and pieces lying beside it.
function wstega(plama, nr) {
  const g = new THREE.Group(), dl = 42, sz = 9.4, pas = (x0, x1, rx0, rx1) => {
    const geo = new THREE.PlaneGeometry(1, sz, 60, 12).rotateX(-Math.PI / 2), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = p.getX(i) + 0.5, z = p.getZ(i), a = x0 + rx0 * szum(Math.round(z * 3) + nr) * 5, b = x1 - rx1 * szum(Math.round(z * 3) + nr + 40) * (plama.rozdarty ? 5 : 1.5), x = a + (b - a) * t; p.setXYZ(i, x, 0.06 + 0.16 * Math.abs(Math.sin(x * 0.55 + nr)) + 0.05 * Math.sin(z * 1.1 + x), z + 0.8 * Math.sin(x * 0.12 + nr)); }
    geo.computeVertexNormals(); g.add(siatka(geo, MAT.papier));
  };
  if (!plama.rozdarty) pas(-dl / 2, dl / 2, 0, 1); else { pas(-dl / 2, -3, 0, 1); pas(4, dl / 2, 1, 1); for (let i = 0; i < 9; i++) { const k = siatka(new THREE.CircleGeometry(0.7 + 1.3 * szum(i + nr), 6).rotateX(-Math.PI / 2), MAT.papier); k.position.set((szum(i) - 0.5) * 22, 0.12 + i * 0.01, (szum(i + 9) - 0.5) * 17); k.rotation.y = i; g.add(k); } }
  return g;
}

// Scattered chalk: white dust, dense in the middle and thin at the edges.
let pyl = null;
function kreda(plama, nr) {
  pyl ??= (() => {
    const k = Object.assign(document.createElement('canvas'), { width: 512, height: 512 }), c = k.getContext('2d');
    for (let i = 0; i < 9000; i++) { const a = szum(i) * 6.3, d = 250 * szum(i + 0.5) ** 0.8, r = 1 + 3.5 * szum(i + 0.7) + (i % 60 ? 0 : 12 * (1 - d / 250)); c.fillStyle = `rgb(255 255 255 / ${(0.2 + 0.6 * szum(i + 0.2)) * (1.1 - d / 250)})`; c.beginPath(); c.arc(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, r, 0, 7); c.fill(); }
    const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 1 });
  })();
  const m = siatka(new THREE.PlaneGeometry(plama.rx * 2.3, plama.rz * 2.3).rotateX(-Math.PI / 2), pyl, false); m.renderOrder = 60 + nr; return m;
}
function wygladPlamy(plama, nr) {
  let m;
  if (plama.typ === 'szybka') m = ziarna(70, okruch, MAT.szklo, 0.22, plama); // shards, the picture itself lies beside them
  else if (plama.typ === 'papier') m = wstega(plama, nr);
  else if (plama.typ === 'magnezja') m = kreda(plama, nr);
  else if (plama.typ === 'sol') m = ziarna(480, kostka, MAT.sol, 0.3, plama);
  else if (plama.typ === 'ciastko') { const [ile, jak] = KRUSZENIE[Math.max(0, CIASTKO.findIndex((c) => c.rx === plama.rx))]; m = ziarna(ile, okruch, MAT_OKRUCH, jak, plama, BARWY_OKRUCHOW); }
  else if (plama.zrodlo && MAT[plama.typ]) { // spilled liquid
    m = new THREE.Group(); const k = siatka(rozlewisko(nr * 1.7 + 1, 0.2), MAT[plama.typ], false); k.scale.set(plama.rx, 1, plama.rz); k.renderOrder = 60 + nr; m.add(k, kropleObok(plama, MAT[plama.typ], nr));
  } else { m = siatka(kaluza(nr * 1.7 + 1, 0.16), MAT[plama.typ], false); m.scale.set(plama.rx, 1, plama.rz); m.renderOrder = 60 + nr; }
  const g = new THREE.Group(); g.add(m);
  g.position.set(plama.x, plama.y + 0.04, plama.z); g.rotation.y = plama.kat ?? 0;
  return g;
}

function szklanka() {
  const g = new THREE.Group();
  g.add(siatka(new THREE.LatheGeometry([v2(0, 0.35), v2(2.1, 0.35), v2(2.65, 9.7), v2(2.75, 9.8), v2(2.85, 9.7), v2(2.35, 0.2), v2(2.2, 0), v2(0, 0)], 48), MAT.szklo));
  const mleko = siatka(new THREE.LatheGeometry([v2(0, 0.4), v2(2.05, 0.4), v2(2.42, 7.2), v2(0, 7.2)], 40), MAT.mleko); g.add(mleko);
  g.userData.plyn = mleko; return g;
}
function kakao() { return kubek(0, MAT.ceramika, MAT.kakao); }
function kubek(nr, emalia = MAT.emalia, plyn = MAT.woda) {
  const g = new THREE.Group();
  g.add(siatka(new THREE.LatheGeometry([v2(0, 0.3), v2(2.6, 0.3), v2(2.75, 0.6), v2(2.75, 6.6), v2(2.95, 6.8), v2(3.05, 6.6), v2(2.98, 0.4), v2(2.7, 0), v2(0, 0)], 48), emalia));
  const ucho = siatka(new THREE.TorusGeometry(1.5, 0.3, 12, 28, Math.PI), emalia); ucho.rotation.z = -Math.PI / 2; ucho.position.set(2.9, 3.5, 0); g.add(ucho);
  const rant = siatka(new THREE.TorusGeometry(2.96, 0.1, 8, 48).rotateX(Math.PI / 2), MAT.czarny); rant.position.y = 6.75; g.add(rant);
  const woda = siatka(new THREE.CircleGeometry(2.74, 40).rotateX(-Math.PI / 2), plyn, false); woda.position.y = 5.9; g.add(woda);
  g.userData.plyn = woda; return g;
}
function solniczka() {
  const g = new THREE.Group();
  g.add(siatka(new THREE.LatheGeometry([v2(0, 0), v2(1.8, 0), v2(1.95, 0.3), v2(1.5, 5), v2(1.5, 5.4)], 10), MAT.szklo));
  const sol = siatka(new THREE.LatheGeometry([v2(0, 0.3), v2(1.7, 0.3), v2(1.48, 3.8), v2(0, 4.1)], 10), MAT.sol); g.add(sol);
  g.add(siatka(new THREE.LatheGeometry([v2(1.62, 5), v2(1.65, 6.2), v2(1.4, 6.9), v2(0.8, 7.25), v2(0, 7.3)], 40), MAT.metal));
  for (let i = 0; i < 6; i++) { const d = siatka(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 10), MAT.czarny, false); const k = (i / 5) * Math.PI * 2; d.position.set(i < 5 ? Math.cos(k) * 0.7 : 0, 7.27, i < 5 ? Math.sin(k) * 0.7 : 0); g.add(d); }
  g.userData.plyn = sol; return g;
}

// A roll of toilet paper. It stands, and after a hit falls over and unrolls.
function rolka() {
  const g = new THREE.Group(); g.add(siatka(new THREE.LatheGeometry([v2(2.1, 0), v2(4.8, 0), v2(5.05, 0.25), v2(5.05, 9.4), v2(4.8, 9.6), v2(2.1, 9.6)], 48), MAT.papier), siatka(new THREE.CylinderGeometry(2.1, 2.1, 9.62, 32, 1, true).translate(0, 4.8, 0), MAT.tektura)); return g;
}
function mydlo(nr) {
  const s = new THREE.Shape(), a = 3.6, b = 2.3, r = 1.5; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  const g = new THREE.Group(), m = siatka(new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: true, bevelThickness: 0.55, bevelSize: 0.5, bevelOffset: -0.5, bevelSegments: 6 }).rotateX(-Math.PI / 2).translate(0, 0.6, 0), MAT.mydlo.clone()); m.material.color.set(['#8fd6b4', '#f7b6cf', '#f6e08a'][nr % 3]); g.add(m); return g;
}
function butelka(kolor, plyn) { // a shampoo or conditioner bottle with a pump
  const g = new THREE.Group(), mat = new THREE.MeshPhysicalMaterial({ color: kolor, roughness: 0.2, clearcoat: 0.8 });
  g.add(siatka(new THREE.LatheGeometry([v2(0, 0), v2(2.7, 0), v2(3, 0.4), v2(3.05, 8.6), v2(2.4, 10.4), v2(1.15, 11), v2(1.15, 11.6), v2(0, 11.6)], 40), mat), siatka(new THREE.CylinderGeometry(3.12, 3.12, 4.6, 40, 1, true).translate(0, 5, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 })), siatka(new THREE.CylinderGeometry(1.4, 1.4, 1.5, 24).translate(0, 12.3, 0), MAT.czarny));
  const p = siatka(new THREE.CylinderGeometry(3.14, 3.14, 0.9, 40, 1, true).translate(0, 5, 0), plyn); g.add(p); g.userData.plyn = p; return g;
}

// A biscuit with a scalloped edge and holes. Driving over it leaves uneven pieces.
function herbatnik(nr) {
  const g = new THREE.Group(), A = 3.2, B = 2.6, ks = new THREE.Shape(), n = 44;
  for (let i = 0; i <= n; i++) {
    const k = (i / n) * Math.PI * 2, c = Math.cos(k), s = Math.sin(k), e = 0.28, z = 1 + 0.035 * Math.cos(k * 22);
    const x = Math.sign(c) * Math.abs(c) ** e * A * z, y = Math.sign(s) * Math.abs(s) ** e * B * z;
    i ? ks.lineTo(x, y) : ks.moveTo(x, y);
  }
  const cale = new THREE.Group();
  const ciasto = siatka(new THREE.ExtrudeGeometry(ks, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.14, bevelSegments: 3 }).rotateX(-Math.PI / 2), MAT.herbatnik);
  ciasto.position.y = 0.16; cale.add(ciasto);
  const dziurki = new THREE.InstancedMesh(new THREE.CircleGeometry(0.13, 10).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8a5522', roughness: 1 }), 20), m4 = new THREE.Matrix4();
  for (let i = 0; i < 20; i++) dziurki.setMatrixAt(i, m4.makeTranslation(-2.2 + (i % 5) * 1.1, 0.66, -1.65 + Math.floor(i / 5) * 1.1));
  cale.add(dziurki);
  const kawalki = new THREE.Group(); kawalki.visible = false;
  const rog = (i, j) => [(-1 + (2 * i) / 4) * A + (szum(nr * 31 + i * 7 + j * 13) - 0.5) * 0.9, (-1 + (2 * j) / 3) * B + (szum(nr * 17 + i * 5 + j * 29) - 0.5) * 0.9];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const r = [rog(i, j), rog(i + 1, j), rog(i + 1, j + 1), rog(i, j + 1)], sx = r.reduce((a, q) => a + q[0], 0) / 4, sy = r.reduce((a, q) => a + q[1], 0) / 4;
    const s = new THREE.Shape(r.map((q) => v2((q[0] - sx) * 0.9, (q[1] - sy) * 0.9)));
    const k = siatka(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.05, bevelSegments: 2 }).rotateX(-Math.PI / 2), MAT.herbatnik), q = szum(nr + i * 3 + j * 11);
    k.position.set(sx * (1.25 + q * 0.5), 0.12, -sy * (1.25 + q * 0.6)); k.rotation.set((q - 0.5) * 0.3, q * 1.5 - 0.7, (szum(q * 99) - 0.5) * 0.3); kawalki.add(k);
  }
  g.add(cale, kawalki); g.rotation.y = nr * 1.3;
  g.userData = { cale, kawalki }; return g;
}

function pomarancza() {
  const c = Object.assign(document.createElement('canvas'), { width: 512, height: 256 }), x = c.getContext('2d');
  x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 5200; i++) { x.fillStyle = `rgb(${40 + szum(i) * 50} 0 0 / .5)`; x.beginPath(); x.arc(szum(i + 7) * 512, szum(i + 13) * 256, 0.8 + szum(i + 3) * 1.2, 0, 7); x.fill(); }
  const bump = new THREE.CanvasTexture(c);
  const g = new THREE.Group(), kula = new THREE.Group();
  kula.add(siatka(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, bumpMap: bump, bumpScale: 2 })));
  const ogon = siatka(new THREE.CylinderGeometry(0.07, 0.1, 0.05, 7), new THREE.MeshStandardMaterial({ color: '#4d6b25', roughness: 0.9 })); ogon.position.y = 1; kula.add(ogon);
  g.add(kula); g.userData = { kula }; return g;
}

// Tomato, lemon and cucumber. The rotation axis is x, size in centimetres.
function warzywo(typ, postac) {
  if (typ === 'odkurzacz') return odkurzacz();
  if (typ === 'lekarska') return pilkaLekarska(postac);
  if (typ === 'kaczka') { const g = new THREE.Group(), kula = kaczka(postac); kula.scale.setScalar(3.4); g.add(kula); g.userData = { kula }; return g; }
  const g = new THREE.Group(), kula = new THREE.Group(), zielony = new THREE.MeshStandardMaterial({ color: '#3f7d2a', roughness: 0.75, side: THREE.DoubleSide });
  if (typ === 'pomidor') {
    const geo = new THREE.SphereGeometry(1, 48, 32), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 - 0.035 * Math.cos(Math.atan2(z, x) * 5) * Math.sqrt(1 - Math.min(1, y * y)), d = y > 0 ? 0.16 * Math.exp(-(x * x + z * z) * 9) : 0; p.setXYZ(i, x * 3 * k, (y * 0.9 - d) * 3, z * 3 * k); }
    geo.computeVertexNormals(); kula.add(siatka(geo, new THREE.MeshPhysicalMaterial({ color: '#d62412', roughness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.12 })));
    const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.32 : 1.6; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const lisc = siatka(new THREE.ShapeGeometry(s, 4).rotateX(-Math.PI / 2), zielony), q = lisc.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, -0.16 * Math.hypot(q.getX(i), q.getZ(i)) ** 2); lisc.geometry.computeVertexNormals();
    lisc.position.y = 2.72; const ogon = siatka(new THREE.CylinderGeometry(0.13, 0.17, 0.8, 8), zielony); ogon.position.y = 2.95; kula.add(lisc, ogon);
  } else if (typ === 'cytryna') {
    const geo = new THREE.SphereGeometry(1, 48, 32).rotateZ(Math.PI / 2), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setXYZ(i, x * 3.1 + Math.sign(x) * 0.75 * Math.max(0, Math.abs(x) - 0.86) * 7, p.getY(i) * 2.5, p.getZ(i) * 2.5); }
    geo.computeVertexNormals(); kula.add(siatka(geo, new THREE.MeshPhysicalMaterial({ color: '#f7d21b', roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.4 })));
  } else {
    const geo = new THREE.CapsuleGeometry(2, 9.4, 14, 36, 40).rotateZ(Math.PI / 2), p = geo.attributes.position, c = Object.assign(document.createElement('canvas'), { width: 128, height: 256 }), t = c.getContext('2d');
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, y), k = 1 + 0.03 * Math.cos(a * 7) + 0.045 * Math.max(0, Math.sin(x * 2.6 + a * 3) * Math.sin(a * 5 + x)) ** 2; p.setXYZ(i, x, y * k, z * k); }
    t.fillStyle = '#2f6b27'; t.fillRect(0, 0, 128, 256); for (let i = 0; i < 9; i++) { t.fillStyle = 'rgb(150 190 90 / .35)'; t.fillRect(i * 14.2 + 3, 0, 4, 256); } for (let i = 0; i < 160; i++) { t.fillStyle = 'rgb(190 215 130 / .5)'; t.beginPath(); t.arc(szum(i) * 128, szum(i + 9) * 256, 0.9, 0, 7); t.fill(); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; geo.computeVertexNormals();
    kula.add(siatka(geo, new THREE.MeshPhysicalMaterial({ map, roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.3 })));
  }
  g.add(kula); g.userData = { kula }; return g;
}

// A tongue of liquid falling out of a knocked-over vessel: from the rim (0,0,0) in an arc down and forward.
const STRUGA = (() => {
  const g = new THREE.CylinderGeometry(1, 1, 1, 18, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i), x = p.getX(i), y = p.getZ(i); p.setXYZ(i, x * (1 - 0.15 * t + 0.5 * t * t), -t * t + y * 0.32 * (1 - 0.55 * t), t * 1.25 - 0.1); }
  g.computeVertexNormals(); return g;
})();

for (const m of ['woda', 'olej']) MAT[m].userData.woda = true; // waves run across these liquids

// A pot of boiling soup: the surface ripples, bubbles grow and burst, and steam rises above it.
function garnek(w) {
  const g = new THREE.Group(), { r, h } = w, emalia = new THREE.MeshPhysicalMaterial({ color: w.kolor, roughness: 0.22, clearcoat: 1, side: THREE.DoubleSide });
  g.add(siatka(new THREE.LatheGeometry([v2(0, 0.5), v2(r - 0.9, 0.5), v2(r - 0.35, 1.2), v2(r - 0.35, h), v2(r + 0.15, h + 0.2), v2(r + 0.2, h - 0.2), v2(r, h - 0.6), v2(r, 1), v2(r - 0.8, 0.25), v2(0, 0.25)], 64), emalia));
  const rant = siatka(new THREE.TorusGeometry(r, 0.22, 10, 64).rotateX(Math.PI / 2), MAT.metal); rant.position.y = h + 0.1; g.add(rant);
  for (const s of [1, -1]) { const u = siatka(new THREE.TorusGeometry(1.9, 0.42, 12, 28, Math.PI).rotateX(-Math.PI / 2), MAT.czarny); u.rotation.y = s > 0 ? 0 : Math.PI; u.position.set(0, h * 0.72, -s * (r - 0.2)); g.add(u); }
  const tafla = siatka(new THREE.CircleGeometry(r - 0.4, 48).rotateX(-Math.PI / 2), MAT[w.plyn], false); tafla.position.y = h - 1.7; g.add(tafla);
  const bable = new THREE.InstancedMesh(kropelka, MAT[w.plyn], 22), o = new THREE.Object3D(); g.add(bable);
  const chmurka = (() => { const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgb(255 255 255 / .5)'); gr.addColorStop(1, 'rgb(255 255 255 / 0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const para = Array.from({ length: 18 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: chmurka, transparent: true, depthWrite: false })); g.add(s); return s; });
  g.position.set(w.x, w.y, w.z);
  return { g, ustaw(czas) {
    for (let i = 0; i < 22; i++) { const f = czas * (1.3 + szum(i)) + szum(i + 40) * 9, n = Math.floor(f), t = f - n, k = szum(i * 13 + n) * 6.3, d = Math.sqrt(szum(i * 7 + n)) * (r - 1.6), b = (0.35 + 0.85 * szum(i * 3 + n)) * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.5) * (t > 0.87 ? 0 : 1); o.position.set(Math.cos(k) * d, h - 1.72, Math.sin(k) * d); o.scale.setScalar(Math.max(0.001, b)); o.updateMatrix(); bable.setMatrixAt(i, o.matrix); }
    bable.instanceMatrix.needsUpdate = true; tafla.position.y = h - 1.7 + 0.08 * Math.sin(czas * 9);
    para.forEach((s, i) => { const t = (czas * 0.22 + i / 18) % 1, k = i * 2.4 + t * 3; s.position.set(Math.sin(k) * (1.6 + t * 4) + t * t * 7, h + t * 30, Math.cos(i * 1.7 + t * 2) * (1.6 + t * 4)); s.scale.setScalar(4 + t * 15); s.material.rotation = i + t * 1.5; s.material.opacity = 0.34 * Math.sin(t ** 0.6 * Math.PI); });
  } };
}

// Checkpoint gates: skewers with olives, cheese and cherry tomatoes.
const WYS_BRAMKI = 14;
const STAN_BRAMKI = { nastepna: '#ffc21a', zaliczona: '#46b85a', czeka: '#f1ece2' };

// A cheese cube with rounded edges, side 1.
function kostkaSera() {
  const s = new THREE.Shape(), a = 0.38;
  s.moveTo(-a, -a); s.lineTo(a, -a); s.lineTo(a, a); s.lineTo(-a, a); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.76, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 4 }).translate(0, 0, -0.38);
}

function szaszlyki() {
  const polysk = (color, roughness = 0.28) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  // The axis of every part is y, along the skewer. The olive has a hole cut out, with pepper inside.
  const oliwka = new THREE.LatheGeometry([v2(0.3, -0.98), v2(0.42, -1.12), v2(0.66, -0.98), v2(0.92, -0.55), v2(1, 0), v2(0.92, 0.55), v2(0.66, 0.98), v2(0.42, 1.12), v2(0.3, 0.98)], 28);
  const czesci = {
    zielona: { geo: oliwka, mat: polysk('#7d8a1e') }, czarna: { geo: oliwka, mat: polysk('#2a1a26', 0.2) },
    papryka: { geo: new THREE.SphereGeometry(0.36, 16, 12).scale(1, 2.95, 1), mat: polysk('#d5321c') },
    pomidorek: { geo: new THREE.SphereGeometry(1.15, 28, 20).scale(1, 0.94, 1), mat: polysk('#d8230f', 0.16) },
    ser: { geo: kostkaSera(), mat: materialSera(DZIURY_KOSTKI) },
    patyk: { geo: new THREE.CylinderGeometry(0.14, 0.14, 1, 10), mat: new THREE.MeshStandardMaterial({ color: '#d9b27a', roughness: 0.8 }) },
    czubek: { geo: new THREE.ConeGeometry(0.14, 0.9, 10), mat: new THREE.MeshStandardMaterial({ color: '#d9b27a', roughness: 0.8 }) },
  };
  for (const c of Object.values(czesci)) c.gdzie = [];
  const o = new THREE.Object3D(), baza = new THREE.Object3D(); baza.add(o);
  const poloz = (typ, x, y, z = 0, sk = 1, rz = 0, ry = 0) => {
    o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.scale.set(...(Array.isArray(sk) ? sk : [sk, sk, sk]));
    baza.updateMatrixWorld(true); czesci[typ].gdzie.push(o.matrixWorld.clone());
    if (typ === 'zielona') czesci.papryka.gdzie.push(o.matrixWorld.clone());
  };
  const POZIOMO = Math.PI / 2, H = WYS_BRAMKI;
  BRAMKI.forEach((b, nr) => {
    const P = b.pol; baza.position.set(b.x, b.y, b.z); baza.rotation.y = b.kat;
    for (const s of [1, -1]) { // post: cheese as the base, olives and a tomato on it
      poloz('ser', s * P, 1.3, 0, 2.6, 0, 0.3 * s + nr);
      poloz('patyk', s * P, H / 2 + 0.7, 0, [1, H + 1.4, 1]); poloz('czubek', s * P, H + 1.85);
      poloz(nr % 2 ? 'zielona' : 'czarna', s * P, 3.7);
      poloz('pomidorek', s * P, 5.8);
      poloz('ser', s * P, H, 0, 1.9, 0, 0.5); // joins the post with the crossbar
    }
    poloz('patyk', 0, H, 0, [1, P * 2 + 3, 1], POZIOMO);
    for (const s of [1, -1]) poloz('czubek', s * (P + 1.95), H, 0, 1, -s * POZIOMO);
    // Crossbar: the middle stays free for the pennant.
    ['zielona', 'pomidorek', 'ser', 'czarna', 'zielona'].forEach((typ, i) => {
      if (5.2 + i * 2.75 > P - 2.2) return; // a narrower gate has fewer olives
      for (const s of [1, -1]) poloz(typ, s * (5.2 + i * 2.75), H, 0, typ === 'ser' ? 1.8 : 1.08, POZIOMO, 0);
    });
  });
  const g = new THREE.Group();
  for (const { geo, mat, gdzie } of Object.values(czesci)) {
    const m = new THREE.InstancedMesh(geo, mat, gdzie.length); gdzie.forEach((x, i) => m.setMatrixAt(i, x));
    m.castShadow = m.receiveShadow = true; g.add(m);
  }
  return g;
}

// A paper pennant under the crossbar and a line on the worktop. The colour says whether this checkpoint is next.
function choragiewka(b, nr) {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 176 }), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 176); x.fillStyle = '#1c1a18';
  if (nr) { x.font = '900 128px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(nr, 128, 94); }
  else for (let i = 0; i < 32; i++) if ((i + Math.floor(i / 8)) % 2) x.fillRect((i % 8) * 32, Math.floor(i / 8) * 44, 32, 44);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
  const papier = new THREE.MeshStandardMaterial({ map, roughness: 0.75, side: THREE.DoubleSide }), linia = new THREE.MeshStandardMaterial({ roughness: 0.8, transparent: true, opacity: 0.75, depthWrite: false });
  const g = new THREE.Group(), f = siatka(new THREE.PlaneGeometry(6.4, 4.4), papier);
  f.position.y = WYS_BRAMKI - 2; f.rotation.y = Math.PI; g.add(f); // facing the oncoming cars
  if (nr) { const l = siatka(new THREE.PlaneGeometry(b.pol * 2 - 3, 0.9).rotateX(-Math.PI / 2), linia, false); l.position.y = 0.05; l.renderOrder = 5; g.add(l); }
  g.position.set(b.x, b.y, b.z); g.rotation.y = b.kat;
  return { g, stan: null, maluj(stan) { if (stan !== this.stan) { this.stan = stan; papier.color.set(STAN_BRAMKI[stan]); linia.color.set(STAN_BRAMKI[stan]); } } };
}

// A metal spatula resting on a cork: the handle lies on the worktop, the blade is the ramp.
function wyskocznia({ x, z, kat, y, y1, a: sz, b: dl }) {
  const wys = y1 - y, g = new THREE.Group(), nach = Math.atan2(wys, dl), dlug = Math.hypot(wys, dl);
  const s = new THREE.Shape(), a = sz / 2;
  s.moveTo(-1.2, 0); s.lineTo(-a + 1, 1.2); s.quadraticCurveTo(-a, 1.5, -a, 3); s.lineTo(-a, dlug - 1); s.quadraticCurveTo(-a, dlug, -a + 1, dlug); s.lineTo(a - 1, dlug); s.quadraticCurveTo(a, dlug, a, dlug - 1); s.lineTo(a, 3); s.quadraticCurveTo(a, 1.5, a - 1, 1.2); s.lineTo(1.2, 0);
  for (const o of [-3.6, -1.2, 1.2, 3.6]) { const d = new THREE.Path(); d.moveTo(o - 0.42, 5); d.lineTo(o + 0.42, 5); d.lineTo(o + 0.42, dlug - 3.5); d.lineTo(o - 0.42, dlug - 3.5); d.closePath(); s.holes.push(d); }
  const lopatka = siatka(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }).rotateX(Math.PI / 2), MAT.metal);
  lopatka.rotation.x = -nach; lopatka.position.set(0, 0.06, -dl / 2); g.add(lopatka);
  const pret = siatka(new THREE.BoxGeometry(1.5, 0.2, 9), MAT.metal); pret.position.set(0, 0.12, -dl / 2 - 4.2); g.add(pret);
  const trzonek = siatka(new THREE.CapsuleGeometry(0.85, 13, 8, 20).rotateX(Math.PI / 2).scale(1, 0.55, 1), MAT.czarny); trzonek.position.set(0, 0.45, -dl / 2 - 14.5); g.add(trzonek);
  const korek = siatka(new THREE.CylinderGeometry(1.75, 1.75, 9, 28).rotateZ(Math.PI / 2), MAT.korek); korek.position.set(0, 1.75, dl / 2 - 6.4); korek.scale.set(1, 0.9, 1); g.add(korek);
  g.position.set(x, y, z); g.rotation.y = kat;
  return g;
}

export async function zbudujPodloge(obraz, [sx, sz, promien]) {
  const wczytaj = async (r) => { const t = await obraz.loadAsync(`./assets/textures${LEKKO ? '-light' : ''}/interior_tiles_${r}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(promien / 69, promien / 69); t.anisotropy = 8; return t; };
  const [map, normalMap] = await Promise.all([wczytaj('diffuse'), wczytaj('nor_gl')]); map.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.CircleGeometry(promien, 64).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.55 }));
  m.position.set(sx, PODLOGA, sz); m.receiveShadow = true;
  return m;
}

// Builds all obstacles and returns a function that sets them according to the world state.
export function zbudujRekwizyty(scena, cien) {
  for (const w of TOR.powierzchnie.filter((p) => p.typ === 'szpatulka')) scena.add(wyskocznia(w), cien(w.x + 3 * Math.sin(w.kat), w.z + 3 * Math.cos(w.kat), 18, 20, w.kat, w.y));
  const stale = PLAMY.filter((q) => ['woda', 'olej', 'mleko', 'kakao', 'szampon', 'zel', 'odzywka', 'mydliny', 'magnezja'].includes(q.typ) && !q.nowa); // crumbs and sugar are drawn by kitchen.js
  stale.forEach((q, i) => scena.add(wygladPlamy(q, i)));

  const pasta = zbudujPaste(scena);
  const buduj = { papier: rolka, mydlo, szampon: () => butelka('#d63a8c', MAT.szampon), odzywka: () => butelka('#f3d9a8', MAT.odzywka), szklanka, kubek, kakao, solniczka, herbatnik, ramka: (i) => ramka(REKWIZYTY[i]), wazon: (i) => wazon(REKWIZYTY[i]), figurka: (i) => figurka(REKWIZYTY[i]) };
  const rek = REKWIZYTY.map((r, i) => {
    const o = buduj[r.typ](i), c = cien(r.x, r.z, r.r * 2.9, r.r * 2.9, 0, r.y); scena.add(o, c);
    const plyn = { szklanka: MAT.mleko, kubek: MAT.woda, wazon: MAT.woda, kakao: MAT.kakao, szampon: MAT.szampon, odzywka: MAT.odzywka }[r.typ]; let struga = null;
    if (plyn) { struga = siatka(STRUGA, plyn, false); struga.visible = false; scena.add(struga); }
    return { o, c, struga, wys: { szklanka: 9.6, wazon: 11, szampon: 12.5, odzywka: 12.5 }[r.typ] ?? 6.6 };
  });
  scena.add(TOR.lazienka ? bramkiZeSzczoteczek(WYS_BRAMKI) : TOR.salon ? bramkiZeSzpulek(WYS_BRAMKI) : TOR.silownia ? bramkiZTalerzy(WYS_BRAMKI) : TOR.pokojZabaw ? bramkiZKlockow(WYS_BRAMKI) : szaszlyki());
  const pokoj = TOR.salon ? ruchomySalon(scena) : TOR.silownia ? ruchomaSilownia(scena) : TOR.pokojZabaw ? ruchomyPokoj(scena) : null, ruchome = TOR.lazienka ? ruchomeLazienki(scena) : pokoj?.ustaw;
  const bramki = BRAMKI.map((b, i) => { const w = choragiewka(b, i); scena.add(w.g); return w; });
  const wolne = Array.from({ length: MAKS_POMARANCZY }, () => { const o = TOR.salon ? klebek() : TOR.silownia ? pileczka() : TOR.pokojZabaw ? szklanaKula() : pomarancza(), c = cien(0, 0, 2, 2); scena.add(o, c); return { o, c }; }), owoce = new Map();
  const wolneWarzywa = {}; for (const { typ, postac = typ } of TOR.warzywa ?? []) { const o = warzywo(typ, postac), c = cien(0, 0, 2, 2); o.visible = c.visible = false; scena.add(o, c); (wolneWarzywa[postac] ??= []).push({ o, c }); }
  const os = new THREE.Vector3(), q = new THREE.Quaternion(), pom = new THREE.Object3D();
  const garnki = (TOR.garnki ?? []).map((w) => { const x = garnek({ ...w, y: podpora(w.x, w.z, 1)?.h ?? 0 }); scena.add(x.g); return x; });
  // Drops in flight and the spots they leave, separate for sauce and soup.
  const lecace = {}, plamki = {}, ILE = 40;
  for (const plyn of garnki.length ? ['sos', 'zupa'] : TOR.kapie ? ['woda'] : []) for (const [zbior, geo] of [[lecace, new THREE.SphereGeometry(1, 12, 8)], [plamki, kropelka]]) { const m = new THREE.InstancedMesh(geo, MAT[plyn], ILE); m.frustumCulled = false; m.count = 0; m.userData.nr = 0; scena.add(m); zbior[plyn] = m; }
  const rozlane = new Map(); let nr = 10;

  // First preparation of materials, so that the game does not stutter at the first spill.
  const probki = ['mleko', 'sol', 'ciastko', 'kakao'].map((typ, i) => { const w = wygladPlamy({ typ, x: BRAMKI[0].x, z: BRAMKI[0].z, y: BRAMKI[0].y, rx: 1, rz: 1 }, 90 + i); w.position.y -= 5; scena.add(w); return w; });

  return {
    kropla({ plyn, x, y, z, r }) { // mark left by a drop that fell on the worktop
      const m = plamki[plyn]; pom.position.set(x, y + 0.17, z); pom.scale.set(r * 2.6, r * 0.35, r * 2.2); pom.rotation.set(0, x * 7, 0); pom.updateMatrix();
      m.setMatrixAt(m.userData.nr, pom.matrix); m.userData.nr = (m.userData.nr + 1) % ILE; m.count = Math.max(m.count, m.userData.nr || ILE); m.instanceMatrix.needsUpdate = true;
    },
    komentarz(typ) { pokoj?.zdarzenie(typ); }, // a duck comments on the player's events: on the television or in the gym
    poRozgrzewce() { probki.forEach((w) => scena.remove(w)); },
    ustaw(s) {
      pasta.ustaw(s);
      ruchome?.(s);
      for (const w of garnki) if (Math.hypot(s.p.x - w.g.position.x, s.p.z - w.g.position.z) < 260) w.ustaw(s.czas);
      for (const [plyn, m] of Object.entries(lecace)) {
        m.count = 0; for (const k of s.krople) if (k.plyn === plyn && m.count < ILE) { pom.position.set(k.x, k.y, k.z); pom.rotation.set(0, 0, 0); pom.scale.set(k.r, k.r * 1.3, k.r); pom.updateMatrix(); m.setMatrixAt(m.count++, pom.matrix); }
        m.instanceMatrix.needsUpdate = true;
      }
      s.rekwizyty.forEach((r, i) => {
        const { o, c, struga, wys } = rek[i], t = Math.min(1, Math.max(0, s.czas - r.od) / 0.32);
        o.position.set(r.x, r.y, r.z); c.position.x = r.x; c.position.z = r.z;
        if (r.typ === 'herbatnik') { o.userData.cale.visible = !r.uderzony; o.userData.kawalki.visible = r.uderzony && r.przejazdy < 4; if (r.uderzony) for (const k of o.userData.kawalki.children) k.scale.setScalar(KRUSZENIE[r.przejazdy - 1][2] || 0.01); c.visible = !r.uderzony; return; }
        if (r.typ === 'mydlo') { o.rotation.y = i + r.kierunek * 4; return; }
        if (r.typ === 'ramka') { // falls on its back, picture up
          const cel = r.uderzony ? r.kierunek + Math.PI : r.obrot, obrot = Math.atan2(Math.sin(cel - r.obrot), Math.cos(cel - r.obrot)) * t; o.rotation.set(r.uderzony ? (-Math.PI / 2) * t * t : 0, r.obrot + obrot, 0, 'YXZ'); o.position.y = r.y + (r.uderzony ? 0.45 * t : 0); o.userData.noga.visible = !r.uderzony; c.visible = !r.uderzony; return;
        }
        if (r.typ === 'figurka') { // wobbles or lies across the track
          const w = s.czas - (r.chwieje ?? -9); o.rotation.set(r.uderzony ? (Math.PI / 2) * t * t : w < 1.2 ? 0.16 * Math.sin(w * 17) * (1 - w / 1.2) : 0, r.pada, 0, 'YXZ'); if (r.uderzony) o.rotateY((Math.PI / 2) * t); o.position.y = r.y + (r.uderzony ? 2.3 * t * t : 0); // lies on its side
          c.visible = !r.uderzony; return;
        }
        if (r.typ === 'papier') { // after a hit it lies on its side, rolls and gets thinner
          o.quaternion.identity(); o.scale.setScalar(1); if (!r.uderzony) return;
          const chudsza = r.r / 5; c.position.y = r.y + 0.03; c.scale.setScalar(chudsza);
          o.quaternion.setFromAxisAngle(os.set(0, 1, 0), r.os + Math.PI / 2).multiply(q.setFromAxisAngle(os.set(1, 0, 0), (Math.PI / 2) * t)).multiply(q.setFromAxisAngle(os.set(0, 1, 0), -r.toczenie)); // axis across the path
          o.scale.set(chudsza, 1, chudsza); const ax = Math.sin(r.os + Math.PI / 2) * 4.8 * t, az = Math.cos(r.os + Math.PI / 2) * 4.8 * t; o.position.set(r.x - ax, r.y + 5.05 * chudsza * t, r.z - az); return;
        }
        o.quaternion.identity();
        if (r.uderzony) { // falls over in the direction of the hit
          const k = (Math.PI / 2) * t * t; os.set(Math.cos(r.kierunek), 0, -Math.sin(r.kierunek));
          q.setFromAxisAngle(os, k); o.quaternion.copy(q); o.position.y = r.y + Math.sin(k) * r.r * 0.92;
        }
        c.visible = !r.uderzony;
        if (!struga) { if (o.userData.plyn) o.userData.plyn.visible = !r.uderzony || t < 0.6; return; }
        // The liquid flows over the rim: the level in the vessel drops, and the stream reaches the worktop and thins out.
        const w = r.uderzony ? s.czas - r.od : 0, reszta = Math.max(0, 1 - Math.max(0, w - 0.12) / 0.9);
        o.userData.plyn.visible = reszta > 0.02; if (r.typ === 'szklanka') o.userData.plyn.scale.set(1, Math.max(0.02, reszta), 1);
        struga.visible = r.uderzony && w > 0.14 && w < 1.25;
        if (struga.visible) {
          const sx = Math.sin(r.kierunek), sz = Math.cos(r.kierunek), k = (Math.PI / 2) * t * t, dl = wys * Math.sin(k), hy = Math.max(0.5, wys * Math.cos(k) + r.r * 0.9 * Math.sin(k)), sila = Math.sin(Math.min(1, (w - 0.14) / 1.1) * Math.PI) ** 0.6;
          struga.position.set(r.x + sx * dl, r.y + hy, r.z + sz * dl); struga.rotation.y = r.kierunek; struga.scale.set(r.r * 0.72 * sila + 0.05, hy, 5.5 * sila + 0.5);
        }
      });
      for (const [w, g] of owoce) if (!s.pomarancze.includes(w)) { g.o.visible = g.c.visible = false; owoce.delete(w); (w.petla ? wolneWarzywa[w.postac ?? w.typ] : wolne).push(g); }
      for (const w of s.pomarancze) {
        let g = owoce.get(w);
        if (!g) {
          g = (w.petla ? wolneWarzywa[w.postac ?? w.typ] : wolne).pop(); owoce.set(w, g); g.o.visible = g.c.visible = true; g.x = w.x; g.z = w.z;
          if (!w.petla) { g.o.scale.setScalar(w.r); g.o.userData.kula.children[0].material.color.set(TOR.pokojZabaw ? ['#3fa9f5', '#ff5a7a', '#7ed957', '#ffb020'][w.nr % 4] : TOR.silownia ? ['#7ed321', '#ff3d7f', '#18b4d8', '#ffb300'][w.nr % 4] : TOR.salon ? ['#e0453a', '#2f9ec4', '#f2b51f', '#c06fd0'][w.nr % 4] : TOR.lazienka ? ['#f29ac0', '#8fd0ea', '#c3a6ea', '#f7e08a'][w.nr % 4] : w.typ === 'mandarynka' ? '#ff6a00' : '#ff8a0a'); }
        }
        const dx = w.x - g.x, dz = w.z - g.z, d = Math.hypot(dx, dz), dno = podpora(w.x, w.z, w.y)?.h ?? dnoPod(w.x, w.z);
        if (w.typ === 'kaczka') g.o.rotation.y = Math.atan2(w.vx, w.vz) + 0.15 * Math.sin(s.czas * 9); // bobs and looks where it is swimming
        else if (w.typ === 'odkurzacz') g.o.rotation.y = Math.atan2(w.vx, w.vz);
        else if (w.kule) { // the cucumber turns about its own axis
          g.o.rotation.y = w.os - Math.PI / 2; g.obrot = (g.obrot ?? 0) + (dx * Math.cos(w.os) - dz * Math.sin(w.os)) / w.r; g.o.userData.kula.rotation.x = -g.obrot;
        } else if (d > 1e-4) g.o.userData.kula.quaternion.premultiply(q.setFromAxisAngle(os.set(dz / d, 0, -dx / d), d / w.r));
        g.x = w.x; g.z = w.z; g.o.position.set(w.x, w.y + w.r, w.z);
        g.c.position.set(w.x, dno + 0.02, w.z); g.c.scale.setScalar(w.r / (1 + (w.y - dno) * 0.03));
      }
      bramki.forEach((b, i) => b.maluj(i === s.nastepna ? 'nastepna' : s.okrazenie && i && (i < s.nastepna || !s.nastepna) ? 'zaliczona' : 'czeka'));
      const nowe = s.plamy.filter((x) => x.nowa && x.swieca === undefined); // livingRoom.js draws the wax
      for (const [plama, w] of rozlane) if (!nowe.includes(plama)) { scena.remove(w); rozlane.delete(plama); }
      for (const plama of nowe) {
        const stary = rozlane.get(plama);
        const papier = plama.typ === 'papier';
        if (!stary || (!papier && stary.userData.rx !== plama.rx) || stary.userData.rozdarty !== plama.rozdarty) { // a new spill or a biscuit crushed finer
          if (stary) scena.remove(stary);
          const w = wygladPlamy(plama, nr++ % 30 + 10); w.userData.rx = plama.rx; w.userData.rozdarty = plama.rozdarty; rozlane.set(plama, w); scena.add(w);
        }
        const sk = Math.max(0.001, rozmiarPlamy(plama, s.czas)); const w = rozlane.get(plama), sr = srodekPlamy(plama, s.czas); w.scale.set(papier ? plama.rx / 21 : sk, 1, papier ? 1 : plama.zrodlo ? sk ** 0.7 : sk); if (papier) { w.rotation.y = plama.kat; w.visible = plama.rx > 1; } w.position.x = sr.x; w.position.z = sr.z;
      }
    },
  };
}
