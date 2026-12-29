// Small parts that turn a toy into a real car: wipers, handles, hooks, aerials, intakes and guards. Each type has its own set.
import * as THREE from './three.js';
import { trafWBryle } from './bodyRays.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function narzedzia(auto, bryla) {
  const o = new THREE.Vector3(), k = new THREE.Vector3();
  const trafienie = (ox, oy, oz, kx, ky, kz) => { const t = trafWBryle(bryla.geometry, o.set(ox, oy, oz), k.set(kx, ky, kz)); return t ? [t.point, t.normal] : [new THREE.Vector3(ox + kx * 5, oy + ky * 5, oz + kz * 5), new THREE.Vector3(-kx, -ky, -kz)]; };
  const n = {
    gora: (x, z, nad = 0) => { const [p, w] = trafienie(x, 9, z, 0, -1, 0); return p.clone().addScaledVector(w, nad); },
    bok: (s, y, z, nad = 0) => { const [p, w] = trafienie(s * 7, y, z, -s, 0, 0); return p.clone().addScaledVector(w, nad); },
    czolo: (x, y, s, nad = 0) => trafienie(x, y, s * 9, 0, 0, -s)[0].clone().add(new THREE.Vector3(0, 0, nad * s)),
    d(geo, m, p, [rx, ry, rz] = [0, 0, 0]) { const s = new THREE.Mesh(geo, m); s.position.copy(p); s.rotation.set(rx, ry, rz); auto.add(s); return s; },
    pret(m, a, b, gr = 0.04) { const p = a.clone(), q = b.clone(), s = new THREE.Mesh(new THREE.CapsuleGeometry(gr, p.distanceTo(q), 4, 10), m); s.position.copy(p).add(q).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize()); auto.add(s); },
    kostka: (a, h, b) => new THREE.BoxGeometry(a, h, b, 1, 1, 1),
    // Wipers rest at the bottom of the windscreen. z0: base of the screen, dz: how far the blade reaches towards the roof.
    wycieraczki(m, z0, dz, x0 = 0.62, dl = 0.72) { for (const x of [x0, x0 - 0.86]) { const a = n.gora(x, z0, 0.03), b = n.gora(x - dl, z0 - dz * 0.35, 0.05), c = n.gora(x - dl * 0.45, z0 - dz * 0.2, 0.05); n.pret(m, a, c, 0.018); n.pret(m, n.gora(x - 0.08, z0 - dz * 0.06, 0.05), b, 0.014); } },
    // Door handle: a dark hollow and a bar across it.
    klamki(m, y, ...zs) { for (const s of [1, -1]) for (const z of zs) { n.d(new THREE.SphereGeometry(1, 16, 10).scale(0.012, 0.055, 0.15), auto.userData.ciemny, n.bok(s, y, z, 0.004)); n.pret(m, n.bok(s, y, z - 0.14, 0.035), n.bok(s, y, z + 0.14, 0.035), 0.024); } },
    // Slats across a bonnet vent painted black, from z0 to z1.
    zaluzje(m, x0, x1, z0, z1, ile) { for (const s of [1, -1]) for (let i = 0; i < ile; i++) { const z = z0 + ((z1 - z0) * i) / (ile - 1); n.pret(m, n.gora(s * x0, z, 0.012), n.gora(s * x1, z, 0.012), 0.018); } },
    antena(m, x, z, dl = 0.7) { const a = n.gora(x, z, 0); n.d(new THREE.SphereGeometry(0.05, 14, 10), m, a); n.pret(m, a, a.clone().add(new THREE.Vector3(0, dl, -dl * 0.45)), 0.013); },
    pletwa(m, z) { const k2 = new THREE.Shape(); k2.moveTo(0.16, 0); k2.quadraticCurveTo(-0.02, 0.03, -0.14, 0.17); k2.lineTo(-0.17, 0); n.d(new THREE.ExtrudeGeometry(k2, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015 }).translate(0, 0, -0.025).rotateY(-Math.PI / 2), m, n.gora(0, z, 0)); },
    // Badge of a make that does not exist: a duck on an enamelled disc. It lies flat on the body and is raised just enough for the whole of it to show.
    znaczek(m, x, y, strona, r = 0.12, zGory = false) {
      const [p, w] = zGory ? trafienie(x, 9, y, 0, -1, 0) : trafienie(x, y, strona * 9, 0, 0, -strona), g = new THREE.Group(), kier = w.clone(), a = new THREE.Vector3(1, 0, 0), b = new THREE.Vector3().crossVectors(kier, a).normalize(); a.crossVectors(b, kier); let nad = 0;
      for (let i = 0; i < 10; i++) { const q = p.clone().addScaledVector(a, Math.cos(i * 0.628) * r * 1.1).addScaledVector(b, Math.sin(i * 0.628) * r * 1.1).addScaledVector(kier, 0.8), t = trafWBryle(bryla.geometry, q, kier.clone().negate()); if (t) nad = Math.max(nad, t.point.sub(p).dot(kier)); }
      const cz = (geo, mt, u, v, h) => { const s = new THREE.Mesh(geo, mt); s.position.set(u, v, h); g.add(s); }; const zn = strona < 0 ? -1 : 1;
      cz(new THREE.CylinderGeometry(r, r, 0.12 + nad, 36).rotateX(Math.PI / 2), auto.userData.ciemny, 0, 0, -0.06 - nad / 2 + 0.012); cz(new THREE.TorusGeometry(r, r * 0.13, 10, 40), m, 0, 0, 0.012);
      cz(new THREE.SphereGeometry(r * 0.5, 20, 12).scale(1.15, 0.7, 0.3), m, 0, -r * 0.2, 0.014); cz(new THREE.SphereGeometry(r * 0.3, 16, 10).scale(1, 1, 0.4), m, r * 0.24 * zn, r * 0.3, 0.014); cz(new THREE.SphereGeometry(r * 0.14, 10, 8).scale(1.7, 0.6, 0.5), auto.userData.pomarancz, r * 0.6 * zn, r * 0.26, 0.014);
      g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, kier)); g.position.copy(p).addScaledVector(kier, nad + 0.01); g.updateMatrix(); for (const s of [...g.children]) { s.applyMatrix4(g.matrix); auto.add(s); }
    },
  }; return n;
}

