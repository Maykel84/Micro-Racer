// How the cars look: body from a GLB file, paint, windows, lights and wheels.
// Unit: centimetre. The front of the car faces +z.
import * as THREE from './three.js';
import { LEKKO, OSZCZEDNIE, odchudz } from './device.js';
import { trafWBryle } from './bodyRays.js';
import { wczytajBufor } from './files.js';
import { dodajNierownosci } from './graphics.js';
import { zapalSwiatla } from './carLights.js';
import { detaleAuta, polaczCzesci } from './carDetails.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const LAKIERY = [
  { nazwa: 'Czerwony', kolor: '#a5090f' },
  { nazwa: 'Pomarańczowy', kolor: '#d64408' },
  { nazwa: 'Żółty', kolor: '#e9a100' },
  { nazwa: 'Zielony', kolor: '#07542f' },
  { nazwa: 'Turkusowy', kolor: '#00717c' },
  { nazwa: 'Niebieski', kolor: '#0a2f9c' },
  { nazwa: 'Fioletowy', kolor: '#451480' },
];

// The paint is drawn on one image with five views of the car:
// left side, right side, top, front and rear. S = pixels per centimetre.
const S = 238, SZER = 2048, WYS = 2884, PZ = 4.3, PX = 2.15, PY = 2.6;

const TWORZYWA = {
  lakier: { szorstkosc: 0.42, metal: 0.55 }, // this value only marks the paint, the shader makes it non-metallic
  szyba: { kolor: '#07090c', szorstkosc: 0.04, metal: 0 },
  czarny: { kolor: '#0b0b0c', szorstkosc: 0.55, metal: 0 },
  chrom: { kolor: '#d9dce0', szorstkosc: 0.12, metal: 1 },
  bialy: { kolor: '#f4f2ec', szorstkosc: 0.3, metal: 0.1 },
  lampa: { kolor: '#fff6df', szorstkosc: 0.1, metal: 0, swieci: 0.75 },
  zolty: { kolor: '#ffcf1f', szorstkosc: 0.3, metal: 0.1 },
  pomarancz: { kolor: '#ff8a12', szorstkosc: 0.15, metal: 0, swieci: 0.2 },
  stop: { kolor: '#d10d08', szorstkosc: 0.12, metal: 0, swieci: 0.5 },
};

// Wheels [axle z, radius, width, x] front and rear (same as in tools/bodyShapes.js), height of the side view and numbers for the look of the rims.
const PLIKI = { sportowe: 'sports', van: 'van', terenowka: 'offroader', osobowka: 'estate', kompakt: 'compact', autobus: 'bus' }; // body files in assets/cars/
const AUTA = {
  sportowe: { kola: [[2.42, 0.63, 0.5, 1.45], [-2.32, 0.67, 0.6, 1.45]], wys: 2.6, felga: 'ypsylon', jakosc: 1, maluj: malujSportowe },
  van: { kola: [[2.5, 0.72, 0.54, 1.56], [-2.3, 0.72, 0.54, 1.56]], wys: 3.6, felga: 'dekiel', jakosc: 0.75, maluj: malujVan },
  terenowka: { kola: [[2.35, 0.86, 0.66, 1.54], [-2.3, 0.86, 0.66, 1.54]], wys: 3.6, felga: 'terenowa', jakosc: 0.75, maluj: malujTerenowke },
  osobowka: { kola: [[2.42, 0.65, 0.54, 1.5], [-2.25, 0.65, 0.54, 1.5]], wys: 3, felga: 'ostrza', jakosc: 0.75, maluj: malujOsobowke },
  kompakt: { kola: [[2.02, 0.6, 0.46, 1.38], [-2.06, 0.6, 0.46, 1.38]], wys: 3, felga: 'rajdowa', jakosc: 0.7, maluj: malujKompakt },
  autobus: { kola: [[2.75, 0.92, 0.68, 1.5], [-2.2, 0.92, 0.68, 1.5]], wys: 4.6, felga: 'autobusowa', jakosc: 0.7, maluj: malujAutobus },
};

// Small parts missing from the body mesh: mirrors, exhausts, roof rack, spare wheel.
const lusterka = (auto, mat, x, y, z) => { for (const s of [1, -1]) {
  const l = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat.lakierKola); l.scale.set(0.2, 0.11, 0.14); l.position.set(s * x, y, z); l.rotation.y = s * 0.25;
  const n = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.36, 10), mat.ciemny); n.position.set(s * (x - 0.22), y - 0.07, z - 0.01); n.rotation.z = s * -1.25;
  auto.add(l, n);
} };
function rura(auto, mat, x, y, z, a = 1) { // a: how much wider than tall
  const w = new THREE.Mesh(new THREE.LatheGeometry([[0.07, 0], [0.085, 0.3], [0.1, 0.32], [0.12, 0.3], [0.12, 0]].map((p) => new THREE.Vector2(...p)), 28).rotateX(-Math.PI / 2), mat.chrom);
  w.position.set(x, y, z); w.scale.x = a; const wnetrze = new THREE.Mesh(new THREE.CircleGeometry(0.1, 24).rotateY(Math.PI), mat.ciemny); wnetrze.position.set(x, y, z - 0.2); wnetrze.scale.x = a; auto.add(w, wnetrze);
}
// A straight rod between two points.
function pret(auto, material, a, b, r = 0.05) {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, p.distanceTo(q), 4, 10), material);
  m.position.copy(p).add(q).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize()); auto.add(m);
}
function bagaznik(auto, material, x, y, z0, z1, poprzeczek) {
  for (const s of [1, -1]) { pret(auto, material, [s * x, y + 0.2, z0], [s * x, y + 0.2, z1]); for (const z of [z0 + 0.15, z1 - 0.15]) pret(auto, material, [s * x, y - 0.12, z], [s * x, y + 0.2, z]); }
  for (let i = 0; i < poprzeczek; i++) { const z = z0 + ((z1 - z0) * i) / (poprzeczek - 1); pret(auto, material, [-x, y + 0.2, z], [x, y + 0.2, z], 0.04); }
}
// Engine sticking out of the bus bonnet: ribbed supercharger, belt at the front and a smoked chrome intake with three throttles that open under acceleration.
function silnikZMaski(auto, mat) {
  const g = new THREE.Group(); g.name = 'silnik'; g.position.set(0, 2.24, 2.98); g.rotation.x = 0.13; g.scale.setScalar(0.72); auto.add(g);
  const d = (geo, m, x, y, z) => { const s = new THREE.Mesh(geo, m); s.position.set(x, y, z); g.add(s); return s; };
  const pudlo = (a, h, b, r = 0.05) => { const k = new THREE.Shape(), x = a / 2 - r, y = b / 2 - r; k.absarc(x, y, r, 0, Math.PI / 2); k.absarc(-x, y, r, Math.PI / 2, Math.PI); k.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); k.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2); return new THREE.ExtrudeGeometry(k, { depth: h, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 8 }).rotateX(-Math.PI / 2); };
  d(pudlo(1.3, 0.1, 1.5, 0.14), mat.ciemny, 0, 0.02, 0); d(pudlo(0.86, 0.36, 1.16), mat.tarcza, 0, 0.1, 0); // hole in the bonnet and the supercharger
  for (let i = 0; i < 7; i++) d(pudlo(0.93, 0.03, 0.05, 0.02), mat.chrom, 0, 0.44, -0.45 + i * 0.15); for (const y of [0.18, 0.27, 0.36]) for (const s of [1, -1]) pret(g, mat.chrom, [s * 0.45, y, -0.52], [s * 0.45, y, 0.52], 0.022);
  for (const [y, r] of [[0.32, 0.16], [0.06, 0.12]]) { d(new THREE.CylinderGeometry(r, r, 0.1, 28).rotateX(Math.PI / 2), mat.chrom, 0, y, 0.7); d(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.13, 20).rotateX(Math.PI / 2), mat.ciemny, 0, y, 0.7); }
  for (const s of [1, -1]) pret(g, mat.guma, [s * 0.15, 0.32, 0.7], [s * 0.11, 0.06, 0.7], 0.022); // drive belt
  // Intake: a wide red box leaning forward.
  const profil = new THREE.Shape(); profil.moveTo(-0.5, 0); profil.lineTo(0.42, 0); profil.lineTo(0.56, 0.4); profil.quadraticCurveTo(0.1, 0.46, -0.36, 0.26); profil.closePath();
  d(new THREE.ExtrudeGeometry(profil, { depth: 1.0, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -0.5).rotateY(-Math.PI / 2), mat.dymny, 0, 0.5, 0);
  const klapki = []; for (const x of [-0.33, 0, 0.33]) {
    const o = new THREE.Group(); o.position.set(x, 0.71, 0.54); o.rotation.x = -0.34; g.add(o); const w = (geo, m, z = 0) => { const s = new THREE.Mesh(geo, m); s.position.z = z; o.add(s); return s; };
    w(new THREE.CircleGeometry(0.145, 28), mat.ciemny, 0.03); w(new THREE.TorusGeometry(0.15, 0.026, 12, 32), mat.chrom, 0.04); klapki.push(w(new THREE.CylinderGeometry(0.128, 0.128, 0.014, 28).rotateX(Math.PI / 2), mat.tarcza, 0.05));
  }
  g.userData.klapki = klapki; auto.userData.silnik = g;
}
const DODATKI = {
  sportowe(auto, mat) { lusterka(auto, mat, 1.7, 1.58, 1.0); for (const x of [-0.98, 0.98]) rura(auto, mat, x, 0.46, -3.8, 1.35); },
  van(auto, mat) { lusterka(auto, mat, 1.94, 1.98, 2.85); for (const x of [-0.28, 0.28]) rura(auto, mat, x, 0.42, -3.9); },
  terenowka(auto, mat) {
    lusterka(auto, mat, 1.78, 2.26, 0.86); bagaznik(auto, mat.ciemny, 1.1, 3.12, -3.1, 0.1, 6);
    const zapas = kolo(0.72, 0.42, mat, 'terenowa'); zapas.rotation.y = Math.PI / 2; zapas.position.set(0, 1.86, -3.84); auto.add(zapas);
    pret(auto, mat.ciemny, [-1.0, 1.25, 4.1], [1.0, 1.25, 4.1], 0.07); for (const s of [1, -1]) pret(auto, mat.ciemny, [s, 1.25, 4.1], [s, 0.85, 3.95], 0.07);
    for (const x of [-0.75, -0.25, 0.25, 0.75]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.16, 20).rotateX(Math.PI / 2), mat.chrom), s = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), new THREE.MeshStandardMaterial({ color: '#fff3cf', emissive: '#ffedb8', emissiveIntensity: 0.7 })); l.position.set(x, 3.36, 0.3); s.position.set(x, 3.36, 0.385); auto.add(l, s); }
  },
  kompakt(auto, mat) {
    lusterka(auto, mat, 1.52, 1.56, 0.86); rura(auto, mat, 0.72, 0.34, -3.1); pret(auto, mat.ciemny, [0.42, 2.46, -1.7], [0.42, 3.0, -2.15], 0.018);
    for (const x of [-0.66, -0.23, 0.23, 0.66]) { // four rally lamps on a bar above the bumper
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.16, 28).rotateX(Math.PI / 2), mat.ciemny), s = new THREE.Mesh(new THREE.SphereGeometry(0.152, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.25, 1).rotateX(Math.PI / 2), mat.swiatlo), o = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 10, 32), mat.chrom);
      l.position.set(x, 0.9, 3.3); s.position.set(x, 0.9, 3.375); o.position.set(x, 0.9, 3.38); auto.add(l, s, o);
    }
    pret(auto, mat.ciemny, [-0.8, 0.74, 3.28], [0.8, 0.74, 3.28], 0.03);
    for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.025), mat.czerwien); f.position.set(s * 1.38, 0.33, -2.8); f.rotation.x = 0.1; auto.add(f); } // mud flaps
  },
  autobus(auto, mat) {
    silnikZMaski(auto, mat);
    rura(auto, mat, 1.15, 0.95, -3.95);
    for (const s of [1, -1]) { // large mirrors on arms
      pret(auto, mat.ciemny, [s * 1.5, 3.2, 2.1], [s * 2.05, 3.2, 2.75], 0.05); const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.3, 6, 16), mat.ciemny); l.scale.z = 0.5; l.position.set(s * 2.05, 2.95, 2.75); auto.add(l);
      for (const z of [-3.2, 1.2]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), mat.pomarancz); b.position.set(s * 1.02, 4.08, z); auto.add(b); }
    }
    
    // STOP sign on the side.
    const znak = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 8).toNonIndexed().rotateY(Math.PI / 8).rotateX(Math.PI / 2), mat.czerwien), obwod = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.022, 6, 8).rotateZ(Math.PI / 8), mat.biel), p = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), c = p.getContext('2d');
    c.fillStyle = '#c4120c'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#fff'; c.font = '900 42px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('STOP', 64, 66); const t = new THREE.CanvasTexture(p); t.colorSpace = THREE.SRGBColorSpace;
    znak.geometry.computeVertexNormals(); obwod.position.set(2.3, 2.25, 0.985); auto.add(obwod); znak.position.set(2.3, 2.25, 0.95); auto.add(znak); pret(auto, mat.ciemny, [1.75, 2.25, 0.95], [1.95, 2.25, 0.95], 0.05);
    for (const s of [1, -1]) { const tarcza = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 })); tarcza.position.set(2.3, 2.25, 0.95 + s * 0.035); if (s < 0) tarcza.rotation.y = Math.PI; auto.add(tarcza); }
  },
  osobowka(auto, mat) {
    lusterka(auto, mat, 1.8, 1.62, 1.35); for (const x of [-1.02, 1.02]) rura(auto, mat, x, 0.4, -3.92, 1.7);
    for (const s of [1, -1]) { pret(auto, mat.ciemny, [s * 0.98, 2.39, -2.75], [s * 0.98, 2.5, 0.0], 0.04); for (const z of [-2.7, -1.4, -0.05]) pret(auto, mat.ciemny, [s * 0.98, 2.2, z], [s * 0.98, 2.4 + 0.04 * (z + 2.7), z], 0.04); } // roof rails
  },
};

