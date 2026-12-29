// Living room details: rug, books with different covers, jump and tunnels, cables with devices, soundbar, cushion and mixed rails.
import { T } from './language.js';
import { chwost } from './cushions.js';
import * as THREE from './three.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { TOR } from './track.js';
import { siatka, std, lakier } from './kitchenFurniture.js';
import { v, v2, szum, plotno, kostka, powtarzaj, KARTKI, kaczuszka, pocztowka } from './drawings.js';

const poloz = (g, m, x = 0, y = 0, z = 0, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
const GORA = v(0, 1, 0), pamiec = {}, raz = (k, zrob) => (pamiec[k] ??= zrob());

// ---------- Rug with pile and tassels
export function dywan(g, map, tekstury) {
  const { x0, x1, z0, z1 } = TOR.dywan, a = x1 - x0, b = z1 - z0;
  const m = siatka(new THREE.PlaneGeometry(a, b).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map, normalMap: powtarzaj(tekstury.pled.normalMap, a / 22, b / 22), normalScale: v2(1.6, 1.6), roughness: 1, sheen: 0.6, sheenRoughness: 0.8 }), false); poloz(g, m, (x0 + x1) / 2, 0.05, (z0 + z1) / 2);
  const nitki = []; for (const [x, s] of [[x0, -1], [x1, 1]]) for (let i = 0; i < 100; i++) nitki.push(new THREE.CylinderGeometry(0.22, 0.1, 6, 5).rotateZ(Math.PI / 2).rotateY((szum(i + x) - 0.5) * 0.5).translate(x + s * 2.8, 0.16, z0 + 1.5 + (i * (b - 3)) / 99));
  g.add(siatka(mergeGeometries(nitki), std('#efe1c6', 1)));
}

