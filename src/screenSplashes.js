// Splashes of soup, sauce, cocoa, milk and water on the screen. Each one has thickness: a darker rim, light on the bulge and drops running down from it.
// Colour in the middle, colour of the thin rim, opacity in the middle and at the rim, gloss.
const PLYNY = {
  sos: { srodek: [190, 38, 18], brzeg: [112, 14, 6], kryje: [0.97, 0.86], polysk: 0.75, grudki: [232, 98, 58] }, zupa: { srodek: [134, 164, 48], brzeg: [78, 100, 20], kryje: [0.95, 0.8], polysk: 0.7, grudki: [190, 212, 110] },
  kakao: { srodek: [112, 64, 36], brzeg: [58, 28, 13], kryje: [0.96, 0.82], polysk: 0.8, grudki: [168, 118, 82] }, mleko: { srodek: [253, 251, 245], brzeg: [206, 208, 214], kryje: [0.96, 0.72], polysk: 0.6 },
  woda: { srodek: [206, 232, 244], brzeg: [70, 108, 128], kryje: [0.15, 0.6], polysk: 1 }, szampon: { srodek: [240, 130, 190], brzeg: [190, 60, 134], kryje: [0.62, 0.8], polysk: 1, grudki: [255, 214, 236] },
  magnezja: { srodek: [246, 247, 249], brzeg: [226, 228, 232], kryje: [0.8, 0.3], polysk: 0, proszek: true },
};
const NAJWIECEJ = 9, BOK = 320, WARIANTY = 3;
const los = (a, b) => a + (b - a) * Math.random();
const plotno = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// The liquid is a set of merging balls: the sum of their fields gives a rounded shape, and its slope gives light and shadow.
function namaluj(w, h, kule, p) {
  const c = plotno(w, h), x = c.getContext('2d'), obraz = x.createImageData(w, h), d = obraz.data, pole = new Float32Array(w * h);
  for (const [kx, ky, r] of kule) {
    const z = r * 5, x0 = Math.max(0, Math.floor(kx - z)), x1 = Math.min(w, Math.ceil(kx + z)), y0 = Math.max(0, Math.floor(ky - z)), y1 = Math.min(h, Math.ceil(ky + z));
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const q = ((i - kx) ** 2 + (j - ky) ** 2) / (r * r), g = 1 - q / 25; if (g > 0) pole[j * w + i] += (g * g) / (q + 0.12); }
  }
  const wys = (i, j) => { const f = pole[Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, i))] - 0.82; return f > 0 ? 1 - Math.exp(-f * 1.5) : 0; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const f = pole[j * w + i] - 0.82, n = (j * w + i) * 4; if (f <= 0) continue;
    const g = wys(i, j), nx = (wys(i - 2, j) - wys(i + 2, j)) * 3.4, ny = (wys(i, j - 2) - wys(i, j + 2)) * 3.4, dl = Math.hypot(nx, ny, 1);
    const swiatlo = (-nx * 0.5 - ny * 0.62 + 0.6) / dl, odbicie = Math.max(0, (-nx * 0.36 - ny * 0.5 + 0.79) / dl) ** 38 * p.polysk, dolem = Math.max(0, (nx * 0.3 + ny * 0.6 + 0.35) / dl) ** 6 * 0.35; // glint at the top and reflected light from below
    const ziarno = p.proszek ? Math.random() : 1;
    for (let k = 0; k < 3; k++) d[n + k] = Math.min(255, (p.brzeg[k] + (p.srodek[k] - p.brzeg[k]) * g) * (0.72 + 0.46 * swiatlo) + 255 * odbicie + p.srodek[k] * dolem);
    const krycie = p.kryje[1] + (p.kryje[0] - p.kryje[1]) * g; d[n + 3] = 255 * Math.min(1, f * (p.proszek ? 0.8 : 5)) * Math.min(1, krycie * (p.proszek ? 0.35 + 0.65 * ziarno : 1) + odbicie + dolem * 0.5);
  }
  x.putImageData(obraz, 0, 0);
  if (p.grudki) for (let i = 0; i < 16; i++) { // bits of vegetables, foam or bubbles
    const a = los(0, 6.3), o = los(0, w * 0.2), r = los(1, 3.4); x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgb(${p.grudki.join(' ')} / .55)`; x.beginPath(); x.ellipse(w / 2 + Math.cos(a) * o, h * 0.4 + Math.sin(a) * o, r, r * los(0.6, 1), a, 0, 7); x.fill(); x.fillStyle = 'rgb(255 255 255 / .35)'; x.beginPath(); x.arc(w / 2 + Math.cos(a) * o - r * 0.3, h * 0.4 + Math.sin(a) * o - r * 0.35, r * 0.3, 0, 7); x.fill();
  }
  return c;
}

// An irregular splash as on a window pane: a few merged puddles, scattered drops (many small, few large), some streaks and drips.
function rozprysk(p) {
  const kule = [], sx = BOK / 2, sy = BOK * 0.38, R = BOK * 0.1, kierunek = los(0, 6.3), dx = Math.cos(kierunek), dy = Math.sin(kierunek);
  for (let i = 0; i < 9; i++) { const o = R * los(0, 1.5), a = los(0, 6.3); kule.push([sx + Math.cos(a) * o * 1.25 + dx * o * 0.4, sy + Math.sin(a) * o * 0.8 + dy * o * 0.3, R * los(0.24, 0.66)]); }
  for (let i = 0; i < 6; i++) { // streaks: a thin thread ending in a drop, each of a different length
    const a = kierunek + los(-1.5, 1.5) + (Math.random() < 0.3 ? 3.1 : 0), dl = R * los(1.6, 3.4), gr = R * los(0.05, 0.12), ugiecie = los(-0.25, 0.25);
    for (let t = 0.3; t <= 1; t += 0.03) kule.push([sx + Math.cos(a + ugiecie * t) * dl * t, sy + Math.sin(a + ugiecie * t) * dl * t, gr * (1.2 - 0.7 * t)]);
    kule.push([sx + Math.cos(a + ugiecie) * dl * 1.03, sy + Math.sin(a + ugiecie) * dl * 1.03, gr * los(0.9, 1.7)]);
  }
  for (let i = 0; i < 46; i++) { const a = Math.random() < 0.65 ? kierunek + los(-1, 1) : los(0, 6.3), o = R * (1.5 + 2.9 * Math.random() ** 0.8), r = R * (0.028 + 0.15 * Math.random() ** 4), x = sx + Math.cos(a) * o, y = sy + Math.sin(a) * o; kule.push([x, y, r]); if (r > R * 0.07) kule.push([x + dx * r, y + dy * r, r * 0.8]); }
  if (!p.proszek) for (let k = 0, ile = Math.round(los(2, 4)); k < ile; k++) { const x = sx + los(-1.3, 1.3) * R, dl = BOK * los(0.1, 0.42), gr = R * los(0.07, 0.13); for (let t = 0; t <= 1; t += 0.025) kule.push([x + Math.sin(t * 4 + k * 2) * 2, sy + R * 0.5 + dl * t, gr * (1 - 0.45 * t)]); kule.push([x + Math.sin(4 + k * 2) * 2, sy + R * 0.5 + dl, gr * 1.6], [x + Math.sin(4 + k * 2) * 2, sy + R * 0.5 + dl + gr, gr * 1.3]); }
  return namaluj(BOK, BOK, kule, p);
}
const splywajaca = (p) => { const kule = [[20, 104, 8.5], [20, 96, 6]]; for (let y = 8; y < 94; y += 3) kule.push([20 + Math.sin(y * 0.09) * 1.5, y, 0.9 + y * 0.018]); return namaluj(40, 124, kule, p); };

// Just the outline of the splash, without colours: through a clear liquid you see a blurred, slightly brighter picture of the game.
const maska = (zrodlo) => { const c = plotno(160, 160), x = c.getContext('2d'); for (let i = 0; i < 4; i++) x.drawImage(zrodlo, 0, 0, 160, 160); return c.toDataURL(); };

// oszczednie: whether to skip the blur under water (weaker devices).
export function utworzBrud(warstwa, oszczednie = () => false) {
  const gotowe = {}; // a few patterns per liquid, painted once
  const wzor = (plyn) => { const g = (gotowe[plyn] ??= { plamy: [], kropla: null }); if (g.plamy.length < WARIANTY) g.plamy.push(rozprysk(PLYNY[plyn])); g.kropla ??= splywajaca(PLYNY[plyn]); return g; };
  const kopia = (zrodlo) => { const c = plotno(zrodlo.width, zrodlo.height); c.getContext('2d').drawImage(zrodlo, 0, 0); return c; };
  // The first patterns are made in idle moments, so that a splash never freezes the picture.
  const zapas = Object.keys(PLYNY), dalej = () => { const plyn = zapas.shift(); if (plyn) { wzor(plyn); setTimeout(dalej, 120); } }; setTimeout(dalej, 1500);
  return {
    chlap(plyn, ile = 2) {
      const g = wzor(plyn);
      for (let i = 0; i < ile; i++) {
        const rozmiar = los(34, 58), s = document.createElement('div'), kleks = kopia(g.plamy[Math.floor(Math.random() * g.plamy.length)]); s.className = 'kleks'; kleks.style.transform = `rotate(${los(-5, 5)}deg) scaleX(${Math.random() < 0.5 ? -1 : 1})`; if (PLYNY[plyn].kryje[0] < 0.7 && !oszczednie()) { const o = document.createElement('i'), m = `url(${(kleks.maska ??= maska(kleks))})`; o.style.maskImage = o.style.webkitMaskImage = m; o.style.transform = kleks.style.transform; s.append(o); } s.append(kleks);
        if (!PLYNY[plyn].proszek) for (let k = 0; k < 2; k++) { const kr = kopia(g.kropla), w = los(5, 9); kr.className = 'scieka'; Object.assign(kr.style, { width: `${w}%`, left: `${los(34, 60)}%`, top: `${los(34, 46)}%`, animationDelay: `${los(0.15, 0.9)}s`, animationDuration: `${los(2.2, 3.6)}s` }); s.append(kr); }
        Object.assign(s.style, { width: `${rozmiar}vmin`, height: `${rozmiar}vmin`, left: `calc(${los(14, 82)}% - ${rozmiar / 2}vmin)`, top: `calc(${los(14, 68)}% - ${rozmiar / 2}vmin)` });
        s.style.setProperty('--czas', `${los(4, 5.6)}s`);
        s.addEventListener('animationend', (e) => { if (e.target === s) s.remove(); }); warstwa.append(s);
        while (warstwa.children.length > NAJWIECEJ) warstwa.firstChild.remove();
      }
    },
    wyczysc() { warstwa.replaceChildren(); },
  };
}
