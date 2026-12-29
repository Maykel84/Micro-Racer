// How the living room looks: walls, furniture, bridges, blanket, cat and photos. Moving parts (television, speakers, tail, keys, pages) are in ruchomySalon().
import * as THREE from './three.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TOR, BRAMKI, TRASA } from './track.js';
import { KWIAT } from './flowers.js';
import { KLAWISZY, kulkiOgona, gdzieLapa } from './surprises.js';
import { barierki, barwaOkladki, dywan, kableISprzety, okladka, okladkaMagazynu, poduszkaSkok, skoczniaIKsiazki, slon, soundbar as rysujSoundbar } from './livingRoomDetails.js';
import { miekki, poduszkiSofy } from './cushions.js';
import { v, v2, szum, plotno, kostka, lakierMat, KARTKI, kaczuszka, pocztowka } from './drawings.js';
import { kotek, ogonKota, mis } from './animals.js';
import { siatka, std, lakier, ksztalt, prostokat, plyta, scal } from './kitchenFurniture.js';

const brzegi = (p) => [p.x - p.a / 2, p.x + p.a / 2, p.z - p.b / 2, p.z + p.b / 2];
const jakie = (typ) => TOR.powierzchnie.filter((p) => p.typ === typ);

const KSIAZKI = ['#b5402f', '#e0a72e', '#2f6d73', '#f0e6d2', '#6d3b63', '#d9734a', '#3c5a8a', '#86a35a', '#23323f', '#e58fa2'];

// One lying book: a cover and a lighter block of pages, spine on the -x side.
function ksiazka(a, h, b, kolor, grupa, x, y, z, obrot = 0) {
  const o = new THREE.Group(), okl = lakierMat(kolor), k = 0.28;
  for (const yy of [k / 2, h - k / 2]) { const m = siatka(new THREE.BoxGeometry(a, k, b), okl); m.position.y = yy; o.add(m); }
  const g = siatka(new THREE.CylinderGeometry(h / 2, h / 2, b, 14, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2), okl); g.position.set(-a / 2 + 0.05, h / 2, 0); g.scale.x = 0.5; o.add(g);
  const kartki = siatka(new THREE.BoxGeometry(a - 0.9, h - 2 * k, b - 0.9), KARTKI()); kartki.position.set(-0.1, h / 2, 0); o.add(kartki);
  o.position.set(x, y, z); o.rotation.y = obrot; grupa.add(o); return o;
}
function stos(grupa, x, z, y0, wys, a, b, ziarno) { // a stack of exactly the given height
  let y = y0, i = 0; while (wys - (y - y0) > 0.4) { const zostalo = wys - (y - y0), h = zostalo < 5.5 ? zostalo : 2.2 + 2.6 * szum(ziarno + i * 3); ksiazka(a * (0.9 + 0.1 * szum(ziarno + i)), h, b * (0.9 + 0.1 * szum(ziarno + i + 9)), KSIAZKI[Math.floor(szum(ziarno * 3 + i * 7) * KSIAZKI.length)], grupa, x, y, z, (szum(ziarno + i * 5) - 0.5) * 0.3); y += h; i++; }
}

