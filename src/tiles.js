// Tiles drawn in code. Kitchen: white 15 x 7.5 cm brick tiles and a patterned strip. Bathroom: sea-green rectangles on the walls and a grid on the floor.
// The image covers 60 x 45 cm and repeats without a seam.
import * as THREE from './three.js';
import { PLOTNO } from './device.js';

const SZER = 60, WYS = 45, PX = 25.6 * PLOTNO, FUGA = 0.28;

export function kafle(gladkosc = 8, wzor = 'kuchnia') {
  const plotno = () => { const c = Object.assign(document.createElement('canvas'), { width: SZER * PX, height: WYS * PX }).getContext('2d'); c.scale(PX, PX); return c; };
  const kolor = plotno(), relief = plotno(), szorstkosc = plotno();
  let ziarno = 7; const los = () => { ziarno = (ziarno * 16807) % 2147483647; return ziarno / 2147483647; };
  for (const [c, tlo] of [[kolor, '#b9b3a8'], [relief, '#000'], [szorstkosc, '#e8e8e8']]) { c.fillStyle = tlo; c.fillRect(0, 0, SZER, WYS); }

  // One tile: colour with light glaze shading, a raised edge and gloss.
  function plytka(x, y, a, b, barwa) {
    const f = FUGA / 2, x0 = x + f, y0 = y + f, w = a - FUGA, h = b - FUGA, r = 0.35;
    const obrys = (c, m = 0) => { c.beginPath(); c.roundRect(x0 + m, y0 + m, w - 2 * m, h - 2 * m, Math.max(0.05, r - m)); };
    kolor.fillStyle = barwa; obrys(kolor); kolor.fill();
    const g = kolor.createLinearGradient(x0, y0, x0 + w * 0.3, y0 + h); g.addColorStop(0, `rgb(255 255 255 / ${0.1 + 0.18 * los()})`); g.addColorStop(1, `rgb(96 88 72 / ${0.03 + 0.09 * los()})`); kolor.fillStyle = g; obrys(kolor); kolor.fill();
    for (let i = 0; i < 6; i++) { const j = 110 + i * 25; relief.fillStyle = `rgb(${j} ${j} ${j})`; obrys(relief, i * 0.1); relief.fill(); } // rounded edge
    const s = 22 + 26 * los(); szorstkosc.fillStyle = `rgb(${s} ${s} ${s})`; obrys(szorstkosc); szorstkosc.fill();
  }
  const cegielki = (y, rzad) => { for (let i = -1; i < 4; i++) { const x = i * 15 + (rzad % 2) * 7.5; if (rzad % 2 === 0 && i < 0) continue; const j = 238 + Math.round(9 * (i === -1 ? 0.3 : i === 3 && rzad % 2 ? 0.3 : los())); plytka(x, y, 15, 7.5, `rgb(${j} ${j - 1} ${j - 7})`); } };

  // Pattern: a rosette of leaves, quarter circles in the corners and a thin frame.
  function ozdobna(x, y) {
    plytka(x, y, 15, 15, '#f4f1e6');
    const c = kolor; c.save(); c.beginPath(); c.rect(x + 0.2, y + 0.2, 14.6, 14.6); c.clip(); c.translate(x + 7.5, y + 7.5);
    c.strokeStyle = '#2f62a3'; c.lineWidth = 0.3; c.strokeRect(-6.7, -6.7, 13.4, 13.4);
    for (let i = 0; i < 4; i++) {
      c.save(); c.rotate((i * Math.PI) / 2);
      c.fillStyle = '#2f62a3'; c.beginPath(); c.arc(-6.7, -6.7, 3.3, 0, Math.PI / 2); c.lineTo(-6.7, -6.7); c.fill();
      c.fillStyle = '#f4f1e6'; c.beginPath(); c.arc(-6.7, -6.7, 2.3, 0, Math.PI / 2); c.lineTo(-6.7, -6.7); c.fill();
      c.fillStyle = '#e0a526'; c.beginPath(); c.arc(-6.7, -6.7, 1.2, 0, Math.PI / 2); c.lineTo(-6.7, -6.7); c.fill();
      c.fillStyle = '#2f62a3'; c.beginPath(); c.moveTo(0, -1); c.bezierCurveTo(2.2, -2.6, 1.5, -4.6, 0, -6); c.bezierCurveTo(-1.5, -4.6, -2.2, -2.6, 0, -1); c.fill();
      c.rotate(Math.PI / 4); c.fillStyle = '#6fa3cf'; c.beginPath(); c.moveTo(0, -1); c.bezierCurveTo(1.4, -2.2, 1.1, -3.6, 0, -4.7); c.bezierCurveTo(-1.1, -3.6, -1.4, -2.2, 0, -1); c.fill();
      c.restore();
    }
    c.fillStyle = '#e0a526'; c.beginPath(); c.arc(0, 0, 1.15, 0, 7); c.fill(); c.restore();
  }
  if (wzor === 'kuchnia') { cegielki(0, 1); cegielki(7.5, 0); for (let i = 0; i < 4; i++) ozdobna(i * 15, 15); cegielki(30, 1); cegielki(37.5, 0); }
  else if (wzor === 'sciana') for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const b = 0.85 + 0.2 * los(); plytka(i * 7.5, j * 15, 7.5, 15, `rgb(${66 * b} ${158 * b} ${160 * b})`); }
  else for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { const b = 0.94 + 0.08 * los(), [r, g, n] = (i + j) % 2 ? [236, 240, 238] : [142, 190, 204]; plytka(i * 7.5, j * 7.5, 7.5, 7.5, `rgb(${r * b} ${g * b} ${n * b})`); }

  const tekstura = (c, barwna) => { const t = new THREE.CanvasTexture(c.canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / SZER, 1 / WYS); t.anisotropy = gladkosc; if (barwna) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return new THREE.MeshPhysicalMaterial({ map: tekstura(kolor, true), bumpMap: tekstura(relief), bumpScale: 2.5, roughnessMap: tekstura(szorstkosc), roughness: 1, clearcoat: 0.35, clearcoatRoughness: 0.12, envMapIntensity: 0.9 });
}
