// Passages made of empty crisp cans in the kitchen. Large cans lie straight, and at the kinks there are two small ones each, so the row changes direction gently.
import * as THREE from './three.js';
import { TOR, dnoTunelu } from './track.js';
import { siatka, std, lakier } from './kitchenFurniture.js';

const SCIANKA = 0.35, RANT = 0.45; // thickness of the cardboard and of the metal rim
const NACHODZI = 3.4; // how many cm of the can rest on the furniture it leaves

// How a row is split into cans: [start, end, small or not], in cm from the middle.
function podzial(t) {
  const A = -t.dl / 2, B = t.dl / 2, wynik = [], z = t.y === t.y1 ? 0 : t.gladko, srodek = t.dl - 2 * z, ile = Math.max(1, Math.round(srodek / 34));
  if (z) wynik.push([A, A + z / 2, true], [A + z / 2, A + z, true]);
  for (let i = 0; i < ile; i++) wynik.push([A + z + (srodek * i) / ile, A + z + (srodek * (i + 1)) / ile, false]);
  if (z) wynik.push([B - z, B - z / 2, true], [B - z / 2, B, true]);
  return wynik;
}

export function zbudujPuszki(etykiety, naklejki, drewno, metal) {
  const wynik = new THREE.Group(), korek = std('#b98a58', 0.95), guma = [lakier('#d6352b'), lakier('#2f7fc4')], bambus = lakier('#e3b872');
  const folia = ['#d9dce0', '#b4bcc6'].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.55, side: THREE.BackSide, emissive: '#8b9198', emissiveIntensity: 0.22 })), zlacze = std('#6d747d', 0.4, { metalness: 0.6, side: THREE.BackSide }); // insides alternately lighter and darker, to give a sense of speed
  let nr = 0;
  for (let para = 0; para < TOR.tunele.length; para += 2) {
    const [t1, t2] = TOR.tunele.slice(para, para + 2), t = { ...t1, b: t1.dl }, g = new THREE.Group(), polowa = t.dl / 2, nizej = Math.min(t.y, t.y1), R = t.r + SCIANKA;
    g.position.set((t1.x + t2.x) / 2, 0, (t1.z + t2.z) / 2); g.rotation.y = t.kat; wynik.add(g); // z runs along the cans, x sideways
    const osie = [Math.hypot(t1.x - t2.x, t1.z - t2.z) / 2]; osie.push(-osie[0]);
    const dno = (z) => dnoTunelu(t, z), dodaj = (geo, mat, x = 0, y = 0, z = 0) => { const m = siatka(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    // The worktop that the end of the row lies on. No part of a can goes below it, so wood does not show through the bottom.
    const blat = (z) => Math.max(nizej, z < -polowa + NACHODZI ? t.y : -999, z > polowa - NACHODZI ? t.y1 : -999);
    // A shell of radius r between z0 and z1. Every ring stands at right angles to the bottom that the car drives on.
    const powloka = (x, z0, z1, promien, nad, obrot = 0) => {
      const n = Math.max(1, Math.ceil((z1 - z0) / 1.2)), m = 56, poz = [], uv = [], idx = [];
      for (let k = 0; k <= n; k++) {
        const z = z0 + ((z1 - z0) * k) / n, { h, nach } = dno(Math.max(-polowa, Math.min(polowa, z))), a = Math.atan(nach), r = typeof promien === 'function' ? promien(k / n) : promien;
        for (let j = 0; j <= m; j++) {
          const f = (j / m) * 2 * Math.PI, w = t.r - Math.cos(f) * r; // w = height above the bottom
          poz.push(x + Math.sin(f) * r, Math.max(blat(z) + nad, h + w * Math.cos(a)), z - w * Math.sin(a)); uv.push(j / m + obrot, k / n);
          if (k < n && j < m) { const q = k * (m + 1) + j; idx.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); }
        }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
    };
    for (const x of osie) for (const [z0, z1, mala] of podzial(t)) {
      dodaj(powloka(x, z0 + 0.3, z1 - 0.3, R, 0.04, nr % 2 ? 0.25 : 0), (mala ? naklejki : etykiety)[nr % 4]); nr++;
      dodaj(powloka(x, z0 - (z0 === -polowa ? 1.3 : 0), z1 + (z1 === polowa ? 1.3 : 0), t.r, 0.29), folia[nr % 2]); if (z1 < polowa) dodaj(powloka(x, z1 - 0.35, z1 + 0.35, t.r - 0.03, 0.3), zlacze);
      if (!mala) for (let i = 1; i < 4; i++) { const z = z0 + ((z1 - z0) * i) / 4; dodaj(powloka(x, z - 0.12, z + 0.12, t.r - 0.02, 0.11), zlacze); } // creases in the foil
      for (const z of [z0 + 0.45, z1 - 0.45]) dodaj(powloka(x, z - 0.42, z + 0.42, (u) => R - 0.05 + RANT * Math.sin(Math.PI * u), 0.03), metal);
    }
    // Standing chopping boards with two holes hold both ends, and a flat wooden lip covers the edge.
    for (const s of [-1, 1]) {
      const y = s < 0 ? t.y : t.y1, k = new THREE.Shape(), w = 17.3, h = 18.6, q = 3, r = t.r + 0.3, f = -Math.asin((t.r - 0.5) / r), d = r * Math.cos(f); k.moveTo(-w, 0);
      for (const x of [...osie].sort((a, b) => a - b)) { k.lineTo(x - d, 0); k.absarc(x, t.r, r, Math.PI - f, f, true); k.lineTo(x + d, 0); } // holes open at the bottom, so that wood does not enter the floor of the can
      k.lineTo(w, 0); k.lineTo(w, h - q); k.quadraticCurveTo(w, h, w - q, h); k.lineTo(q - w, h); k.quadraticCurveTo(-w, h, -w, h - q); k.closePath();
      dodaj(new THREE.ExtrudeGeometry(k, { depth: 1.4, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.25, bevelOffset: -0.25, bevelSegments: 4, curveSegments: 40 }), drewno, 0, y + 0.02, s * (polowa + 0.2) - 0.7);
      for (const x of osie) dodaj(new THREE.TorusGeometry(t.r + 0.35, 0.3, 12, 56), metal, x, y + t.r + 0.35, s * (polowa + 0.2) + s * 1.05);
      const naj = new THREE.Shape(); naj.moveTo(0, 0); naj.lineTo(6, 0); naj.lineTo(0, 0.28); naj.closePath();
      dodaj(new THREE.ExtrudeGeometry(naj, { depth: 32, bevelEnabled: false }).rotateY((-s * Math.PI) / 2), drewno, s * 16, y + 0.02, s * (polowa + 1.2));
    }
    // Rubber bands tie both cans together.
    podzial(t).filter(([, , mala]) => !mala).forEach(([z0, z1], i) => {
      for (const u of [0.24, 0.76]) {
        const z = z0 + (z1 - z0) * u, { h, nach } = dno(z), o = osie[0], r = R + 0.22, p = [];
        for (let j = 0; j <= 24; j++) { const f = -Math.PI / 2 + (Math.PI * j) / 24; p.push(new THREE.Vector3(o + Math.cos(f) * r, Math.sin(f) * r, 0)); }
        for (let j = 0; j <= 24; j++) { const f = Math.PI / 2 + (Math.PI * j) / 24; p.push(new THREE.Vector3(-o + Math.cos(f) * r, Math.sin(f) * r, 0)); }
        const sciezka = new THREE.CurvePath(); p.forEach((a, j) => sciezka.add(new THREE.LineCurve3(a, p[(j + 1) % p.length]))); if (t.y === t.y1) continue; // on a board there is no way to pass a band underneath
        const a = Math.atan(nach), m = dodaj(new THREE.TubeGeometry(sciezka, 160, 0.26, 8, true).scale(1, 1, 2.2), guma[(i + para / 2) % 2], 0, h + t.r * Math.cos(a), z - t.r * Math.sin(a)); m.rotation.x = -a;
      }
    });
    // The row does not hang in the air: it lies on cradles, and those on corks, wall brackets or rods between the furniture.
    const kolyska = (z) => {
      const { h, nach } = dno(z), a = Math.atan(nach), y = h - SCIANKA - 1.5; const b = dodaj(new THREE.CapsuleGeometry(1.1, 27, 8, 20).rotateZ(Math.PI / 2), bambus, 0, y - 0.1, z); b.rotation.x = -a;
      for (const x of osie) { const k = dodaj(new THREE.TorusGeometry(R + 0.55, 0.6, 12, 30, Math.PI * 0.6).rotateZ(Math.PI * 1.2), korek, x, h + t.r * Math.cos(a), z - t.r * Math.sin(a)); k.rotation.x = -a; }
      return y - 1;
    };
    if (t.podpora === 'deska') { // the level row above the window lies on a board between the cabinets
      dodaj(new THREE.BoxGeometry(34, 1.8, t.dl - 4.4), drewno, 0, t.y - 0.9 - 0.02, 0);
    } else {
      for (const u of t.podporyNa) {
        const z = -polowa + u * t.dl, y = kolyska(z);
        if (t.podpora === 'korki') for (const x of osie) { const ile = Math.max(1, Math.round((y - nizej) / 4)), w = (y - nizej) / ile; for (let i = 0; i < ile; i++) dodaj(new THREE.CylinderGeometry(2.1 - (i % 2) * 0.12, 2.1 - (i % 2) * 0.12, w - 0.12, 24), korek, x, nizej + (i + 0.5) * w, z); }
        if (t.podpora === 'sciana') { // an arm from the wall and a diagonal strut
          const X = t.sciana, x1 = -Math.sign(X) * 13, ramie = dodaj(new THREE.BoxGeometry(Math.abs(X - x1), 1.5, 2.6), metal, (X + x1) / 2, y - 0.4, z); ramie.castShadow = true;
          const skos = dodaj(new THREE.CylinderGeometry(0.7, 0.7, Math.hypot(13, 13), 14).rotateZ(Math.sign(X) * Math.PI / 4), metal, X - Math.sign(X) * 6.5, y - 7.2, z); skos.castShadow = true;
        }
      }
      if (t.podpora === 'drazki') for (const x of osie) { // two rods from furniture to furniture, with cradles on them
        const p = []; for (let i = 0; i <= 24; i++) { const z = -polowa + 3 + ((t.dl - 6) * i) / 24, y = dno(z).h - 3.4; if (y - 1 > blat(z) || z > -polowa + 5 && z < polowa - 5) p.push(new THREE.Vector3(x, y, z)); }
        dodaj(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 60, 0.95, 14), bambus); for (const k of [p[0], p[p.length - 1]]) dodaj(new THREE.SphereGeometry(1.15, 18, 12), bambus, k.x, k.y, k.z);
      }
    }
  }
  return wynik;
}