const DETALE = {
  sportowe(n, mat) {
    n.wycieraczki(mat.ciemny, 1.72, 0.7, 0.66, 0.8); n.znaczek(mat.chrom, 0, 3.72, 1, 0.1, true); n.klamki(mat.lakierKola, 1.22, -0.5);
    n.d(new THREE.CapsuleGeometry(0.22, 2.3, 6, 24).rotateZ(Math.PI / 2).scale(1, 0.11, 1), mat.ciemny, new THREE.Vector3(0, 0.27, 3.74)); // front splitter
    for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) n.d(n.kostka(0.035, 0.2, 0.5), mat.ciemny, new THREE.Vector3(x, 0.34, -3.72), [-0.2, 0, 0]); // diffuser
    n.zaluzje(mat.ciemny, 0.66, 0.9, 2.1, 2.46, 4);
  },
  van(n, mat) {
    for (const x of [0.12, -1.02]) n.pret(mat.ciemny, n.czolo(x + 0.1, 1.86, 1, 0.04), n.czolo(x + 0.75, 2.3, 1, 0.04), 0.018); // wipers
    n.znaczek(mat.chrom, 0, 1.3, 1, 0.2); n.klamki(mat.chrom, 1.56, 1.74, 1.2); n.antena(mat.ciemny, 1.1, 2.5, 0.6);
    for (const k of [1, -1]) { const y = 0.5, z = k * 4.06; n.pret(mat.chrom, new THREE.Vector3(-1.5, y, z - k * 0.12), new THREE.Vector3(1.5, y, z - k * 0.12), 0.09); for (const s of [1, -1]) n.d(new THREE.CapsuleGeometry(0.055, 0.22, 6, 14), mat.chrom, new THREE.Vector3(s * 0.72, y + 0.05, z)); } // chrome bumpers with overriders
    for (const s of [1, -1]) { n.pret(mat.chrom, n.bok(s, 1.55, -1.02, 0.02), n.bok(s, 1.55, -3.3, 0.02), 0.022); for (const z of [1.5, 0.2, -1.1, -2.4]) n.pret(mat.chrom, n.gora(s * 0.98, z, 0), n.gora(s * 0.98, z, 0.16), 0.03); n.pret(mat.chrom, n.gora(s * 0.98, 1.7, 0.16), n.gora(s * 0.98, -2.6, 0.16), 0.03); } // sliding door rail and roof rails
    const deska = new THREE.Shape(); deska.absellipse(0, 0, 0.32, 1.75, 0, Math.PI * 2); const g = new THREE.ExtrudeGeometry(deska, { depth: 0.04, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 4, curveSegments: 40 }).rotateX(-Math.PI / 2); // surfboard on the roof
    n.d(g, mat.lakierKola, new THREE.Vector3(0.5, 3.44, -0.5)); n.d(n.kostka(0.05, 0.015, 3.3), mat.biel, new THREE.Vector3(0.5, 3.525, -0.5)); for (const z of [0.9, -1.8]) n.pret(mat.ciemny, new THREE.Vector3(-1.02, 3.36, z), new THREE.Vector3(1.02, 3.36, z), 0.035);
    n.pret(mat.chrom, n.czolo(-0.22, 1.42, -1, 0.05), n.czolo(0.22, 1.42, -1, 0.05), 0.028);
  },
  terenowka(n, mat) {
    n.wycieraczki(mat.ciemny, 1.24, 0.4, 0.72, 0.78); n.klamki(mat.ciemny, 1.86, -0.52); n.znaczek(mat.chrom, 0, 1.82, 1, 0.09);
    // Flat trapezoid mudguards standing out from the body: painted on top, with a black lining that shows as a thin edge.
    for (const [zk, profil] of [[2.35, [[1.12, 0.62], [0.88, 1.0], [-0.74, 1.02], [-1.24, 0.12]]], [-2.3, [[1.16, 0.3], [0.8, 1.02], [-0.78, 1.02], [-1.1, 0.46]]]]) for (const [skala, material, gleb, x] of [[1, mat.lakierKola, 0.66, 1.62], [0.945, mat.ciemny, 0.7, 1.63]]) {
      const k = new THREE.Shape(), gr = skala === 1 ? 0.945 : 0.9, A = profil.map(([z, y]) => [z * skala, y * skala]), W = profil.map(([z, y]) => [z * skala * gr, y * skala * gr]).reverse(); [...A, ...W].forEach((p, i) => k[i ? 'lineTo' : 'moveTo'](...p)); k.closePath();
      const geo = new THREE.ExtrudeGeometry(k, { depth: gleb - 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.02, bevelSegments: 3 }).translate(0, 0, -(gleb - 0.04) / 2).rotateY(-Math.PI / 2); for (const s of [1, -1]) n.d(geo.clone(), material, new THREE.Vector3(s * x, 0.86, zk));
    }
    for (const s of [1, -1]) { n.pret(mat.ciemny, new THREE.Vector3(s * 1.74, 0.66, 1.05), new THREE.Vector3(s * 1.74, 0.66, -1.05), 0.07); for (const z of [0.9, -0.85]) n.pret(mat.ciemny, new THREE.Vector3(s * 1.74, 0.66, z), new THREE.Vector3(s * 1.36, 0.82, z), 0.05); } // side steps
    const a = n.bok(-1, 1.96, 1.5, 0.05), b = new THREE.Vector3(-1.46, 3.15, 0.66); n.pret(mat.ciemny, a, b, 0.09); n.d(new THREE.CylinderGeometry(0.15, 0.13, 0.26, 18).rotateX(Math.PI / 2), mat.ciemny, b.clone().add(new THREE.Vector3(0, 0.08, 0.04))); // snorkel
    const w = new THREE.Vector3(0, 1.0, 4.02); n.d(new THREE.CylinderGeometry(0.13, 0.13, 0.7, 20).rotateZ(Math.PI / 2), mat.tarcza, w); for (const x of [-0.4, 0.4]) n.d(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 20).rotateZ(Math.PI / 2), mat.ciemny, w.clone().add(new THREE.Vector3(x, 0, 0))); n.d(new THREE.TorusGeometry(0.09, 0.03, 8, 18, 4.6), mat.czerwien, w.clone().add(new THREE.Vector3(0, -0.12, 0.17))); // winch with a hook
    for (const s of [1, -1]) n.d(new THREE.TorusGeometry(0.1, 0.035, 8, 20), mat.czerwien, new THREE.Vector3(s * 1.2, 0.74, 4.02), [0, Math.PI / 2, 0]); // towing eyes
    n.d(n.kostka(0.26, 0.5, 0.6), mat.czerwien, new THREE.Vector3(0.62, 3.63, -2.4)); n.pret(mat.ciemny, new THREE.Vector3(0.62, 3.92, -2.55), new THREE.Vector3(0.62, 3.92, -2.25), 0.025); n.d(n.kostka(0.9, 0.34, 0.7), mat.ciemny, new THREE.Vector3(-0.4, 3.55, -2.3)); // jerry can and a box on the roof
  },
  osobowka(n, mat) {
    n.wycieraczki(mat.ciemny, 1.7, 0.7, 0.72, 0.84); n.klamki(mat.lakierKola, 1.36, -0.22, -1.6); n.pletwa(mat.lakierKola, -2.4);
    n.zaluzje(mat.tarcza, 0.52, 0.72, 2.36, 2.88, 5); n.znaczek(mat.chrom, 0, 0.9, 1, 0.12); n.znaczek(mat.chrom, 0, 1.42, -1, 0.07);
    n.d(new THREE.CapsuleGeometry(0.2, 2.5, 6, 24).rotateZ(Math.PI / 2).scale(1, 0.12, 1), mat.ciemny, new THREE.Vector3(0, 0.26, 3.74)); for (const x of [-0.5, -0.17, 0.17, 0.5]) n.d(n.kostka(0.035, 0.2, 0.4), mat.ciemny, new THREE.Vector3(x, 0.34, -3.8), [-0.2, 0, 0]); // splitter and diffuser
    n.pret(mat.ciemny, n.czolo(0.06, 1.6, -1, 0.04), n.czolo(0.55, 1.68, -1, 0.04), 0.016); // rear wiper
  },
  kompakt(n, mat) {
    n.wycieraczki(mat.ciemny, 1.14, 0.6, 0.6, 0.7); n.antena(mat.ciemny, -0.6, -1.9, 0.9); n.klamki(mat.ciemny, 1.3, -0.6); n.zaluzje(mat.tarcza, 0.42, 0.76, 1.7, 2.06, 4); n.znaczek(mat.chrom, 0, 0.93, 1, 0.085);
    for (const s of [1, -1]) { const p = n.gora(s * 0.72, 2.62, 0.02); n.d(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 18), mat.chrom, p); n.d(new THREE.SphereGeometry(0.025, 10, 8), mat.czerwien, p.clone().add(new THREE.Vector3(0, 0.03, 0))); } // bonnet pins
    for (const [x, z] of [[0.55, 3.24], [-0.5, -3.2]]) { n.d(n.kostka(0.1, 0.3, 0.035), mat.czerwien, new THREE.Vector3(x, 0.32, z), [z > 0 ? -0.5 : 0.5, 0, 0]); } // red tow straps
    for (const s of [1, -1]) n.pret(mat.ciemny, new THREE.Vector3(s * 0.62, 1.5, 0.1), new THREE.Vector3(s * 0.62, 2.34, -0.4), 0.03); // roll cage behind the windows
    n.d(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 20).rotateZ(Math.PI / 2), mat.chrom, n.bok(-1, 1.26, -2.3, 0.01)); // fuel filler
  },
  autobus(n, mat) {
    for (const x of [0.25, -1.15]) n.pret(mat.ciemny, n.czolo(x, 2.44, 1, 0.05), n.czolo(x + 0.55, 3.05, 1, 0.05), 0.022);
    n.znaczek(mat.chrom, 0, 1.64, 1, 0.16);
    n.pret(mat.ciemny, new THREE.Vector3(-1.5, 0.94, 4.12), new THREE.Vector3(1.5, 0.94, 4.12), 0.12); // bumper
    for (const s of [1, -1]) { for (const y of [2.49, 2.015, 1.395]) n.pret(mat.ciemny, n.bok(s, y, y < 1.5 ? 1.3 : 1.7, 0.01), n.bok(s, y, y < 1.5 ? -0.9 : -3.6, 0.01), 0.04); } // rub rails
    for (const y of [1.6, 2.0, 2.4, 2.8, 3.2, 3.6]) n.pret(mat.ciemny, new THREE.Vector3(-1.52, y, -4.1), new THREE.Vector3(-1.16, y, -4.1), 0.028); for (const x of [-1.52, -1.16]) n.pret(mat.ciemny, new THREE.Vector3(x, 1.4, -4.1), new THREE.Vector3(x, 4.0, -4.06), 0.035); // ladder to the roof
    n.pret(mat.pomarancz, new THREE.Vector3(-1.45, 1.2, 4.24), new THREE.Vector3(0.1, 1.2, 4.24), 0.035); // safety arm
    for (const z of [-3, -1.3, 0.8]) n.d(new THREE.CylinderGeometry(0.2, 0.24, 0.12, 20), mat.biel, n.gora(0.85, z, 0.05)); // roof vents
    n.d(new THREE.CapsuleGeometry(0.09, 0.02, 6, 16), mat.pomarancz, n.gora(0, -3.2, 0.08)); // beacon
    n.d(n.kostka(0.5, 0.06, 0.36), mat.ciemny, new THREE.Vector3(-1.72, 0.72, 1.35)); // step by the door
  },
};
export function detaleAuta(auto, bryla, typ, mat) { Object.assign(auto.userData, { ciemny: mat.ciemny, pomarancz: mat.pomarancz }); DETALE[typ](narzedzia(auto, bryla), mat); }

// Merges fixed parts of the same material into one mesh, so that dozens of details do not slow the game down.
export function polaczCzesci(auto, zostaw) {
  const grupy = new Map();
  for (const o of auto.children) if (o.isMesh && !zostaw.includes(o) && !o.name && !o.children.length) { if (!grupy.has(o.material)) grupy.set(o.material, []); grupy.get(o.material).push(o); }
  for (const [material, czesci] of grupy) {
    if (czesci.length < 2) continue;
    const geo = mergeGeometries(czesci.map((o) => { o.updateMatrix(); const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); return g; }));
    auto.remove(...czesci); czesci.forEach((o) => o.geometry.dispose()); const s = new THREE.Mesh(geo, material); s.castShadow = s.receiveShadow = true; auto.add(s);
  }
}
