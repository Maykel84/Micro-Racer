// Laundry scattered on the floor: panties, boxers, socks, T-shirts and blouses with drawn patterns.
import * as THREE from './three.js';
import { siatka, std } from './kitchenFurniture.js';
import { nowePlotno } from './device.js';

// Outlines lie flat: x sideways, z down the garment. A third number marks a sharp corner, the other points are joined by a smooth curve.
const symetria = (prawa) => [...prawa, ...prawa.filter(([x]) => x > 0).map(([x, z, ostry]) => [-x, z, ostry]).reverse()]; // the second half mirrors the first
function wygladz(P) {
  const w = [], n = P.length;
  for (let i = 0; i < n; i++) {
    const [z, a, b, d] = [-1, 0, 1, 2].map((o) => P[(i + o + n) % n]), styczna = (p, q, r, ostry) => (ostry ? [r[0] - p[0], r[1] - p[1]] : [(r[0] - q[0]) / 2, (r[1] - q[1]) / 2]);
    const s = styczna(a, z, b, a[2]), e = b[2] ? [b[0] - a[0], b[1] - a[1]] : styczna(b, a, d);
    for (let k = 0; k < 7; k++) { const t = k / 7, t2 = t * t, t3 = t2 * t; w.push([0, 1].map((o) => (2 * t3 - 3 * t2 + 1) * a[o] + (t3 - 2 * t2 + t) * s[o] + (3 * t2 - 2 * t3) * b[o] + (t3 - t2) * e[o])); }
  }
  return w;
}
// Every garment has a back and a front. The back shows in the openings, so you see the inside and the waistband from the other side.
// miara = half width, wys = height of folds, grubosc = how raised the edges are, pas = width of the waistband, uchyl = how high the front lifts at the opening.
const KROJE = {
  majtki: {
    miara: 10.5, wys: 1.5, grubosc: 0.55, pas: 1.3, uchyl: 1.5, motyw: 2.9,
    przod: symetria([[0, -5.9], [5.5, -6.5], [10.2, -7.6, 1], [10.9, -4, 1], [7.4, -2.3], [4.6, 0.7], [3.3, 4.4], [3, 7.6, 1], [0, 8]]),
    tyl: symetria([[0, -8.1], [5.5, -8.1], [10.3, -7.8, 1], [11, -3.8, 1], [9, -0.4], [6.4, 3.3], [4.3, 6.2], [3, 7.7, 1], [0, 8.1]]),
  },
  bokserki: {
    miara: 11.5, wys: 1.8, grubosc: 0.6, pas: 2, uchyl: 1.8, motyw: 3.4, nogawki: 6.4,
    przod: symetria([[0, -7.3], [5, -7.7], [9.4, -8.7, 1], [10.1, -1], [11.6, 7.4, 1], [6.4, 8.4], [1.4, 8.6, 1], [0.8, 5.6], [0, 3.8, 1]]),
    tyl: symetria([[0, -9.4], [5, -9.3], [9.5, -8.9, 1], [10.2, -1], [11.9, 8.2, 1], [6.4, 9.6], [1.2, 9.4, 1], [0.7, 5.6], [0, 3.9, 1]]),
  },
  skarpeta: {
    miara: 9.5, wys: 1.3, grubosc: 1.7, pas: 0, sciagacz: 4.4, uchyl: 1.3, motyw: 2.4,
    przod: [[-3.1, -9.2, 1], [0, -8.4], [3.1, -9.2, 1], [2.9, -3], [3.2, 1], [4.9, 3.6], [7.8, 5], [10, 7], [9.9, 9.6], [7.6, 11.1], [3, 11.2], [-0.8, 10.5], [-3.3, 8.2], [-3.9, 5], [-3, 1], [-2.8, -4]],
    tyl: [[-3.2, -9.4, 1], [0, -10.3], [3.2, -9.4, 1], [2.9, -5], [0, -4], [-2.8, -5]],
  },
  koszulka: {
    miara: 13.5, wys: 2.6, grubosc: 0.7, pas: 0, uchyl: 0.8, motyw: 4,
    przod: symetria([[0, -7.4], [2.3, -8.5], [3.6, -10.6, 1], [6.4, -10.7], [14, -6, 1], [11.4, -0.6, 1], [7.7, -3, 1], [7.5, 4], [8, 12, 1], [0, 12.5]]),
    tyl: symetria([[0, -9.8], [3.6, -10.8, 1], [6.4, -10.8], [14.2, -6, 1], [11.5, -0.2, 1], [7.7, -2.9, 1], [7.5, 4], [8, 12.4, 1], [0, 13.2]]),
  },
  bluzka: {
    miara: 13.5, wys: 2.4, grubosc: 0.7, pas: 0, uchyl: 0.9, motyw: 3.4,
    przod: symetria([[0, -5.2], [2.8, -7.2], [4.4, -11, 1], [8.4, -9.8], [11.6, -4], [14.6, 4.8, 1], [11, 6.4, 1], [8.6, 0.6], [7.2, -2.4, 1], [6.5, 3], [9.4, 11.4, 1], [0, 12.2]]),
    tyl: symetria([[0, -10], [4.4, -11.2, 1], [8.4, -9.9], [11.6, -4], [14.9, 5, 1], [11, 6.9, 1], [8.6, 0.6], [7.2, -2.3, 1], [6.5, 3], [9.4, 11.8, 1], [0, 12.9]]),
  },
};