class Malowanie {
  // wys: how tall a car must fit in the side, front and rear views. jakosc: share of full resolution.
  constructor(kolor, { wys, jakosc }) {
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
  styl(tworzywo) {
    const t = TWORZYWA[tworzywo];
    return [t.kolor ?? this.kolor, `rgb(${t.szorstkosc * 255} ${t.metal * 255} ${(t.swieci ?? 0) * 255})`];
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

const lustro = (rysuj) => { rysuj(1); rysuj(-1); };

function malujSportowe(kolor) {
  const m = new Malowanie(kolor, AUTA.sportowe);

  m.widok('gora');
  // Windscreen and rear window.
  m.ksztalt('szyba', [[1.72, -1.02], [1.86, -0.5], [1.9, 0], [1.86, 0.5], [1.72, 1.02], [0.5, 0.84], [0.42, 0], [0.5, -0.84]], 0.14, 0.09);
  m.ksztalt('szyba', [[-1.3, -0.82], [-1.25, 0], [-1.3, 0.82], [-2.75, 0.9], [-2.85, 0], [-2.75, -0.9]], 0.16, 0.09);
  for (const z of [-1.65, -2.0, -2.35]) m.linia('czarny', 0.07, (c) => { c.moveTo(z, -0.86); c.lineTo(z, 0.86); });
  lustro((s) => {
    // Headlights: a dark housing and two bright strips.
    m.ksztalt('szyba', [[2.95, s * 1.42], [3.55, s * 1.3], [3.8, s * 0.88], [3.62, s * 0.8], [3.2, s * 1.05]], 0.07, 0.05);
    m.linia('lampa', 0.09, (c) => { c.moveTo(3.1, s * 1.33); c.lineTo(3.5, s * 1.22); c.lineTo(3.68, s * 0.92); });
    m.wypelnij('lampa', (c) => c.arc(3.34, s * 1.13, 0.085, 0, 7));
    // Bonnet lines, bonnet vents and gaps.
    m.linia('czarny', 0.028, (c) => { c.moveTo(1.95, s * 1.18); c.lineTo(3.0, s * 0.95); c.lineTo(3.62, s * 0.66); });
    m.ksztalt('czarny', [[2.0, s * 0.62], [2.12, s * 0.98], [2.55, s * 0.86], [2.5, s * 0.66]], 0.05);
  });
  m.linia('czarny', 0.028, (c) => { c.moveTo(3.62, -0.66); c.lineTo(3.7, 0); c.lineTo(3.62, 0.66); });
  m.linia('czarny', 0.028, (c) => { c.moveTo(-3.35, -1.3); c.lineTo(-3.35, 1.3); });

  for (const bok of ['lewy', 'prawy']) {
    m.widok(bok);
    // Side window with a pillar, door, handle, sill.
    m.ksztalt('szyba', [[1.18, 1.5], [0.35, 2.02], [-0.1, 2.12], [-0.75, 2.08], [-0.85, 1.52]], 0.09, 0.08);
    m.ksztalt('szyba', [[-0.98, 1.53], [-0.92, 2.04], [-1.55, 1.86], [-2.0, 1.62]], 0.07, 0.08);
    m.linia('czarny', 0.03, (c) => { c.moveTo(1.2, 1.42); c.lineTo(1.12, 0.75); c.quadraticCurveTo(1.1, 0.5, 0.85, 0.5); c.lineTo(-0.55, 0.5); c.quadraticCurveTo(-0.72, 0.55, -0.78, 0.8); c.lineTo(-0.88, 1.46); });
    m.linia('chrom', 0.06, (c) => { c.moveTo(-0.62, 1.24); c.lineTo(-0.3, 1.25); });
    m.wypelnij('czarny', (c) => c.rect(-1.45, 0.2, 3.05, 0.2));
    m.ksztalt('czarny', [[-1.0, 1.16], [-0.94, 0.82], [-1.24, 0.8], [-1.33, 1.14]], 0.06);
    m.linia('czarny', 0.028, (c) => { c.moveTo(3.18, 1.0); c.lineTo(3.3, 0.35); });
    // Race number.
    m.wypelnij('bialy', (c) => c.arc(0.28, 0.93, 0.33, 0, 7));
    const s = m.styl('czarny');
    [m.barwa, m.cechy].forEach((c, i) => {
      c.save(); c.translate(0.28, 0.93); c.scale(bok === 'lewy' ? -0.01 : 0.01, -0.01);
      c.fillStyle = s[i]; c.font = 'italic 900 50px "Arial Black", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('7', -2, 3); c.restore();
    });
  }

  m.widok('przod');
  m.ksztalt('czarny', [[-0.66, 0.4], [-0.6, 0.7], [0.6, 0.7], [0.66, 0.4]], 0.08);
  lustro((s) => m.ksztalt('czarny', [[s * 0.92, 0.4], [s * 0.95, 0.72], [s * 1.42, 0.76], [s * 1.38, 0.42]], 0.07));
  m.wypelnij('czarny', (c) => c.rect(-2, 0.2, 4, 0.14));

  m.widok('tyl');
  m.wypelnij('czarny', (c) => c.rect(-2.1, 0, 4.2, 0.62));
  m.ksztalt('szyba', [[-1.42, 1.17], [-1.36, 1.42], [1.36, 1.42], [1.42, 1.17]], 0.1, 0.05);
  lustro((s) => {
    for (const x of [0.78, 1.16]) {
      m.linia('stop', 0.055, (c) => c.arc(s * x, 1.295, 0.088, 0, 7));
      m.wypelnij('stop', (c) => c.arc(s * x, 1.295, 0.035, 0, 7));
    }
  });
  m.linia('stop', 0.035, (c) => { c.moveTo(-0.6, 1.295); c.lineTo(0.6, 1.295); });
  m.tylem = true; tablica(m, 0.95, 0.47, 0.13);
  return m;
}

const napis = (m, tekst, x, y, rozmiar, odwrotnie, tworzywo = 'czarny') => [m.barwa, m.cechy].forEach((c, i) => {
  c.save(); c.translate(x, y); c.scale(odwrotnie ? -0.01 : 0.01, -0.01); c.fillStyle = m.styl(tworzywo)[i];
  c.font = `900 ${rozmiar}px "Arial Black", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tekst, 0, 0); c.restore();
});
// Licence plate: the player's name, or the name of the game when there is none. A long name gets smaller letters.
let naTablicy = '';
const tablica = (m, y, s = 0.64, h = 0.145) => {
  const tekst = naTablicy || 'RACER', p = m.barwa;
  m.ksztalt('bialy', [[-s, y - h], [-s, y + h], [s, y + h], [s, y - h]], 0.04, 0.035);
  p.save(); p.font = '900 100px "Arial Black", Arial, sans-serif'; const szer = p.measureText(tekst).width; p.restore();
  napis(m, tekst, 0, y - 0.01, Math.min(h * 145, (s * 18100) / szer), m.tylem);
};
const numer = (m, z, y, nr, bok, r = 0.36) => { m.wypelnij('bialy', (c) => c.arc(z, y, r, 0, 7)); napis(m, nr, z, y - 0.02, 133 * r, bok === 'lewy'); };
const prostokat = (m, tworzywo, x0, x1, y0, y1, r = 0.08, obwodka) => m.ksztalt(tworzywo, [[x0, y0], [x0, y1], [x1, y1], [x1, y0]], r, obwodka);

function malujVan(kolor) {
  const m = new Malowanie(kolor, AUTA.van);
  // Cream top and a lower part in the paint colour. On the nose the split runs down into a V, as on old vans.
  m.widok('gora'); m.wypelnij('bialy', (c) => c.rect(-4.3, -1.56, 8.6, 3.12)); lustro((s) => { for (const z of [2.5, -2.3]) m.wypelnij('lakier', (c) => c.rect(z - 1.2, s > 0 ? 1.56 : -2.4, 2.4, 0.84)); });
  lustro((s) => prostokat(m, 'szyba', 3.02, 3.66, s * 0.05, s * 1.24, 0.1)); // two-part windscreen
  prostokat(m, 'czarny', -1.9, 1.7, -0.84, 0.84, 0.12); for (let z = -1.7; z < 1.7; z += 0.2) m.linia('szyba', 0.05, (c) => { c.moveTo(z, -0.76); c.lineTo(z, 0.76); }); // roll-back fabric roof
  for (const bok of ['lewy', 'prawy']) {
    m.widok(bok);
    m.wypelnij('bialy', (c) => c.rect(-4.3, 1.7, 8.6, 2)); m.linia('chrom', 0.06, (c) => { c.moveTo(-4.1, 1.7); c.lineTo(4.1, 1.7); });
    // Five separate windows in chrome frames, the front one slanted along with the windscreen.
    for (const [a, b] of [[-3.42, -2.34], [-2.16, -1.08], [-0.9, 0.18], [0.36, 1.44]]) prostokat(m, 'szyba', a, b, 1.98, 2.76, 0.14, 0.06);
    m.ksztalt('szyba', [[1.64, 1.98], [1.64, 2.76], [2.62, 2.76], [3.1, 1.98]], 0.13, 0.06); m.linia('chrom', 0.035, (c) => { c.moveTo(2.2, 2.0); c.lineTo(2.2, 2.74); });
    // A front door reaching over the wheel, and a wide sliding door behind it.
    m.linia('czarny', 0.028, (c) => { c.moveTo(3.2, 1.9); c.lineTo(3.12, 1.42); c.moveTo(1.54, 2.86); c.lineTo(1.54, 0.72); c.quadraticCurveTo(1.55, 0.5, 1.72, 0.46); c.moveTo(1.54, 2.86); c.lineTo(2.66, 2.86); c.lineTo(3.2, 1.9); });
    m.linia('czarny', 0.028, (c) => { c.moveTo(1.46, 2.86); c.lineTo(1.46, 0.56); c.quadraticCurveTo(1.46, 0.44, 1.34, 0.44); c.lineTo(-0.87, 0.44); c.quadraticCurveTo(-0.99, 0.44, -0.99, 0.56); c.lineTo(-0.99, 2.86); c.closePath(); });
    for (let i = 0; i < 5; i++) m.linia('czarny', 0.035, (c) => { c.moveTo(-3.62 + i * 0.12, 1.42); c.lineTo(-3.5 + i * 0.12, 1.2); }); // air intakes for the rear engine
    numer(m, 0.24, 1.02, '3', bok); m.wypelnij('czarny', (c) => c.rect(-4.2, 0, 8.4, 0.3));
  }
  m.widok('przod');
  m.wypelnij('bialy', (c) => { c.moveTo(-2, 3.6); c.lineTo(-2, 1.7); c.lineTo(-1.62, 1.7); c.quadraticCurveTo(-0.5, 1.6, 0, 0.72); c.quadraticCurveTo(0.5, 1.6, 1.62, 1.7); c.lineTo(2, 1.7); c.lineTo(2, 3.6); });
  m.linia('chrom', 0.055, (c) => { c.moveTo(-2, 1.7); c.lineTo(-1.62, 1.7); c.quadraticCurveTo(-0.5, 1.6, 0, 0.72); c.quadraticCurveTo(0.5, 1.6, 1.62, 1.7); c.lineTo(2, 1.7); });
  lustro((s) => prostokat(m, 'szyba', s * 0.05, s * 1.26, 1.92, 2.84, 0.12)); m.wypelnij('czarny', (c) => c.rect(-2, 0, 4, 0.34));
  m.widok('tyl'); m.tylem = true;
  m.wypelnij('bialy', (c) => c.rect(-2, 1.7, 4, 2)); m.linia('chrom', 0.06, (c) => { c.moveTo(-2, 1.7); c.lineTo(2, 1.7); }); prostokat(m, 'szyba', -1.02, 1.02, 1.98, 2.66, 0.16, 0.06);
  m.linia('czarny', 0.03, (c) => { c.moveTo(-0.95, 0.72); c.lineTo(-0.95, 1.52); c.lineTo(0.95, 1.52); c.lineTo(0.95, 0.72); }); m.wypelnij('czarny', (c) => c.rect(-2, 0, 4, 0.34)); tablica(m, 1.02);
  return m;
}

function malujTerenowke(kolor) {
  const m = new Malowanie(kolor, AUTA.terenowka);
  m.widok('gora');
  prostokat(m, 'szyba', 0.76, 1.17, -1.2, 1.2, 0.07); lustro((s) => { for (let i = 0; i < 4; i++) m.wypelnij('czarny', (c) => c.rect(1.72 + i * 0.13, s > 0 ? 0.62 : -1.0, 0.06, 0.38)); });
  lustro((s) => m.linia('czarny', 0.03, (c) => { c.moveTo(1.32, s * 1.3); c.lineTo(3.6, s * 1.16); })); m.wypelnij('czarny', (c) => { c.rect(-3.56, -1.5, 4.22, 3.0); c.rect(-4.2, -1.6, 0.64, 3.2); c.rect(3.6, -1.6, 0.6, 3.2); }); // black hard top and bumpers
  for (const bok of ['lewy', 'prawy']) {
    m.widok(bok);
    m.ksztalt('czarny', [[0.98, 2.1], [0.62, 3.3], [-4, 3.3], [-4, 2.1]], 0.04); // black hard top with windows
    m.ksztalt('szyba', [[0.78, 2.18], [0.42, 2.88], [-0.7, 2.88], [-0.7, 2.18]], 0.07);
    for (const [a, b] of [[-1.96, -0.88], [-3.3, -2.14]]) prostokat(m, 'szyba', a, b, 2.18, 2.88, 0.07);
    m.wypelnij('czarny', (c) => c.rect(-4.2, 0.5, 8.4, 0.4)); // sills and bumpers
    for (const z of [2.35, -2.3]) m.ksztalt('czarny', [[z - 1.06, 0.4], [z - 1.02, 1.5], [z - 0.84, 1.83], [z + 0.84, 1.83], [z + 1.02, 1.5], [z + 1.06, 0.4]], 0.08); // inside of the wheel openings
    m.linia('czarny', 0.03, (c) => { c.moveTo(1.0, 2.1); c.lineTo(1.0, 1.06); c.lineTo(0.9, 0.98); c.lineTo(-0.7, 0.98); c.lineTo(-0.8, 1.06); c.lineTo(-0.8, 2.1); }); // one door, with hinges on the outside
    for (const y of [1.86, 1.2]) m.linia('czarny', 0.07, (c) => { c.moveTo(1.1, y); c.lineTo(0.84, y); }); numer(m, 0.12, 1.5, '4', bok, 0.33);
  }
  m.widok('przod');
  prostokat(m, 'szyba', -1.2, 1.2, 2.18, 2.9, 0.08, 0.06); for (let i = 0; i < 8; i++) m.linia('czarny', 0.1, (c) => { const x = (i - 3.5) * 0.17; c.moveTo(x, 1.24); c.lineTo(x, 1.68); }); // upright slots in a painted grille
  lustro((s) => { m.wypelnij('chrom', (c) => c.arc(s * 1.1, 1.44, 0.26, 0, 7)); m.wypelnij('lampa', (c) => c.arc(s * 1.1, 1.44, 0.21, 0, 7)); }); m.wypelnij('czarny', (c) => c.rect(-2.2, 0.5, 4.4, 0.53));
  lustro((s) => m.wypelnij('lampa', (c) => c.arc(s * 0.7, 0.86, 0.12, 0, 7)));
  m.widok('tyl'); m.tylem = true; m.wypelnij('czarny', (c) => c.rect(-2, 2.1, 4, 1.2)); prostokat(m, 'szyba', -1.1, 1.1, 2.2, 2.86, 0.09); m.wypelnij('czarny', (c) => c.rect(-2.2, 0.5, 4.4, 0.55));
  lustro((s) => prostokat(m, 'stop', s * 1.2, s * 1.42, 1.2, 1.75, 0.05, 0.05)); tablica(m, 0.86, 0.5, 0.11);
  return m;
}

function malujOsobowke(kolor) {
  const m = new Malowanie(kolor, AUTA.osobowka);
  m.widok('gora');
  m.ksztalt('szyba', [[1.86, -1.22], [2.0, 0], [1.86, 1.22], [0.62, 1.02], [0.52, 0], [0.62, -1.02]], 0.14, 0.08);
  m.ksztalt('szyba', [[0.2, -0.78], [0.24, 0], [0.2, 0.78], [-2.3, 0.78], [-2.3, -0.78]], 0.12, 0.05); m.linia('czarny', 0.05, (c) => { c.moveTo(-1.0, -0.78); c.lineTo(-1.0, 0.78); }); // glass roof
  m.linia('czarny', 0.028, (c) => { c.moveTo(3.66, -0.86); c.quadraticCurveTo(3.8, 0, 3.66, 0.86); });
  lustro((s) => {
    m.linia('czarny', 0.028, (c) => { c.moveTo(2.02, s * 1.36); c.lineTo(3.4, s * 1.18); c.lineTo(3.66, s * 0.86); });
    m.ksztalt('czarny', [[2.24, s * 0.44], [2.24, s * 0.8], [2.96, s * 0.76], [3.0, s * 0.5]], 0.05); // bonnet vents
    m.ksztalt('czarny', [[3.42, s * 1.56], [3.62, s * 1.48], [3.86, s * 0.94], [3.72, s * 0.9], [3.52, s * 1.24]], 0.05);
  });
  for (const bok of ['lewy', 'prawy']) {
    m.widok(bok);
    // Three windows in one black band under the falling roof.
    m.ksztalt('czarny', [[1.66, 1.5], [0.6, 2.2], [-0.4, 2.27], [-2.62, 2.14], [-3.3, 1.5]], 0.07);
    m.ksztalt('szyba', [[1.5, 1.55], [0.58, 2.14], [-0.36, 2.2], [-0.36, 1.55]], 0.06);
    m.ksztalt('szyba', [[-0.48, 1.55], [-0.48, 2.2], [-1.82, 2.14], [-1.82, 1.55]], 0.06);
    m.ksztalt('szyba', [[-1.94, 1.55], [-1.94, 2.13], [-2.58, 2.08], [-3.08, 1.55]], 0.07);
    for (const s of [[[1.5, 1.48], [1.4, 1.0], [1.34, 0.46], [-0.42, 0.46], [-0.42, 1.5]], [[-0.42, 0.46], [-1.2, 0.46], [-1.48, 0.9], [-1.82, 1.42], [-1.88, 1.5]]]) m.linia('czarny', 0.028, (c) => { c.moveTo(...s[0]); for (const p of s.slice(1)) c.lineTo(...p); });
    m.linia('czarny', 0.02, (c) => { c.moveTo(1.5, 1.22); c.lineTo(-1.5, 1.26); }); // crease between the arches
    m.wypelnij('czarny', (c) => c.rect(-1.42, 0.2, 2.98, 0.16)); m.ksztalt('czarny', [[1.42, 0.5], [1.42, 0.64], [-1.3, 0.56], [-1.3, 0.46]], 0.03);
    m.ksztalt('czarny', [[3.42, 0.98], [3.4, 1.14], [4, 1.16], [4, 0.94]], 0.05); m.ksztalt('czarny', [[-3.3, 1.08], [-3.36, 1.34], [-4, 1.36], [-4, 1.06]], 0.05); numer(m, 0.5, 0.94, '6', bok, 0.27);
  }
  m.widok('przod');
  m.ksztalt('czarny', [[-0.62, 0.42], [-0.8, 0.8], [-0.7, 1.02], [0.7, 1.02], [0.8, 0.8], [0.62, 0.42]], 0.07); // one wide grille with a honeycomb
  for (let y = 0; y < 6; y++) for (let x = 0; x < 13; x++) { const px = (x - 6 + (y % 2) / 2) * 0.112, py = 0.5 + y * 0.092; if (Math.abs(px) < 0.68) m.linia('chrom', 0.009, (c) => { for (let i = 0; i <= 6; i++) c[i ? 'lineTo' : 'moveTo'](px + 0.05 * Math.sin(i * Math.PI / 3), py + 0.05 * Math.cos(i * Math.PI / 3)); }); }
  lustro((s) => { m.ksztalt('czarny', [[s * 0.92, 0.98], [s * 0.9, 1.12], [s * 1.7, 1.18], [s * 1.7, 0.98]], 0.05); m.ksztalt('czarny', [[s * 0.98, 0.38], [s * 1.02, 0.72], [s * 1.5, 0.74], [s * 1.48, 0.4]], 0.06); });
  m.wypelnij('czarny', (c) => c.rect(-1.8, 0.2, 3.6, 0.13)); m.wypelnij('szyba', (c) => c.rect(-1.2, 1.62, 2.4, 0.66));
  m.widok('tyl'); m.tylem = true;
  m.ksztalt('szyba', [[-1.18, 1.52], [-0.96, 2.1], [0.96, 2.1], [1.18, 1.52]], 0.1, 0.07); m.linia('czarny', 0.026, (c) => { c.moveTo(-1.14, 1.46); c.lineTo(-1.06, 0.74); c.lineTo(1.06, 0.74); c.lineTo(1.14, 1.46); }); // tailgate
  m.ksztalt('czarny', [[-1.8, 1.08], [-1.8, 1.36], [1.8, 1.36], [1.8, 1.08]], 0.05); // smoked lamps joined by a narrow strip
  m.wypelnij('czarny', (c) => c.rect(-2, 0.2, 4, 0.34)); tablica(m, 0.88, 0.56, 0.125);
  return m;
}

function malujKompakt(kolor) {
  const m = new Malowanie(kolor, AUTA.kompakt), PASY = [['bialy', 0.62], ['zolty', 0.5], ['czarny', 0.38]]; // rally stripes above the sill, from wheel to wheel
  m.widok('gora');
  m.ksztalt('szyba', [[1.24, -1.12], [1.32, 0], [1.24, 1.12], [0.3, 0.92], [0.24, 0], [0.3, -0.92]], 0.08, 0.06);
  lustro((s) => m.linia('czarny', 0.03, (c) => { c.moveTo(1.36, s * 1.2); c.lineTo(2.75, s * 1.06); c.lineTo(2.98, s * 0.8); })); m.linia('czarny', 0.03, (c) => { c.moveTo(2.98, -0.8); c.quadraticCurveTo(3.06, 0, 2.98, 0.8); });
  lustro((s) => m.ksztalt('czarny', [[1.62, s * 0.36], [1.62, s * 0.82], [2.12, s * 0.78], [2.12, s * 0.4]], 0.04)); prostokat(m, 'czarny', 2.36, 2.6, -0.24, 0.24, 0.05); // bonnet vents
  m.wypelnij('czarny', (c) => c.rect(-0.2, -0.16, 0.1, 0.32)); for (const z of [-1.0, -1.5]) m.linia('czarny', 0.02, (c) => { c.moveTo(z, -0.9); c.lineTo(z, 0.9); });
  for (const bok of ['lewy', 'prawy']) {
    m.widok(bok);
    // Two windows in a black seal: a long door and a small rear one.
    m.ksztalt('czarny', [[1.18, 1.44], [0.24, 2.3], [-1.98, 2.32], [-2.5, 1.44]], 0.07);
    m.ksztalt('szyba', [[1.04, 1.49], [0.22, 2.24], [-0.76, 2.27], [-0.76, 1.49]], 0.05); m.ksztalt('szyba', [[-0.88, 1.49], [-0.88, 2.27], [-1.94, 2.26], [-2.38, 1.49]], 0.06);
    m.linia('czarny', 0.026, (c) => { c.moveTo(1.12, 1.42); c.lineTo(1.1, 0.5); c.quadraticCurveTo(1.08, 0.36, 0.95, 0.36); c.lineTo(-0.7, 0.36); c.quadraticCurveTo(-0.83, 0.36, -0.83, 0.5); c.lineTo(-0.83, 1.42); });
    m.linia('czarny', 0.02, (c) => { c.moveTo(2.9, 1.06); c.quadraticCurveTo(0, 1.22, -2.95, 1.18); }); // crease
    for (const [t, y] of PASY) m.linia(t, 0.1, (c) => { c.moveTo(1.16, y); c.lineTo(-1.2, y); });
    m.linia('czarny', 0.06, (c) => { c.moveTo(-0.48, 1.3); c.lineTo(-0.72, 1.3); }); m.wypelnij('chrom', (c) => c.arc(-2.3, 1.32, 0.075, 0, 7)); // handle and fuel filler
    m.wypelnij('bialy', (c) => c.arc(0.28, 1.0, 0.33, 0, 7)); napis(m, '5', 0.28, 0.99, 46, bok === 'lewy'); m.wypelnij('czarny', (c) => c.rect(-1.4, 0.2, 2.75, 0.11));
    for (const z of [2.02, -2.06]) m.linia('czarny', 0.05, (c) => c.arc(z, 0.6, 0.72, 0, Math.PI)); // thin rubber on the edge of the wheel arch
    for (const [a, b] of [[2.72, 3.4], [-3.4, -2.76]]) m.wypelnij('czarny', (c) => c.rect(a, 0.36, b - a, 0.38)); // bumpers
    m.wypelnij('pomarancz', (c) => c.rect(2.84, 0.86, 0.2, 0.16)); m.wypelnij('stop', (c) => c.rect(-3.2, 0.92, 0.26, 0.28));
  }
  m.widok('przod');
  m.ksztalt('szyba', [[-1.08, 1.5], [-0.92, 2.26], [0.92, 2.26], [1.08, 1.5]], 0.08); m.wypelnij('bialy', (c) => c.rect(-0.94, 2.14, 1.88, 0.2)); napis(m, 'KWA SPORT', 0, 2.24, 14);
  prostokat(m, 'czarny', -1.24, 1.24, 0.8, 1.06, 0.04); for (const y of [0.88, 0.95]) m.linia('chrom', 0.014, (c) => { c.moveTo(-0.62, y); c.lineTo(0.62, y); }); m.linia('stop', 0.025, (c) => c.rect(-0.66, 0.82, 1.32, 0.21));
  lustro((s) => { prostokat(m, 'lampa', s * 0.72, s * 1.13, 0.82, 1.04, 0.03); m.wypelnij('pomarancz', (c) => c.rect(s > 0 ? 1.15 : -1.27, 0.83, 0.12, 0.2)); }); m.wypelnij('czarny', (c) => c.rect(-1.7, 0.36, 3.4, 0.36));
  m.widok('tyl'); m.tylem = true;
  m.ksztalt('szyba', [[-1.02, 1.5], [-0.86, 2.18], [0.86, 2.18], [1.02, 1.5]], 0.08, 0.05); m.linia('czarny', 0.026, (c) => { c.moveTo(-1.12, 1.44); c.lineTo(-1.02, 0.8); c.lineTo(1.02, 0.8); c.lineTo(1.12, 1.44); });
  lustro((s) => { prostokat(m, 'stop', s * 0.78, s * 1.3, 0.92, 1.24, 0.03); m.wypelnij('pomarancz', (c) => c.rect(s > 0 ? 1.12 : -1.3, 0.94, 0.18, 0.13)); m.wypelnij('lampa', (c) => c.rect(s > 0 ? 0.81 : -0.95, 0.94, 0.14, 0.13)); });
  m.wypelnij('czarny', (c) => c.rect(-1.7, 0.36, 3.4, 0.38)); m.linia('chrom', 0.03, (c) => { c.moveTo(-0.3, 1.36); c.lineTo(0.3, 1.36); }); tablica(m, 1.07, 0.6, 0.125);
  return m;
}

function malujAutobus(kolor) {
  const m = new Malowanie(kolor, AUTA.autobus), listwa = (y, h) => m.wypelnij('czarny', (c) => c.rect(-4.3, y, 8.6, h));
  m.widok('gora'); m.ksztalt('bialy', [[-3.5, -1.3], [-3.5, 1.3], [1.45, 1.3], [1.45, -1.3]], 0.3); // white roof
  for (const z of [-2.4, -0.2]) prostokat(m, 'czarny', z - 0.34, z + 0.34, -0.5, 0.5, 0.08, 0.05); // safety hatches
  for (const bok of ['lewy', 'prawy']) {
    m.widok(bok); listwa(2.44, 0.1); listwa(1.98, 0.07); listwa(1.36, 0.07); listwa(0.7, 0.34); for (const z of [2.75, -2.2]) m.wypelnij('lakier', (c) => { c.arc(z, 0.92, 1.3, 0, 7); }); m.wypelnij('lakier', (c) => c.rect(1.95, 0.6, 2.4, 1.8));
    m.wypelnij('czarny', (c) => c.rect(-3.72, 2.68, 5.5, 0.98)); // one dark window band with pillars
    for (let i = 0; i < 6; i++) { const a = -3.62 + i * 0.9; if (i) m.wypelnij('lakier', (c) => c.rect(a - 0.085, 2.68, 0.07, 0.98)); prostokat(m, 'szyba', a, a + 0.8, 2.76, 3.58, 0.07, 0.035); m.linia('chrom', 0.035, (c) => { c.moveTo(a + 0.03, 3.2); c.lineTo(a + 0.77, 3.2); }); }
    if (bok === 'prawy') { prostokat(m, 'lakier', 0.84, 1.78, 1.3, 3.72, 0.05); for (const a of [0.9, 1.34]) prostokat(m, 'szyba', a, a + 0.38, 1.5, 3.56, 0.06, 0.05); } // folding doors for the pupils
    napis(m, 'KACZA SZKOŁA', -0.3, 2.21, 23, bok === 'lewy'); numer(m, -0.35, 1.7, '12', bok, 0.26);
  }
  m.widok('przod'); m.ksztalt('bialy', [[-0.84, 3.66], [-0.84, 3.94], [0.84, 3.94], [0.84, 3.66]], 0.05, 0.03); napis(m, 'KACZA SZKOŁA', 0, 3.79, 19);
  lustro((s) => prostokat(m, 'szyba', s * 0.04, s * 1.4, 2.6, 3.54, 0.14, 0.05));
  prostokat(m, 'czarny', -0.62, 0.62, 1.24, 1.98, 0.14); for (let x = -0.54; x < 0.56; x += 0.12) m.linia('chrom', 0.045, (c) => { c.moveTo(x, 1.28); c.lineTo(x, 1.94); }); m.wypelnij('czarny', (c) => c.rect(-2.2, 0.7, 4.4, 0.46));
  m.widok('tyl'); m.tylem = true; m.wypelnij('czarny', (c) => c.rect(-2.2, 0.7, 4.4, 0.46)); m.wypelnij('czarny', (c) => c.rect(-2.2, 2.44, 4.4, 0.1));
  prostokat(m, 'lakier', -0.62, 0.62, 1.3, 3.72, 0.06, 0.04); prostokat(m, 'szyba', -0.48, 0.48, 2.6, 3.56, 0.08, 0.05); // emergency door
  lustro((s) => prostokat(m, 'szyba', s * 0.76, s * 1.38, 2.66, 3.44, 0.1, 0.05)); tablica(m, 1.76, 0.56);
  return m;
}

function tekstura(plotno, barwna) {
  const t = new THREE.CanvasTexture(plotno.canvas);
  t.flipY = false; t.anisotropy = LEKKO ? 4 : 16;
  t.onUpdate = () => { t.image.width = t.image.height = 0; }; // the graphics card has its own copy now, and phones allow little memory for canvases
  if (barwna) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Paint: a deep, plain colour under a thick layer of clear gloss.
function materialKaroserii(malowanie, kola) {
  const mat = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.09, envMapIntensity: 1.2 });
  const u = { barwa: { value: tekstura(malowanie.barwa, true) }, cechy: { value: tekstura(malowanie.cechy) }, stop: { value: 0 }, oslona: { value: 0 },
    kolaPrzod: { value: new THREE.Vector3(kola[0][0], kola[0][1], kola[0][1]) }, kolaTyl: { value: new THREE.Vector3(kola[1][0], kola[1][1], kola[1][1]) }, ky: { value: malowanie.ky } };
  mat.userData = u;
  mat.onBeforeCompile = (sh) => {
    dodajNierownosci(sh, [0.018, 0, 2.2]); Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 color; varying vec3 vP; varying vec3 vNo; varying float vCien;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vNo = normal; vCien = color.r;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vP; varying vec3 vNo; varying float vCien;
        uniform sampler2D barwa, cechy; uniform vec3 kolaPrzod, kolaTyl; uniform float stop, oslona, ky;
        vec3 mCechy; vec2 gUV, gDX, gDY;
        // Picks the view (side, top, front, rear) by the direction of the surface.
        void wybierzWidok() {
          vec3 n = normalize(vNo), a = abs(n), dx = dFdx(vP), dy = dFdy(vP); vec2 p;
          if (a.x > 0.66 || (a.x > a.y && a.x > a.z)) {
            float s = n.x > 0. ? -1. : 1.;
            p = vec2(${PZ} + s * vP.z, ${PY} - vP.y * ky) + vec2(0., n.x > 0. ? 0. : ${620 / S});
            gDX = vec2(s * dx.z, -dx.y * ky); gDY = vec2(s * dy.z, -dy.y * ky);
          } else if (a.y > 0.62) {
            p = vec2(vP.z + ${PZ}, vP.x + ${PX} + ${1240 / S}); gDX = dx.zx; gDY = dy.zx;
          } else {
            float s = n.z > 0. ? 1. : -1.;
            p = vec2(${PX} + s * vP.x + (n.z > 0. ? 0. : ${1024 / S}), ${PY} - vP.y * ky + ${2264 / S});
            gDX = vec2(s * dx.x, -dx.y * ky); gDY = vec2(s * dy.x, -dy.y * ky);
          }
          vec2 skala = vec2(${S / SZER}, ${S / WYS}); gUV = p * skala; gDX *= skala; gDY *= skala;
        }
        // Black inside of the wheel arches and the underside. k = (axle z, axle height, wheel radius).
        float wnetrze(vec3 k) {
          vec3 n = normalize(vNo); vec2 d = vec2(vP.z - k.x, vP.y - k.y); float od = length(d), x = abs(vP.x);
          float w = max(1. - smoothstep(-.6, -.4, dot(n.zy, d) / od), 1. - smoothstep(1.12, 1.16, x));
          return w * step(.95, x) * (1. - smoothstep(k.z + .12, k.z + .15, od));
        }`)
      .replace('#include <map_fragment>', `
        wybierzWidok();
        mCechy = textureGrad(cechy, gUV, gDX, gDY).rgb;
        diffuseColor.rgb = textureGrad(barwa, gUV, gDX, gDY).rgb;
        float czern = max(max(wnetrze(kolaPrzod), wnetrze(kolaTyl)), smoothstep(.75, .85, -normalize(vNo).y));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.006), czern);
        mCechy = mix(mCechy, vec3(.9, 0., 0.), czern);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mCechy.r;')
      .replace('#include <metalnessmap_fragment>', 'float lak = step(.4, mCechy.g) * step(mCechy.g, .7) * (1. - czern); float metalnessFactor = mCechy.g * (1. - lak);')
      .replace('#include <normal_fragment_maps>', `
        if (swSila > 0.) { // depth of the paint: the colour gets darker and richer towards the edges
          float skos = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * diffuseColor.rgb * .8, skos * .3 * step(.4, mCechy.g) * step(mCechy.g, .7) * (1. - czern));
        }`)
      .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal = nonPerturbedNormal;')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        material.clearcoat *= 1. - czern; `)
      .replace('#include <aomap_fragment>', `
        float zac = mix(.12, 1., smoothstep(0., .8, vCien));
        reflectedLight.indirectDiffuse *= zac; reflectedLight.indirectSpecular *= zac;
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect *= zac;
        #endif`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += mCechy.b * mix(diffuseColor.rgb * 2.2, diffuseColor.rgb * (.35 + 9. * stop) + stop * vec3(1.1, .16, .06), step(diffuseColor.g * 5., diffuseColor.r)) + oslona * vec3(.25, .75, 1.) * (.12 + 1.6 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.));');
  };
  return mat;
}

// A wheel. Behind the spokes there is a bright rim well and a brake disc, so the rim never looks like a hole in the tyre.
function kolo(r, szer, mat, rodzaj) {
  const g = new THREE.Group(), v = (x, y) => new THREE.Vector2(x, y), h = szer / 2, TAU = Math.PI * 2, gruba = rodzaj === 'terenowa' || rodzaj === 'autobusowa';
  const felga = r * (gruba ? 0.6 : rodzaj === 'dekiel' ? 0.66 : 0.75), jasna = rodzaj === 'rajdowa' ? mat.biel : mat.felga;
  const dodaj = (geo, m, x = 0) => { const s = new THREE.Mesh(geo, m); s.position.x = x; s.castShadow = true; s.receiveShadow = true; g.add(s); return s; };
  const obrot = (punkty, n = 64) => new THREE.LatheGeometry(punkty.reverse(), n).rotateZ(-Math.PI / 2), // points run from the hub outwards
    m4 = new THREE.Matrix4(), t4 = new THREE.Matrix4();
  const wokol = (geo, m, ile, x, promien = 0, kat = 0) => { const k = new THREE.InstancedMesh(geo, m, ile); for (let i = 0; i < ile; i++) k.setMatrixAt(i, m4.makeRotationX((i / ile) * TAU + (Array.isArray(kat) ? kat[i % kat.length] : kat)).multiply(t4.makeTranslation(x, promien, 0))); g.add(k); return k; };
  // Tyre with tread grooves.
  const op = [v(felga, -h * 0.9), v(felga + 0.04, -h), v(r * 0.88, -h * 1.03), v(r * 0.95, -h * 0.98), v(r * 0.99, -h * 0.82)];
  for (const x of [-0.45, 0, 0.45]) op.push(v(r, (x - 0.09) * h), v(r - 0.035, (x - 0.06) * h), v(r - 0.035, (x + 0.06) * h), v(r, (x + 0.09) * h));
  op.push(v(r * 0.99, h * 0.82), v(r * 0.95, h * 0.98), v(r * 0.88, h * 1.03), v(felga + 0.04, h), v(felga, h * 0.9));
  dodaj(obrot(op.reverse(), 72), mat.guma);
  // Rim edge and well (the outer side is +x), brake disc with a dark ring.
  dodaj(obrot([v(felga - 0.07, -h * 0.9), v(felga - 0.06, h * 0.55), v(felga - 0.055, h * 0.92), v(felga - 0.015, h * 1.03), v(felga + 0.035, h * 1.02), v(felga + 0.035, h * 0.8)]), jasna);
  dodaj(obrot([v(0, h * 0.02), v(felga - 0.05, h * 0.02)]), mat.studnia);
  if (!gruba && rodzaj !== 'dekiel') { dodaj(obrot([v(0.1, h * 0.24), v(felga * 0.76, h * 0.24), v(felga * 0.76, h * 0.12)]), mat.tarcza); const zacisk = dodaj(new THREE.BoxGeometry(h * 0.3, felga * 0.5, felga * 0.24), mat.czerwien, h * 0.28); zacisk.position.z = -felga * 0.62; }
  if (gruba) for (let i = 0, k = wokol(new THREE.BoxGeometry(szer * 0.5, 0.09, 0.16), mat.guma, 40, 0); i < 40; i++) k.setMatrixAt(i, m4.makeRotationX((i / 40) * TAU).multiply(t4.makeTranslation((i % 2 ? 1 : -1) * szer * 0.27, r + 0.01, 0)));
  // A spoke from radius a to b, with its width at both ends.
  const ramie = (a, b, wa, wb, grub = 0.06) => { const k = new THREE.Shape(); k.moveTo(-wa, a); k.lineTo(wa, a); k.lineTo(wb, b); k.lineTo(-wb, b); k.closePath(); return new THREE.ExtrudeGeometry(k, { depth: grub, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.014, bevelSegments: 2 }).rotateY(Math.PI / 2); };
  const piasta = (R, m) => dodaj(obrot([v(0, h * 0.98), v(R * 0.55, h * 0.96), v(R * 0.92, h * 0.86), v(R, h * 0.5)], 32), m);
  const sruby = (ile, R, x) => wokol(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 6).rotateZ(Math.PI / 2), mat.tarcza, ile, x, R);
  if (rodzaj === 'dekiel') { // van: chrome hubcap and a ring in the car's colour
    dodaj(obrot([v(0, h * 1.02), v(felga * 0.3, h * 0.99), v(felga * 0.52, h * 0.82), v(felga * 0.58, h * 0.66)], 48), mat.chrom);
    dodaj(obrot([v(felga * 0.56, h * 0.66), v(felga * 0.72, h * 0.74), v(felga * 0.95, h * 0.7)], 48), mat.lakierKola); wokol(new THREE.CapsuleGeometry(0.022, 0.05, 4, 8).rotateX(Math.PI / 2), mat.ciemny, 12, h * 0.74, felga * 0.8);
  } else if (rodzaj === 'terenowa') { // off-roader: eight-hole steel rim with a bolted ring
    dodaj(obrot([v(0.17, h * 0.5), v(0.2, h * 0.74), v(felga * 0.62, h * 0.66), v(felga * 0.97, h * 0.5)], 48), mat.felga);
    wokol(new THREE.CylinderGeometry(0.066, 0.066, 0.03, 16).rotateZ(Math.PI / 2), mat.ciemny, 8, h * 0.6, felga * 0.72); dodaj(new THREE.TorusGeometry(felga * 0.99, 0.035, 8, 48).rotateY(Math.PI / 2), mat.chrom, h * 1.02); wokol(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6).rotateZ(Math.PI / 2), mat.tarcza, 16, h * 1.02 + 0.035, felga * 0.99);
    dodaj(obrot([v(0, h * 0.98), v(0.11, h * 0.95), v(0.16, h * 0.7)], 28), mat.lakierKola);
  } else if (rodzaj === 'autobusowa') { // bus: polished lorry rim with oval holes and a ring of nuts
    dodaj(obrot([v(0, h * 1.0), v(0.13, h * 0.96), v(0.16, h * 0.62), v(felga * 0.56, h * 0.56), v(felga * 0.66, h * 0.4), v(felga * 0.97, h * 0.72)], 56), mat.felga);
    wokol(new THREE.CapsuleGeometry(0.04, 0.05, 4, 10).rotateX(Math.PI / 2), mat.ciemny, 10, h * 0.52, felga * 0.8); wokol(new THREE.CylinderGeometry(0.026, 0.026, 0.07, 6).rotateZ(Math.PI / 2), mat.chrom, 10, h * 0.6, felga * 0.47);
  } else if (rodzaj === 'ypsylon') { // sports car: five spokes that split towards the edge
    wokol(ramie(0.08, felga * 0.56, 0.075, 0.05), mat.felga, 5, h * 0.66); for (const s of [1, -1]) wokol(ramie(0, felga * 0.52, 0.034, 0.028).rotateX(s * 0.42).translate(0, felga * 0.5, 0), mat.felga, 5, h * 0.66);
    piasta(0.12, mat.lakierKola); sruby(5, 0.15, h * 0.86);
  } else if (rodzaj === 'ostrza') { // estate: ten broad blades with sharp edges
    wokol(ramie(0.09, felga - 0.02, 0.026, 0.062, 0.05), mat.felga, 10, h * 0.7); wokol(ramie(0.12, felga - 0.05, 0.007, 0.02, 0.012), mat.ciemny, 10, h * 0.7 + 0.06); piasta(0.11, mat.ciemny);
  } else { // compact: eight wide white spokes, as on old rally cars
    wokol(ramie(0.07, felga - 0.02, 0.036, 0.05, 0.06), mat.biel, 8, h * 0.62); piasta(0.11, mat.biel); sruby(4, 0.075, h * 0.98);
  }
  return g;
}

