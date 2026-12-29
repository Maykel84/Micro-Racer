// Car lights: every car has its own lamp shape, colour and signature at the front and rear. The lamps are real shapes attached to the body.
import * as THREE from './three.js';
import { trafWBryle } from './bodyRays.js';

const TAU = Math.PI * 2, bialy = (barwa, moc) => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: barwa, emissiveIntensity: moc, roughness: 0.25 });
let plamy = null;
function mapy() { // a soft glow and a beam of light on the ground ahead of the car
  if (plamy) return plamy;
  const maluj = (w, h, f) => { const p = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = p.getContext('2d'), o = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 255 * Math.max(0, Math.min(1, f((x + 0.5) / w, (y + 0.5) / h))), n = (y * w + x) * 4; o.data[n] = o.data[n + 1] = o.data[n + 2] = v; o.data[n + 3] = 255; } c.putImageData(o, 0, 0); const t = new THREE.CanvasTexture(p); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const g = (t) => t * t * (3 - 2 * t), odciecie = (a, b, t) => g(Math.max(0, Math.min(1, (t - a) / (b - a))));
  plamy = { poswiata: maluj(64, 64, (x, y) => { const d = Math.hypot(x - 0.5, y - 0.5) * 2; return 0.85 * Math.max(0, 1 - d) ** 3 + 0.25 * Math.max(0, 1 - Math.abs(y - 0.5) * 22) * Math.max(0, 1 - d) ** 1.5; }),
    smuga: maluj(96, 128, (x, y) => { const t = 1 - y, s = 0.13 + 0.3 * t; return [0.3, 0.7].reduce((a, m) => a + Math.exp(-(((x - (0.5 + (m - 0.5) * (1 + t * 0.4))) / s) ** 2) * 2.2), 0) * odciecie(0, 0.12, t) * odciecie(1, 0.35, t) * odciecie(0, 0.14, x) * odciecie(1, 0.86, x) * 0.62; }) };
  return plamy;
}

// Lamp maker. strona: 1 = front, -1 = rear. The depth of a lamp comes from a ray cast at the body.
function warsztat(auto, bryla, strona, mat) {
  const od = new THREE.Vector3(), kier = new THREE.Vector3(0, 0, -strona);
  const punkt = (x, y, nad = 0) => { const t = trafWBryle(bryla.geometry, od.set(x, y, 9 * strona), kier); return new THREE.Vector3(x, y, (t ? t.point.z : 3.8 * strona) + nad * strona); };
  const dodaj = (geo, m, p, kat = 0) => { const s = new THREE.Mesh(geo, m); s.position.copy(p); if (strona < 0) s.rotation.y = Math.PI; s.rotation.z = kat; auto.add(s); return s; };
  return {
    punkt, dodaj,
    // LED tube along the body, through the given points [x, y].
    pas(punkty, m, r = 0.035, nad = 0.02, zamknij = false) { auto.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkty.map(([x, y]) => punkt(x, y, nad)), zamknij, 'catmullrom', 0.15), punkty.length * 10, r, 8, zamknij), m)); },
    // Round headlight: bezel, dark bowl, ring, lens and glass.
    okragly(x, y, r, { ramka = mat.chrom, pierscien, srodek, szklo = true, nad = 0.05 } = {}) {
      const p = punkt(x, y, nad); dodaj(new THREE.CylinderGeometry(r * 1.06, r * 1.1, 0.16, 40).rotateX(Math.PI / 2), mat.ciemny, p.clone().add(new THREE.Vector3(0, 0, -0.07 * strona)));
      dodaj(new THREE.TorusGeometry(r, r * 0.13, 12, 44), ramka, p.clone().add(new THREE.Vector3(0, 0, 0.015 * strona)));
      if (pierscien) dodaj(new THREE.TorusGeometry(r * 0.76, r * 0.09, 10, 40), pierscien, p.clone().add(new THREE.Vector3(0, 0, 0.02 * strona)));
      if (srodek) dodaj(new THREE.SphereGeometry(r * 0.46, 24, 14).scale(1, 1, 0.45), srodek, p);
      if (szklo) dodaj(new THREE.SphereGeometry(r * 0.98, 32, 12, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.32), mat.klosz, p).castShadow = false;
    },
    // Rectangular lamp with rounded corners.
    pudelko(x, y, a, h, m, { nad = 0.03, grub = 0.05, r = 0.03, kat = 0 } = {}) {
      const k = new THREE.Shape(), u = a / 2 - r, v = h / 2 - r; k.absarc(u, v, r, 0, TAU / 4); k.absarc(-u, v, r, TAU / 4, TAU / 2); k.absarc(-u, -v, r, TAU / 2, TAU * 0.75); k.absarc(u, -v, r, TAU * 0.75, TAU);
      return dodaj(new THREE.ExtrudeGeometry(k, { depth: grub, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 6 }), m, punkt(x, y, nad - grub), kat);
    },
  };
}