export function zbudujSalon(tekstury) {
  const g = new THREE.Group(), { x: W, z: D } = TOR.pokoj, H = 248;
  const dab = new THREE.MeshPhysicalMaterial({ ...tekstury.dab, color: '#f0d9bd', roughness: 0.62, clearcoat: 0.15, specularIntensity: 0.5 }), orzech = new THREE.MeshPhysicalMaterial({ ...tekstury.orzech, color: '#d9b896', roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.3 });
  const biel = lakier('#f4efe6'), mosiadz = std('#c79a4b', 0.3, { metalness: 1 }), czarny = std('#17181a', 0.4), farba = std('#2f6d6a', 0.95), jasna = std('#efe6d6', 0.95);
  const dodaj = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
  const pudlo = (x0, x1, y0, y1, z0, z1, mat, cien = true) => dodaj(siatka(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, cien), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const rura = (punkty, r, mat, ile = 40) => g.add(siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkty), ile, r, 10), mat));
  const tkanina = (kolor) => new THREE.MeshPhysicalMaterial({ color: kolor, normalMap: tekstury.splot, normalScale: v2(0.8, 0.8), roughness: 0.95, sheen: 0.5, sheenRoughness: 0.6 });

  // ---------- Floor, rug, walls and ceiling
  const pod = new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), uv = pod.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W, uv.getY(i) * D);
  dodaj(siatka(pod, new THREE.MeshPhysicalMaterial({ ...tekstury.parkiet, color: '#ffffff', roughness: 0.6, clearcoat: 0.2, clearcoatRoughness: 0.35 }), false), W / 2, 0, D / 2);
  // The rug is dark and calm, and the road on it is light with arrows, so that you can see where to drive.
  const DY = TOR.dywan, SK = 2048 / (DY.x1 - DY.x0), WYS = Math.round((DY.z1 - DY.z0) * SK), naDywanie = TRASA.map((t) => (t.y < 1 && t.x > DY.x0 - 14 && t.x < DY.x1 + 14 && t.z > DY.z0 - 14 && t.z < DY.z1 + 14 ? { x: (t.x - DY.x0) * SK, y: (t.z - DY.z0) * SK, pol: t.pol * SK, kat: t.kat } : null));
  const wzorDywanu = plotno(2048, WYS, (c) => {
    c.fillStyle = '#1f4650'; c.fillRect(0, 0, 2048, WYS); const K = ['#2a5963', '#18383f', '#326874'];
    for (let r = 0; r < 3; r++) { c.strokeStyle = ['#c08a3a', K[2], K[1]][r]; c.lineWidth = r ? 22 : 16; c.strokeRect(24 + r * 40, 24 + r * 40, 2000 - r * 80, WYS - 48 - r * 80); }
    for (let i = 0; i < 10; i++) for (let j = 0; j < 7; j++) { const x = 230 + i * 176, y = 220 + j * 188; for (let q = 3; q > 0; q--) { c.fillStyle = K[(i + j + q) % 3]; c.beginPath(); c.moveTo(x, y - q * 26); c.lineTo(x + q * 26, y); c.lineTo(x, y + q * 26); c.lineTo(x - q * 26, y); c.fill(); } }
    const pas = (kolor, dodaj) => { c.fillStyle = kolor; naDywanie.forEach((a, i) => { const b = naDywanie[(i + 1) % naDywanie.length]; if (!a || !b) return; const r = (t, s) => [t.x + Math.cos(t.kat) * (t.pol + dodaj) * s, t.y - Math.sin(t.kat) * (t.pol + dodaj) * s]; c.beginPath(); c.moveTo(...r(a, 1)); c.lineTo(...r(b, 1)); c.lineTo(...r(b, -1)); c.lineTo(...r(a, -1)); c.closePath(); c.fill(); c.beginPath(); c.arc(a.x, a.y, a.pol + dodaj, 0, 7); c.fill(); }); };
    pas('#10262c', 26); pas('#ead9b4', 6);
    let droga = 0; naDywanie.forEach((a, i) => { const b = naDywanie[i - 1]; if (!a || !b) return; droga += Math.hypot(a.x - b.x, a.y - b.y); if (droga < 24 * SK) return; droga = 0; c.save(); c.translate(a.x, a.y); c.rotate(-a.kat); c.strokeStyle = '#d98a1f'; c.lineWidth = 15; c.lineJoin = 'miter'; for (const d of [-16, 16]) { c.beginPath(); c.moveTo(-34, d - 17); c.lineTo(0, d + 17); c.lineTo(34, d - 17); c.stroke(); } c.restore(); });
    for (let i = 0; i < 40000; i++) { c.fillStyle = i % 2 ? 'rgb(255 255 255 / .06)' : 'rgb(20 10 5 / .1)'; c.fillRect(szum(i) * 2048, szum(i + 7) * WYS, 3, 8); }
  });
  dywan(g, wzorDywanu, tekstury);
  for (const [x, z, dl, kat, mat] of [[W / 2, 0, W, 0, farba], [0, D / 2, D, Math.PI / 2, jasna], [W / 2, D, W, Math.PI, jasna]]) { const m = siatka(new THREE.PlaneGeometry(dl, H), mat, false); m.rotation.y = kat; dodaj(m, x, H / 2, z); const l = siatka(new THREE.BoxGeometry(dl, 9, 1.4), biel, false); l.rotation.y = kat; dodaj(l, x, 4.5, z); }
  dodaj(siatka(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), std('#ffffff', 1), false), W / 2, H, D / 2);
  // wall with a window above the sill
  const OK = { z0: 72, z1: 292, y0: 95, y1: 215 };
  for (const [z0, z1, y0, y1] of [[0, D, 0, OK.y0], [0, D, OK.y1, H], [0, OK.z0, OK.y0, OK.y1], [OK.z1, D, OK.y0, OK.y1]]) { const m = siatka(new THREE.PlaneGeometry(z1 - z0, y1 - y0), jasna, false); m.rotation.y = -Math.PI / 2; dodaj(m, W, (y0 + y1) / 2, (z0 + z1) / 2); }
  const niebo = plotno(1024, 560, (c) => {
    const n = c.createLinearGradient(0, 0, 0, 560); n.addColorStop(0, '#5fb0e6'); n.addColorStop(0.7, '#d8eefa'); n.addColorStop(1, '#fbe9cf'); c.fillStyle = n; c.fillRect(0, 0, 1024, 560);
    c.fillStyle = 'rgb(255 255 255 / .8)'; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(160 + (i % 3) * 320 + szum(i) * 170, 110 + (i % 3) * 40 + szum(i + 5) * 34, 60, 22, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 9; i++) { const x = i * 120 - 20, h = 110 + 110 * szum(i + 3); c.fillStyle = ['#c98d6b', '#e3c08d', '#a9b7a0', '#d6a08a'][i % 4]; c.fillRect(x, 560 - h, 112, h); c.fillStyle = '#7a4632'; c.beginPath(); c.moveTo(x - 8, 560 - h); c.lineTo(x + 56, 515 - h); c.lineTo(x + 120, 560 - h); c.fill(); c.fillStyle = '#ffe9a8'; for (let q = 0; q < 4; q++) c.fillRect(x + 18 + (q % 2) * 48, 580 - h + Math.floor(q / 2) * 50, 24, 30); }
  });
  const szyba = siatka(new THREE.PlaneGeometry(OK.z1 - OK.z0, OK.y1 - OK.y0), new THREE.MeshBasicMaterial({ map: niebo, color: '#e8e8e8' }), false); szyba.rotation.y = -Math.PI / 2; dodaj(szyba, W + 6, (OK.y0 + OK.y1) / 2, (OK.z0 + OK.z1) / 2);
  for (const z of [OK.z0, (OK.z0 + OK.z1) / 2, OK.z1]) pudlo(W - 0.15, W + 5, OK.y0, OK.y1, z - 3, z + 3, biel); for (const y of [OK.y0, OK.y1]) pudlo(W - 0.15, W + 5, y - 3, y + 3, OK.z0 - 3, OK.z1 + 3, biel);
  const zaslona = (z0, z1, kolor) => { const t = new THREE.PlaneGeometry(z1 - z0, 208, 60, 12), q = t.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 1.5 * Math.sin(q.getX(i) * 0.75) * (0.7 + 0.3 * szum(Math.round(q.getX(i))))); t.computeVertexNormals(); const m = siatka(t, new THREE.MeshPhysicalMaterial({ color: kolor, roughness: 0.95, sheen: 0.5, side: THREE.DoubleSide })); m.rotation.y = -Math.PI / 2; dodaj(m, W - 1.9, 132, (z0 + z1) / 2); };
  zaslona(298, 338, '#e0a72e'); rura([v(W - 1.9, 237, 40), v(W - 1.9, 237, 345)], 1.2, mosiadz);
  for (let i = 0; i < 12; i++) dodaj(siatka(kostka(9, 62, 9.4, 2.4), biel), 540, 6, 131 + i * 10.6); // radiator

  // ---------- Chest of drawers, TV cabinet and bookcase
  const skrzynia = ([x0, x1, z0, z1], y, front, mat, kolumny, rzedy, wzdluzX, nogi = 9) => {
    g.add(plyta(ksztalt(prostokat(x0, x1, z0, z1), 1.4), 2.6, y, orzech, 0.4)); pudlo(x0 + 1, x1 - 1.6, nogi, y - 2.5, z0 + 1, z1 - 1.6, mat);
    const dl = wzdluzX ? x1 - x0 - 4 : z1 - z0 - 4, sz = dl / kolumny, wy = (y - nogi - 5) / rzedy;
    for (let i = 0; i < kolumny; i++) for (let j = 0; j < rzedy; j++) { const s = (wzdluzX ? x0 : z0) + 2 + sz * (i + 0.5), h = nogi + 1.4 + wy * (j + 0.5); const f = siatka(kostka(sz - 1.2, 1.6, wy - 1.2, 0.8), front); f.rotation.x = Math.PI / 2; const o = new THREE.Group(); o.add(f); const u = siatka(new THREE.SphereGeometry(1.3, 20, 14), mosiadz); u.position.z = 2.8; o.add(u); if (!wzdluzX) o.rotation.y = Math.PI / 2; dodaj(o, wzdluzX ? s : x1 - 1.6, h, wzdluzX ? z1 - 1.6 : s); }
    for (const x of [x0 + 6, x1 - 6]) for (const z of [z0 + 6, z1 - 6]) dodaj(siatka(new THREE.CylinderGeometry(2, 1.3, nogi, 18), orzech), x, nogi / 2, z);
  };
  const [ko, ko2] = jakie('komoda'), rtv = jakie('rtv')[0], [re] = jakie('regal');
  skrzynia(brzegi(ko), ko.y, lakier('#d9733f'), orzech, 3, 3, true); skrzynia([0, 34, 59, 131], ko2.y, lakier('#e0a72e'), orzech, 2, 3, false); skrzynia(brzegi(rtv), rtv.y, lakier('#efe6d6'), orzech, 3, 1, true, 12);
  { // bookcase: shelves full of books at the front
    const [x0, x1, z0, z1] = brzegi(re); g.add(plyta(ksztalt(prostokat(x0, x1, z0, z1), 1.2), 2.6, re.y, dab, 0.4)); pudlo(x0, 50, 0, re.y - 2.5, z0, z1, dab); pudlo(50, x1 - 1, 0, 4, z0, z1, dab);
    for (let i = 0; i <= 4; i++) { const z = z0 + 1.2 + (i * (z1 - z0 - 2.4)) / 4; pudlo(50, x1 - 1, 4, re.y - 2.5, z - 1.2, z + 1.2, dab); }
    for (let i = 0; i < 4; i++) { let z = z0 + 4 + (i * (z1 - z0 - 2.4)) / 4; const koniec = z + 44; for (let k = 0; z < koniec; k++) { const t = 2 + 2.8 * szum(i * 31 + k), h = 24 + 11 * szum(i * 17 + k * 3); if (z + t > koniec + 3) break; pudlo(54, 73 + 2 * szum(k + i), 4, 4 + h, z, z + t - 0.15, lakierMat(KSIAZKI[Math.floor(szum(i * 7 + k * 11) * KSIAZKI.length)])); z += t; } }
    for (let i = 0, z = 132; z < 172; i++) { const t = 2.4 + 2.6 * szum(i + 70); pudlo(33, 74 - 8 * szum(i + 4), re.y, re.y + 17 + 7 * szum(i + 90), z, Math.min(z + t - 0.15, 175), lakierMat(KSIAZKI[(i * 3 + 1) % KSIAZKI.length])); z += t; }
  }
  // ---------- The television stands behind the soundbar. The screen and speaker cones move.
  pudlo(214, 358, rtv.y + 9, rtv.y + 92, 4, 7.4, czarny); pudlo(270, 302, rtv.y, rtv.y + 1, 2, 13, czarny); pudlo(283, 289, rtv.y, rtv.y + 12, 5, 8, czarny);
  rysujSoundbar(g, rtv.y);

  // ---------- Book bridges, stairs and magazine ramps
  const pochylo = (p, buduj) => { const o = new THREE.Group(), y1 = p.y1 ?? p.y; buduj(o, p.a, Math.hypot(p.b, y1 - p.y)); o.rotation.set(-Math.atan2(y1 - p.y, p.b), p.kat ?? 0, 0, 'YXZ'); o.position.set(p.x, (p.y + y1) / 2, p.z); g.add(o); };
  // Every book on the ramp has its own cover: a different material, layout and place for the title.
  const okladki = (o, a, dl, ile, ziarno, gr = 2.6) => { for (let i = 0; i < ile; i++) { const nr = ziarno + i, b = dl / ile, z = -dl / 2 + (i + 0.5) * b, bok = (szum(nr) - 0.5) * 1.2; ksiazka(a + bok, gr, b - 0.25, barwaOkladki(nr), o, 0, -gr, z); const m = siatka(new THREE.PlaneGeometry(a - 0.8, b - 0.9).rotateX(-Math.PI / 2).rotateY(Math.PI), okladka(nr, (b - 0.9) / (a - 0.8)), false); m.position.set(0, 0.03, z); o.add(m); } };
  jakie('ksiazki').forEach((p, i) => pochylo(p, (o, a, dl) => okladki(o, a, dl, 2, i * 2)));
  jakie('schody').forEach((p, i) => pochylo(p, (o, a, dl) => okladki(o, a, dl, 2, 4 + i * 2)));
  for (const p of jakie('stopien')) stos(g, p.x, p.z, re.y, p.y - re.y, p.a, p.b, p.z);
  TOR.kolizje.filter((k) => k.ksiazki).forEach((k, i) => stos(g, k.x, k.z, k.y, k.wys, k.a === 31 ? 26 : k.a, k.a === 31 ? 24 : k.b, 40 + i * 13));
  skoczniaIKsiazki(g, pochylo, stos);
  const at = jakie('atlasy')[0]; stos(g, at.x, at.z, 0, at.y, at.a, at.b, 5);
  jakie('magazyny').forEach((p) => pochylo(p, (o, a, dl) => { for (let i = 0; i < 4; i++) { const m = siatka(new THREE.BoxGeometry(a, 0.5, dl / 4 + 1.5), new THREE.MeshPhysicalMaterial({ map: okladkaMagazynu(i), roughness: 0.6, clearcoat: 0.2 })); m.rotation.y = Math.PI; m.position.set(0, -0.3 - (i % 2) * 0.05, -dl / 2 + (i + 0.5) * (dl / 4)); o.add(m); } const d = siatka(new THREE.BoxGeometry(a - 1, 1.4, dl - 1), dab); d.position.y = -1.4; o.add(d); }));

  // ---------- Window sill, armchair, sofa
  const pa = jakie('parapet')[0]; g.add(plyta(ksztalt(prostokat(510, W, 64, 288), 1.4), 4, pa.y, biel, 0.7));
  const morska = tkanina('#d9733f'), sofaMat = tkanina('#3f7f86'), sofaCiemna = tkanina('#356d74');
  const blok = (x0, x1, y0, y1, z0, z1, mat, r) => dodaj(siatka(miekki(x1 - x0, y1 - y0, z1 - z0, r), mat), (x0 + x1) / 2, y0, (z0 + z1) / 2);
  const fo = jakie('fotel')[0], [si, so] = jakie('sofa');
  blok(510, W, 6, fo.y, 345, 450, morska, 4); blok(424, 436, 6, fo.y, 340, 450, morska, 4); blok(425, W, 6, 92, 425, 450, morska, 6); blok(434, 512, 26, si.y, 340, 426, morska, 4); blok(434, 512, 6, 27, 342, 426, morska, 3);
  blok(130, 150.5, 6, 62, 345, 450, sofaMat, 5); blok(402, 422, 6, 62, 345, 450, sofaMat, 5); blok(130, 422, 6, 85, 425, 450, sofaMat, 6); blok(150, 402, 6, 27, 347, 428, sofaCiemna, 3); for (let i = 0; i < 3; i++) blok(150 + i * 84, 234 + i * 84, 26, so.y, 345, 427, sofaMat, 4);
  for (const x of [140, 412, 432, 540]) for (const z of [352, 442]) dodaj(siatka(new THREE.CylinderGeometry(2.2, 1.6, 7, 18), orzech), x, 3.5, z);
  poduszkaSkok(g, jakie('poduszka')[0], tekstury);
  poduszkiSofy(dodaj, so.y, tekstury);
  // remote control in the gap of the sofa
  { const o = new THREE.Group(); o.add(siatka(kostka(4.6, 1.6, 17, 1), czarny)); for (let i = 0; i < 12; i++) { const b = siatka(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 12), std(i ? '#d8d8d8' : '#e03a2c', 0.5)); b.position.set(((i % 3) - 1) * 1.25, 1.7, -6 + Math.floor(i / 3) * 2.4); o.add(b); } o.rotation.set(0.25, 1.3, 0.2); dodaj(o, 317, so.y - 0.6, 419); }

  // ---------- Checked blanket on the armchair and on the way down
  const pled = new THREE.MeshPhysicalMaterial({ ...tekstury.pled, side: THREE.DoubleSide, roughness: 1, sheen: 0.4 });
  for (const p of jakie('koc')) pochylo(p, (o, a, dl) => {
    const geo = new THREE.PlaneGeometry(a + 16, dl + 4, 70, 60).rotateX(-Math.PI / 2), q = geo.attributes.position, w = geo.attributes.uv;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), poza = Math.max(0, Math.abs(x) - a / 2 + 1), k = Math.min(1, poza / 2.5); w.setXY(i, x, z); q.setXYZ(i, Math.sign(x) * Math.min(Math.abs(x), a / 2 + 0.6) + (poza ? 0.5 * Math.sin(z * 0.5) * k : 0), -0.05 - 0.05 * Math.sin(z * 0.8) - poza * 1 - 0.3 * k, z); }
    geo.computeVertexNormals(); o.add(siatka(geo, pled)); const nitka = new THREE.CylinderGeometry(0.16, 0.1, 5, 5).rotateX(Math.PI / 2), fr = []; for (let i = 0; i < 26; i++) fr.push(nitka.clone().rotateY((szum(i) - 0.5) * 0.5).translate(-a / 2 + 0.6 + (i * (a - 1.2)) / 25, 0.12, dl / 2 + 3.6)); const f = siatka(mergeGeometries(fr), std('#ece4d6', 1)); if (p.y1 === 0) o.add(f); else if (p.y1 === fo.y) { f.rotation.x = Math.atan2(p.y - p.y1, p.b); f.position.y = -1.2; o.add(f); }
  });

  // ---------- Coffee table, skateboard and snowboard
  const st = jakie('stolik')[0], [sx0, sx1, sz0, sz1] = brzegi(st); g.add(plyta(ksztalt(prostokat(sx0, sx1, sz0, sz1), 5), 3.4, st.y, dab, 0.8)); for (const [x, z] of [[171, 171], [344, 171], [171, 269], [344, 269]]) dodaj(siatka(new THREE.CylinderGeometry(3, 1.8, st.y - 3, 24), dab), x, (st.y - 3) / 2, z);
  { const o = new THREE.Group(), s = jakie('deskorolka')[0], dl = Math.hypot(s.b, 1); const obrys = ksztalt([[-s.a / 2, -dl / 2], [s.a / 2, -dl / 2], [s.a / 2, dl / 2], [-s.a / 2, dl / 2]], 9.5); o.add(plyta(obrys, 1.2, -0.12, orzech, 0.3)); const papier = siatka(new THREE.ShapeGeometry(ksztalt([[-s.a / 2 + 0.4, -dl / 2 + 0.4], [s.a / 2 - 0.4, -dl / 2 + 0.4], [s.a / 2 - 0.4, dl / 2 - 0.4], [-s.a / 2 + 0.4, dl / 2 - 0.4]], 9)).rotateX(Math.PI / 2).scale(1, 1, 1), new THREE.MeshStandardMaterial({ map: grip(), roughness: 1, side: THREE.DoubleSide }), false); papier.position.y = -0.04; papier.geometry.attributes.uv.array.forEach((w, i, t) => { t[i] = i % 2 ? w / dl + 0.5 : w / s.a + 0.5; }); o.add(papier);
    for (const z of [-22, 22]) { const os = siatka(new THREE.CylinderGeometry(0.8, 0.8, 17, 12).rotateZ(Math.PI / 2), std('#aeb3b8', 0.3, { metalness: 1 })); os.position.set(0, -4, z); o.add(os); for (const x of [-9, 9]) { const k = siatka(new THREE.CylinderGeometry(2.7, 2.7, 3.4, 26).rotateZ(Math.PI / 2), lakier('#c94f6d')); k.position.set(x, -4.2, z); o.add(k); } }
    o.rotation.set(-Math.atan2(s.y1 - s.y, s.b), s.kat, 0, 'YXZ'); o.position.set(s.x, (s.y + s.y1) / 2, s.z); g.add(o); }
  { const s = jakie('snowboard')[0], dl = s.b + 22, o = new THREE.Group(), geo = new THREE.PlaneGeometry(s.a, dl, 16, 80).rotateX(-Math.PI / 2), q = geo.attributes.position; for (let i = 0; i < q.count; i++) { const z = q.getZ(i), t = Math.abs(z) / (dl / 2), k = t > 0.8 ? Math.sqrt(Math.max(0.02, 1 - ((t - 0.8) / 0.2) ** 2)) : 1; q.setX(i, q.getX(i) * k * (0.94 + 0.06 * t)); q.setY(i, 0.1); } geo.computeVertexNormals();
    const mat = new THREE.MeshPhysicalMaterial({ map: snowboard(), roughness: 0.5, clearcoat: 0.3, side: THREE.DoubleSide }); o.add(siatka(geo, mat)); const sp = siatka(geo.clone().translate(0, -0.7, 0), std('#20242a', 0.4, { side: THREE.DoubleSide })); o.add(sp); o.rotation.y = s.kat; dodaj(o, s.x, s.y, s.z); }

  // ---------- Candles, watering can, leaves, cables with a power strip, lamp and floor plant
  TOR.swiece.forEach(({ x, z, r, h }, i) => { const geo = new THREE.LatheGeometry([v2(0, 0), v2(r, 0), v2(r, h - 0.6), v2(r - 0.5, h), v2(r - 1.1, h - 0.5), v2(0, h - 0.8)], 36); dodaj(siatka(geo, new THREE.MeshPhysicalMaterial({ color: ['#fff3dc', '#e58fa2', '#8fc3b5'][i], roughness: 0.45, clearcoat: 0.3, emissive: '#6b3a10', emissiveIntensity: 0.25 })), x, st.y, z); dodaj(siatka(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 8), czarny), x, st.y + h, z); for (let k = 0; k < 5; k++) { const a = k * 1.4 + i, dl = 3 + 6 * szum(k + i * 9), m = siatka(new THREE.CapsuleGeometry(0.5, dl, 6, 12), std(['#fff3dc', '#e58fa2', '#8fc3b5'][i], 0.4)); dodaj(m, x + Math.cos(a) * (r - 0.1), st.y + h - dl / 2 - 0.6, z + Math.sin(a) * (r - 0.1)); } });
  { const o = new THREE.Group(), m = lakier('#3f9ec4'); o.add(siatka(new THREE.LatheGeometry([v2(0, 0), v2(3.8, 0), v2(4, 0.5), v2(3.4, 9), v2(2.6, 9.4), v2(0, 9.4)], 32), m)); const d = siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0, 2.5, 3), v(0, 6, 6.5), v(0, 11.5, 9)]), 20, 0.8, 12), m); o.add(d); const u = siatka(new THREE.TorusGeometry(3.6, 0.5, 10, 26, Math.PI), m); u.rotation.set(0, Math.PI / 2, 0); u.position.y = 9; o.add(u); dodaj(o, 516, pa.y, 213).rotation.y = 0.2; }
  kableISprzety(g);
  dodaj(siatka(new THREE.LatheGeometry([v2(0, 0), v2(11.6, 0), v2(12, 0.8), v2(11, 2), v2(1.6, 2.8), v2(0, 2.8)], 48), mosiadz), 416, 0, 186); dodaj(siatka(new THREE.CylinderGeometry(1.1, 1.1, 150, 18), mosiadz), 416, 76, 186);
  dodaj(siatka(new THREE.CylinderGeometry(13, 24, 28, 48, 1, true), std('#f7e2b4', 0.9, { side: THREE.DoubleSide, emissive: '#ffcf7a', emissiveIntensity: 0.55 })), 416, 158, 186); dodaj(siatka(new THREE.SphereGeometry(4.4, 20, 14), std('#ffffff', 0.4, { emissive: '#fff0c8', emissiveIntensity: 2.4 }), false), 416, 154, 186);
  dodaj(siatka(new THREE.LatheGeometry([v2(0, 0), v2(3.6, 0), v2(5, 7), v2(4.4, 7), v2(3.6, 5.6), v2(0, 5.6)], 32), lakier('#c4553a')), 165, 0, 86); const kaktus = std('#4e8a4a', 0.85); dodaj(siatka(new THREE.CapsuleGeometry(2.3, 7, 10, 20), kaktus), 165, 10.6, 86); for (const s of [1, -1]) { const m = siatka(new THREE.CapsuleGeometry(1, 3, 8, 14), kaktus); m.rotation.z = s * 0.5; dodaj(m, 165 + s * 3, 12 + s, 86); } dodaj(siatka(new THREE.SphereGeometry(1, 16, 12), std('#ff5f8f', 0.7)), 165, 16.6, 86);
  // leaves that fell off the flowers
  { const s = new THREE.Shape(); s.moveTo(0, -1.7); s.quadraticCurveTo(1.15, -0.2, 0, 1.7); s.quadraticCurveTo(-1.15, -0.2, 0, -1.7); const geo = new THREE.ShapeGeometry(s, 8).rotateX(-Math.PI / 2), q = geo.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, 0.34 * Math.abs(q.getX(i)) + 0.12 * q.getZ(i) ** 2 * 0.4); geo.computeVertexNormals(); const pl = TOR.plamy.filter((p) => p.typ === 'liscie'), ile = pl.length * 34, m = new THREE.InstancedMesh(geo, std('#ffffff', 0.8, { side: THREE.DoubleSide }), ile), o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < ile; i++) { const p = pl[i % pl.length], a = szum(i) * 6.3, d = Math.sqrt(szum(i + 60)); o.position.set(p.x + Math.cos(a) * d * p.rx, (p.y ?? 0) + 0.07 + 0.3 * szum(i + 5), p.z + Math.sin(a) * d * p.rz); o.rotation.set((szum(i + 2) - 0.5) * 0.4, szum(i + 3) * 6.3, (szum(i + 4) - 0.5) * 0.4); o.scale.setScalar(0.7 + 0.8 * szum(i + 8)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(['#5d8f3e', '#8bab3f', '#d9a02e', '#c4553a', '#e58fa2'][i % 5])); }
    m.castShadow = m.receiveShadow = true; g.add(m); }

  barierki(g);

  // ---------- Pictures on the walls
  [[176, 168, 46, 34, 0, 0], [92, 176, 40, 52, 0, 1], [430, 172, 52, 38, 0, 2]].forEach(([x, y, sz, wy, , i]) => { pudlo(x - sz / 2 - 2, x + sz / 2 + 2, y - wy / 2 - 2, y + wy / 2 + 2, 0, 2.4, i % 2 ? mosiadz : orzech); dodaj(siatka(new THREE.PlaneGeometry(sz, wy), new THREE.MeshStandardMaterial({ map: pocztowka(i + 1), roughness: 0.7 }), false), x, y, 2.6); });
  // a soft shadow under the cat and the teddy, so that they are seen to lie on the sofa
  const plamaCienia = plotno(128, 128, (c) => { const n = c.createRadialGradient(64, 64, 4, 64, 64, 64); n.addColorStop(0, 'rgb(0 0 0 / .75)'); n.addColorStop(0.55, 'rgb(0 0 0 / .45)'); n.addColorStop(1, 'rgb(0 0 0 / 0)'); c.fillStyle = n; c.fillRect(0, 0, 128, 128); });
  for (const [x, z, a, b] of [[TOR.kot.x, TOR.kot.z - 1, 56, 31], [TOR.mis.x, TOR.mis.z - 2, 27, 26]]) { const c = new THREE.Mesh(new THREE.PlaneGeometry(a, b).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: plamaCienia, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); dodaj(c, x, so.y + 0.06, z); }
  const calosc = scal(g), m = mis(); m.position.set(TOR.mis.x, so.y, TOR.mis.z); m.rotation.y = 0.75; calosc.add(m); return calosc;
}

