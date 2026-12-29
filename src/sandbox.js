// Sandbox on the bed: a height mesh of kinetic sand. The car carves a tunnel wider than its body, so the sand never covers it, and two funnels move under the surface and fill the tracks.
import * as THREE from './three.js';
import { TOR } from './track.js';
import { siatka, std } from './kitchenFurniture.js';
import { szum, plotno, kostka } from './drawings.js';
import { plastik, drewno } from './playroomFurniture.js';
import { leje, PIASEK } from './toys.js';

const GEST = 0.6, ZASYPUJE = 0.012; // distance between mesh points and how fast a tunnel fills up: the track is still visible on the next lap
const TUNEL = { bok: 2.95, przod: 5.4, tyl: 4.6, dno: 0.2, koleina: 0.05, wal: 2.6, usyp: 0.75 }; // half width and reach from the middle of the car, height of the bottom, width and height of the banks

export function zbudujPiaskownice(scena) {
  const { x0, x1, z0, z1, y } = TOR.piaskownica, X = x1 - x0, D = z1 - z0, nx = Math.ceil(X / GEST), nz = Math.ceil(D / GEST), sx = X / nx, sz = D / nz, ile = (nx + 1) * (nz + 1);
  const W = new Float32Array(ile), H = new Float32Array(ile), poz = new Float32Array(ile * 3), nor = new Float32Array(ile * 3), kolor = new Float32Array(ile * 3), uv = new Float32Array(ile * 2), idx = [];
  const babki = TOR.kolizje.filter((k) => k.babka !== undefined);
  for (let j = 0, n = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, n++) {
    const x = x0 + i * sx, z = z0 + j * sz, brzeg = Math.min(1, Math.min(z - z0, z1 - z) / 6), bok = Math.max(0, 1 - Math.min(x - x0, x1 - x) / 9);
    let h = 0.95 + 0.16 * Math.sin(x * 0.42 + Math.sin(z * 0.13) * 2) * Math.sin(z * 0.55) + 0.1 * Math.sin(z * 1.1 + x * 0.2) + 1.1 * bok * bok; for (const b of babki) h += 0.9 * Math.exp(-((((x - b.x) ** 2 + (z - b.z) ** 2) / (b.r + 2.5) ** 2) ** 2));
    W[n] = 0.12 + h * brzeg; poz[n * 3] = x; poz[n * 3 + 2] = z; uv[n * 2] = x / 24; uv[n * 2 + 1] = z / 24;
    if (i < nx && j < nz) { const a = n, c = n + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  }
  const geo = new THREE.BufferGeometry(); for (const [n, t, k] of [['position', poz, 3], ['normal', nor, 3], ['color', kolor, 3], ['uv', uv, 2]]) geo.setAttribute(n, new THREE.BufferAttribute(t, k)); geo.setIndex(idx);
  const ziarno = plotno(512, 512, (c) => { c.fillStyle = '#f3d08c'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 26000; i++) { c.fillStyle = ['#fff0c4', '#d9a95e', '#e9bd72', '#c48f48', '#ffffff'][i % 5]; c.globalAlpha = 0.55; c.fillRect(szum(i) * 512, szum(i + 0.5) * 512, 1.6, 1.6); } }); ziarno.wrapS = ziarno.wrapT = THREE.RepeatWrapping; ziarno.anisotropy = 8;
  const m = siatka(geo, std('#ffffff', 0.96, { map: ziarno, vertexColors: true })); m.position.y = y + 0.05; m.frustumCulled = false; scena.add(m);

  function przelicz(j0 = 0, j1 = nz) {
    for (let j = j0; j <= j1; j++) for (let i = 0; i <= nx; i++) {
      const n = j * (nx + 1) + i, h = H[n], gx = (H[n - (i > 0 ? 1 : 0)] - H[n + (i < nx ? 1 : 0)]) / (2 * sx), gz = (H[n - (j > 0 ? nx + 1 : 0)] - H[n + (j < nz ? nx + 1 : 0)]) / (2 * sz), l = 1 / Math.hypot(gx, 1, gz), b = 0.72 + 0.28 * Math.min(1, Math.max(0, (h - W[n] + 0.75) / 0.75));
      poz[n * 3 + 1] = h; nor[n * 3] = gx * l; nor[n * 3 + 1] = l; nor[n * 3 + 2] = gz * l; kolor[n * 3] = b; kolor[n * 3 + 1] = b * 0.98; kolor[n * 3 + 2] = b * 0.95;
    }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = geo.attributes.color.needsUpdate = true;
  }
  const odNowa = () => { H.set(W); przelicz(); };
  // Car at (px, pz): everything under and just ahead of it sinks to the bottom of the tunnel, the wheels print a track there, and the pushed-out sand forms the banks.
  function wyzlob(px, pz, kat, zapad) {
    const T = TUNEL, a = Math.sin(kat), b = Math.cos(kat), R = Math.hypot(T.bok + T.wal, T.przod), j0 = Math.max(0, Math.floor((pz - R - z0) / sz)), j1 = Math.min(nz, Math.ceil((pz + R - z0) / sz)), i0 = Math.max(0, Math.floor((px - R - x0) / sx)), i1 = Math.min(nx, Math.ceil((px + R - x0) / sx)), usyp = T.usyp * (0.6 + 0.4 * zapad);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const n = j * (nx + 1) + i, dx = x0 + i * sx - px, dz = z0 + j * sz - pz, wzdluz = dx * a + dz * b, bok = Math.abs(dx * b - dz * a); if (wzdluz > T.przod - 0.2 * Math.min(3, bok) ** 2 || wzdluz < -T.tyl) continue; // rounded at the front
      if (bok < T.bok) { const kolo = Math.abs(bok - 1.5) < 0.62 && wzdluz < 3.2; H[n] = Math.min(H[n], kolo ? T.koleina : T.dno); } // tyre marks in the bottom
      else if (bok < T.bok + T.wal && wzdluz < 3 && H[n] > W[n] - 0.25) { const q = (bok - T.bok) / T.wal; H[n] = Math.max(H[n], W[n] + usyp * Math.sin(Math.PI * Math.min(1, q * 1.15 + 0.12)) * (0.85 + 0.3 * szum(n))); } // a bank does not fill an old tunnel
    }
  }

  // Frame of boards, sand cakes and sand toys
  const deski = ['#e5533d', '#3f8fdc'].map((k) => std(k, 0.55)); for (const k of TOR.kolizje) if (k.deska) { const d = siatka(kostka(k.a, k.wys, k.b, 0.6), deski[k.x < 100 ? 0 : 1]); d.position.set(k.x, k.y, k.z); scena.add(d); for (const s of [-1, 1]) { const r = siatka(kostka(5, k.wys + 1.2, 5, 0.8), drewno); r.position.set(k.x, k.y, k.z + s * (k.b / 2 - 1)); scena.add(r); } }
  const mokry = std('#d9ab62', 0.95, { map: ziarno }); for (const b of babki) {
    const g = new THREE.Group(), cz = (geo, h, x = 0, z = 0) => { const q = siatka(geo, mokry); q.position.set(x, h, z); g.add(q); };
    if (b.babka === 1) { cz(new THREE.CylinderGeometry(3.4, 4.8, 5, 6), 2.5); cz(new THREE.CylinderGeometry(1.8, 2.6, 2.6, 20), 6.2); } // castle with turrets
    else { cz(new THREE.CylinderGeometry(3.6, b.r, 5.6, 28), 2.8); for (let i = 0; i < 6; i++) cz(kostka(1.5, 1.4, 1.5, 0.2), 5.6, 2.7 * Math.cos(i * 1.047), 2.7 * Math.sin(i * 1.047)); }
    const patyk = siatka(new THREE.CylinderGeometry(0.14, 0.14, 5, 10), drewno); patyk.position.y = 9; g.add(patyk); const flaga = siatka(new THREE.PlaneGeometry(3, 2), std(['#e5352d', '#2ea043', '#8a4fd0'][b.babka], 0.7, { side: THREE.DoubleSide })); flaga.position.set(1.5, 10.4, 0); g.add(flaga); g.position.set(b.x, b.y, b.z); scena.add(g);
  }
  { const g = new THREE.Group(), w = siatka(new THREE.CylinderGeometry(5.6, 4.2, 9, 36, 1, true), plastik('#f7b90f', { side: THREE.DoubleSide })), dno = siatka(new THREE.CylinderGeometry(4.2, 4.2, 0.4, 32), plastik('#f7b90f')), p = siatka(new THREE.CylinderGeometry(5.3, 5.2, 0.6, 32), mokry), u = siatka(new THREE.TorusGeometry(5.4, 0.3, 10, 30, Math.PI), plastik('#ffffff')); w.position.y = 4.5; dno.position.y = 0.2; p.position.y = 7.6; u.position.y = 8.8; u.rotation.x = 1.1; g.add(w, dno, p, u); g.position.set(154, y, 590); scena.add(g); } // bucket
  { const g = new THREE.Group(), r = siatka(new THREE.CapsuleGeometry(0.7, 11, 8, 18).rotateX(Math.PI / 2), plastik('#e5352d')), l = siatka(kostka(5.4, 0.6, 7, 0.5), plastik('#e5352d')); r.position.set(0, 1, -6); l.position.set(0, 0.5, 4); g.add(r, l); g.position.set(154, y, 634); g.rotation.y = 0.5; scena.add(g); } // spade

  let swiat = null, dawne = new Map(), czas = 0, klatka = 0; odNowa();
  return (s) => {
    const n = s.niespodzianki; if (s !== swiat || s.czas < czas) { swiat = s; dawne = new Map(); czas = s.czas; odNowa(); }
    const auta = [s, ...s.rywale].map((z) => z.p), sluchaj = Math.abs(s.p.x - (x0 + x1) / 2) < 260 && Math.abs(s.p.z - (z0 + z1) / 2) < 330;
    const wPiasku = auta.filter((p) => { if (p.zapad > 0 && !p.wLocie && !p.upadek) return true; dawne.delete(p); return false; }), dt = Math.min(0.2, s.czas - czas); klatka++;
    if (sluchaj && (wPiasku.length || klatka % 2)) { czas = s.czas; const t = Math.min(1, ZASYPUJE * dt), szybko = Math.min(1, 2.5 * dt);
      for (let i = 0; i < ile; i++) H[i] += (W[i] - H[i]) * t;
      leje(n).forEach((l) => { const R = PIASEK.lej, B = R + 5, j0 = Math.max(0, Math.floor((l.z - B - z0) / sz)), j1 = Math.min(nz, Math.ceil((l.z + B - z0) / sz)), i0 = Math.max(0, Math.floor((l.x - B - x0) / sx)), i1 = Math.min(nx, Math.ceil((l.x + B - x0) / sx)); // funnel: a hollow with a turning spiral; it leaves smooth sand behind
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = j * (nx + 1) + i, dx = x0 + i * sx - l.x, dz = z0 + j * sz - l.z, d = Math.hypot(dx, dz); if (d > B) continue; const u = Math.max(0, 1 - d / R), cel = Math.max(0.1, W[q] - 0.95 * u * u * (3 - 2 * u) + 0.16 * Math.sin(Math.atan2(dz, dx) * 3 + d * 0.8 + n.czas * 3) * Math.min(1, u * 3) * Math.min(1, d / 3)); H[q] += (cel - H[q]) * szybko; } });
    }
    for (const p of wPiasku) { // last, so that there is never sand under the car; a fast pass carves every 1.5 cm
      const byl = dawne.get(p), d = byl ? Math.hypot(p.x - byl.x, p.z - byl.z) : 0, kroki = d < 12 ? Math.max(1, Math.ceil(d / 1.5)) : 1; for (let i = kroki - 1; i >= 0; i--) { const q = i / kroki; wyzlob(byl ? p.x + (byl.x - p.x) * q : p.x, byl ? p.z + (byl.z - p.z) * q : p.z, p.kat, p.zapad); } dawne.set(p, { x: p.x, z: p.z });
    }
    if (!sluchaj || !(wPiasku.length || klatka % 2)) return;
    przelicz();
  };
}
