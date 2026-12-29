// Car paint: every car is drawn on one image with five views. MM84 (Moto Madness 84) is an invented make.
import { LEKKO, OSZCZEDNIE } from './device.js';

// metal: share of metallic shine. White and yellow stay plain, because metal would turn them grey.
export const LAKIERY = [
  { nazwa: 'Czerwony', kolor: '#b00c18', metal: 0.55 },
  { nazwa: 'Fioletowy', kolor: '#4a1a78', metal: 0.55 },
  { nazwa: 'Niebieski', kolor: '#12397f', metal: 0.55 },
  { nazwa: 'Biały', kolor: '#f2f0ea', metal: 0 },
  { nazwa: 'Pomarańczowy', kolor: '#c94a0e', metal: 0.55 },
  { nazwa: 'Żółty', kolor: '#f2a100', metal: 0 },
  { nazwa: 'Limonkowy', kolor: '#86cf1a', metal: 0.5 },
  { nazwa: 'Turkusowy', kolor: '#0aa6c2', metal: 0.55 },
];

// The image holds the left side, right side, top, front and rear. S = pixels per centimetre.
export const S = 238, SZER = 2048, WYS = 2884, PZ = 4.3, PX = 2.15, PY = 2.6;

const TWORZYWA = {
  szyba: { kolor: '#07090c', szorstkosc: 0.04, metal: 0 },
  czarny: { kolor: '#0b0b0c', szorstkosc: 0.55, metal: 0 },
  chrom: { kolor: '#d9dce0', szorstkosc: 0.12, metal: 1 },
  bialy: { kolor: '#f4f2ec', szorstkosc: 0.3, metal: 0.1 },
  lampa: { kolor: '#fff6df', szorstkosc: 0.1, metal: 0, swieci: 0.75 },
  zolty: { kolor: '#ffcf1f', szorstkosc: 0.3, metal: 0.1 },
  pomarancz: { kolor: '#ff8a12', szorstkosc: 0.15, metal: 0, swieci: 0.2 },
  stop: { kolor: '#d10d08', szorstkosc: 0.12, metal: 0, swieci: 0.5 },
  zloto: { kolor: '#b98d3e', szorstkosc: 0.34, metal: 0.8 }, limonka: { kolor: '#9be01c', szorstkosc: 0.3, metal: 0.1 }, fiolet: { kolor: '#5a1a9c', szorstkosc: 0.3, metal: 0.1 },
  czerwony: { kolor: '#d4170f', szorstkosc: 0.3, metal: 0.1 }, oranz: { kolor: '#f2600c', szorstkosc: 0.3, metal: 0.1 }, turkus: { kolor: '#0aa9c4', szorstkosc: 0.3, metal: 0.3 }, karbon: { kolor: '#15161a', szorstkosc: 0.32, metal: 0.3 }, srebro: { kolor: '#aeb4bb', szorstkosc: 0.3, metal: 0.8 }, cienpas: { kolor: '#0c0c0e', szorstkosc: 0.6, metal: 0 },
  napis: { kolor: '#f4f2ec', szorstkosc: 0.3, metal: 0.1 },
};
// Decorations that would vanish on paint of a similar colour turn white or black there.
const OZDOBNE = ['zloto', 'limonka', 'fiolet', 'czerwony', 'oranz', 'turkus', 'napis'];
const skladowe = (k) => [1, 3, 5].map((i) => parseInt(k.slice(i, i + 2), 16) / 255);
const podobne = (a, b) => { const p = skladowe(a), q = skladowe(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.34; };
const jasnosc = (k) => { const [r, g, b] = skladowe(k); return 0.3 * r + 0.59 * g + 0.11 * b; };

class Malowanie {
  // wys: how tall a car must fit in the side, front and rear views. jakosc: share of full resolution.
  constructor(kolor, { wys, jakosc, imie = '' }) {
    this.tablica = imie; // text on the licence plate
    this.metal = LAKIERY.find((l) => l.kolor === kolor)?.metal ?? 0.55;
    if (LEKKO) jakosc *= OSZCZEDNIE ? 0.35 : 0.5;
    this.j = jakosc; this.ky = PY / wys;
    const plotno = () => Object.assign(document.createElement('canvas'), { width: SZER * jakosc, height: WYS * jakosc }).getContext('2d');
    this.barwa = plotno();   // colour
    this.cechy = plotno();   // R = roughness, G = metalness, B = glow
    this.kolor = kolor;
    for (const c of [this.barwa, this.cechy]) c.save();
    this.wypelnij('lakier', (c) => c.rect(0, 0, SZER, WYS));
  }
  widok(ktory) {
    const m = {
      lewy: [-S, 0, 0, -S, PZ * S, PY * S],
      prawy: [S, 0, 0, -S, PZ * S, 620 + PY * S],
      gora: [S, 0, 0, S, PZ * S, 1240 + PX * S],
      przod: [S, 0, 0, -S, PX * S, 2264 + PY * S],
      tyl: [-S, 0, 0, -S, 1024 + PX * S, 2264 + PY * S],
    }[ktory].map((v) => v * this.j);
    if (ktory !== 'gora') m[3] *= this.ky;
    const ramka = { lewy: [0, 0, SZER, 620], prawy: [0, 620, SZER, 620], gora: [0, 1240, SZER, 1024], przod: [0, 2264, 1024, 620], tyl: [1024, 2264, 1024, 620] }[ktory].map((v) => v * this.j);
    for (const c of [this.barwa, this.cechy]) {
      c.restore(); c.save();
      c.beginPath(); c.rect(...ramka); c.clip();
      c.setTransform(...m);
    }
  }
  zniknie(tworzywo) { return OZDOBNE.includes(tworzywo) && podobne(TWORZYWA[tworzywo].kolor, this.kolor); }
  styl(tworzywo) {
    if (tworzywo === 'lakier') return [this.kolor, `rgb(${0.38 * 255} ${this.metal * 255} 0)`];
    if (tworzywo === 'znaki') tworzywo = jasnosc(this.kolor) < 0.26 ? 'zolty' : 'czarny'; // stripes and letters straight on the paint
    const t = TWORZYWA[this.zniknie(tworzywo) ? (jasnosc(this.kolor) > 0.45 ? 'cienpas' : 'bialy') : tworzywo];
    return [t.kolor, `rgb(${t.szorstkosc * 255} ${t.metal * 255} ${(t.swieci ?? 0) * 255})`];
  }
  wypelnij(tworzywo, sciezka) {
    const s = this.styl(tworzywo);
    [this.barwa, this.cechy].forEach((c, i) => { c.fillStyle = s[i]; c.beginPath(); sciezka(c); c.fill(); });
  }
  linia(tworzywo, grubosc, sciezka) {
    const s = this.styl(tworzywo);
    [this.barwa, this.cechy].forEach((c, i) => { c.strokeStyle = s[i]; c.lineWidth = grubosc; c.lineJoin = c.lineCap = 'round'; c.beginPath(); sciezka(c); c.stroke(); });
  }
  // Polygon with rounded corners.
  ksztalt(tworzywo, punkty, r = 0.08, obwodka) {
    const rysuj = (c) => {
      const n = punkty.length, sr = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      c.moveTo(...sr(punkty[n - 1], punkty[0]));
      for (let i = 0; i < n; i++) c.arcTo(...punkty[i], ...sr(punkty[i], punkty[(i + 1) % n]), r);
      c.closePath();
    };
    if (obwodka) this.linia('czarny', obwodka, rysuj);
    this.wypelnij(tworzywo, rysuj);
  }
}

const lustro = (f) => { f(1); f(-1); };

/* ---------- lettering ---------- */
// Slanted lettering with an outline. o: uklad = side | front | rear | bonnet
function pismo(m, tekst, u, v, px, { odw = false, gora = false, kat = 0, t = 'napis', obw, skos = -0.18, waga = 900 } = {}) {
  const kolor = m.styl(t), ob = obw && m.styl(obw);
  [m.barwa, m.cechy].forEach((c, i) => {
    c.save(); c.translate(u, v); if (gora) c.transform(0, 0.01, 0.01, 0, 0, 0); else { c.rotate(kat); c.scale(odw ? -0.01 : 0.01, -0.01); }
    c.transform(1, 0, skos, 1, 0, 0); c.font = `${waga} ${px}px "Arial Black", "Liberation Sans", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (ob) { c.strokeStyle = ob[i]; c.lineWidth = px * 0.2; c.strokeText(tekst, 0, 0); } c.fillStyle = kolor[i]; c.fillText(tekst, 0, 0); c.restore();
  });
}
// Make mark: MM84 in a shield.
function tarcza(m, u, v, r, o = {}) {
  m.ksztalt(o.tlo ?? 'cienpas', o.gora ? [[u - r * 0.8, v - r], [u - r * 0.8, v + r], [u + r * 0.3, v + r * 0.94], [u + r, v], [u + r * 0.3, v - r * 0.94]] : [[u - r, v + r * 0.8], [u + r, v + r * 0.8], [u + r * 0.94, v - r * 0.3], [u, v - r], [u - r * 0.94, v - r * 0.3]], r * 0.12, r * 0.1);
  if (o.gora) { pismo(m, 'MM', u - r * 0.34, v, r * 72, { gora: true, t: o.t ?? 'bialy' }); pismo(m, '84', u + r * 0.28, v, r * 62, { gora: true, t: o.t2 ?? 'zloto' }); } else { pismo(m, 'MM', u, v + r * 0.36, r * 72, { ...o, t: o.t ?? 'bialy' }); pismo(m, '84', u, v - r * 0.24, r * 62, { ...o, t: o.t2 ?? 'zloto' }); }
}
const wielokat = (m, t, p, r = 0.02, ob) => m.ksztalt(t, p, r, ob);
const rzad = (m, t, p, dz, ile) => { for (let i = 0; i < ile; i++) wielokat(m, t, p.map(([z, y]) => [z + dz * i, y]), 0.01); };
const boki = (m, f) => { for (const b of ['lewy', 'prawy']) { m.widok(b); f(b === 'lewy', b); } };
const linia = (m, t, g, p) => m.linia(t, g, (c) => p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)));
// Licence plate: the player's name, or the make when there is none. A long name gets smaller letters.
const rejestr = (m, y, s = 0.56, h = 0.125) => {
  m.ksztalt('bialy', [[-s, y - h], [-s, y + h], [s, y + h], [s, y - h]], 0.04, 0.035); const tekst = m.tablica || 'MM 84', c = m.barwa;
  c.save(); c.font = '900 100px "Arial Black", "Liberation Sans", Arial, sans-serif'; const szer = c.measureText(tekst).width; c.restore();
  pismo(m, tekst, 0, y, Math.min(h * 130, (s * 17800) / szer), { odw: true, t: 'czarny', skos: 0 });
};
const los = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
// Torn splashes of mud or paint, slanted backwards.
function zacieki(m, t, z0, z1, y0, y1, ile, ziarno = 1, dl = 1) { for (let i = 0; i < ile; i++) { const z = z0 + (z1 - z0) * los(i * 3 + ziarno), y = y0 + (y1 - y0) * los(i * 5 + ziarno) ** 1.4, d = dl * (0.25 + 0.75 * los(i * 7 + ziarno)), g = 0.03 + 0.08 * los(i * 11 + ziarno); wielokat(m, t, [[z + d * 0.5, y - g - d * 0.2], [z + d * 0.1, y + g * 0.7], [z - d * 0.5, y + d * 0.24], [z - d * 0.15, y - g * 0.4]], 0.01); } }

export const MALUJ = {
  apex: (k, opis) => { const m = new Malowanie(k, opis);
    m.widok('gora'); wielokat(m, 'karbon', [[1.7, -0.86], [1.7, 0.86], [-0.5, 1.02], [-3.9, 0.5], [-3.9, -0.5], [-0.5, -1.02]], 0.2); wielokat(m, 'szyba', [[1.86, -0.62], [1.95, 0], [1.86, 0.62], [0.62, 0.6], [0.5, 0], [0.62, -0.6]], 0.1, 0.05);
    lustro((s) => { wielokat(m, 'karbon', [[3.1, s * 0.95], [2.0, s * 0.98], [1.55, s * 1.1], [2.9, s * 1.12]], 0.05); linia(m, 'zloto', 0.05, [[3.5, s * 0.52], [2.1, s * 0.68]]); });
    wielokat(m, 'zloto', [[2.34, -0.36], [2.34, 0.36], [2.98, 0.3], [2.98, -0.3]], 0.04); pismo(m, '01', 2.66, 0, 52, { gora: true, t: 'czarny' }); pismo(m, 'MOTO MADNESS', 2.14, 0, 15, { gora: true, t: 'zloto' }); tarcza(m, 3.36, 0, 0.17, { gora: true });
    boki(m, (o) => { m.wypelnij('karbon', (c) => c.rect(-3.9, 0, 7.8, 0.44)); wielokat(m, 'szyba', [[1.5, 1.42], [0.75, 1.76], [0, 1.96], [-0.62, 1.9], [-0.8, 1.44]], 0.08, 0.06); wielokat(m, 'karbon', [[1.8, 0.4], [1.42, 0.98], [0.9, 0.62], [0.2, 0.4]], 0.03);
      wielokat(m, 'zloto', [[-0.7, 0.44], [-1.5, 0.98], [-1.62, 0.44]], 0.03); rzad(m, 'czarny', [[-1.12, 0.5], [-1.2, 0.5], [-1.34, 0.72], [-1.26, 0.72]], -0.12, 3); linia(m, 'zloto', 0.04, [[1.44, 1.0], [0.9, 0.64], [-0.7, 0.46]]);
      pismo(m, '01', 1.24, 0.72, 32, { odw: o }); pismo(m, 'MOTO', 0.1, 0.99, 17, { odw: o, t: 'zloto' }); pismo(m, 'MADNESS', 0.08, 0.81, 17, { odw: o, t: 'zloto' }); pismo(m, 'MM84', -3.44, 1.02, 13, { odw: o }); linia(m, 'czarny', 0.022, [[1.0, 1.4], [0.86, 0.56], [-0.55, 0.5], [-0.7, 1.4]]); });
    m.widok('przod'); wielokat(m, 'szyba', [[-0.72, 1.0], [-0.56, 1.95], [0.56, 1.95], [0.72, 1.0]], 0.1); m.wypelnij('karbon', (c) => c.rect(-2, 0, 4, 0.52)); m.widok('tyl'); m.wypelnij('karbon', (c) => c.rect(-2, 0, 4, 1.02)); rejestr(m, 0.72, 0.4, 0.09); return m; },
  hauler: (k, opis) => { const m = new Malowanie(k, opis);
    m.widok('gora'); wielokat(m, 'szyba', [[2.7, -1.28], [2.86, 0], [2.7, 1.28], [1.0, 1.02], [0.94, 0], [1.0, -1.02]], 0.1, 0.06); wielokat(m, 'szyba', [[0.5, -0.8], [0.5, 0.8], [-0.7, 0.8], [-0.7, -0.8]], 0.12, 0.04); lustro((s) => { linia(m, 'czarny', 0.026, [[2.85, s * 1.34], [3.65, s * 1.1]]); wielokat(m, 'limonka', [[3.62, s * 0.5], [3.62, s * 0.62], [2.98, s * 0.98], [2.98, s * 0.8]], 0.01); }); tarcza(m, 3.3, 0, 0.16, { gora: true, t2: 'limonka' });
    boki(m, (o) => { wielokat(m, 'chrom', [[2.42, 1.7], [1.05, 2.62], [0.4, 2.8], [-3.1, 2.76], [-3.52, 2.1], [-3.5, 1.78]], 0.14); wielokat(m, 'czarny', [[2.3, 1.74], [1.04, 2.56], [0.4, 2.74], [-3.06, 2.7], [-3.44, 2.1], [-3.42, 1.82]], 0.12);
      wielokat(m, 'szyba', [[2.0, 1.8], [1.16, 2.4], [1.16, 1.8]], 0.05); wielokat(m, 'szyba', [[1.02, 1.8], [1.02, 2.5], [0.4, 2.66], [-0.3, 2.66], [-0.3, 1.82]], 0.07); wielokat(m, 'szyba', [[-0.44, 1.82], [-0.44, 2.66], [-1.8, 2.64], [-1.8, 1.84]], 0.07); wielokat(m, 'szyba', [[-1.96, 1.84], [-1.96, 2.63], [-3.02, 2.6], [-3.34, 2.08], [-3.32, 1.88]], 0.08);
      wielokat(m, 'limonka', [[1.66, 0.42], [1.3, 1.28], [0.6, 1.12], [-1.5, 1.42], [-1.66, 0.92], [1.2, 0.5]], 0.02); wielokat(m, 'oranz', [[1.6, 0.34], [-1.62, 0.8], [-1.64, 0.66], [0.2, 0.34]], 0.01); rzad(m, 'oranz', [[-1.7, 1.44], [-1.86, 1.46], [-2.12, 1.74], [-1.96, 1.72]], -0.3, 2); wielokat(m, 'limonka', [[-2.24, 1.5], [-3.7, 1.72], [-3.7, 1.6], [-2.2, 1.44]], 0.01);
      pismo(m, 'MOTO MADNESS', -0.02, 0.94, 25, { odw: o, kat: -0.13, t: m.zniknie('limonka') ? 'bialy' : 'cienpas', obw: 'limonka' }); pismo(m, 'MM84', 2.98, 1.3, 15, { odw: o, t: 'limonka' }); for (const z of [1.1, -0.38, -1.88]) linia(m, 'czarny', 0.022, [[z, 1.72], [z, 0.36]]); linia(m, 'czarny', 0.03, [[-1.9, 1.62], [-3.5, 1.7]]); m.wypelnij('czarny', (c) => c.rect(-1.5, 0.1, 3.1, 0.24)); });
    m.widok('przod'); wielokat(m, 'szyba', [[-1.26, 1.7], [-1.0, 2.78], [1.0, 2.78], [1.26, 1.7]], 0.1); wielokat(m, 'chrom', [[-0.92, 0.94], [-1.02, 1.3], [1.02, 1.3], [0.92, 0.94]], 0.06); wielokat(m, 'czarny', [[-0.86, 0.98], [-0.95, 1.26], [0.95, 1.26], [0.86, 0.98]], 0.05); for (const y of [1.05, 1.12, 1.19]) linia(m, 'chrom', 0.025, [[-0.84, y], [0.84, y]]); m.wypelnij('czarny', (c) => c.rect(-0.9, 0.42, 1.8, 0.4)); tarcza(m, 0, 1.12, 0.17, { t2: 'limonka' });
    m.widok('tyl'); wielokat(m, 'szyba', [[-1.16, 1.74], [-1.0, 2.68], [1.0, 2.68], [1.16, 1.74]], 0.14, 0.05); rejestr(m, 1.04); wielokat(m, 'stop', [[-1.5, 1.38], [-1.5, 1.62], [1.5, 1.62], [1.5, 1.38]], 0.06); pismo(m, 'TURBO HAULER', 0, 0.8, 14, { odw: true, t: 'limonka' }); m.wypelnij('czarny', (c) => c.rect(-1.8, 0, 3.6, 0.46)); return m; },
  wagon: (k, opis) => { const m = new Malowanie(k, opis);
    m.widok('gora'); wielokat(m, 'szyba', [[1.46, -1.2], [1.5, 0], [1.46, 1.2], [0.5, 1.0], [0.46, 0], [0.5, -1.0]], 0.08, 0.06); lustro((s) => { wielokat(m, 'zloto', [[3.7, s * 0.06], [3.7, s * 0.3], [2.9, s * 0.66], [1.8, s * 0.66], [1.8, s * 0.48], [2.8, s * 0.46], [3.3, s * 0.06]], 0.01); for (let i = 0; i < 6; i++) linia(m, 'czarny', 0.04, [[1.78 + i * 0.12, s * 0.86], [1.84 + i * 0.12, s * 1.2]]); linia(m, 'czarny', 0.024, [[1.56, s * 1.34], [3.86, s * 1.3]]); }); pismo(m, 'MOTO MADNESS', 2.3, 0, 11, { gora: true, t: 'zloto' });
    boki(m, (o) => { wielokat(m, 'czarny', [[1.42, 1.6], [0.6, 2.42], [-3.1, 2.44], [-3.6, 1.62]], 0.06); wielokat(m, 'szyba', [[1.2, 1.66], [0.56, 2.32], [-0.36, 2.35], [-0.36, 1.66]], 0.05); wielokat(m, 'szyba', [[-0.5, 1.66], [-0.5, 2.35], [-1.72, 2.36], [-1.72, 1.66]], 0.05); wielokat(m, 'szyba', [[-1.88, 1.66], [-1.88, 2.36], [-3.04, 2.36], [-3.42, 1.68]], 0.05);
      m.wypelnij('zloto', (c) => c.rect(-1.28, 0.54, 2.75, 0.13)); rzad(m, 'zloto', [[-0.6, 0.72], [-0.68, 0.72], [-0.8, 0.86], [-0.72, 0.86]], -0.14, 4); linia(m, 'zloto', 0.03, [[1.44, 1.36], [-1.24, 1.36]]); pismo(m, 'MOTO MADNESS', 0.1, 1.1, 23, { odw: o, t: 'zloto' }); pismo(m, 'DRIFT WAGON', 0.6, 0.79, 11, { odw: o, t: 'zloto' }); pismo(m, 'MM84', -3.42, 1.22, 14, { odw: o, t: 'zloto' });
      for (const [a, b] of [[1.2, -0.42], [-0.46, -1.24]]) linia(m, 'czarny', 0.022, [[a, 1.56], [a, 0.42], [b, 0.42], [b, 1.56]]); m.wypelnij('pomarancz', (c) => c.rect(3.6, 0.98, 0.26, 0.26)); m.wypelnij('czarny', (c) => c.rect(-1.5, 0.1, 3, 0.26)); });
    m.widok('przod'); wielokat(m, 'szyba', [[-1.2, 1.6], [-1.0, 2.42], [1.0, 2.42], [1.2, 1.6]], 0.08); m.wypelnij('czarny', (c) => { c.rect(-1.42, 0.96, 2.84, 0.4); c.rect(-0.95, 0.34, 1.9, 0.34); }); for (let y = 1.02; y < 1.34; y += 0.06) linia(m, 'srebro', 0.014, [[-0.55, y], [0.55, y]]); tarcza(m, 0, 1.17, 0.13); 
    m.widok('tyl'); wielokat(m, 'szyba', [[-1.12, 1.64], [-0.96, 2.36], [0.96, 2.36], [1.12, 1.64]], 0.1, 0.05); rejestr(m, 1.12); pismo(m, 'MOTO MADNESS', 0, 1.42, 13, { odw: true, t: 'zloto' }); m.wypelnij('czarny', (c) => c.rect(-1.8, 0, 3.6, 0.44)); return m; },
  rally: (k, opis) => { const m = new Malowanie(k, opis);
    m.widok('gora'); wielokat(m, 'szyba', [[1.52, -1.16], [1.6, 0], [1.52, 1.16], [0.5, 0.94], [0.44, 0], [0.5, -0.94]], 0.08, 0.06); lustro((s) => { rzad(m, 'czerwony', [[1.9, s * 0.95], [2.35, s * 1.24], [2.15, s * 1.24], [1.7, s * 0.95]], 0.36, 1); wielokat(m, 'oranz', [[2.05, s * 0.95], [2.5, s * 1.24], [2.38, s * 1.24], [1.93, s * 0.95]], 0.01); for (const [t, a] of [['czarny', -2.1], ['czerwony', -1.8], ['oranz', -1.5]]) m.wypelnij(t, (c) => c.rect(a, Math.min(s * 0.42, s * 1.2), 0.24, 0.78)); }); m.wypelnij('czarny', (c) => c.rect(2.08, -0.56, 0.44, 1.12)); tarcza(m, 2.86, 0, 0.2, { gora: true, tlo: 'czerwony' });
    boki(m, (o) => { wielokat(m, 'czarny', [[1.46, 1.58], [0.55, 2.5], [-2.5, 2.52], [-3.06, 1.62]], 0.06); wielokat(m, 'szyba', [[1.26, 1.64], [0.52, 2.4], [-0.72, 2.43], [-0.72, 1.64]], 0.05); wielokat(m, 'szyba', [[-0.88, 1.64], [-0.88, 2.43], [-2.44, 2.44], [-2.92, 1.66]], 0.06);
      for (const [t, d] of [['czarny', 0], ['czerwony', -0.42], ['oranz', -0.8]]) wielokat(m, t, [[0.0 + d, 0.32], [-0.38 + d, 0.32], [-1.5 + d, 1.54], [-1.12 + d, 1.54]], 0.01); m.wypelnij('czerwony', (c) => c.rect(-1.3, 0.24, 2.7, 0.16)); wielokat(m, 'czerwony', [[1.02, 1.27], [1.02, 1.46], [0.38, 1.46], [0.38, 1.27]], 0.03); pismo(m, 'MM84', 0.7, 1.36, 14, { odw: o });
      pismo(m, 'MOTO', 0.42, 1.1, 19, { odw: o, t: 'czarny' }); pismo(m, 'MADNESS', 0.42, 0.9, 19, { odw: o, t: 'czarny' }); wielokat(m, 'oranz', [[0.95, 0.52], [0.95, 0.7], [0.0, 0.7], [-0.1, 0.52]], 0.02); pismo(m, 'RALLY', 0.44, 0.61, 13, { odw: o }); linia(m, 'czarny', 0.022, [[1.28, 1.56], [1.26, 0.44], [-0.8, 0.44], [-0.8, 1.56]]); m.wypelnij('pomarancz', (c) => c.rect(3.02, 0.98, 0.22, 0.2)); });
    m.widok('przod'); wielokat(m, 'szyba', [[-1.14, 1.58], [-0.94, 2.46], [0.94, 2.46], [1.14, 1.58]], 0.08); wielokat(m, 'czarny', [[-1.0, 2.28], [-0.94, 2.5], [0.94, 2.5], [1.0, 2.28]], 0.02); pismo(m, 'MOTO MADNESS 84', 0, 2.38, 14, {}); m.wypelnij('czarny', (c) => { c.rect(-0.76, 1.0, 1.52, 0.18); c.rect(-0.9, 0.46, 1.8, 0.28); }); m.wypelnij('czerwony', (c) => c.rect(-1.8, 0.2, 3.6, 0.13)); lustro((s) => m.wypelnij('czerwony', (c) => c.rect(s > 0 ? 1.1 : -1.8, 0.3, 0.7, 0.16)));
    m.widok('tyl'); wielokat(m, 'szyba', [[-1.08, 1.62], [-0.9, 2.4], [0.9, 2.4], [1.08, 1.62]], 0.1, 0.05); rejestr(m, 1.12); pismo(m, 'MOTO MADNESS', 0, 1.42, 13, { odw: true, t: 'czarny' }); m.wypelnij('czerwony', (c) => c.rect(-1.8, 0.3, 3.6, 0.2)); m.wypelnij('czarny', (c) => c.rect(-1.1, 0.3, 2.2, 0.3)); return m; },
  beast: (k, opis) => { const m = new Malowanie(k, opis);
    m.widok('gora'); m.wypelnij('cienpas', (c) => c.rect(-3.84, -1.32, 2.34, 2.64)); wielokat(m, 'szyba', [[1.86, -1.2], [1.94, 0], [1.86, 1.2], [0.86, 1.0], [0.8, 0], [0.86, -1.0]], 0.08, 0.06); wielokat(m, 'cienpas', [[3.7, -0.5], [3.7, 0.5], [2.1, 0.72], [2.1, -0.72]], 0.04); for (let i = 0; i < 26; i++) { const x = (los(i) - 0.5) * 2.2, z = 2.1 + 1.5 * los(i + 50), d = 0.2 + 0.4 * los(i + 90); wielokat(m, 'cienpas', [[z + d, x], [z, x + 0.05], [z - d, x + 0.01], [z, x - 0.05]], 0.005); } tarcza(m, 2.95, 0, 0.26, { gora: true, t2: 'oranz' });
    boki(m, (o) => { wielokat(m, 'czarny', [[1.86, 2.54], [0.86, 3.36], [-0.94, 3.38], [-1.12, 2.54]], 0.08); wielokat(m, 'szyba', [[1.62, 2.6], [0.8, 3.27], [-0.18, 3.29], [-0.18, 2.6]], 0.06); wielokat(m, 'szyba', [[-0.32, 2.6], [-0.32, 3.29], [-0.86, 3.28], [-1.0, 2.6]], 0.06);
      m.wypelnij('cienpas', (c) => c.rect(-4, 1.0, 8, 0.44)); zacieki(m, 'cienpas', -3.4, 1.6, 1.4, 2.4, 70, 3, 1.3); zacieki(m, 'lakier', -2.8, 1.2, 1.5, 2.0, 14, 9, 0.7); linia(m, 'czarny', 0.026, [[1.5, 2.5], [1.44, 1.46], [-0.2, 1.46], [-0.26, 2.5]]); linia(m, 'czarny', 0.026, [[-0.26, 1.46], [-1.0, 1.46], [-1.2, 2.5]]); linia(m, 'czarny', 0.03, [[-1.4, 1.4], [-1.4, 2.5]]);
      pismo(m, 'MOTO', -3.6, 2.3, 10, { odw: o }); pismo(m, 'MADNESS', -3.6, 2.18, 10, { odw: o }); m.wypelnij('cienpas', (c) => c.rect(0.02, 2.24, 0.26, 0.07)); });
    m.widok('przod'); wielokat(m, 'szyba', [[-1.2, 2.56], [-1.0, 3.36], [1.0, 3.36], [1.2, 2.56]], 0.08); m.wypelnij('cienpas', (c) => c.rect(-1.0, 1.68, 2.0, 0.54)); for (let y = 1.74; y < 2.2; y += 0.09) for (let x = -0.9; x < 0.95; x += 0.12) m.wypelnij('srebro', (c) => c.rect(x, y, 0.07, 0.03)); pismo(m, 'MM84', 0, 1.96, 34, { obw: 'cienpas' });
    m.widok('tyl'); wielokat(m, 'szyba', [[-1.1, 2.6], [-0.96, 3.3], [0.96, 3.3], [1.1, 2.6]], 0.1); pismo(m, 'MOTO MADNESS', 0, 2.08, 22, { odw: true, t: 'cienpas' }); rejestr(m, 1.62, 0.5, 0.12); m.wypelnij('cienpas', (c) => c.rect(-2, 1.0, 4, 0.44)); return m; },
  madbus: (k, opis) => { const m = new Malowanie(k, opis), okno = (a, b, y0, y1) => { wielokat(m, 'szyba', [[a, y0], [a, y1], [b, y1], [b, y0]], 0.05, 0.05); linia(m, 'srebro', 0.03, [[a + 0.03, (y0 + y1) / 2 + 0.05], [b - 0.03, (y0 + y1) / 2 + 0.05]]); };
    m.widok('gora'); wielokat(m, 'cienpas', [[3.4, -0.3], [3.4, 0.3], [2.3, 0.36], [2.3, -0.36]], 0.04); 
    boki(m, (o, b) => { for (const [y, h] of [[2.76, 0.09], [2.26, 0.08], [1.72, 0.08]]) m.wypelnij('znaki', (c) => c.rect(-4.2, y, 5.8, h)); m.wypelnij('czarny', (c) => c.rect(-3.76, 2.98, 5.2, 0.98)); for (let i = 0; i < 6; i++) { const a = -3.68 + i * 0.74; if (i) m.wypelnij('lakier', (c) => c.rect(a - 0.09, 2.98, 0.08, 0.98)); okno(a + 0.03, a + 0.6, 3.05, 3.88); } okno(0.86, 1.38, 2.98, 3.88);
      pismo(m, 'MOTO MADNESS SCHOOL DISTRICT', -1.75, 2.53, 14, { odw: o, t: 'znaki', skos: 0 }); tarcza(m, 1.2, 2.0, 0.2, { odw: o, t2: 'zolty' }); pismo(m, '84', -0.6, 1.99, 22, { odw: o, t: 'znaki', skos: 0 }); zacieki(m, 'cienpas', -3.9, 1.6, 1.25, 1.8, 46, 4, 0.5); if (b === 'prawy') { wielokat(m, 'lakier', [[0.74, 1.4], [0.74, 3.98], [1.46, 3.98], [1.46, 1.4]], 0.04, 0.04); for (const a of [0.8, 1.14]) wielokat(m, 'szyba', [[a, 1.6], [a, 3.86], [a + 0.26, 3.86], [a + 0.26, 1.6]], 0.05, 0.04); } });
    m.widok('przod'); wielokat(m, 'czarny', [[-1.44, 3.9], [-1.4, 4.24], [1.4, 4.24], [1.44, 3.9]], 0.06); wielokat(m, 'zolty', [[-0.72, 3.95], [-0.72, 4.19], [0.72, 4.19], [0.72, 3.95]], 0.03); pismo(m, 'MOTO MADNESS', 0, 4.07, 16, { t: 'czarny', skos: 0 }); lustro((s) => wielokat(m, 'szyba', [[s * 0.05, 2.76], [s * 0.05, 3.8], [s * 1.3, 3.8], [s * 1.36, 2.76]], 0.1, 0.05)); m.wypelnij('czarny', (c) => c.rect(-0.76, 1.5, 1.52, 0.72)); for (let y = 1.58; y < 2.2; y += 0.1) linia(m, 'chrom', 0.045, [[-0.7, y], [0.7, y]]); 
    m.widok('tyl'); wielokat(m, 'czarny', [[-1.4, 3.92], [-1.36, 4.24], [1.36, 4.24], [1.4, 3.92]], 0.06); pismo(m, 'MOTO MADNESS', 0, 4.08, 17, { odw: true, t: 'zolty', skos: 0 }); wielokat(m, 'lakier', [[-0.52, 1.6], [-0.52, 3.84], [0.52, 3.84], [0.52, 1.6]], 0.05, 0.04); wielokat(m, 'szyba', [[-0.4, 2.86], [-0.4, 3.72], [0.4, 3.72], [0.4, 2.86]], 0.06, 0.05); lustro((s) => wielokat(m, 'szyba', [[s * 0.7, 2.9], [s * 0.7, 3.7], [s * 1.36, 3.7], [s * 1.4, 2.9]], 0.06, 0.05)); rejestr(m, 1.86, 0.46); tarcza(m, 0, 2.46, 0.24, { odw: true, t2: 'zolty' }); return m; },
  monster: (k, opis) => { const m = new Malowanie(k, opis), Y = 2.0;
    m.widok('gora'); wielokat(m, 'cienpas', [[0.3, -0.72], [0.3, 0.72], [-1.2, 0.72], [-1.2, -0.72]], 0.1); wielokat(m, 'szyba', [[1.24, -0.86], [1.34, 0], [1.24, 0.86], [0.6, 0.72], [0.52, 0], [0.6, -0.72]], 0.12, 0.05); lustro((s) => { for (let i = 0; i < 9; i++) { const z = 1.4 + i * 0.13; wielokat(m, 'fiolet', [[z, s * 1.3], [z + 0.14, s * (0.5 + 0.35 * los(i))], [z + 0.2, s * 1.3]], 0.01); } });
    boki(m, (o) => { wielokat(m, 'czarny', [[1.02, Y + 1.46], [0.66, Y + 2.1], [0.2, Y + 2.32], [-1.0, Y + 2.3], [-1.7, Y + 1.8], [-1.84, Y + 1.46]], 0.18); wielokat(m, 'szyba', [[0.92, Y + 1.52], [0.6, Y + 2.06], [0.18, Y + 2.24], [-0.42, Y + 2.24], [-0.42, Y + 1.52]], 0.1); wielokat(m, 'szyba', [[-0.56, Y + 1.52], [-0.56, Y + 2.24], [-0.98, Y + 2.21], [-1.6, Y + 1.77], [-1.7, Y + 1.52]], 0.12);
      const zeby = [[2.7, Y], [2.7, Y + 0.7]]; for (let i = 0; i <= 18; i++) { const z = 2.3 - i * 0.27; zeby.push([z, Y + (i % 2 ? 0.62 + 0.2 * los(i) : 1.0 + 0.3 * los(i + 3))]); } zeby.push([-2.7, Y + 0.6], [-2.7, Y]); wielokat(m, 'cienpas', zeby.map(([a, b]) => [a - 0.05, b + 0.06]), 0.01); wielokat(m, 'fiolet', zeby, 0.01); zacieki(m, 'limonka', -2.3, 2.2, Y + 0.2, Y + 0.8, 16, 7, 0.4);
      pismo(m, 'MOTO', 0.16, Y + 1.04, 36, { odw: o, kat: -0.09, obw: 'cienpas' }); pismo(m, 'MADNESS', 0.08, Y + 0.7, 31, { odw: o, kat: -0.09, t: 'limonka', obw: 'cienpas' }); linia(m, 'czarny', 0.02, [[0.92, Y + 1.44], [0.9, Y + 0.34], [-0.5, Y + 0.34], [-0.52, Y + 1.44]]); });
    m.widok('przod'); wielokat(m, 'szyba', [[-0.86, Y + 1.5], [-0.7, Y + 2.2], [0.7, Y + 2.2], [0.86, Y + 1.5]], 0.14, 0.05); m.widok('tyl'); wielokat(m, 'szyba', [[-0.66, Y + 1.5], [-0.52, Y + 2.06], [0.52, Y + 2.06], [0.66, Y + 1.5]], 0.14, 0.05); rejestr(m, Y + 0.74, 0.4, 0.1); for (let i = 0; i < 6; i++) linia(m, 'czarny', 0.03, [[-0.4, Y + 1.08 + i * 0.055], [0.4, Y + 1.08 + i * 0.055]]); return m; },
  buggy: (k, opis) => { const m = new Malowanie(k, opis);
    m.widok('gora'); lustro((s) => { wielokat(m, 'cienpas', [[3.5, s * 0.12], [3.5, s * 0.3], [1.0, s * 0.95], [1.0, s * 0.5]], 0.01); linia(m, 'oranz', 0.07, [[3.4, s * 0.1], [1.0, s * 0.42]]); wielokat(m, 'oranz', [[0.3, s * 0.4], [0.3, s * 0.56], [-1.2, s * 0.56], [-1.2, s * 0.4]], 0.01); }); tarcza(m, 1.8, 0, 0.24, { gora: true, t2: 'oranz' }); pismo(m, 'MM84', -0.45, 0, 34, { gora: true, t: 'cienpas' });
    boki(m, (o) => { wielokat(m, 'cienpas', [[2.7, 0.8], [1.9, 1.6], [0.9, 1.86], [-1.7, 1.3], [-1.7, 0.7], [1, 0.6]], 0.01); wielokat(m, 'lakier', [[1.2, 0.7], [0.4, 1.0], [-1.7, 1.1], [-1.7, 0.8], [0.2, 0.7]], 0.01); wielokat(m, 'oranz', [[-0.5, 0.7], [-1.2, 1.95], [-1.5, 1.95], [-0.86, 0.7]], 0.01); wielokat(m, 'oranz', [[2.3, 0.72], [1.5, 1.0], [1.0, 0.7]], 0.01);
      pismo(m, 'MOTO MADNESS', 0.34, 1.4, 24, { odw: o, kat: 0.05, obw: 'cienpas' }); pismo(m, 'RACING', -0.24, 1.14, 19, { odw: o, kat: 0.05, t: 'oranz', obw: 'cienpas' }); }); m.widok('przod'); tarcza(m, 0, 1.1, 0.13, { t2: 'oranz' }); return m; },
};