// ---------- Covers: seven layouts on six materials, each different
const TYTULY = ['KOT I SPÓŁKA', 'SŁOWNIK KACZO-POLSKI', 'JAK NIE SPAŚĆ Z KOMODY', 'PRZEPISY NA POPCORN', 'TAJEMNICA PILOTA', 'ZAKRĘTY I ZAKRĘTASY', 'WIELKI ATLAS SOFY', 'GDZIE JEST SKARPETA?', 'ROBÓTKI NA DRUTACH', 'KTO ZJADŁ GUZIK?', 'HISTORIA KURZU', 'PORADNIK PASAŻERA'];
const AUTORZY = ['K. Waczyński', 'A. Mruczek', 'B. Szpulka', 'Z. Zakręt', 'O. Piórko'], BARWY = ['#b5402f', '#e0a72e', '#2f6d73', '#6d3b63', '#d9734a', '#3c5a8a', '#86a35a', '#23323f', '#e58fa2'];
const JASNE = ['#e0a72e', '#86a35a', '#e58fa2', '#d9734a'], CZAPKI = ['', 'okulary', 'czapka', 'kapelusz', 'beret'];
function faktura(c, rodzaj, H) { // leather, cloth, wrapping paper or smooth gloss
  if (rodzaj === 'skora') for (let i = 0; i < 2600; i++) { c.strokeStyle = i % 2 ? 'rgb(0 0 0 / .13)' : 'rgb(255 255 255 / .07)'; c.lineWidth = 2; c.beginPath(); c.arc(szum(i) * 512, szum(i + 3) * H, 3 + 5 * szum(i + 5), szum(i) * 6, szum(i) * 6 + 2.4); c.stroke(); }
  if (rodzaj === 'plotno') for (let i = 0; i < 512; i += 4) { c.fillStyle = i % 8 ? 'rgb(255 255 255 / .1)' : 'rgb(0 0 0 / .13)'; c.fillRect(i, 0, 2, H); c.fillRect(0, i, 512, 2); if (i + 512 < H) c.fillRect(0, i + 512, 512, 2); }
  if (rodzaj === 'pakowy') for (let i = 0; i < 3000; i++) { c.fillStyle = `rgb(${i % 3 ? '90 55 20' : '255 240 210'} / .2)`; c.fillRect(szum(i) * 512, szum(i + 4) * H, 2 + 9 * szum(i + 8), 1.5); }
}
const wiersze = (t, ile) => T(t).split(' ').reduce((l, s) => { if (l.length && (l.at(-1) + ' ' + s).length <= ile) l[l.length - 1] += ' ' + s; else l.push(s); return l; }, []);
function linieUkladanki(c, x, y, a, h, n, w) { // the cut of the picture into puzzle pieces
  c.strokeStyle = 'rgb(20 20 30 / .55)'; c.lineWidth = 2.5; const s = a / n, t = h / w;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= w; j++) { const px = x + i * s, py = y + j * t, k = (i + j) % 2 ? 1 : -1; if (i < n && j && j < w) { c.beginPath(); c.moveTo(px, py); c.lineTo(px + s * 0.38, py); c.arc(px + s * 0.5, py + k * s * 0.09, s * 0.14, k > 0 ? Math.PI * 1.2 : Math.PI * 0.8, k > 0 ? -0.2 * Math.PI : 0.2 * Math.PI, k > 0 ? true : false); c.lineTo(px + s, py); c.stroke(); } if (j < w && i && i < n) { c.beginPath(); c.moveTo(px, py); c.lineTo(px, py + t * 0.38); c.arc(px + k * t * 0.09, py + t * 0.5, t * 0.14, k > 0 ? -Math.PI * 0.7 : -Math.PI * 0.3, k > 0 ? Math.PI * 0.7 : -Math.PI * 0.7 + Math.PI * 2 - 0.0, k < 0); c.lineTo(px, py + t); c.stroke(); } }
}
// Returns the cover material. prop = length to width.
export function okladka(i, prop) {
  const kl = `${i} ${prop.toFixed(2)}`; if (pamiec[kl]) return pamiec[kl];
  const H = Math.round(512 * prop), uklad = i % 7, rodzaj = ['skora', 'lakier', 'plotno', 'lakier', 'pakowy', 'plotno', 'lakier'][uklad], tlo = rodzaj === 'pakowy' ? '#c79b63' : BARWY[(i * 4 + uklad) % BARWY.length], atr = rodzaj === 'pakowy' || JASNE.includes(tlo) ? '#23323f' : '#fbe9c4', tytul = TYTULY[(i * 5) % TYTULY.length], autor = AUTORZY[i % 5];
  const map = plotno(512, H, (c) => {
    c.fillStyle = tlo; c.fillRect(0, 0, 512, H); faktura(c, rodzaj, H); c.fillStyle = c.strokeStyle = atr;
    const napis = (x, y, szer, r, krój = 'Georgia, serif', wyr = 'center') => { const l = wiersze(tytul, 13); r = Math.min(r, (H * 0.4) / l.length); c.font = `900 ${r}px ${krój}`; c.textAlign = wyr; l.forEach((s, k) => c.fillText(s, x, y + r * 1.02 * (k + 0.8), szer)); return y + r * 1.02 * l.length; };
    const podpis = (x, y, wyr = 'center') => { c.font = 'italic 600 26px Georgia, serif'; c.textAlign = wyr; c.fillText(autor, x, y); };
    if (uklad === 0) { c.lineWidth = 7; c.strokeRect(22, 22, 468, H - 44); c.lineWidth = 2; c.strokeRect(36, 36, 440, H - 72); napis(256, 56, 400, 58); kaczuszka(c, 256, H - 90, Math.min(1.1, H / 420), CZAPKI[i % 5]); }
    if (uklad === 1) { c.drawImage(pocztowka(i % 4).image, 0, 0, 384, 250, 0, H * 0.3, 512, H * 0.7); c.fillStyle = atr; napis(28, 14, 450, 52, 'system-ui, sans-serif', 'left'); } // a photo over the whole lower part
    if (uklad === 2) { c.save(); c.translate(98, H - 24); c.rotate(-Math.PI / 2); c.font = `900 ${H < 460 ? 40 : 56}px Georgia, serif`; c.textAlign = 'left'; c.fillText(tytul, 0, 0, H - 50); c.restore(); c.fillRect(126, 24, 5, H - 48); c.beginPath(); c.arc(320, H * 0.45, Math.min(140, H * 0.36), 0, 7); c.fill(); kaczuszka(c, 320, H * 0.45, Math.min(1.7, H / 260), CZAPKI[(i + 2) % 5]); c.fillStyle = atr; podpis(320, H - 28); } // vertical title
    if (uklad === 3) { for (let k = -8; k < 14; k++) { c.fillStyle = k % 2 ? 'rgb(255 255 255 / .22)' : 'rgb(0 0 0 / .12)'; c.beginPath(); c.moveTo(k * 70, H); c.lineTo(k * 70 + 70, H); c.lineTo(k * 70 + 70 + H * 0.6, 0); c.lineTo(k * 70 + H * 0.6, 0); c.fill(); } c.fillStyle = atr; const y = napis(484, H * 0.42, 440, 60, 'system-ui, sans-serif', 'right'); podpis(484, Math.min(H - 20, y + 34), 'right'); kaczuszka(c, 110, 70, 1.1, CZAPKI[(i + 1) % 5]); } // diagonal stripes
    if (uklad === 4) { c.save(); c.translate(256, H * 0.5); c.rotate(-0.07); c.fillStyle = '#fffaf0'; c.fillRect(-170, -88, 340, 176); c.strokeStyle = '#d6352b'; c.lineWidth = 4; c.strokeRect(-160, -78, 320, 156); c.fillStyle = '#23323f'; c.font = '600 34px "Comic Sans MS", cursive, sans-serif'; c.textAlign = 'center'; wiersze(tytul, 15).forEach((s, k, l) => c.fillText(s.toLowerCase(), 0, (k - (l.length - 1) / 2) * 42 + 10, 290)); c.restore(); c.strokeStyle = '#a8763f'; c.lineWidth = 7; for (const x of [70, 442]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } } // notebook in grey paper
    if (uklad === 5) { for (let a = 0; a < 7; a++) for (let b = 0; b * 78 < H + 40; b++) { c.beginPath(); c.arc(a * 86 + (b % 2) * 43, b * 78, 17, 0, 7); c.fill(); } c.fillStyle = '#fff6e2'; c.fillRect(0, H * 0.32, 512, H * 0.36); c.fillStyle = '#23323f'; napis(256, H * 0.35, 470, Math.min(56, H * 0.14), 'system-ui, sans-serif'); } // dots and a title band
    if (uklad === 6) { c.drawImage(pocztowka((i + 2) % 4).image, 0, 0, 384, 250, 0, 0, 512, H); linieUkladanki(c, 0, 0, 512, H, 6, Math.max(3, Math.round(6 * prop))); c.fillStyle = '#d6352b'; c.beginPath(); c.arc(420, 76, 58, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '900 42px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('1000', 420, 78); c.font = '700 17px system-ui, sans-serif'; c.fillText('KAWAŁKÓW', 420, 100); } // puzzle box
  });
  return (pamiec[kl] = new THREE.MeshPhysicalMaterial({ map, roughness: { skora: 0.5, lakier: 0.3, plotno: 0.95, pakowy: 0.9 }[rodzaj], clearcoat: rodzaj === 'lakier' ? 0.7 : 0, bumpMap: rodzaj === 'lakier' ? null : map, bumpScale: 1.2, polygonOffset: true, polygonOffsetFactor: -1 }));
}
export const barwaOkladki = (i) => (i % 7 === 4 ? '#c79b63' : BARWY[(i * 4 + (i % 7)) % BARWY.length]);

// Magazines have different layouts too.
export const okladkaMagazynu = (i) => plotno(256, 384, (c) => {
  const [a, b, t] = [['#c94f6d', '#ffe08a', 'MOTORESZKA'], ['#2f78c4', '#ffffff', 'SOFA I MY'], ['#e0a72e', '#23323f', 'KOTY DZIŚ'], ['#2f9e6b', '#fff3dc', 'ŚWIAT PUZZLI']][i]; c.fillStyle = a; c.fillRect(0, 0, 256, 384);
  const tyt = (x, y, r, wyr = 'center', szer = 236) => { c.fillStyle = b; c.font = `900 ${r}px system-ui, sans-serif`; c.textAlign = wyr; c.fillText(t, x, y, szer); }, belki = (x, y, ile, dl) => { c.fillStyle = b; for (let k = 0; k < ile; k++) c.fillRect(x, y + k * 16, dl - 22 * (k % 3), 6); };
  if (i === 0) { c.fillStyle = b; c.beginPath(); c.arc(128, 210, 88, 0, 7); c.fill(); kaczuszka(c, 128, 214, 1.3, 'okulary'); tyt(128, 56, 38); belki(24, 318, 3, 200); }
  if (i === 1) { c.drawImage(pocztowka(2).image, 0, 0, 384, 250, 0, 0, 256, 220); belki(16, 246, 3, 120); tyt(240, 362, 44, 'right'); c.fillStyle = '#ffd84d'; c.beginPath(); c.arc(212, 48, 34, 0, 7); c.fill(); c.fillStyle = '#23323f'; c.font = '900 20px system-ui'; c.textAlign = 'center'; c.fillText('NOWE!', 212, 55); }
  if (i === 2) { c.save(); c.translate(52, 366); c.rotate(-Math.PI / 2); tyt(0, 0, 54, 'left', 346); c.restore(); c.fillStyle = b; c.beginPath(); c.arc(160, 170, 54, 0, 7); c.fill(); for (const s of [1, -1]) { c.beginPath(); c.moveTo(160 + s * 52, 160); c.lineTo(160 + s * 46, 86); c.lineTo(160 + s * 8, 122); c.fill(); c.fillStyle = '#ffd84d'; c.beginPath(); c.arc(160 + s * 20, 164, 10, 0, 7); c.fill(); c.fillStyle = b; } belki(90, 270, 5, 150); }
  if (i === 3) { c.drawImage(pocztowka(0).image, 0, 0, 384, 250, 16, 96, 224, 200); linieUkladanki(c, 16, 96, 224, 200, 5, 4); tyt(128, 70, 34); belki(16, 322, 2, 220); }
});

// ---------- A book lying open: two pages, spine in the middle along z. The pages drop only 2 mm towards the spine.
const strony = (i) => raz(`strony${i}`, () => new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, map: plotno(1024, 768, (c) => {
  c.fillStyle = '#f7edd6'; c.fillRect(0, 0, 1024, 768); const tekst = (x, y, ile, a = 420) => { c.fillStyle = 'rgb(70 60 50 / .75)'; for (let k = 0; k < ile; k++) c.fillRect(x, y + k * 24, a - 130 * szum(k + i * 9) * (k % 4 === 3 ? 1.6 : 0.2), 7); }, tyt = (t, x, y, r = 40) => { c.fillStyle = '#23323f'; c.font = `800 ${r}px Georgia, serif`; c.textAlign = 'left'; c.fillText(t, x, y, 420); };
  const obraz = (k, x, y, a, h) => { c.drawImage(pocztowka(k).image, 0, 0, 384, 250, x, y, a, h); c.strokeStyle = '#8a765c'; c.lineWidth = 3; c.strokeRect(x, y, a, h); };
  if (i === 0) { tyt('Rozdział 3: Rozbieg', 46, 74); tekst(46, 110, 25); obraz(1, 566, 50, 410, 300); tekst(566, 390, 13); }
  if (i === 1) { obraz(3, 46, 380, 420, 310); tekst(46, 60, 12); tyt('Jak latać autkiem', 566, 90, 44); tekst(566, 130, 24); }
  if (i === 2) { tyt('Mapa salonu', 60, 80, 50); c.strokeStyle = '#c4553a'; c.lineWidth = 14; c.setLineDash([34, 20]); c.beginPath(); c.moveTo(80, 640); c.bezierCurveTo(200, 120, 420, 700, 620, 300); c.bezierCurveTo(720, 100, 900, 300, 930, 620); c.stroke(); c.setLineDash([]); c.fillStyle = '#c4553a'; c.font = '900 90px system-ui'; c.textAlign = 'center'; c.fillText('×', 930, 670); kaczuszka(c, 760, 590, 1.8, 'kapelusz'); tekst(60, 110, 4, 300); }
  if (i === 3) { obraz(0, 40, 40, 944, 460); tekst(46, 540, 8); tekst(566, 540, 8); }
  c.fillStyle = '#8a765c'; c.font = '600 24px Georgia, serif'; c.textAlign = 'center'; c.fillText(`${40 + i * 38}`, 250, 750); c.fillText(`${41 + i * 38}`, 770, 750);
  const n = c.createLinearGradient(430, 0, 594, 0); n.addColorStop(0, 'rgb(80 50 20 / 0)'); n.addColorStop(0.5, 'rgb(80 50 20 / .5)'); n.addColorStop(1, 'rgb(80 50 20 / 0)'); c.fillStyle = n; c.fillRect(430, 0, 164, 768);
}) }));
export function otwartaKsiazka(a, b, gr, i, kolor) { // and across the spine, top at y = 0
  const o = new THREE.Group(), geo = new THREE.PlaneGeometry(a - 1, b - 1, 40, 1).rotateX(-Math.PI / 2), p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const t = Math.abs(p.getX(k)) / (a / 2); p.setY(k, 0.04 - 0.35 * Math.exp(-t * 14)); } geo.computeVertexNormals(); o.add(siatka(geo, strony(i), false));
  for (const s of [1, -1]) { const m = siatka(new THREE.BoxGeometry(a / 2 - 3.6, gr - 0.7, b - 1), raz('brzegKartek', () => new THREE.MeshStandardMaterial({ roughness: 1, map: plotno(64, 64, (c) => { c.fillStyle = '#efe4c9'; c.fillRect(0, 0, 64, 64); c.fillStyle = 'rgb(120 95 60 / .35)'; for (let k = 0; k < 64; k += 4) c.fillRect(0, k, 64, 1.5); }) }))); m.position.set(s * (a / 4 + 1.3), -gr / 2 + 0.28, 0); o.add(m); const w = siatka(new THREE.BoxGeometry(a / 2 - 0.1, 0.4, b), std(kolor, 0.55)); w.position.set(s * a / 4, -gr + 0.1, 0); o.add(w); }
  return o;
}
// Tunnel: a book standing like a tent, with curved covers and the spine on top.
function namiot(h, pol, dl, kolor) {
  const profil = (dx, dy) => Array.from({ length: 33 }, (_, i) => { const t = i / 16 - 1, w = Math.abs(t); return [Math.sign(t) * (pol - dx) * Math.min(1, w * 1.9) ** 0.75, (h - dy) * (1 - Math.max(0, (w - 0.12) / 0.88) ** 1.5)]; });
  const powloka = (d0, d1, b) => { const s = new THREE.Shape(), z = profil(d0, d0), w = profil(d1, d1).reverse(); [...z, ...w].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return toCreasedNormals(new THREE.ExtrudeGeometry(s, { depth: b, bevelEnabled: false, steps: 1 }).translate(0, 0, -b / 2), 0.6); };
  const o = new THREE.Group(); o.add(siatka(powloka(0, 0.35, dl), std(kolor, 0.5, { side: THREE.DoubleSide })), siatka(powloka(0.35, 0.95, dl - 1), std('#efe4c9', 1, { side: THREE.DoubleSide }))); return o;
}
export function skoczniaIKsiazki(g, pochylo, stos) {
  TOR.powierzchnie.filter((p) => p.typ === 'skocznia').forEach((p, i) => pochylo(p, (o, a, dl) => { if (!i) for (const s of [-1, 1]) { const k = otwartaKsiazka(a, dl / 2 - 0.2, 3, s < 0 ? 0 : 1, s < 0 ? '#c4553a' : '#2f6d73'); k.position.z = s * dl / 4; k.rotation.y = Math.PI; o.add(k); } else { const k = otwartaKsiazka(a, dl, 2.4, 3, '#6d3b63'); k.rotation.y = Math.PI; o.add(k); } }));
  const po = TOR.powierzchnie.find((p) => p.typ === 'pomost'); if (!po) return; poloz(g, otwartaKsiazka(po.a, po.b, 2, 2, '#e0a72e'), po.x, po.y, po.z);
  [[300, '#2f78c4'], [344, '#c94f6d']].forEach(([x, k]) => poloz(g, namiot(14.9, 11.6, 32, k), x, 0, 122)); stos(g, 322, 122, 0, 15, 16.5, 28, 77);
}