// Light signature of every car. p = front, t = rear, L = front glow, S = rear glow (brighter when braking).
const PODPIS = {
  // Sports car: cold, slanted LED blades in the headlights, four round rings at the rear with a thin strip between them.
  sportowe: { barwa: '#bfe0ff', halo: [[1.12, 0.98, 1.5]], z: 3.75, rysuj(p, t, L, S, mat, s) {
    p.pas([[s * 0.86, 0.9], [s * 1.16, 0.95], [s * 1.36, 1.06]], L, 0.036); p.pas([[s * 0.98, 1.03], [s * 1.2, 1.09]], L, 0.022); p.pudelko(s * 1.18, 0.56, 0.3, 0.035, L, { r: 0.015 });
    for (const x of [0.8, 1.14]) t.okragly(s * x, 1.27, 0.13, { ramka: mat.ciemny, pierscien: S, srodek: S, nad: 0.03 }); if (s > 0) t.pas([[-0.6, 1.27], [0, 1.28], [0.6, 1.27]], S, 0.018);
  } },
  // Van: large round eyes with an LED ring on both sides of the V, upright oval lenses in chrome at the rear.
  van: { barwa: '#fff3dc', halo: [[1.1, 1.12, 1.6]], z: 3.95, rysuj(p, t, L, S, mat, s) {
    p.okragly(s * 1.1, 1.12, 0.27, { pierscien: L, srodek: L, nad: 0.03 }); p.pudelko(s * 1.1, 0.75, 0.2, 0.07, mat.pomarancz);
    t.pas([[s * 1.24, 0.98], [s * 1.24, 1.42]], mat.chrom, 0.105, 0); t.pas([[s * 1.24, 1.14], [s * 1.24, 1.42]], S, 0.08, 0.06); t.pas([[s * 1.24, 0.97], [s * 1.24, 1.03]], mat.pomarancz, 0.08, 0.06);
  } },
  // Off-roader: warm round lamps with a cross, orange corners, three thick segments stacked at the rear.
  terenowka: { barwa: '#ffe9bf', halo: [[1.1, 1.44, 1.6], [0.7, 0.86, 0.8]], z: 3.8, rysuj(p, t, L, S, mat, s) {
    p.okragly(s * 1.1, 1.44, 0.23, { ramka: mat.ciemny, pierscien: L, srodek: L }); for (const k of [0.785, -0.785]) p.pudelko(s * 1.1, 1.44, 0.4, 0.022, mat.ciemny, { nad: 0.14, r: 0.01, kat: k }); // a cross as on rally lamp covers
    p.okragly(s * 0.7, 0.86, 0.11, { srodek: L }); p.pudelko(s * 1.02, 1.12, 0.34, 0.07, mat.pomarancz);
    for (const [i, m] of [S, mat.pomarancz, S].entries()) t.pudelko(s * 1.31, 1.24 + i * 0.21, 0.2, 0.17, m, { grub: 0.07, nad: 0.06 });
  } },
  // Estate: a narrow blade of light with separate segments, slim rear lamps with a double strip joined across the tailgate.
  osobowka: { barwa: '#dcebff', halo: [[1.22, 1.06, 1.4]], z: 3.85, rysuj(p, t, L, S, mat, s) {
    p.pas([[s * 0.95, 1.1], [s * 1.25, 1.125], [s * 1.52, 1.15]], L, 0.02); for (let i = 0; i < 5; i++) p.pudelko(s * (1.0 + i * 0.11), 1.045 + i * 0.006, 0.07, 0.045, L, { r: 0.012 });
    t.pas([[s * 0.86, 1.29], [s * 1.2, 1.29], [s * 1.58, 1.29]], S, 0.026); t.pas([[s * 1.02, 1.17], [s * 1.3, 1.17], [s * 1.58, 1.17]], S, 0.026); for (let i = 0; i < 4; i++) t.pudelko(s * (1.1 + i * 0.13), 1.23, 0.02, 0.09, S, { r: 0.008 });
    if (s > 0) { t.pas([[-0.86, 1.29], [0, 1.3], [0.86, 1.29]], S, 0.012); t.pudelko(0, 2.17, 0.7, 0.035, S, { r: 0.015 }); }
  } },
  // Compact: square lamps from the old days and four yellow rally lights (on a bar), ribbed lenses at the rear.
  kompakt: { barwa: '#ffd873', halo: [[0.92, 0.93, 1.1], [0.23, 0.9, 1.05], [0.66, 0.9, 1.05]], z: 3.35, rysuj(p, t, L, S, mat, s) {
    p.pudelko(s * 0.92, 0.93, 0.38, 0.2, L); for (const y of [0.88, 0.93, 0.98]) p.pudelko(s * 0.92, y, 0.38, 0.008, mat.chrom, { nad: 0.05, r: 0.003 }); p.pudelko(s * 1.2, 0.93, 0.11, 0.2, mat.pomarancz);
    t.pudelko(s * 0.98, 1.08, 0.26, 0.28, S, { grub: 0.06 }); t.pudelko(s * 1.21, 1.08, 0.13, 0.28, mat.pomarancz, { grub: 0.06 }); for (const y of [0.98, 1.03, 1.08, 1.13, 1.18]) t.pudelko(s * 1.04, y, 0.44, 0.01, mat.ciemny, { nad: 0.055, r: 0.004 });
  } },
  // Bus: round lamps in chrome bezels, warning lights above the windows, double red discs at the rear.
  autobus: { barwa: '#ffe6b4', halo: [[0.92, 1.68, 1.8]], z: 4.1, rysuj(p, t, L, S, mat, s) {
    p.okragly(s * 0.92, 1.68, 0.21, { pierscien: L, srodek: L }); p.pudelko(s * 0.92, 1.34, 0.3, 0.1, mat.pomarancz); for (const [x, m] of [[1.02, mat.czerwone], [1.3, mat.pomarancz]]) p.okragly(s * x, 3.78, 0.12, { ramka: mat.ciemny, srodek: m });
    t.okragly(s * 1.36, 2.16, 0.17, { ramka: mat.ciemny, pierscien: S, srodek: S }); t.okragly(s * 0.94, 2.16, 0.17, { ramka: mat.ciemny, srodek: mat.pomarancz }); t.okragly(s * 1.36, 1.7, 0.11, { srodek: S }); for (const [x, m] of [[1.0, S], [1.27, mat.pomarancz]]) t.okragly(s * x, 3.72, 0.12, { ramka: mat.ciemny, srodek: m });
  } },
};