// Lumps of toothpaste on the wheels and lower body. They grow after driving into the paste and then slowly drop off.
const PASTA_NA_AUCIE = new THREE.MeshPhysicalMaterial({ color: '#fbfdff', roughness: 0.3, clearcoat: 0.6 }), GRUDKA = new THREE.SphereGeometry(1, 14, 10);
function oblepienie(auto, karoseria, kola) {
  const los = (n) => { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); }, zbiory = [], o = new THREE.Object3D(), os = new THREE.Vector3(0, 0, 1);
  const dodaj = (rodzic, grudki) => { const m = new THREE.InstancedMesh(GRUDKA, PASTA_NA_AUCIE, grudki.length); m.frustumCulled = false; m.visible = false; rodzic.add(m); zbiory.push({ m, grudki }); };
  kola.forEach((k, i) => { const r = k.userData.r, sz = r * 0.32; dodaj(k.children[0], Array.from({ length: 13 }, (_, n) => { const a = n * 0.483 + los(n + i), bok = los(n * 3 + i) * 2 - 1; return { p: new THREE.Vector3(bok * sz, Math.sin(a) * r * (0.99 - 0.12 * bok * bok), Math.cos(a) * r * (0.99 - 0.12 * bok * bok)), n: new THREE.Vector3(0, Math.sin(a), Math.cos(a)), r: 0.13 + 0.13 * los(n + 7 * i) }; })); });
  // Spots on the body are found by rays cast from the sides, front and rear, low above the ground.
  const grudki = [];
  for (let i = 0; i < 26; i++) {
    const y = 0.75 + 0.75 * los(i), strona = i % 2 ? 1 : -1, bokiem = i < 18, skad = bokiem ? new THREE.Vector3(6 * strona, y, -3.3 + 6.6 * los(i + 40)) : new THREE.Vector3(-1.2 + 2.4 * los(i + 40), y, 9 * strona);
    const t = trafWBryle(karoseria.geometry, skad, bokiem ? new THREE.Vector3(-strona, 0, 0) : new THREE.Vector3(0, 0, -strona)); if (t && Math.abs(bokiem ? t.point.x : t.point.z) > (bokiem ? 1.2 : 2.5)) grudki.push({ p: t.point, n: t.normal, r: 0.1 + 0.2 * los(i + 9) });
  }
  if (grudki.length) dodaj(auto, grudki);
  let ile = 0, dawne = -1;
  return (sekundy, dt) => {
    ile += (Math.min(1, sekundy / 2.6) - ile) * Math.min(1, dt * (sekundy > 3 ? 7 : 2)); if (!sekundy && ile < 0.03) ile = 0; if (Math.abs(ile - dawne) < 0.004 && (ile || !dawne)) return; dawne = ile;
    for (const { m, grudki } of zbiory) {
      m.visible = ile > 0;
      grudki.forEach(({ p, n, r }, i) => { const k = Math.max(0.001, r * Math.min(1, ile * (1 + 1.4 * los(i + 3)))); o.position.copy(p); o.quaternion.setFromUnitVectors(os, n); o.scale.set(k * 1.25, k, k * 0.55); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true;
    }
  };
}

const bryly = {};
// Where the brake lights shine at the rear: [x, y, z, size]. The first values work on both sides, the last is the third light in the middle.
const STOPY = {
  sportowe: [[[1.0, 1.3, -3.9, 1.9]], null], van: [[[1.24, 1.2, -4.0, 1.7]], null], terenowka: [[[1.39, 1.48, -3.75, 1.9]], null],
  osobowka: [[[1.38, 1.24, -3.85, 2.0], [0.7, 1.24, -3.95, 1.2]], [0, 2.16, -3.4, 1.0]], kompakt: [[[1.04, 1.1, -3.15, 1.8]], null], autobus: [[[1.32, 2.1, -4.0, 2.2], [1.1, 3.86, -4.0, 1.4]], null],
};
let blask = null;
function plamaSwiatla() { // soft red spot, shared by all cars
  if (blask) return blask; const p = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), c = p.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [t, k] of [[0, 'rgb(255,150,110)'], [0.16, 'rgb(255,58,34)'], [0.42, 'rgb(120,12,6)'], [0.72, 'rgb(34,2,1)'], [1, '#000']]) g.addColorStop(t, k); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  blask = new THREE.CanvasTexture(p); blask.colorSpace = THREE.SRGBColorSpace; return blask;
}
// Brake lights: a glow around the lamps and a red reflection on the ground behind the car. Returns a function that sets the brightness 0-1.
function swiatlaStop(auto, typ) {
  const wspolne = { map: plamaSwiatla(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false }, m = new THREE.SpriteMaterial(wspolne), g = new THREE.Group(), [boki, srodek] = STOPY[typ];
  const lampa = (x, y, z, w) => { const s = new THREE.Sprite(m); s.position.set(x, y, z - 0.12); s.scale.setScalar(w); g.add(s); };
  for (const [x, y, z, w] of boki) for (const s of [1, -1]) lampa(s * x, y, z, w); if (srodek) lampa(...srodek);
  const ziemia = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 4.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(wspolne)); ziemia.position.set(0, 0.07, boki[0][2] - 1.1); ziemia.name = 'odblask'; g.add(ziemia); auto.add(g); g.visible = false;
  return (ile, naZiemi) => { g.visible = ile > 0.02; m.opacity = 0.95 * ile; ziemia.material.opacity = 0.5 * ile; ziemia.visible = naZiemi; };
}
// Bodies are stored as whole numbers to keep the files small. Here they become ordinary coordinates in centimetres again.
async function wczytajBryle(adres) {
  const { scene } = await new GLTFLoader().parseAsync(await wczytajBufor(adres), ''), siatka = scene.getObjectByProperty('isMesh', true), { geometry } = siatka;
  for (const [nazwa, skala] of [['position', siatka.scale.x], ['normal', 1]]) { const a = geometry.attributes[nazwa], t = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { t[i * 3] = a.getX(i) * skala; t[i * 3 + 1] = a.getY(i) * skala; t[i * 3 + 2] = a.getZ(i) * skala; } geometry.setAttribute(nazwa, new THREE.BufferAttribute(t, 3)); }
  geometry.computeBoundingSphere(); geometry.computeBoundingBox(); return geometry;
}
export async function zbudujAutko(kolor, typ = 'sportowe') {
  const opis = AUTA[typ]; bryly[typ] ??= wczytajBryle(`./assets/cars/${PLIKI[typ]}${LEKKO ? '-light' : ''}.glb.gz`);
  const geo = await bryly[typ];
  const auto = new THREE.Group(); auto.name = 'autko';
  const material = materialKaroserii(opis.maluj(kolor), opis.kola);
  const karoseria = new THREE.Mesh(geo, material);
  karoseria.castShadow = karoseria.receiveShadow = true;
  auto.add(karoseria);

  const mat = {
    guma: new THREE.MeshStandardMaterial({ color: '#131314', roughness: 0.82 }),
    chrom: new THREE.MeshStandardMaterial({ color: '#dfe2e6', roughness: 0.14, metalness: 1 }),
    tarcza: new THREE.MeshStandardMaterial({ color: '#8b8e92', roughness: 0.35, metalness: 1, side: THREE.DoubleSide }),
    ciemny: new THREE.MeshStandardMaterial({ color: '#0a0a0b', roughness: 0.7, side: THREE.DoubleSide }), studnia: new THREE.MeshStandardMaterial({ color: '#4a4e54', roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }),
    biel: new THREE.MeshStandardMaterial({ color: '#f4f2ec', roughness: 0.35 }), swiatlo: new THREE.MeshStandardMaterial({ color: '#fff3c4', roughness: 0.15, emissive: '#ffdf8a', emissiveIntensity: 0.9 }),
    dymny: new THREE.MeshStandardMaterial({ color: '#7d838b', roughness: 0.16, metalness: 1 }),
    pomarancz: new THREE.MeshStandardMaterial({ color: '#ff9a1c', roughness: 0.25, emissive: '#ff7a00', emissiveIntensity: 0.5 }), czerwien: new THREE.MeshStandardMaterial({ color: '#c4120c', roughness: 0.4 }),
    lakierKola: new THREE.MeshPhysicalMaterial({ color: kolor, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.02 }),
    felga: new THREE.MeshStandardMaterial({ color: '#d5d9de', roughness: 0.3, metalness: 0.45 }),
  };
  const kola = [];
  for (const [z, r, szer, x] of opis.kola) for (const s of [1, -1]) {
    const os = new THREE.Group(), k = kolo(r, szer, mat, opis.felga);
    os.position.set(s * x, r, z); os.userData.r = r; if (s < 0) k.rotation.y = Math.PI;
    os.add(k); auto.add(os); kola.push(os);
  }
  DODATKI[typ](auto, mat); const lampy = zapalSwiatla(auto, karoseria, typ, mat); detaleAuta(auto, karoseria, typ, mat); polaczCzesci(auto, [karoseria, ...kola]); const oblep = oblepienie(auto, karoseria, kola);
  auto.traverse((o) => { if (o.isMesh) o.castShadow = !o.material.transparent; });

  // Everything except the wheels goes into the body, which leans in bends.
  const nadwozie = new THREE.Group();
  nadwozie.add(...auto.children.filter((o) => !kola.includes(o)));
  auto.add(nadwozie);

  const poswiata = swiatlaStop(nadwozie, typ); let stop = 0, trzyma = 0;
  const silnik = auto.userData.silnik; let gaz = 0;
  let zgniot = 0, topi = 0, toczenie = 0, dawna = 0, dawneY = null, dawneVy = 0;
  // Suspension. Wheels and axles (unsprung mass) follow the bumps at once, while the heavy body sways above them on springs.
  const sprezyna = (twardosc, tlumienie) => { const s = { x: 0, v: 0, krok(cel, dt) { const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { s.v += ((cel - s.x) * twardosc - s.v * tlumienie) * h; s.x += s.v * h; } return s.x; } }; return s; };
  const ugiecie = sprezyna(330, 9), przechyl = sprezyna(210, 9), nurek = sprezyna(230, 10), kolaY = kola.map(() => sprezyna(2600, 42)), z01 = THREE.MathUtils.clamp;
  auto.userData = {
    kola,
    // Wheels, leaning and lights according to the physics state (vehicle.js).
    ustaw(p, dt) {
      // On a hot burner the rubber melts, and returns to shape after cooling down.
      topi += ((p.stopione > 0.4 ? 1 : 0) - topi) * Math.min(1, dt * 4); 
      // Under a weight stack the car goes flat as a pancake and then springs back into shape.
      zgniot += ((p.plaski > 0.35 ? 1 : 0) - zgniot) * Math.min(1, dt * (p.plaski > 0 ? 22 : 7)); auto.scale.set(1 + 0.32 * zgniot, 1 - 0.72 * zgniot, 1 + 0.14 * zgniot);
      toczenie += p.predkosc * dt;
      const jedzie = Math.min(1, Math.abs(p.predkosc) / 60), droga = toczenie; // each wheel hits a different bump
      const skok = (i) => (0.018 * jedzie + 0.075 * Math.min(1.6, p.wstrzas)) * Math.max(0, Math.sin(droga * (1.7 + 0.23 * i) + i * 2.1) + 0.5 * Math.sin(droga * 3.9 + i * 1.3));
      kola.forEach((os, i) => {
        os.rotation.y = i < 2 ? p.kola : 0; os.scale.set(1 + topi * 0.5, 1 - topi * 0.62, 1 + topi * 0.45); os.position.y = os.userData.r * (1 - topi * 0.62) + kolaY[i].krok(p.wLocie ? -0.16 : skok(i), dt);
        os.children[0].rotation.x = (i % 2 ? -toczenie : toczenie) / os.userData.r;
      });
      oblep(p.upadek ? 0 : p.pasta, dt);
      const zmiana = dt > 0 ? (p.predkosc - dawna) / dt : 0; dawna = p.predkosc;
      if (silnik) { gaz += ((zmiana > 4 || p.predkosc > 70 ? 1 : 0.08) - gaz) * Math.min(1, dt * 10); for (const k of silnik.userData.klapki) k.rotation.x = -1.35 * gaz; silnik.position.x = 0.01 * Math.sin(toczenie * 5 + performance.now() * 0.06); } // the engine shakes at idle
      // A change of vertical speed (bump, landing, step) compresses or stretches the springs.
      const vy = dt > 0 && dawneY !== null ? z01((p.y - dawneY) / dt, -160, 160) : 0; if (Math.abs(p.y - (dawneY ?? p.y)) < 8) ugiecie.v -= z01(vy - dawneVy, -90, 90) * 0.055; dawneY = p.y; dawneVy = vy;
      const srednio = (kolaY[0].x + kolaY[1].x + kolaY[2].x + kolaY[3].x) / 4, bok = (kolaY[1].x + kolaY[3].x - kolaY[0].x - kolaY[2].x) * 0.12, dlugo = (kolaY[2].x + kolaY[3].x - kolaY[0].x - kolaY[1].x) * 0.07;
      ugiecie.krok(p.wLocie ? 0.1 : srednio * 0.4, dt); ugiecie.x = z01(ugiecie.x, -0.24, 0.26);
      przechyl.krok(z01(p.obrot * p.predkosc * 0.00036, -0.13, 0.13) - bok, dt); nurek.krok(z01(-zmiana * 0.0003, -0.045, 0.06) + dlugo, dt);
      nadwozie.rotation.set(z01(nurek.x, -0.1, 0.1), 0, z01(-przechyl.x, -0.17, 0.17));
      nadwozie.position.y = -0.32 * topi + ugiecie.x;
      // After a return to the track the car pulses blue while it cannot be touched.
      const n = p.nietykalny; material.userData.oslona.value = n > 0 ? 0.55 + 0.45 * Math.cos(n * 14) : 0;
      // The lights come on at once and fade smoothly, so even short braking is visible.
      trzyma = p.hamuje ? 0.18 : trzyma - dt; stop += ((trzyma > 0 ? 1 : 0) - stop) * Math.min(1, dt * (trzyma > 0 ? 40 : 11)); material.userData.stop.value = stop; poswiata(stop, !p.wLocie && !p.upadek); lampy(stop, !p.wLocie && !p.upadek && !p.rura);
    },
    przemaluj(nowy, imie = '') {
      naTablicy = imie.toUpperCase(); const m = opis.maluj(nowy); naTablicy = '';
      const u = material.userData;
      u.barwa.value.image = m.barwa.canvas; u.barwa.value.needsUpdate = true;
      u.cechy.value.image = m.cechy.canvas; u.cechy.value.needsUpdate = true;
      mat.lakierKola.color.set(nowy);
    },
  };
  return auto;
}