// ---------- Cables with plugs and the devices they lead to
const ekranik = (szer, wys, rysuj, moc = 0.8) => { const t = plotno(szer, wys, rysuj); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: moc, roughness: 0.15 }); };
export function kableISprzety(g) {
  const biel = lakier('#f4efe6'), czarny = std('#17181a', 0.45), grafit = lakier('#2a2d33'), chrom = std('#c9ced3', 0.25, { metalness: 1 }), KOLOR = { soundbar: '#1c1c1e', konsola: '#24262b', lampa: '#d9b45a', tablet: '#f4f0e8', 'stacja robota': '#e8e4dc', subwoofer: '#3a3d44', 'przedłużacz': '#c9542f' };
  const swieci = (k, m = 1.6) => std(k, 0.4, { emissive: k, emissiveIntensity: m }), { przedluzacz: l } = TOR;
  const wtyczka = (p, kat, mat) => { const o = new THREE.Group(); o.add(siatka(kostka(2.6, 2, 3.4, 0.7), mat)); poloz(g, o, p.x, p.y, p.z, kat); };
  for (const { od, punkty } of TOR.przewody) {
    const mat = std(KOLOR[od], 0.5), r = od === 'przedłużacz' ? 0.5 : 0.38, doSciany = punkty.at(-1)[0] > 540, P = punkty.map(([x, z, y]) => v(x, y + r, z)); if (doSciany) P[P.length - 1].set(547.4, 5, P.at(-1).z); if (od === 'subwoofer' || od === 'soundbar') P[0].y += 1.6; if (od === 'przedłużacz') P[0].y = 1.8;
    const k = new THREE.CatmullRomCurve3(P, false, 'centripetal'), dl = k.getLength(), geo = new THREE.TubeGeometry(k, Math.round(dl / 1.6), r, 8), q = geo.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < 0.02) q.setY(i, 0.02); g.add(siatka(geo, mat));
    if (doSciany) { const gn = siatka(kostka(9, 1, 9, 0.8).rotateZ(Math.PI / 2), biel); poloz(g, gn, 549.2, 5, P.at(-1).z); const w = siatka(new THREE.CylinderGeometry(1.7, 2, 2.6, 18).rotateZ(Math.PI / 2), mat); poloz(g, w, 547, 5, P.at(-1).z); } else if (od !== 'konsola') { const t = k.getTangent(1); const e = P.at(-1); wtyczka(v(e.x, 2.6, l.z), Math.atan2(t.x, t.z), mat); }
  }
  { const o = new THREE.Group(); o.add(siatka(kostka(28, 3, 6.4, 1.2), biel)); for (let i = 0; i < 5; i++) { const x = -10.5 + i * 4.8, k = siatka(new THREE.CylinderGeometry(1.9, 1.9, 0.12, 24), std('#d8d3c8', 0.6)); k.position.set(x, 3.02, 0); o.add(k); for (const d of [-0.6, 0.6]) { const z = siatka(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 8), czarny, false); z.position.set(x + d, 3.08, 0); o.add(z); } } const w = siatka(kostka(1.5, 0.7, 2.6, 0.3), swieci('#ff3a28')); w.position.set(12.6, 2.9, 0); o.add(w); poloz(g, o, l.x, 0, l.z); }
  { // subwoofer with a soft cone at the front
    const o = new THREE.Group(); o.add(siatka(kostka(20, 19.2, 18, 2.4).translate(0, 0.8, 0), new THREE.MeshPhysicalMaterial({ color: '#1f2126', roughness: 0.5, clearcoat: 0.25 }))); const m = (geo, mat, z) => { const q = siatka(geo.rotateX(Math.PI / 2), mat); q.position.set(0, 10.6, z); o.add(q); };
    m(new THREE.TorusGeometry(7, 0.5, 12, 48).rotateX(Math.PI / 2), chrom, 9.1); m(new THREE.LatheGeometry([v2(0, -0.6), v2(2, -0.7), v2(2.1, -1.4), v2(5.4, -0.2), v2(5.6, 0.5), v2(6.2, 0.7), v2(6.9, 0)], 48), std('#34373e', 0.7, { side: THREE.DoubleSide }), 9.2); m(new THREE.SphereGeometry(2.1, 28, 12, 0, 7, 0, 1.2).scale(1, 0.5, 1), chrom, 8.7); for (const x of [-8, 8]) for (const z of [-7, 7]) { const n = siatka(new THREE.CylinderGeometry(1, 0.8, 1.2, 14), czarny); n.position.set(x, 0.6, z); o.add(n); } poloz(g, o, 196, 0, 68); }
  { // games console on the cabinet and a gamepad on the rug
    const o = new THREE.Group(), y = TOR.soundbar.y; o.add(siatka(kostka(13, 19, 22, 2), biel)); const sr = siatka(kostka(5, 19.6, 22.4, 1), grafit); o.add(sr); const pas = siatka(new THREE.BoxGeometry(0.5, 15, 0.2), swieci('#36a8ff', 1.8)); pas.position.set(3.1, 10, 11.1); o.add(pas); const sz = siatka(new THREE.BoxGeometry(0.35, 8, 0.2), czarny); sz.position.set(0, 12, 11.3); o.add(sz); poloz(g, o, 359, y, 12);
    const p = new THREE.Group(); p.add(siatka(kostka(9.4, 2.2, 5.4, 1.6), biel)); for (const s of [1, -1]) { const u = siatka(new THREE.CapsuleGeometry(1.5, 3.4, 10, 18).rotateX(Math.PI / 2).rotateY(-s * 0.32), biel); u.position.set(s * 4.6, 1.4, 1.8); p.add(u); const g1 = siatka(new THREE.CylinderGeometry(0.95, 0.75, 0.8, 22), grafit); g1.position.set(s * 1.9, 2.6, 1.1); p.add(g1); } ['#e0453a', '#f2a51f', '#2f9e6b', '#2f78c4'].forEach((k, i) => { const b = siatka(new THREE.SphereGeometry(0.45, 14, 8).scale(1, 0.6, 1), lakier(k)); b.position.set(3.9 + Math.cos(i * 1.571) * 0.85, 2.25, -0.9 + Math.sin(i * 1.571) * 0.85); p.add(b); }); for (const r of [0, Math.PI / 2]) { const k = siatka(kostka(2.3, 0.35, 0.75, 0.15), grafit); k.position.set(-3.9, 2.1, -0.9); k.rotation.y = r; p.add(k); } poloz(g, p, 322, 0.1, 99, 0.15); }
  { // robot station
    const o = new THREE.Group(); o.add(siatka(kostka(14, 0.7, 9, 0.5), grafit)); const s = siatka(kostka(13, 9, 3, 1), biel); s.position.z = -3; o.add(s); const d = siatka(new THREE.CylinderGeometry(0.7, 0.7, 0.2, 18).rotateX(Math.PI / 2), swieci('#36c8ff')); d.position.set(0, 6.6, -1.4); o.add(d); for (const x of [-2, 2]) { const b = siatka(new THREE.BoxGeometry(1.6, 0.2, 2.6), chrom); b.position.set(x, 0.75, 1.6); o.add(b); } poloz(g, o, 250, 0, 62); }
  { // tablet with a paused cartoon
    const o = new THREE.Group(); o.add(siatka(kostka(11, 0.6, 16, 0.5), grafit)); const e = siatka(new THREE.PlaneGeometry(14.4, 9.6).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), ekranik(384, 256, (c) => { c.drawImage(pocztowka(3).image, 0, 0, 384, 250, 0, 0, 384, 256); c.fillStyle = 'rgb(0 0 0 / .45)'; c.beginPath(); c.arc(192, 118, 40, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(178, 94); c.lineTo(178, 142); c.lineTo(218, 118); c.fill(); c.fillRect(20, 228, 344, 6); c.fillStyle = '#d6352b'; c.fillRect(20, 228, 130, 6); }, 0.45), false); e.position.y = 0.64; o.add(e); poloz(g, o, 262, 0.05, 172, 0.5); }
}