// ---------- Images drawn in code
const grip = () => plotno(128, 512, (c) => { c.fillStyle = '#1d1e21'; c.fillRect(0, 0, 128, 512); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgb(255 255 255 / ${0.05 + 0.13 * szum(i)})`; c.fillRect(szum(i + 1) * 128, szum(i + 2) * 512, 1, 1); } c.strokeStyle = '#e0a72e'; c.lineWidth = 6; for (const y of [150, 360]) { c.beginPath(); c.moveTo(20, y); c.lineTo(64, y - 34); c.lineTo(108, y); c.stroke(); } });
const snowboard = () => plotno(256, 1024, (c) => { const n = c.createLinearGradient(0, 0, 0, 1024); n.addColorStop(0, '#28306b'); n.addColorStop(0.5, '#c94f6d'); n.addColorStop(1, '#ffb03a'); c.fillStyle = n; c.fillRect(0, 0, 256, 1024); for (let r = 0; r < 4; r++) { c.fillStyle = ['#7f3f7e', '#5b3a78', '#3b3570', '#ffffff'][r]; c.beginPath(); c.moveTo(0, 1024); for (let x = 0; x <= 256; x += 32) c.lineTo(x, 700 + r * 70 - 90 * szum(x + r * 9)); c.lineTo(256, 1024); c.fill(); } c.fillStyle = '#fff3dc'; c.beginPath(); c.arc(128, 330, 66, 0, 7); c.fill(); kaczuszka(c, 128, 342, 1); c.save(); c.translate(128, 130); c.font = '900 52px system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('KWAK', 0, 0); c.restore(); });

// ---------- Gates: thread spools and fairy lights on a wire
export function bramkiZeSzpulek(H) {
  const g = new THREE.Group(), K = ['#e0453a', '#f2a51f', '#2f9e6b', '#2f78c4', '#e6639a'], o = new THREE.Object3D(), baza = new THREE.Object3D(); baza.add(o);
  const czesci = { rdzen: { geo: new THREE.LatheGeometry([v2(0, 0), v2(1.75, 0), v2(1.75, 0.5), v2(0.9, 0.9), v2(0.9, 3.3), v2(1.75, 3.7), v2(1.75, 4.2), v2(0, 4.2)], 28), mat: std('#dcb27a', 0.7), gdzie: [] }, nic: { geo: new THREE.CylinderGeometry(1.5, 1.5, 2.5, 24).translate(0, 2.1, 0), mat: std('#ffffff', 0.9), gdzie: [] }, przewod: { geo: new THREE.CylinderGeometry(0.14, 0.14, 1, 6), mat: std('#20503a', 0.6), gdzie: [] }, lampka: { geo: new THREE.SphereGeometry(0.62, 16, 12).scale(1, 1.6, 1).translate(0, -1, 0), mat: std('#ffffff', 0.3, { emissive: '#ffffff', emissiveIntensity: 0.08 }), gdzie: [] } };
  const poloz = (typ, x, y, sk = [1, 1, 1], rz = 0, kolor = '#ffffff') => { o.position.set(x, y, 0); o.scale.set(...sk); o.rotation.set(0, 0, rz); baza.updateMatrixWorld(true); czesci[typ].gdzie.push([o.matrixWorld.clone(), kolor]); };
  BRAMKI.forEach((b, nr) => {
    baza.position.set(b.x, b.y, b.z); baza.rotation.y = b.kat;
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) { poloz('rdzen', s * b.pol, i * 4.2, [1 - i * 0.08, 1, 1 - i * 0.08]); poloz('nic', s * b.pol, i * 4.2, [1 - i * 0.08, 1, 1 - i * 0.08], 0, K[(nr + i) % 5]); }
    const n = 10, p = (i) => { const t = i / n; return [-b.pol + 2 * b.pol * t, H - 1.4 + 1.4 * (2 * t - 1) ** 2]; };
    for (let i = 0; i < n; i++) { const [x0, y0] = p(i), [x1, y1] = p(i + 1); poloz('przewod', (x0 + x1) / 2, (y0 + y1) / 2, [1, Math.hypot(x1 - x0, y1 - y0) + 0.1, 1], Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2); if (i && Math.abs(x0) > 3.6) poloz('lampka', x0, y0, [1, 1, 1], 0, K[(i + nr) % 5]); }
  });
  for (const { geo, mat, gdzie } of Object.values(czesci)) { const m = new THREE.InstancedMesh(geo, mat, gdzie.length), c = new THREE.Color(); gdzie.forEach(([x, k], i) => { m.setMatrixAt(i, x); m.setColorAt(i, c.set(k)); }); m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}

// ---------- Objects that can be knocked over
export function ramka({ obraz }) { // the photo faces +z
  const g = new THREE.Group(), r = siatka(new THREE.BoxGeometry(10.4, 8.4, 0.7), std(['#c79a4b', '#f4efe6', '#23323f', '#c4553a'][obraz], 0.5)); r.position.y = 4.2; const f = siatka(new THREE.PlaneGeometry(8.8, 6.6), new THREE.MeshPhysicalMaterial({ map: pocztowka(obraz), roughness: 0.15, clearcoat: 1 }), false); f.position.set(0, 4.2, 0.37); const n = siatka(new THREE.BoxGeometry(1.6, 6, 0.3), std('#6b4a30', 0.8)); n.position.set(0, 2.9, -1.3); n.rotation.x = 0.38; g.add(r, f, n); g.userData.noga = n; return g;
}
export function figurka({ wzor }) { // a porcelain flamingo on one leg or an elephant
  if (wzor === 'slon') return slon();
  const g = new THREE.Group(), p = new THREE.MeshPhysicalMaterial({ color: '#ff8fae', roughness: 0.12, clearcoat: 1 }), z = std('#d9a94a', 0.25, { metalness: 1 }), c = std('#1d1e21', 0.3);
  const d = (geo, m, x, y, zz) => { const o = siatka(geo, m); o.position.set(x, y, zz); g.add(o); return o; };
  d(new THREE.CylinderGeometry(2.5, 2.8, 0.9, 32), z, 0, 0.45, 0); d(new THREE.CylinderGeometry(0.22, 0.26, 6.2, 12), p, 0.1, 3.8, 0); d(new THREE.SphereGeometry(1, 32, 22).scale(1.7, 1.45, 2.5), p, 0, 7.6, 0); d(new THREE.ConeGeometry(1, 2.4, 20).rotateX(-Math.PI / 2 - 0.3), p, 0, 7.6, -2.9);
  const n = siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0, 0, 0), v(0, -1.4, 1.2), v(0, -2.2, 0.4)]), 14, 0.2, 8), p); n.position.set(0.5, 6.6, 0.4); g.add(n); g.add(siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0, 8, 1.9), v(0, 9.4, 3.3), v(0, 11, 2.5), v(0, 12.4, 1.9), v(0, 13.3, 2.8)]), 30, 0.52, 14), p));
  d(new THREE.SphereGeometry(0.95, 22, 16), p, 0, 13.4, 3); const b = d(new THREE.ConeGeometry(0.42, 1.8, 14).rotateX(Math.PI / 2 + 0.75), c, 0, 12.8, 4.15); b.scale.x = 0.8; for (const s of [1, -1]) d(new THREE.SphereGeometry(0.16, 10, 8), c, s * 0.78, 13.7, 3.4); return g;
}
export function wazon({ kolor }) {
  const g = new THREE.Group(), k = ['#2f78c4', '#f2a51f', '#c94f6d'][kolor], m = new THREE.MeshPhysicalMaterial({ color: k, roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide });
  g.add(siatka(new THREE.LatheGeometry([v2(0, 0), v2(1.9, 0), v2(2.6, 1), v2(3.2, 4), v2(2.7, 7), v2(1.5, 9.4), v2(1.5, 10.4), v2(2, 11)], 40), m)); for (const y of [3, 5]) { const o = siatka(new THREE.TorusGeometry(y === 3 ? 3 : 3.08, 0.16, 8, 40).rotateX(Math.PI / 2), std('#fff8ea', 0.4)); o.position.y = y; g.add(o); }
  const kw = new THREE.Group(); for (let i = 0; i < 7; i++) { const a = i * 2.4, s = i ? 2.6 + 1.6 * szum(i + kolor) : 0, h = 16 + 5 * szum(i * 3 + kolor); kw.add(siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0, 8, 0), v(Math.cos(a) * s * 0.4, 13, Math.sin(a) * s * 0.4), v(Math.cos(a) * s, h, Math.sin(a) * s)]), 10, 0.16, 6), std('#4e8a3f', 0.8))); const f = kwiat(['#e0453a', '#ffd84d', '#ffffff', '#e6639a', '#f2772f'][(i + kolor) % 5]); f.position.set(Math.cos(a) * s, h, Math.sin(a) * s); f.rotation.set(Math.sin(a) * 0.5, a, -Math.cos(a) * 0.5); kw.add(f); }
  g.add(scal(kw)); g.userData.plyn = g.children.at(-1); return g;
}
function kwiat(kolor) { const g = new THREE.Group(), m = lakierMat(kolor); for (let i = 0; i < 7; i++) { const p = siatka(new THREE.SphereGeometry(1, 12, 8).scale(0.95, 0.24, 0.5).translate(1.05, 0.12, 0), m); p.rotation.y = (i / 7) * Math.PI * 2; g.add(p); } g.add(siatka(new THREE.SphereGeometry(0.62, 14, 10), lakierMat('#8a5520'))); return g; }
const PLATKI = ['#e0453a', '#ffd84d', '#ffffff', '#e6639a', '#f2772f'];
export function lezaceKwiaty(scena) { // stems, leaves and heads drawn together for all scattered flowers
  const ILE = 24, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), GORA = v(0, 1, 0), OSZ = v(0, 0, 1), a = v(0, 0, 0), b = v(0, 0, 0), kolor = new THREE.Color();
  const platki = mergeGeometries(Array.from({ length: 7 }, (_, i) => new THREE.SphereGeometry(1, 12, 8).scale(1, 0.2, 0.52).translate(1.15, 0.12, 0).rotateY((i / 7) * Math.PI * 2)));
  const zrob = (geo, mat, ile) => { const m = new THREE.InstancedMesh(geo, mat, ile); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scena.add(m); return m; };
  const zielen = new THREE.MeshPhysicalMaterial({ color: '#4e8a3f', roughness: 0.55, clearcoat: 0.3 }), lodygi = zrob(new THREE.CapsuleGeometry(0.2, 1, 4, 8).rotateX(Math.PI / 2), zielen, ILE * 3), listki = zrob(new THREE.SphereGeometry(1, 12, 8).scale(0.55, 0.1, 1.5).translate(0.5, 0.05, 1.2), zielen, ILE);
  const glowki = zrob(platki, new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.6, clearcoat: 0.2 }), ILE), srodki = zrob(new THREE.SphereGeometry(0.66, 14, 10).translate(0, 0.2, 0), lakierMat('#8a5520'), ILE), wszystkie = [lodygi, listki, glowki, srodki];
  return (kwiaty) => {
    const ile = Math.min(ILE, kwiaty.length); lodygi.count = ile * 3; listki.count = glowki.count = srodki.count = ile;
    for (let i = 0; i < ile; i++) {
      const f = kwiaty[i], w = f.w, luk = Math.min(1.6, Math.max(0, KWIAT.odcinek * 3 - Math.hypot(w[3].x - w[0].x, w[3].z - w[0].z))) * (1 - f.zgniot), wys = (k) => f.y + 0.25 + [0, 0.7, 1.1, 2.6][k] * (0.35 + luk * (k < 3 ? 1 : 0)) * (k ? 1 - 0.8 * f.zgniot : 1); // a bent stem bulges upwards
      for (let k = 0; k < 3; k++) { a.set(w[k].x, wys(k), w[k].z); b.set(w[k + 1].x, wys(k + 1), w[k + 1].z); const d = a.distanceTo(b); q.setFromUnitVectors(OSZ, b.clone().sub(a).normalize()); lodygi.setMatrixAt(i * 3 + k, m4.compose(a.clone().lerp(b, 0.5), q, v(1, 1, d))); if (k === 1) listki.setMatrixAt(i, m4.compose(a, f.nr % 2 ? q : q.multiply(q2.setFromAxisAngle(OSZ, Math.PI * 0.85)), v(1, 1, 1))); }
      const kat = Math.atan2(w[3].x - w[2].x, w[3].z - w[2].z), pochyl = 0.95 * (1 - f.zgniot); q.setFromAxisAngle(GORA, kat).multiply(q2.setFromAxisAngle(v(1, 0, 0), pochyl)).multiply(q2.setFromAxisAngle(GORA, f.nr * 1.3)); // stands sideways, and lies flat when squashed
      b.set(w[3].x, wys(3) + 0.1 + 0.25 * (1 - f.zgniot), w[3].z); m4.compose(b, q, v(1 + 0.18 * f.zgniot, 1 - 0.6 * f.zgniot, 1 + 0.18 * f.zgniot)); glowki.setMatrixAt(i, m4); srodki.setMatrixAt(i, m4); glowki.setColorAt(i, kolor.set(PLATKI[f.kolor]));
    }
    for (const m of wszystkie) m.instanceMatrix.needsUpdate = true; if (glowki.instanceColor) glowki.instanceColor.needsUpdate = true;
  };
}
export function klebek() { // ball of yarn, radius 1
  const g = new THREE.Group(), kula = new THREE.Group(), mat = std('#ffffff', 1), geo = [new THREE.SphereGeometry(0.9, 28, 20)]; for (let i = 0; i < 34; i++) geo.push(new THREE.TorusGeometry(0.93 - 0.02 * szum(i), 0.07, 6, 40).rotateX(szum(i) * 6.3).rotateY(szum(i + 7) * 6.3).rotateZ(szum(i + 3) * 6.3)); kula.add(siatka(mergeGeometries(geo.map((x) => x.toNonIndexed())), mat)); g.add(kula); g.userData = { kula }; return g;
}
export function odkurzacz() { // robot vacuum, drives facing +z
  const g = new THREE.Group(), kula = new THREE.Group(), R = 8.5, d = (geo, m, x, y, z) => { const o = siatka(geo, m); o.position.set(x, y - R, z); kula.add(o); return o; };
  d(new THREE.LatheGeometry([v2(0, 0.6), v2(R - 0.6, 0.6), v2(R, 1.4), v2(R, 4), v2(R - 0.8, 5), v2(0, 5.3)], 56), lakier('#f4efe6'), 0, 0, 0); d(new THREE.CylinderGeometry(R + 0.25, R + 0.25, 2, 40, 1, true, -1.2, 2.4), std('#30343a', 0.6, { side: THREE.DoubleSide }), 0, 2.8, 0); d(new THREE.CylinderGeometry(2.6, 2.6, 1.6, 30), std('#30343a', 0.4), 0, 5.8, -1);
  for (const s of [1, -1]) d(new THREE.CylinderGeometry(0.75, 0.75, 0.3, 20), std('#6be0ff', 0.3, { emissive: '#36c8ff', emissiveIntensity: 1.8 }), s * 2.4, 5.2, 5); d(new THREE.TorusGeometry(1.5, 0.22, 8, 18, Math.PI).rotateX(-Math.PI / 2), std('#36c8ff', 0.3, { emissive: '#36c8ff', emissiveIntensity: 1 }), 0, 5.2, 5.7).rotation.y = Math.PI; g.add(kula); g.userData = { kula }; return g;
}

// ---------- Commentator on the television
const TEKSTY = {
  start: ['Ruszyli! Stawka walczy o komodę!'], bas: ['Co za bas! Trzęsie się cała szafka!', 'Basista znowu zapomniał, że mamy wyścig!'], podloga: ['Auć! Parkiet dziś wyjątkowo twardy!', 'Skok z mebla. Styl ładny, lądowanie gorsze.'], kot: ['Kot otworzył oko. Zapadła cisza.', 'Prosimy nie budzić sędziego!'], wazon: ['I po bukiecie! Babcia nie będzie zadowolona.', 'Kwiaty dla zwycięzcy? Trochę za wcześnie.'],
  lapa: ['Kot włącza się do wyścigu! Co za uderzenie!', 'Łapa, proszę państwa! Czysty prawy sierpowy!'], skokPoduszka: ['Prosto z poduszki w powietrze!'], figurka: ['Figurka pada! Sędzia nie widzi faulu!'], chwianie: ['Figurka się chwieje, ale stoi!'], ramka: ['Kaczki spadły z komody. Znowu.'], zgarniecie: ['Kot zgarnia zawodników jak klocki!', 'Ogon w akcji! To się nazywa zamiatanie!'], kabel: ['Uwaga na kable! To nie są progi zwalniające!'], okrazenie: ['Kolejne okrążenie za nami!'], pominiety: ['Pomylił bramkę! Mapa była na stole!'], meta: ['META! Kwak, co za wyścig!'], uderzenie: ['Bum! Lakier będzie do poprawki.'],
};
const NUDA = ['Świetna pogoda na wyścig po meblach.', 'Przypominamy: na sofie nie jemy.', 'W przerwie prognoza: w salonie bez wiatru.'];

export function ruchomySalon(scena) {
  const soundbar = TOR.soundbar, ekran = Object.assign(document.createElement('canvas'), { width: 640, height: 360 }), c = ekran.getContext('2d'), tex = new THREE.CanvasTexture(ekran); tex.colorSpace = THREE.SRGBColorSpace;
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(140, 79), new THREE.MeshBasicMaterial({ map: tex, color: '#d0d0d0' })); tv.position.set(286, soundbar.y + 50.5, 7.6); scena.add(tv);
  let tekst = NUDA[0], doKiedy = 0, ostatnio = -9, czas = 0;
  const rysuj = (t) => {
    c.fillStyle = '#5aa55a'; c.fillRect(0, 0, 640, 360); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#63b063' : '#58a158'; c.fillRect(i * 80, 0, 80, 360); }
    c.lineCap = 'round'; const tor = () => { c.beginPath(); c.ellipse(330, 165, 230, 100, 0, 0, 7); c.stroke(); }; c.strokeStyle = '#fff'; c.lineWidth = 66; tor(); c.strokeStyle = '#4a4d55'; c.lineWidth = 56; tor(); c.setLineDash([16, 20]); c.strokeStyle = '#ffd84d'; c.lineWidth = 3; tor(); c.setLineDash([]);
    ['#c4120c', '#00939c', '#f2b705', '#0b4fd0'].forEach((k, i) => { const a = t * (0.9 + 0.05 * i) + i * 0.5, r = i % 2 ? 1.05 : 0.95, x = 330 + Math.cos(a) * 230 * r, y = 165 + Math.sin(a) * 100 * r; c.save(); c.translate(x, y); c.rotate(Math.atan2(Math.cos(a) * 100, -Math.sin(a) * 230)); c.fillStyle = 'rgb(0 0 0 / .3)'; c.fillRect(-15, -5, 34, 20); c.fillStyle = k; c.beginPath(); c.roundRect(-18, -9, 36, 18, 6); c.fill(); c.fillStyle = '#17222b'; c.fillRect(-4, -7, 11, 14); c.restore(); });
    c.fillStyle = '#d6352b'; c.beginPath(); c.roundRect(16, 14, 108, 32, 6); c.fill(); c.fillStyle = '#fff'; c.font = '800 19px system-ui, sans-serif'; c.textAlign = 'left'; c.fillText('NA ŻYWO', 27, 37);
    c.fillStyle = '#1c2a38'; c.fillRect(0, 276, 640, 84); c.fillStyle = '#ffd84d'; c.fillRect(0, 272, 640, 5); kaczuszka(c, 62, 312 + (t < doKiedy ? 3 * Math.sin(t * 22) : 0), 0.95, 'sluchawki'); c.fillStyle = '#ffd84d'; c.font = '800 16px system-ui, sans-serif'; c.fillText('KOMENTUJE: RED. KWACZYŃSKI', 132, 298); c.fillStyle = '#fff'; c.font = '700 24px system-ui, sans-serif'; c.fillText(tekst, 132, 334, 492); tex.needsUpdate = true;
  };
  rysuj(0);
  // speaker cones and the bass wave
  const guma = std('#0f1012', 0.5), stozek = std('#c9ced3', 0.35, { metalness: 0.6 }), membrany = soundbar.glosniki.map((x) => { const o = new THREE.Group(); o.add(siatka(new THREE.CylinderGeometry(3.3, 3.3, 0.5, 32).rotateX(Math.PI / 2), guma), siatka(new THREE.SphereGeometry(2.3, 26, 14, 0, 7, 0, 1.1).rotateX(Math.PI / 2).translate(0, 0, -0.9), stozek)); o.position.set(x, soundbar.y + 3.8, 24.1); scena.add(o); return o; });
  const fale = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 48, Math.PI), new THREE.MeshBasicMaterial({ color: '#d6f4ff', transparent: true, depthWrite: false })); m.rotation.set(Math.PI / 2, 0, 0); m.visible = false; m.renderOrder = 180; scena.add(m); return m; });
  // keys: the white ones go down under the wheels
  const kl = jakie('klawisze')[0], pianino = new THREE.Group(), dl = Math.hypot(kl.b, kl.y1 - kl.y), sz = dl / KLAWISZY; pianino.rotation.set(-Math.atan2(kl.y1 - kl.y, kl.b), kl.kat, 0, 'YXZ'); pianino.position.set(kl.x, (kl.y + kl.y1) / 2, kl.z); scena.add(pianino);
  { const o = siatka(new THREE.BoxGeometry(kl.a + 1, 3.2, dl), lakier('#23262c')); o.position.y = -2.1; pianino.add(o); for (const s of [1, -1]) { const b = siatka(new THREE.BoxGeometry(1.4, 1.5, dl), lakier('#c94f6d')); b.position.set(s * (kl.a / 2 + 0.6), -0.4, 0); pianino.add(b); } }
  const biale = std('#fdfbf4', 0.25), czarne = std('#15161a', 0.3), klawisze = Array.from({ length: KLAWISZY }, (_, i) => { const m = siatka(new THREE.BoxGeometry(kl.a - 0.8, 0.8, sz - 0.18), biale); m.position.set(0, -0.42, -dl / 2 + (i + 0.5) * sz); if (![2, 6].includes(i % 7)) { const k = siatka(new THREE.BoxGeometry(10, 0.12, sz * 0.52), czarne); k.position.set(-7, 0.42, sz / 2); m.add(k); } pianino.add(m); return m; });
  // open book: the pages ripple when a car drives over them
  const ot = jakie('otwarta')[0], ksiega = new THREE.Group(); ksiega.position.set(ot.x, ot.y, ot.z); ksiega.rotation.y = ot.kat; scena.add(ksiega); { const o = siatka(new THREE.BoxGeometry(ot.a + 1.4, 0.6, ot.b + 0.6), lakierMat('#2f6d73')); o.position.y = -4.6; const b = siatka(new THREE.BoxGeometry(ot.a, 4, ot.b - 0.6), KARTKI()); b.position.y = -2.3; ksiega.add(o, b); }
  const strona = plotno(512, 512, (x) => { x.fillStyle = '#f7edd6'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#5a5048'; for (const o of [30, 280]) { x.font = '800 24px Georgia, serif'; x.fillText(o < 99 ? 'Rozdział 7' : 'O krok od', o, 50); for (let i = 0; i < 20; i++) if (o < 99 || i > 9) x.fillRect(o, 74 + i * 21, 202 - 60 * szum(i + o), 5); } kaczuszka(x, 380, 170, 1.4, 'kapelusz'); x.fillStyle = 'rgb(80 50 20 / .3)'; x.fillRect(253, 0, 6, 512); });
  const kartka = new THREE.PlaneGeometry(ot.a, ot.b - 0.6, 36, 24).rotateX(-Math.PI / 2), wierzch = siatka(kartka, new THREE.MeshStandardMaterial({ map: strona, roughness: 0.95, side: THREE.DoubleSide }), false); wierzch.position.y = 0.02; ksiega.add(wierzch); const wzorK = kartka.attributes.position.array.slice(); let fala = 0;
  // cat: tail, eyes and paw
  const kt = TOR.kot, kot = kotek(), ogon = ogonKota(kt.ogon.dl), krzywa = new THREE.CatmullRomCurve3(Array.from({ length: 11 }, () => v(0, 0, 0))); kot.g.position.set(kt.x, kt.y, kt.z + 1); scena.add(kot.g, ogon.m);
  const kwiaty = lezaceKwiaty(scena);
  let czujnosc = 0.62, spojrzenie = 0;
  // flames and wax
  const st = jakie('stolik')[0], plomien = std('#ffb648', 0.5, { emissive: '#ff8a1a', emissiveIntensity: 4.5 }), plomienie = TOR.swiece.map((s) => { const m = siatka(new THREE.SphereGeometry(0.6, 14, 12).scale(1, 2.3, 1), plomien, false); m.position.set(s.x, st.y + s.h + 1.9, s.z); scena.add(m); return m; });
  const woskMat = TOR.swiece.map((_, i) => new THREE.MeshPhysicalMaterial({ color: ['#fff3dc', '#e58fa2', '#8fc3b5'][i], roughness: 0.08, clearcoat: 1 })), woski = TOR.swiece.map((_, i) => { const m = siatka(new THREE.SphereGeometry(1, 40, 10, 0, 7, 0, Math.PI / 2), woskMat[i], false); scena.add(m); return m; });

  let lapaCzas = 0, lapaWys = 0, nadgarstek = 0, nadgarstekV = 0, ugiecie = 0, ugiecieV = 0, napiecie = 0;
  return {
    zdarzenie(typ) { const l = TEKSTY[typ]; if (!l || (czas < doKiedy - 2.2 && typ !== 'meta')) return; tekst = l[Math.floor(Math.random() * l.length)]; doKiedy = czas + 4; ostatnio = -9; },
    ustaw(s) {
      kwiaty(s.kwiaty); const n = s.niespodzianki; czas = s.czas; if (!n) return;
      if (czas > doKiedy + 7) { tekst = NUDA[Math.floor(Math.random() * NUDA.length)]; doKiedy = czas; }
      if (czas < ostatnio) { ostatnio = -9; doKiedy = 0; } if (czas - ostatnio > 0.12) { ostatnio = czas; rysuj(czas); }
      const { bas } = n; membrany.forEach((m, i) => { const moja = bas.nr === i, z = moja && bas.faza === 'drzy' ? (bas.mocny ? 0.55 : 0.32) * Math.sin(czas * 95) : moja && bas.faza === 'huk' ? 1.5 * bas.czas : 0.08 * Math.sin(czas * 14 + i); m.position.z = 24.1 + z; m.scale.setScalar(moja && bas.faza === 'drzy' ? 1.06 + 0.05 * Math.sin(czas * 70) : 1); });
      fale.forEach((m, i) => { const t = bas.faza === 'huk' ? (0.5 - bas.czas) / 0.42 - i * 0.16 : -1; m.visible = t > 0 && t < 1; if (m.visible) { m.position.set(soundbar.glosniki[bas.nr], soundbar.y + 1.2 + i, 24); m.scale.set(6 + 22 * t, 4 + 30 * t, bas.mocny ? 9 : 6); m.material.opacity = (bas.mocny ? 0.8 : 0.45) * (1 - t); } });
      klawisze.forEach((m, i) => { m.position.y = -0.42 - 0.35 * Math.max(0, 1 - (czas - n.klawisze[i]) / 0.25); });
      const na = [s, ...s.rywale].find((z) => z.p.pod === ot && !z.p.wLocie); fala += ((na ? 1 : 0) - fala) * 0.12;
      if (fala > 0.01) { const p = kartka.attributes.position; for (let i = 0; i < p.count; i++) { const x = wzorK[i * 3], z = wzorK[i * 3 + 2]; p.setY(i, 0.35 * fala * Math.abs(x / ot.a * 2) * Math.sin(z * 0.7 - czas * 17 + x * 0.2)); } p.needsUpdate = true; }
      const og = kt.ogon, k = kulkiOgona(n); krzywa.points[0].set(kt.x - 14, kt.y + 5, og.z + 2); krzywa.points[1].set(og.x, kt.y + 2.6, og.z); k.forEach((q, i) => krzywa.points[i + 2].set(q.x, kt.y + 2.1 + (n.ogon.faza === 'drga' && i > 5 ? (i - 5) * 0.9 : 0), q.z)); ogon.uloz(krzywa);
      // The eyes are always open, usually half closed. When the cat is watching, they grow large and follow the car. It blinks every few seconds.
      const patrzy = czas - n.kotPatrzy < 2.4, mruga = czas % 4.3 < 0.13, cel = patrzy ? 1 : 0.62; czujnosc += (cel - czujnosc) * 0.2; kot.powieki.forEach((m) => { m.rotation.x = mruga ? -0.25 : 0.3 + 0.75 * (czujnosc - 0.4); }); kot.dolne.forEach((m) => { m.rotation.x = mruga ? -0.25 : -0.4 - 0.4 * (czujnosc - 0.4); });
      const gx = s.p.x - (kt.x + 18), gz = s.p.z - (kt.z - 5), wzrok = Math.abs(s.p.y - kt.y) < 12 ? Math.max(-0.5, Math.min(0.5, Math.atan2(-gx, -gz) - kot.obrot)) : 0; spojrzenie += (wzrok - spojrzenie) * 0.12; kot.glowa.rotation.y = kot.obrot + spojrzenie * 0.5; kot.zrenice.forEach((m) => { m.rotation.y = spojrzenie * 0.5; m.userData.szer.value = 0.1 + 0.34 * (czujnosc - 0.62) / 0.38; });
      const l = gdzieLapa(n), zly = n.lapa.faza !== 'czeka'; kot.pysk.visible = zly; kot.g.scale.y = 1 + 0.012 * Math.sin(czas * 1.9); // breathes, and hisses before a strike
// Paw: before a strike it hangs loose from the wrist and trembles, on the swing the toes go up, and after the swat the foot bends and dents the sofa.
      const dt = Math.max(0, Math.min(0.05, czas - lapaCzas)), faza = n.lapa.faza, wys = 13 * l.unies, zamach = faza === 'macha' ? l.unies : 0, cofa = faza === 'cofa' ? Math.sin(Math.PI * l.wysun) : 0;
      if (dt) { if (lapaWys > 0.4 && wys <= 0.4 && faza !== 'cofa') ugiecieV += 9; lapaWys = wys; } lapaCzas = czas;
      for (let k = 0; k < 4; k++) { nadgarstekV += ((faza === 'szykuje' ? -0.95 * l.unies : zamach ? 0.55 * zamach : -0.5 * cofa) - nadgarstek) * 420 * dt / 4 - nadgarstekV * 24 * dt / 4; nadgarstek += nadgarstekV * dt / 4; ugiecieV += -ugiecie * 500 * dt / 4 - ugiecieV * 20 * dt / 4; ugiecie += ugiecieV * dt / 4; }
      napiecie += ((faza === 'szykuje' || faza === 'macha' ? 1 : faza === 'lezy' ? 0.35 + 0.35 * Math.max(0, Math.sin(czas * 7)) : 0) - napiecie) * Math.min(1, dt * 12);
      const drzy = faza === 'szykuje' ? l.unies : 0, lx = l.x - kt.x + 0.35 * drzy * Math.sin(czas * 11), lz = l.z - kt.z - 0.2, bx = l.bark.x - kt.x, bz = l.bark.z - kt.z + 7;
      kot.lapa.uloz({ x: lx, y: 3 + wys + 0.5 * drzy * Math.sin(czas * 7.3), z: lz, kat: Math.atan2(bx - lx, bz - lz) * 0.8, nadgarstek: Math.max(l.unies > 0.15 ? -0.9 : -0.1, Math.min(0.7, nadgarstek)), bark: [bx, 8 + 3 * l.unies, bz], lokiec: 1.5 + 5 * l.unies, napiecie, splaszcz: Math.max(-0.1, Math.min(0.35, ugiecie)) });
      kot.g.rotation.x = -0.035 * l.wysun - 0.02 * l.unies; // when swatting, the whole cat leans after the paw
      plomienie.forEach((m, i) => { m.scale.set(1 + 0.1 * Math.sin(czas * 13 + i), 1 + 0.18 * Math.sin(czas * 9 + i * 2), 1); m.rotation.z = 0.12 * Math.sin(czas * 5 + i); });
      for (const q of s.plamy) if (q.swieca !== undefined) { const m = woski[q.swieca], r = 1 - Math.exp(-3 * (czas - q.od)); m.position.set(q.x, q.y, q.z); m.scale.set(q.rx * r, 0.28, q.rz * r); woskMat[q.swieca].roughness = q.typ === 'wosk' ? 0.05 : 0.4; }
    },
  };
}
