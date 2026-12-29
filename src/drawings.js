// Shared helpers of the living room: drawing on a canvas, a duck, postcards, rounded blocks and paints.
import * as THREE from './three.js';
import { PLOTNO } from './device.js';
import { ksztalt, prostokat, std } from './kitchenFurniture.js';

export const v = (x, y, z) => new THREE.Vector3(x, y, z), v2 = (x, y) => new THREE.Vector2(x, y);
export const szum = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
export const plotno = (szer, wys, rysuj) => { const c = Object.assign(document.createElement('canvas'), { width: szer * PLOTNO, height: wys * PLOTNO }), x = c.getContext('2d'); x.scale(PLOTNO, PLOTNO); rysuj(x, szer, wys); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
export const kostka = (a, h, b, r = 1) => { const s = ksztalt(prostokat(-a / 2, a / 2, -b / 2, b / 2), r); return new THREE.ExtrudeGeometry(s, { depth: h - r, bevelEnabled: true, bevelThickness: r / 2, bevelSize: r / 2, bevelOffset: -r / 2, bevelSegments: 4, curveSegments: 6 }).rotateX(Math.PI / 2).translate(0, h - r / 2, 0); };
const maty = {};
export const lakierMat = (k) => (maty[k] ??= std(k, 0.62)), KARTKI = () => (maty.kartki ??= std('#efe4c9', 0.95));
export function kaczuszka(c, x, y, s = 1, dodatek = '') { // the same rubber duck as in the bathroom, drawn from the side
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#ffc40c'; c.beginPath(); c.ellipse(0, 18, 40, 25, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-34, 10); c.quadraticCurveTo(-56, -8, -48, -14); c.quadraticCurveTo(-30, -4, -14, 0); c.fill(); c.beginPath(); c.arc(17, -18, 23, 0, 7); c.fill();
  c.fillStyle = '#e8a800'; c.beginPath(); c.ellipse(-6, 18, 20, 12, -0.2, 0, 7); c.fill(); c.fillStyle = '#f26a16'; c.beginPath(); c.moveTo(36, -22); c.quadraticCurveTo(60, -20, 56, -12); c.quadraticCurveTo(46, -6, 36, -10); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(24, -24, 7, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(26, -24, 3.8, 0, 7); c.fill();
  if (dodatek === 'okulary') { c.fillRect(12, -32, 26, 13); c.fillRect(-4, -28, 18, 4); } if (dodatek === 'czapka') { c.fillStyle = '#d6352b'; c.beginPath(); c.arc(16, -34, 20, Math.PI, 0); c.fill(); c.fillStyle = '#fff'; c.fillRect(-6, -38, 44, 8); c.beginPath(); c.arc(16, -56, 6, 0, 7); c.fill(); } if (dodatek === 'beret') { c.fillStyle = '#23323f'; c.beginPath(); c.ellipse(12, -40, 25, 8, -0.2, 0, 7); c.fill(); } if (dodatek === 'kapelusz') { c.fillStyle = '#e3c08d'; c.fillRect(-14, -40, 60, 6); c.fillRect(2, -58, 30, 20); }
  if (dodatek === 'sluchawki') { c.strokeStyle = '#23323f'; c.lineWidth = 6; c.beginPath(); c.arc(15, -20, 27, Math.PI * 1.05, Math.PI * 1.8); c.stroke(); c.fillStyle = '#d6352b'; c.fillRect(-10, -26, 13, 18); } c.restore();
}
const PODPISY = ['KACZKI NAD MORZEM', 'KACZKI NA NARTACH', 'KACZKI W PARYŻU', 'KACZKI POD NAMIOTEM'];
export function pocztowka(i) {
  return plotno(384, 288, (c) => {
    const n = c.createLinearGradient(0, 0, 0, 288); n.addColorStop(0, ['#6cc3ee', '#9fcdf2', '#f7b58a', '#25305e'][i]); n.addColorStop(1, ['#e6f6fb', '#ffffff', '#fde9c8', '#6a5a93'][i]); c.fillStyle = n; c.fillRect(0, 0, 384, 288);
    if (i === 0) { c.fillStyle = '#ffd84d'; c.beginPath(); c.arc(320, 56, 28, 0, 7); c.fill(); c.fillStyle = '#2f9ec4'; c.fillRect(0, 150, 384, 60); c.fillStyle = '#f0d493'; c.fillRect(0, 200, 384, 88); c.fillStyle = '#e0453a'; c.beginPath(); c.arc(80, 150, 58, Math.PI, 0); c.fill(); c.fillStyle = '#fff'; c.fillRect(77, 150, 6, 80); kaczuszka(c, 160, 208, 1, 'okulary'); kaczuszka(c, 280, 214, 0.75, 'kapelusz'); }
    if (i === 1) { c.fillStyle = '#7fa3c9'; for (const [x, h] of [[70, 170], [210, 200], [330, 150]]) { c.beginPath(); c.moveTo(x - 130, 240); c.lineTo(x, 240 - h); c.lineTo(x + 130, 240); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, 170); c.lineTo(384, 250); c.lineTo(384, 288); c.lineTo(0, 288); c.fill(); c.strokeStyle = '#d6352b'; c.lineWidth = 6; for (const [x, y] of [[130, 236], [270, 262]]) { c.beginPath(); c.moveTo(x - 60, y - 8); c.lineTo(x + 66, y + 18); c.stroke(); } kaczuszka(c, 130, 194, 0.95, 'czapka'); kaczuszka(c, 270, 226, 0.75, 'okulary'); }
    if (i === 2) { c.strokeStyle = '#5a4a42'; c.lineWidth = 9; c.beginPath(); c.moveTo(210, 230); c.quadraticCurveTo(252, 130, 262, 20); c.quadraticCurveTo(272, 130, 314, 230); c.moveTo(230, 170); c.lineTo(294, 170); c.moveTo(244, 110); c.lineTo(280, 110); c.stroke(); c.fillStyle = '#7ea35a'; c.fillRect(0, 226, 384, 62); kaczuszka(c, 100, 206, 1.05, 'beret'); kaczuszka(c, 190, 222, 0.7, 'kapelusz'); }
    if (i === 3) { c.fillStyle = '#fff'; for (let k = 0; k < 40; k++) c.fillRect(szum(k) * 384, szum(k + 9) * 130, 2.5, 2.5); c.fillStyle = '#2f5a46'; c.fillRect(0, 210, 384, 78); c.fillStyle = '#e0a72e'; c.beginPath(); c.moveTo(40, 230); c.lineTo(120, 110); c.lineTo(200, 230); c.fill(); c.fillStyle = '#23323f'; c.beginPath(); c.moveTo(98, 230); c.lineTo(120, 160); c.lineTo(142, 230); c.fill(); c.fillStyle = '#ff8a2a'; c.beginPath(); c.moveTo(225, 246); c.lineTo(243, 200); c.lineTo(261, 246); c.fill(); kaczuszka(c, 310, 214, 0.85, 'czapka'); }
    c.fillStyle = 'rgb(255 255 255 / .85)'; c.fillRect(0, 256, 384, 32); c.fillStyle = '#23323f'; c.font = '800 20px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(PODPISY[i], 192, 279);
  });
}

// A copy of a texture repeated a by b times.
export const powtarzaj = (t, x, y) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); return c; };