// ---------- Soundbar: rounded body, mesh with holes, touch panel. livingRoom.js moves the cones.
export function soundbar(g, y) {
  const o = new THREE.Group(), DL = 128, W = 7.4, r = 2.4, s = new THREE.Shape(); s.moveTo(-5 + r, 0); s.lineTo(5 - 0.8, 0); s.quadraticCurveTo(5, 0, 5, 0.8); s.lineTo(5, W - r); s.quadraticCurveTo(5, W, 5 - r, W); s.lineTo(-5 + 1, W); s.quadraticCurveTo(-5, W, -5, W - 1); s.lineTo(-5, r); s.quadraticCurveTo(-5, 0, -5 + r, 0); // cross-section, front towards +
  const korpus = new THREE.MeshPhysicalMaterial({ color: '#1b1d21', roughness: 0.42, clearcoat: 0.35, metalness: 0.3 }), chrom = std('#aeb4ba', 0.22, { metalness: 1 });
  o.add(siatka(toCreasedNormals(new THREE.ExtrudeGeometry(s, { depth: DL - 5, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.4, bevelOffset: -0.4, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -(DL - 5) / 2).rotateY(-Math.PI / 2), 0.6), korpus));
  for (const x of [-1, 1]) { const k = siatka(toCreasedNormals(new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelThickness: 0.7, bevelSize: 0.5, bevelOffset: -0.4, bevelSegments: 5, curveSegments: 10 }).translate(0, 0, -0.8).rotateY(-Math.PI / 2), 0.6), chrom); k.position.x = x * (DL / 2 - 1.5); o.add(k); }
  const dziurki = plotno(64, 74, (c) => { c.fillStyle = '#5a5f67'; c.fillRect(0, 0, 64, 74); c.fillStyle = '#08090a'; for (const [x, yy] of [[0, 0], [64, 0], [32, 37], [0, 74], [64, 74]]) { c.beginPath(); c.arc(x, yy, 13, 0, 7); c.fill(); } }); dziurki.wrapS = dziurki.wrapT = THREE.RepeatWrapping; dziurki.repeat.set(118 / 0.62, 5 / 0.72);
  poloz(o, siatka(new THREE.PlaneGeometry(118, 4.6), new THREE.MeshStandardMaterial({ map: dziurki, bumpMap: dziurki, bumpScale: 2, metalness: 0.7, roughness: 0.45 }), false), 0, 3.2, 5.06);
  for (const yy of [0.75, 5.62]) poloz(o, siatka(new THREE.BoxGeometry(119, 0.16, 0.2), chrom, false), 0, yy, 5.05);
  for (const x of TOR.soundbar.glosniki) { poloz(o, siatka(new THREE.TorusGeometry(3.45, 0.24, 10, 48), chrom), x - 286, 3.8, 5.1); }
  for (const x of [-25, 25]) for (const d of [-9, 9]) { poloz(o, siatka(new THREE.TorusGeometry(1.35, 0.12, 8, 28), chrom), x + d, 3.2, 5.1); poloz(o, siatka(new THREE.SphereGeometry(0.95, 20, 10).scale(1, 1, 0.45), std('#d2b26a', 0.3, { metalness: 1 })), x + d, 3.2, 5.1); } // tweeters
  poloz(o, siatka(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshStandardMaterial({ map: plotno(360, 68, (c) => { c.fillStyle = '#d9dde1'; c.fillRect(0, 0, 360, 68); c.fillStyle = '#16181b'; c.font = '900 46px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('KWAKSOUND', 180, 51, 330); }), metalness: 0.6, roughness: 0.3 }), false), -25, 3.2, 5.12);
  poloz(o, siatka(new THREE.PlaneGeometry(9, 2), ekranik(288, 64, (c) => { c.fillStyle = '#05070a'; c.fillRect(0, 0, 288, 64); c.fillStyle = '#7fe3ff'; c.font = '700 44px ui-monospace, monospace'; c.textAlign = 'center'; c.fillText('BASS +9', 144, 48); }, 1.3), false), 25, 3.2, 5.12);
  poloz(o, siatka(new THREE.PlaneGeometry(26, 3.6).rotateX(-Math.PI / 2), ekranik(520, 72, (c) => { c.fillStyle = '#0b0d10'; c.fillRect(0, 0, 520, 72); c.fillStyle = '#e8f6ff'; c.font = '700 46px system-ui, sans-serif'; c.textAlign = 'center'; ['−', '+', '▶', '♪', '⏻'].forEach((q, i) => c.fillText(q, 60 + i * 100, 52)); }, 0.6), false), 0, W + 0.05, -0.4); // touch panel
  poloz(o, siatka(new THREE.BoxGeometry(112, 0.14, 0.14), std('#8ae6ff', 0.3, { emissive: '#36c8ff', emissiveIntensity: 2.2 }), false), 0, 0.35, 5.02); for (const x of [-55, 55]) poloz(o, siatka(new THREE.BoxGeometry(6, 0.5, 7), std('#0d0e10', 0.9)), x, -0.2, 0);
  poloz(g, o, 286, y, 19);
}

// ---------- The cushion you jump from: a wedge with bulging edges, piping and folds at the corners
export function poduszkaSkok(g, p, tekstury) {
  const N = 56, o = new THREE.Group(), wys = p.y1 - p.y, a = p.a / 2, b = p.b / 2, tkanina = new THREE.MeshPhysicalMaterial({ map: raz('ikat', () => plotno(512, 512, (c) => {
    c.fillStyle = '#e8b13c'; c.fillRect(0, 0, 512, 512); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 128 + 64, Y = y * 128 + 64; for (const [r, k] of [[58, '#f7ecd4'], [44, '#c4553a'], [30, '#f7ecd4'], [16, '#2f6d73']]) { c.fillStyle = k; c.beginPath(); for (let q = 0; q <= 40; q++) { const f = (q / 40) * Math.PI * 2, R = r / (Math.abs(Math.cos(f)) + Math.abs(Math.sin(f))) * (1 + 0.05 * (q % 2)); c.lineTo(X + Math.cos(f) * R, Y + Math.sin(f) * R); } c.fill(); } } for (let i = 0; i < 512; i += 3) { c.fillStyle = i % 2 ? 'rgb(255 255 255 / .07)' : 'rgb(50 20 0 / .09)'; c.fillRect(i, 0, 1.5, 512); c.fillRect(0, i, 512, 1.5); }
  })), normalMap: powtarzaj(tekstury.splot, 2.4, 2.4), normalScale: v2(0.6, 0.6), roughness: 0.95, sheen: 0.7, sheenRoughness: 0.5, side: THREE.DoubleSide });
  const srodek = (z) => 0.6 + 0.42 * wys * ((z + b) / (2 * b)), arkusz = (gora) => { const geo = new THREE.PlaneGeometry(2, 2, N, N).rotateX(-Math.PI / 2), q = geo.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i), w = q.getZ(i), z = w * b, s = srodek(z), brzeg = (Math.max(0, 1 - Math.abs(u) ** 6) * Math.max(0, 1 - Math.abs(w) ** 7)) ** 0.4, wciecie = 1 - 0.035 * (1 - (gora ? 0 : 0)) * (1 - u * u) * (Math.abs(w) > 0.98) - 0; const faldy = 0.35 * Math.max(0, Math.abs(u * w) - 0.45) * Math.sin(12 * (Math.abs(u) - Math.abs(w)) * 3); const top = wys * ((z + b) / (2 * b)); q.setXYZ(i, u * a * wciecie, gora ? s + (top - s) * brzeg + faldy * brzeg * 0.8 - 0.05 : s * (1 - brzeg) + 0.05, z); } if (!gora) geo.index.array.reverse(); geo.computeVertexNormals(); return geo; };
  o.add(siatka(arkusz(true), tkanina), siatka(arkusz(false), tkanina));
  const rogi = [], n = 80; for (let i = 0; i < n; i++) { const f = (i / n) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), k = Math.max(Math.abs(c), Math.abs(s)), u = c / k, w = s / k; rogi.push(v(u * a, srodek(w * b), w * b)); } o.add(siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rogi, true), 160, 0.5, 8, true), std('#2f6d73', 0.9)));
  for (const x of [1, -1]) for (const z of [1, -1]) { const t = chwost('#c4553a'); t.rotation.set(z * -1.25, 0, x * 1.1); poloz(o, t, x * (a + 0.3), Math.max(0.75, srodek(z * b)), z * (b + 0.3)); }
  poloz(g, o, p.x, p.y, p.z, p.kat);
}

