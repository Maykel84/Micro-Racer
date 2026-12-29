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
const P = (barwa, halo, z, rysuj) => ({ barwa, halo, z, rysuj });
const PODPIS = {
  apex: P('#dcebff', [[1.5, 0.86, 1.2]], 3.9, (p, t, L, S, mat, s) => { p.pas([[s * 1.12, 0.6], [s * 1.36, 0.72], [s * 1.66, 1.08]], L, 0.034, 0.03); p.pas([[s * 1.12, 0.6], [s * 1.3, 0.52], [s * 1.6, 0.5]], L, 0.028, 0.03); t.pas([[s * 1.0, 1.1], [s * 1.68, 1.16]], S, 0.032, 0.05); t.pas([[s * 1.68, 1.16], [s * 1.68, 0.86]], S, 0.028, 0.05); }),
  hauler: P('#e6f0ff', [[1.24, 1.2, 1.2]], 3.9, (p, t, L, S, mat, s) => { p.pas([[s * 1.0, 1.08], [s * 1.2, 1.12], [s * 1.42, 1.3]], L, 0.035); p.okragly(s * 1.2, 1.24, 0.1, { srodek: L, nad: 0.03 }); p.okragly(s * 1.02, 1.2, 0.08, { srodek: L, nad: 0.03 }); t.pas([[s * 0.2, 1.52], [s * 0.9, 1.52], [s * 1.36, 1.54]], S, 0.05, 0.02); t.pas([[s * 0.9, 1.42], [s * 1.36, 1.42]], S, 0.03, 0.03); t.pudelko(s * 1.1, 1.3, 0.3, 0.06, mat.pomarancz); }),
  wagon: P('#fff0cf', [[1.14, 1.16, 1.3], [0.76, 1.16, 1.1]], 4, (p, t, L, S, mat, s) => { for (const x of [0.76, 1.16]) p.okragly(s * x, 1.16, 0.165, { srodek: L, pierscien: L, nad: 0.05 }); p.pudelko(s * 1.44, 1.16, 0.12, 0.3, mat.pomarancz, { nad: 0.05 }); p.pudelko(s * 1.24, 0.72, 0.3, 0.09, mat.pomarancz); t.pudelko(s * 1.24, 1.2, 0.36, 0.2, S, { grub: 0.07 }); t.pudelko(s * 1.24, 1.0, 0.36, 0.12, mat.pomarancz, { grub: 0.07 }); t.pudelko(s * 1.24, 0.88, 0.36, 0.08, mat.biel, { grub: 0.07 }); }),
  rally: P('#ffe7a6', [[0.72, 1.32, 1.0], [0.24, 1.32, 1.0], [1.24, 0.62, 0.9]], 3.5, (p, t, L, S, mat, s) => { p.pudelko(s * 1.02, 1.08, 0.36, 0.2, L, { grub: 0.07 }); p.pudelko(s * 1.27, 1.08, 0.1, 0.2, mat.pomarancz, { grub: 0.07, nad: 0.06 }); t.pudelko(s * 1.18, 1.16, 0.28, 0.32, S, { grub: 0.07 }); t.pudelko(s * 1.18, 0.96, 0.28, 0.08, mat.pomarancz, { grub: 0.07 }); }),
  beast: P('#fff1d6', [[1.24, 1.94, 1.3]], 4, (p, t, L, S, mat, s) => { p.pas([[s * 1.08, 2.12], [s * 1.4, 2.12], [s * 1.4, 1.78], [s * 1.08, 1.78]], L, 0.04, 0.03); p.pudelko(s * 1.22, 1.95, 0.24, 0.14, L, { nad: 0.04 }); t.pudelko(s * 1.32, 2.04, 0.24, 0.6, S, { grub: 0.07, nad: 0.05 }); t.pudelko(s * 1.32, 1.9, 0.14, 0.12, mat.biel, { grub: 0.06, nad: 0.07 }); }),
  madbus: P('#ffe6b4', [[1.0, 1.86, 1.2]], 4.1, (p, t, L, S, mat, s) => { p.okragly(s * 0.98, 1.92, 0.19, { srodek: L, pierscien: L }); p.pudelko(s * 1.0, 1.62, 0.26, 0.1, mat.pomarancz); for (const [x, m] of [[0.94, mat.pomarancz], [1.22, mat.czerwone]]) p.okragly(s * x, 4.07, 0.12, { ramka: mat.ciemny, srodek: m }); t.okragly(s * 1.3, 2.52, 0.15, { srodek: S, pierscien: S, ramka: mat.ciemny }); t.okragly(s * 0.92, 2.52, 0.15, { srodek: mat.pomarancz, ramka: mat.ciemny }); t.okragly(s * 1.1, 2.12, 0.1, { srodek: S, ramka: mat.ciemny }); for (const [x, m] of [[0.94, mat.pomarancz], [1.22, S]]) t.okragly(s * x, 4.08, 0.12, { ramka: mat.ciemny, srodek: m }); }),
  monster: P('#fff0cf', [[0.82, 2.96, 1.2]], 2.6, (p, t, L, S, mat, s) => { p.okragly(s * 0.8, 2.94, 0.2, { srodek: L, pierscien: L }); p.okragly(s * 0.72, 2.6, 0.065, { srodek: mat.pomarancz }); t.pas([[s * 0.8, 2.66], [s * 0.8, 2.96]], S, 0.09, 0.02); }),
  buggy: P('#fff0cf', [[0.34, 1.12, 0.9]], 3.8, () => {}),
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