// Adds the lamps to a car. Returns a function that brightens the rear lights according to braking (0-1).
export function zapalSwiatla(auto, bryla, typ, mat) {
  const { barwa, halo, z, rysuj } = PODPIS[typ], L = bialy(barwa, 2.6), S = new THREE.MeshStandardMaterial({ color: '#8e0906', emissive: '#ff1a0c', emissiveIntensity: 0.55, roughness: 0.2 });
  const m = { ...mat, czerwone: S, klosz: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, transparent: true, opacity: 0.16, clearcoat: 1, depthWrite: false }) };
  const p = warsztat(auto, bryla, 1, m), t = warsztat(auto, bryla, -1, m); for (const s of [1, -1]) rysuj(p, t, L, S, m, s);
  const { poswiata, smuga } = mapy(), wsp = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, color: barwa }, mh = new THREE.SpriteMaterial({ ...wsp, map: poswiata, opacity: 0.55 });
  for (const [x, y, w] of halo) for (const s of [1, -1]) { const h = new THREE.Sprite(mh); h.position.copy(p.punkt(s * x, y, 0.2)); h.scale.setScalar(w); auto.add(h); }
  const ziemia = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 9).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ ...wsp, map: smuga, opacity: 0.4 })); ziemia.position.set(0, 0.075, z + 4.3); ziemia.name = 'smuga'; auto.add(ziemia);
  return (stop, naZiemi) => { S.emissiveIntensity = 0.55 + 4.5 * stop; ziemia.visible = naZiemi; };
}