// ---------- Rails: whatever was in the drawer, resting on erasers, spools, dice and blocks
export function barierki(g) {
  const metal = std('#c3c9cf', 0.25, { metalness: 1 }), drewno = std('#ecc794', 0.8), zloto = std('#d9a94a', 0.3, { metalness: 1 }), K = ['#e0453a', '#f2a51f', '#2f9e6b', '#2f78c4', '#8a5bb0', '#e6639a'], bar = (k) => raz(`b${k}`, () => lakier(k)); let nr = 0;
  const W = (r0, r1, dl, y, seg = 14) => new THREE.CylinderGeometry(r1, r0, dl, seg).translate(0, y, 0), RZECZY = { // [geometry, material] along the y axis, length dl
    olowek: (dl, k) => [[W(0.46, 0.46, dl - 3.4, -0.3, 6), bar(k)], [W(0.46, 0.05, 1.7, dl / 2 - 1.15, 6), drewno], [W(0.2, 0.03, 0.7, dl / 2 - 0.6, 6), std('#33302e', 0.5)], [W(0.5, 0.5, 0.8, -dl / 2 + 1.4), metal], [W(0.46, 0.46, 1, -dl / 2 + 0.5), raz('gumka', () => std('#f0a7b4', 0.9))]],
    kredka: (dl, k) => [[W(0.46, 0.46, dl - 1.9, -0.95, 6), bar(k)], [W(0.46, 0.05, 1.7, dl / 2 - 1.05, 6), drewno], [W(0.2, 0.03, 0.7, dl / 2 - 0.5, 6), bar(k)]],
    dlugopis: (dl, k) => [[W(0.52, 0.52, dl * 0.62, -dl * 0.12), bar('#f4efe6')], [W(0.56, 0.56, dl * 0.26, -dl * 0.37), bar(k)], [W(0.5, 0.14, 1.8, dl / 2 - 2.1), bar(k)], [W(0.14, 0.05, 0.9, dl / 2 - 0.8), zloto], [new THREE.BoxGeometry(0.3, dl * 0.24, 0.16).translate(0, -dl * 0.35, 0.68), metal]],
    drut: (dl, k) => [[W(0.24, 0.24, dl - 2.6, 0), metal], [W(0.24, 0.03, 1.4, dl / 2 - 0.7), metal], [new THREE.SphereGeometry(0.68, 18, 14).translate(0, -dl / 2 + 0.8, 0), bar(k)]],
    pedzel: (dl, k) => [[W(0.22, 0.5, dl * 0.62, -dl * 0.17), bar(k)], [W(0.5, 0.42, dl * 0.14, dl * 0.21), metal], [new THREE.SphereGeometry(1, 16, 14).scale(0.55, dl * 0.11, 0.55).translate(0, dl * 0.37, 0), std('#7a4a2a', 1)]],
    pisak: (dl, k) => [[W(0.62, 0.62, dl * 0.55, -dl * 0.2, 20), bar('#f4efe6')], [W(0.7, 0.66, dl * 0.4, dl * 0.27, 20), bar(k)], [W(0.63, 0.63, 0.7, -dl * 0.46, 20), bar(k)]],
    nozyczki: (dl, k) => [...[1, -1].flatMap((s) => [[new THREE.TorusGeometry(1.15, 0.32, 10, 26).scale(0.85, 1.3, 1).rotateY(Math.PI / 2).translate(s * 0.12, -dl / 2 + 1.9, s * 1.05), bar(k)], [new THREE.CylinderGeometry(0.3, 0.3, dl * 0.28, 8).rotateX(-s * 0.18).translate(s * 0.12, -dl * 0.24, s * 0.45), bar(k)]]), [new THREE.ConeGeometry(0.75, dl * 0.62, 4).scale(0.22, 1, 1).translate(0, dl * 0.19, 0), metal], [new THREE.CylinderGeometry(0.42, 0.42, 0.6, 14).rotateZ(Math.PI / 2).translate(0, -dl * 0.1, 0), zloto]],
    linijka: (dl) => [[new THREE.BoxGeometry(0.28, dl - 0.3, 1.5), raz('linijka', () => new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.6, map: plotno(64, 640, (c) => { c.fillStyle = '#ffe08a'; c.fillRect(0, 0, 64, 640); c.fillStyle = '#23323f'; for (let i = 0; i < 64; i++) c.fillRect(0, i * 10, i % 10 ? (i % 5 ? 12 : 20) : 30, 2.4); }) }))]],
    szydelko: (dl, k) => [[W(0.3, 0.3, dl * 0.5, -dl * 0.22), bar(k)], [W(0.2, 0.16, dl * 0.48, dl * 0.24), zloto], [new THREE.TorusGeometry(0.28, 0.12, 8, 14, 4.4).translate(0.1, dl / 2 - 0.3, 0), zloto]],
  }, KOLEJ = ['olowek', 'drut', 'dlugopis', 'kredka', 'nozyczki', 'pedzel', 'pisak', 'linijka', 'kredka', 'szydelko', 'olowek', 'dlugopis'];
  const kladz = (a, b, typ, k) => { const o = new THREE.Group(), odwrot = nr % 3 === 0; for (const [geo, mat] of RZECZY[typ](a.distanceTo(b), k)) o.add(siatka(geo, mat)); o.position.lerpVectors(a, b, 0.5); const wzdluz = b.clone().sub(a).normalize().multiplyScalar(odwrot ? -1 : 1), bok = v(0, 0, 0).crossVectors(wzdluz, GORA).normalize(); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(bok, wzdluz, v(0, 0, 0).crossVectors(bok, wzdluz))); g.add(o); }; // x sideways, z up
  const oczka = raz('oczka', () => new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.8, map: plotno(96, 96, (c) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 96, 96); c.fillStyle = '#c4302a'; for (const [x, y] of [[24, 24], [72, 24], [48, 48], [24, 72], [72, 72]]) { c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); } }) })), nic = new THREE.LatheGeometry([v2(0, 0), v2(1.25, 0), v2(1.25, 0.45), v2(0.7, 0.6), v2(0.7, 2.9), v2(1.25, 3.05), v2(1.25, 3.5), v2(0, 3.5)], 22), krag = new THREE.CylinderGeometry(1.02, 1.02, 2.3, 20).translate(0, 1.75, 0);
  const slupek = (p, kat, i) => { const o = new THREE.Group(), k = K[i % 6]; if (i % 4 === 0) o.add(siatka(kostka(1.8, 3.5, 1.8, 0.4), raz('gumka', () => std('#f0a7b4', 0.9)))); else if (i % 4 === 1) o.add(siatka(nic, drewno), siatka(krag, raz(`n${k}`, () => std(k, 0.95)))); else if (i % 4 === 2) for (const y of [0.88, 2.62]) { const m = siatka(new THREE.BoxGeometry(1.75, 1.75, 1.75), oczka); m.position.y = y; m.rotation.y = y; o.add(m); } else { o.add(siatka(kostka(2.2, 1.7, 2.2, 0.25), bar(k))); const m = siatka(kostka(2.2, 1.7, 2.2, 0.25), bar(K[(i + 2) % 6])); m.position.y = 1.75; o.add(m); } poloz(g, o, p.x, p.y, p.z, kat); };
  let sl = 0; const NISKO = 1.2, WYSOKO = 2.75;
  for (const b of TOR.barierki) b.slice(1).forEach(([x, z, y], i) => {
    const a = v(b[i][0], b[i][2], b[i][1]), k = v(x, y, z), kat = Math.atan2(k.x - a.x, k.z - a.z), dl = a.distanceTo(k), ile = Math.max(1, Math.round(dl / 17));
    for (let j = 0; j < ile; j++) { const p = a.clone().lerp(k, j / ile), q = a.clone().lerp(k, (j + 1) / ile); for (const h of [NISKO, WYSOKO]) { const typ = KOLEJ[Math.floor(szum(nr * 1.7 + 3) * KOLEJ.length)], dh = (szum(nr) - 0.5) * 0.35; kladz(p.clone().setY(p.y + h + dh), q.clone().setY(q.y + h - dh), dl / ile < 9 && typ === 'nozyczki' ? 'kredka' : typ, K[nr % 6]); nr++; } slupek(p, kat, sl++); }
    if (i === b.length - 2) slupek(k, kat, sl++);
  });
}