// Patterns fit in a circle of radius 1.
const kolo = (c, x, y, r, kolor) => { c.fillStyle = kolor; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const wielokat = (c, kolor, ...p) => { c.fillStyle = kolor; c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
const WZORY = {
  serduszka(c, i) { c.fillStyle = i % 2 ? '#ff7fa8' : '#e0214f'; c.beginPath(); c.moveTo(0, 0.85); c.bezierCurveTo(-1.5, -0.2, -0.75, -1.15, 0, -0.4); c.bezierCurveTo(0.75, -1.15, 1.5, -0.2, 0, 0.85); c.fill(); },
  kotki(c, i) {
    const k = ['#3a3a44', '#e58a3a', '#8d8f99'][i % 3]; for (const s of [-1, 1]) { wielokat(c, k, [s * 0.75, -0.95], [s * 0.78, 0], [s * 0.1, -0.5]); wielokat(c, '#ffb3c4', [s * 0.64, -0.7], [s * 0.64, -0.3], [s * 0.34, -0.48]); }
    c.fillStyle = k; c.beginPath(); c.ellipse(0, 0.1, 0.82, 0.7, 0, 0, 7); c.fill(); for (const s of [-1, 1]) { kolo(c, s * 0.32, 0, 0.19, '#fff'); kolo(c, s * 0.3, 0.02, 0.1, '#111'); }
    wielokat(c, '#ff8fa8', [-0.11, 0.24], [0.11, 0.24], [0, 0.37]); c.strokeStyle = '#fff'; c.lineWidth = 0.06; c.beginPath(); for (const s of [-1, 1]) for (const y of [0.24, 0.42]) { c.moveTo(s * 0.3, y * 0.6 + 0.15); c.lineTo(s * 0.95, y); } c.stroke();
  },
  traktorki(c, i) {
    const k = i % 2 ? '#d9372c' : '#2f8f3e'; c.fillStyle = k; c.fillRect(-0.25, -0.2, 1.1, 0.5); c.fillRect(-0.75, -0.85, 0.72, 1.1); c.fillStyle = '#cfeaf5'; c.fillRect(-0.62, -0.7, 0.46, 0.42); c.fillStyle = '#33363c'; c.fillRect(0.5, -0.75, 0.13, 0.58);
    kolo(c, -0.42, 0.38, 0.54, '#26282d'); kolo(c, -0.42, 0.38, 0.25, '#f5c531'); kolo(c, 0.62, 0.58, 0.34, '#26282d'); kolo(c, 0.62, 0.58, 0.15, '#f5c531');
  },
  donuty(c, i) {
    kolo(c, 0, 0, 0.95, '#d99a55'); kolo(c, 0, 0, 0.82, ['#ff8fc0', '#6b3a22', '#8fd8e8'][i % 3]); for (let n = 0; n < 11; n++) { c.save(); c.rotate(n * 0.571); c.translate(0.42 + (n % 3) * 0.12, 0); c.rotate(n * 1.9); c.fillStyle = ['#fff', '#ffe14d', '#4fc3f7', '#ff5252'][n % 4]; c.fillRect(-0.12, -0.04, 0.24, 0.08); c.restore(); }
    kolo(c, 0, 0, 0.29, '#c98440'); c.save(); c.globalCompositeOperation = 'destination-out'; kolo(c, 0, 0, 0.23, '#000'); c.restore();
  },
  kaczuszki(c) { kolo(c, -0.1, 0.35, 0.58, '#ffd02e'); kolo(c, 0.3, -0.35, 0.42, '#ffd02e'); wielokat(c, '#ffd02e', [-0.95, -0.05], [-0.3, 0.1], [-0.5, 0.6]); wielokat(c, '#f0762a', [0.65, -0.45], [1, -0.25], [0.62, -0.12]); kolo(c, 0.42, -0.45, 0.08, '#111'); },
  banany(c) { c.strokeStyle = '#ffd62e'; c.lineCap = 'round'; c.lineWidth = 0.42; c.beginPath(); c.arc(0.1, -0.6, 0.95, 0.5, 2.5); c.stroke(); kolo(c, 0.93, -0.16, 0.1, '#5a3a1a'); kolo(c, -0.68, -0.02, 0.1, '#5a3a1a'); },
  kropki(c) { kolo(c, 0, 0, 0.55, '#ffffff'); },
  gwiazdki(c) { wielokat(c, '#ffe066', ...Array.from({ length: 10 }, (_, k) => { const r = k % 2 ? 0.4 : 0.92, a = (k * Math.PI) / 5; return [Math.sin(a) * r, -Math.cos(a) * r]; })); },
};

const ramkaZ = (...obrysy) => { const xs = obrysy.flat().map((p) => p[0]), zs = obrysy.flat().map((p) => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; };
let splot = null; // small knit stitches, shared by all garments
function dzianina(obrazek) {
  if (splot) return splot;
  splot = obrazek(128, 128, (c) => { c.fillStyle = '#777'; c.fillRect(0, 0, 128, 128); c.lineWidth = 4; c.lineCap = 'round'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) for (const s of [-1, 1]) { c.strokeStyle = '#ddd'; c.beginPath(); c.moveTo(i * 16 + 8 + s * 5, j * 16 + 2); c.lineTo(i * 16 + 8 + s, j * 16 + 13); c.stroke(); } });
  splot.wrapS = splot.wrapT = THREE.RepeatWrapping; splot.repeat.set(9, 9); return splot;
}
const tkanina = (reszta) => new THREE.MeshPhysicalMaterial({ roughness: 0.95, sheen: 0.5, sheenRoughness: 0.6, vertexColors: true, side: THREE.DoubleSide, bumpScale: 0.6, ...reszta });

// Front: background, motifs in a checker layout, ribbed waistband, sewn trims and seams.
let szablon = null;
function material(rodzaj, kroj, obrys, ramka, kolor, wzor, dodatek, obrazek) {
  const [x0, x1, z0, z1] = ramka, S = 900 / Math.max(x1 - x0, z1 - z0), W = Math.round((x1 - x0) * S), H = Math.round((z1 - z0) * S);
  szablon ??= nowePlotno(112, 112); // one layer for all motifs: hundreds of separate ones were too much for a phone
  const mapa = obrazek(W, H, (c) => {
    c.fillStyle = kolor; c.fillRect(0, 0, W, H); c.save(); c.scale(S, S); c.translate(-x0, -z0);
    const m = kroj.motyw, linia = (punkty, szer, barwa, kreski = []) => { c.strokeStyle = barwa; c.lineWidth = szer; c.setLineDash(kreski); c.beginPath(); punkty.forEach(([x, z]) => c.lineTo(x, z)); c.stroke(); c.setLineDash([]); };
    if (wzor === 'paski') { c.fillStyle = dodatek; for (let z = z0; z < z1; z += 2.6) c.fillRect(x0, z, x1 - x0, 1.3); }
    else for (let r = 0, i = 0, z = z0 + kroj.pas + m * 0.7; z < z1 + m; z += m, r++) for (let x = x0 + (r % 2 ? m * 0.55 : 0); x < x1 + m; x += m * 1.1, i++) {
      const w = szablon.getContext('2d'); w.setTransform(1, 0, 0, 1, 0, 0); w.clearRect(0, 0, 112, 112); w.translate(56, 56); w.scale(52, 52); WZORY[wzor](w, i + r); // a separate layer, so that the doughnut hole does not cut out the background
      c.save(); c.translate(x, z); c.rotate(0.22 * Math.sin(i * 2.3)); c.drawImage(szablon, -m * 0.4, -m * 0.4, m * 0.8, m * 0.8); c.restore();
    }
    const gora = obrys.filter(([x, z]) => z < z0 + 2.6 && Math.abs(x) < (rodzaj === 'majtki' ? 10.4 : 9.6)).sort((a, b) => a[0] - b[0]), szew = 'rgb(0 0 0 / .28)', brzeg = (sz, ile) => { linia([...obrys, obrys[0]], sz, dodatek); linia([...obrys.map(([x, z]) => [x * (1 - ile / 12), z]), [obrys[0][0] * (1 - ile / 12), obrys[0][1]]], 0.1, szew, [0.45, 0.3]); };
    const gumka = (sz) => { linia(gora, sz * 2, dodatek); c.globalAlpha = 0.5; for (let x = x0; x < x1; x += 0.42) { const p = gora.reduce((a, b) => (Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a)); c.fillStyle = 'rgb(0 0 0 / .32)'; c.fillRect(x, p[1], 0.16, sz); } c.globalAlpha = 1; linia(gora.map(([x, z]) => [x, z + sz]), 0.12, szew); };
    if (rodzaj === 'skarpeta') { // cuff, heel and toes in the accent colour, with rows of stitches on the heels
      c.fillStyle = dodatek; c.fillRect(x0, z0, x1 - x0, kroj.sciagacz); c.beginPath(); c.ellipse(-3.9, 8, 4.4, 4.1, 0.5, 0, 7); c.fill(); c.beginPath(); c.moveTo(7.6, 3); c.quadraticCurveTo(5.6, 8, 6.4, 12); c.lineTo(12, 12); c.lineTo(12, 3); c.fill();
      c.fillStyle = 'rgb(0 0 0 / .16)'; for (let x = x0; x < x1; x += 0.62) c.fillRect(x, z0, 0.26, kroj.sciagacz); linia([[x0, z0 + kroj.sciagacz], [x1, z0 + kroj.sciagacz]], 0.14, szew);
      c.save(); c.beginPath(); c.ellipse(-3.9, 8, 4.4, 4.1, 0.5, 0, 7); c.clip(); for (let k = 0; k < 14; k++) linia([[-9 + k * 0.7, 13], [-3 + k * 0.7, 3]], 0.1, 'rgb(0 0 0 / .14)'); c.restore(); linia([[7.5, 3.4], [6.3, 7.5], [6.5, 11.6]], 0.12, szew, [0.3, 0.2]);
    } else if (rodzaj === 'majtki') { brzeg(1.5, 0.75); gumka(kroj.pas); linia([[-3.5, 4.6], [0, 4], [3.5, 4.6]], 0.14, szew); }
    else if (rodzaj === 'bokserki') {
      linia([[10.4, 0], [11.3, 7.6]], 0.12, szew); linia([[-12, 7.1], [-6.4, 7.7], [-1, 7.7]], 0.12, szew, [0.45, 0.3]); linia([[12, 7.1], [6.4, 7.7], [1, 7.7]], 0.12, szew, [0.45, 0.3]);
      linia([[0, -5.4], [0, 4]], 0.14, szew); linia([[2.3, -5.6], [2.2, -0.8], [0, 1.4]], 0.12, szew, [0.45, 0.3]); gumka(kroj.pas); linia(gora.map(([x, z]) => [x, z + 1]), 0.4, kolor);
    } else { linia(gora.filter(([x]) => Math.abs(x) < 4.5), 1.7, dodatek); linia([[x0, z1 - 1.6], [x1, z1 - 1.6]], 0.12, szew, [0.45, 0.3]); for (const s of [-1, 1]) linia(rodzaj === 'bluzka' ? [[s * 13.8, 3.6], [s * 10.6, 5.3]] : [[s * 13, -6.2], [s * 10.6, -1.4]], 0.12, szew, [0.45, 0.3]); }
    c.restore();
  });
  mapa.anisotropy = 16;
  return tkanina({ map: mapa, bumpMap: dzianina(obrazek) });
}

// One layer of fabric: rounded edges, soft folds and shadow in the hollows. wyzej(x, z) adds height at the openings.
function warstwa(O, ramka, n, s, { wys, grubosc, ziarno, dno, wyzej = () => 0, ciemno = 1 }) {
  const [x0, x1, z0, z1] = ramka, poz = [], uv = [], idx = [], jest = [], barwy = [];
  const wSrodku = (x, z) => { let w = false; for (let i = 0, j = O.length - 1; i < O.length; j = i++) { const [a, b] = O[i], [c, d] = O[j]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) w = !w; } return w; };
  const brzeg = (x, z) => { let naj = { d: 99 }; O.forEach((p, i) => { const q = O[(i + 1) % O.length], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))), bx = p[0] + t * dx, bz = p[1] + t * dz, d = Math.hypot(x - bx, z - bz); if (d < naj.d) naj = { d, x: bx, z: bz }; }); return naj; };
  const falda = (x, z, kat, gest, f) => { const u = x * Math.cos(kat) + z * Math.sin(kat), v = z * Math.cos(kat) - x * Math.sin(kat); return Math.abs(Math.sin(u * gest + 0.9 * Math.sin(v * 0.31 + f) + f)) ** 0.8; };
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    let x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * j) / n; const w = wSrodku(x, z), b = brzeg(x, z), d = w ? b.d : 0;
    if (!w) { x = b.x; z = b.z; } // a point outside the pattern is moved to the edge, which keeps the outline smooth
    const f = 0.5 * falda(x, z, ziarno, 0.3, ziarno * 2) + 0.32 * falda(x, z, ziarno + 1.1, 0.47, ziarno * 3) + 0.18 * falda(x, z, ziarno + 2.2, 0.95, ziarno), e = Math.min(1, d / Math.max(0.9, grubosc)), g = Math.min(1, d / 3.2), marszczy = g * g * (3 - 2 * g);
    jest.push(w); uv.push((x - x0) / (x1 - x0), 1 - (z - z0) / (z1 - z0)); poz.push(x * s, (dno + grubosc * Math.sqrt(1 - (1 - e) ** 2) + wys * marszczy * f + wyzej(x, z)) * s, z * s);
    const c = ciemno * (1 - 0.3 * marszczy * (1 - f) ** 1.5); barwy.push(c, c, c);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + 1, c = a + n + 1, d = c + 1; if (jest[a] || jest[b] || jest[c] || jest[d]) idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(barwy, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// r is half the width in centimetres.
export function ubranie(rodzaj, r, kolor, wzor, dodatek, ziarno, obrazek, wys = KROJE[rodzaj].wys) {
  const kroj = KROJE[rodzaj], przod = wygladz(kroj.przod), tyl = wygladz(kroj.tyl), ramka = ramkaZ(przod), s = r / kroj.miara, grupa = new THREE.Group();
  const szer = rodzaj === 'skarpeta' ? 3 : rodzaj === 'koszulka' ? 4 : rodzaj === 'bluzka' ? 4.6 : 10, gorny = (x) => przod.reduce((a, b) => (b[1] < 0 && Math.abs(b[0] - x) < Math.abs(a[0] - x) - 0.01 ? b : a), [99, 0])[1];
  const gory = Array.from({ length: 41 }, (_, i) => gorny(-szer + (szer * i) / 20)), gora = (x) => gory[Math.round(((x + szer) / szer) * 20)]; // edge of the opening at the top
  const wyzej = (x, z) => {
    let h = 0; if (Math.abs(x) < szer) { const d = z - gora(x), q = 1 - (x / szer) ** 2; h += kroj.uchyl * q * Math.exp(-Math.max(0, d) / 2.4) + (kroj.pas ? 0.1 * Math.sin(x * 5.5) * Math.exp(-Math.abs(d - kroj.pas) / 0.8) : 0); }
    if (kroj.nogawki) { const q = 1 - ((Math.abs(x) - kroj.nogawki) / 5) ** 2; if (q > 0) h += 1.3 * q * Math.exp(-Math.max(0, 8.4 - z) / 2.2); }
    return h;
  };
  // The back is smooth and lighter from the inside, with the same waistband at the edge.
  const ramkaT = ramkaZ(tyl), [a0, a1, b0, b1] = ramkaT, wnetrze = obrazek(256, 256, (c) => { c.fillStyle = kolor; c.fillRect(0, 0, 256, 256); c.fillStyle = 'rgb(255 255 255 / .35)'; c.fillRect(0, 0, 256, 256); c.scale(256 / (a1 - a0), 256 / (b1 - b0)); c.translate(-a0, -b0); c.strokeStyle = dodatek; c.lineWidth = rodzaj === 'skarpeta' ? 9 : 1.6; c.beginPath(); tyl.forEach(([x, z]) => c.lineTo(x, z)); c.closePath(); c.stroke(); if (kroj.pas) { c.fillStyle = dodatek; c.fillRect(a0, b0, a1 - a0, kroj.pas + 0.4); c.fillStyle = 'rgb(0 0 0 / .18)'; for (let x = a0; x < a1; x += 0.42) c.fillRect(x, b0, 0.16, kroj.pas + 0.4); } });
  grupa.add(siatka(warstwa(tyl, ramkaT, 26, s, { wys: 0.25, grubosc: 0.2, ziarno: ziarno + 5, dno: 0.05, ciemno: 0.82 }), tkanina({ map: wnetrze })));
  grupa.add(siatka(warstwa(przod, ramka, 78, s, { wys, grubosc: kroj.grubosc, ziarno, dno: 0.32, wyzej }), material(rodzaj, kroj, przod, ramka, kolor, wzor, dodatek, obrazek)));
  if (rodzaj === 'majtki') { // bow in the middle of the waistband
    const wstazka = std(dodatek, 0.7), y = 0.32 + kroj.grubosc + kroj.uchyl * 0.8, z = gora(0) + kroj.pas * 0.6, czesc = (geo, x, dz, obrot) => { const m = siatka(geo, wstazka); m.scale.setScalar(s); m.position.set(x * s, (y + 0.25) * s, (z + dz) * s); m.rotation.y = obrot; grupa.add(m); };
    for (const q of [-1, 1]) { czesc(new THREE.TorusGeometry(0.62, 0.2, 8, 20).rotateX(Math.PI / 2 - 0.4).scale(1.35, 1, 0.75), q * 0.85, -0.05, q * 0.3); czesc(new THREE.CapsuleGeometry(0.17, 1.1, 4, 8).rotateX(Math.PI / 2), q * 0.5, 0.75, q * 0.45); }
    czesc(new THREE.SphereGeometry(0.36, 14, 10), 0, 0, 0);
  }
  return grupa;
}