export function slon() { // porcelain elephant with a raised trunk, facing +z
  const g = new THREE.Group(), p = new THREE.MeshPhysicalMaterial({ color: '#8fb8d6', roughness: 0.12, clearcoat: 1 }), z = std('#d9a94a', 0.25, { metalness: 1 }), c = std('#1d1e21', 0.3), d = (geo, m, x, y, zz) => poloz(g, siatka(geo, m), x, y, zz);
  d(new THREE.CylinderGeometry(3.2, 3.4, 0.8, 36), z, 0, 0.4, 0); d(new THREE.SphereGeometry(1, 34, 24).scale(2.5, 2.4, 3.1), p, 0, 5, -0.5); for (const x of [1.3, -1.3]) for (const q of [1.1, -2]) d(new THREE.CylinderGeometry(0.8, 0.95, 3.4, 18), p, x, 2.4, q);
  d(new THREE.SphereGeometry(1.75, 28, 20), p, 0, 7, 2.6); g.add(siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0, 6.8, 4), v(0, 6, 5.2), v(0, 7, 6.1), v(0, 8.8, 5.9), v(0, 9.8, 6.6)]), 30, 0.5, 14), p));
  for (const s of [1, -1]) { d(new THREE.SphereGeometry(1, 24, 18).scale(1.7, 2, 0.35), p, s * 2.4, 7.2, 2, ).rotation.set(0, s * 0.55, 0); d(new THREE.ConeGeometry(0.24, 1.6, 12).rotateX(Math.PI / 2 - 0.3), std('#fff8ea', 0.3), s * 0.85, 6.2, 4.6); d(new THREE.SphereGeometry(0.2, 10, 8), c, s * 0.95, 7.7, 4.05); }
  d(new THREE.SphereGeometry(1, 28, 12, 0, 7, 0, 1.3).scale(2.7, 2.65, 1.9), new THREE.MeshPhysicalMaterial({ color: '#c94f6d', roughness: 0.3, clearcoat: 1 }), 0, 5.05, -0.5); d(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 8), p, 0, 5, -3.7); return g;
}
