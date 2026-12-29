// Toothpaste on the track: a thick spill in which wheels leave grooves, and white tyre prints behind the car.
import * as THREE from './three.js';
import { PLAMY } from './track.js';
import { siatka } from './kitchenFurniture.js';

const GEST = 0.17, KOLO = 0.46, WAL = 0.95; // distance between mesh points in cm, half the groove width and how far the pushed-up ridge reaches
const KOLA = [[1.5, 2.3], [-1.5, 2.3], [1.5, -2.3], [-1.5, -2.3]];
const BIEL = new THREE.Color('#fbfdff'), PASEK = new THREE.Color('#2fa8dc'), SPOD = new THREE.Color('#b9d3dd');
const gladko = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// One spill is a height mesh: a flat puddle with a thick zigzag on top.
function plamaPasty(plama, nr) {
  const X = plama.rx + 0.6, Z = plama.rz + 0.6, nx = Math.ceil((2 * X) / GEST), nz = Math.ceil((2 * Z) / GEST), ile = (nx + 1) * (nz + 1), W = new Float32Array(ile), B = new Float32Array(ile * 3), barwa = new THREE.Color();
  const zygzak = Array.from({ length: 140 }, (_, i) => { const t = (i / 139) * 2 - 1; return [t * plama.rx * 0.86, Math.sin((t + 1) * 7.85 + nr) * plama.rz * 0.72 * (1 - 0.55 * t * t)]; });
  const poz = new Float32Array(ile * 3), nor = new Float32Array(ile * 3), kolor = new Float32Array(ile * 3), idx = [];
  for (let j = 0, n = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, n++) {
    const x = -X + i * GEST, z = -Z + j * GEST, a = Math.atan2(z / plama.rz, x / plama.rx), brzeg = 0.86 + 0.08 * Math.sin(a * 3 + nr) + 0.05 * Math.sin(a * 7 + nr * 2), d = Math.hypot(x / plama.rx, z / plama.rz);
    let s = 99; for (const [u, w] of zygzak) s = Math.min(s, (u - x) ** 2 + (w - z) ** 2); s = Math.sqrt(s);
    const walek = s < 1.15 ? 1.25 * Math.sqrt(1 - (s / 1.15) ** 2) : 0; W[n] = Math.max(0.38 * gladko(brzeg, brzeg - 0.13, d), walek);
    barwa.copy(BIEL).lerp(PASEK, s < 0.36 ? 1 : 0); barwa.toArray(B, n * 3); poz[n * 3] = x; poz[n * 3 + 2] = z;
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (W[a] + W[b] + W[c] + W[d] > 0) idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); for (const [n, t] of [['position', poz], ['normal', nor], ['color', kolor]]) geo.setAttribute(n, new THREE.BufferAttribute(t, 3)); geo.setIndex(idx);
  const m = siatka(geo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 })); m.position.set(plama.x, plama.y + 0.03, plama.z); m.rotation.y = plama.kat ?? 0;
  const H = new Float32Array(ile), co = Math.cos(plama.kat ?? 0), si = Math.sin(plama.kat ?? 0);

  // Rewrites heights, colours and normals in the part of the mesh that changed.
  function odswiez(i0, i1, j0, j1) {
    i0 = Math.max(0, i0 - 1); j0 = Math.max(0, j0 - 1); i1 = Math.min(nx, i1 + 1); j1 = Math.min(nz, j1 + 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const n = j * (nx + 1) + i, h = (a, b) => H[Math.max(0, Math.min(nz, b)) * (nx + 1) + Math.max(0, Math.min(nx, a))], gx = (h(i - 1, j) - h(i + 1, j)) / (2 * GEST), gz = (h(i, j - 1) - h(i, j + 1)) / (2 * GEST), l = Math.hypot(gx, 1, gz);
      poz[n * 3 + 1] = H[n]; nor[n * 3] = gx / l; nor[n * 3 + 1] = 1 / l; nor[n * 3 + 2] = gz / l;
    }
    for (const a of ['position', 'normal', 'color']) geo.attributes[a].needsUpdate = true;
  }
  const odNowa = () => { H.set(W); kolor.set(B); odswiez(0, nx, 0, nz); };
  odNowa(); geo.computeBoundingSphere();
  return {
    m, plama, odNowa,
    // The wheel rolled along a-b: it presses a groove down to the ground and the paste moves aside.
    wycisnij(a, b) {
      const [ax, az, bx, bz] = [a, b].flatMap(([x, z]) => { const dx = x - plama.x, dz = z - plama.z; return [dx * co - dz * si, dx * si + dz * co]; });
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - WAL + X) / GEST)), i1 = Math.min(nx, Math.ceil((Math.max(ax, bx) + WAL + X) / GEST)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - WAL + Z) / GEST)), j1 = Math.min(nz, Math.ceil((Math.max(az, bz) + WAL + Z) / GEST));
      if (i0 > i1 || j0 > j1) return;
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const n = j * (nx + 1) + i; if (!W[n]) continue;
        const x = -X + i * GEST, z = -Z + j * GEST, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(x - ax - t * dx, z - az - t * dz);
        if (d < KOLO) { H[n] = Math.min(H[n], 0.05); barwa.copy(SPOD).toArray(kolor, n * 3); }
        else if (d < WAL && H[n] > 0.1) H[n] = Math.max(H[n], Math.min(1.35, W[n] + 0.3) * (1 - 0.5 * ((d - KOLO) / (WAL - KOLO)) ** 2));
      }
      odswiez(i0, i1, j0, j1);
    },
  };
}

export function zbudujPaste(scena) {
  const plamy = PLAMY.filter((q) => q.typ === 'pasta').map((q, i) => plamaPasty(q, i * 1.9 + 0.6)); for (const { m } of plamy) scena.add(m);
  if (!plamy.length) return { ustaw() {} };
  // Tyre prints: short white dashes, narrower as less paste is left on the wheels.
  const ILE = 700, odciski = zbiorOdciskow(ILE); scena.add(odciski);
  const o = new THREE.Object3D(); let swiat = null, nr = 0, dawne = new Map();
  return {
    ustaw(s) {
      if (s !== swiat) { swiat = s; plamy.forEach((p) => p.odNowa()); odciski.count = nr = 0; dawne = new Map(); }
      for (const { p } of [s, ...s.rywale]) {
        const blisko = plamy.filter(({ plama: q }) => Math.abs(q.y - p.y) < 1.5 && Math.hypot(q.x - p.x, q.z - p.z) < Math.max(q.rx, q.rz) + 7);
        if ((!blisko.length && !p.pasta) || p.wLocie || p.upadek || p.rura) { dawne.delete(p); continue; }
        const sx = Math.sin(p.kat), sz = Math.cos(p.kat), teraz = KOLA.map(([b, w]) => [p.x + sz * b + sx * w, p.z - sx * b + sz * w]), byly = dawne.get(p);
        if (!byly || Math.hypot(byly.kola[0][0] - teraz[0][0], byly.kola[0][1] - teraz[0][1]) > 14) { dawne.set(p, { kola: teraz, droga: 0 }); continue; }
        if (Math.hypot(byly.kola[0][0] - teraz[0][0], byly.kola[0][1] - teraz[0][1]) < 0.05) continue;
        teraz.forEach((k, i) => blisko.forEach((q) => q.wycisnij(byly.kola[i], k)));
        const krok = Math.hypot(teraz[2][0] - byly.kola[2][0], teraz[2][1] - byly.kola[2][1]); let droga = byly.droga;
        if (p.pasta) for (droga += krok; droga > 0.85; droga -= 0.85) for (const i of [2, 3]) {
          const t = 1 - (droga - 0.85) / krok, x = byly.kola[i][0] + (teraz[i][0] - byly.kola[i][0]) * t, z = byly.kola[i][1] + (teraz[i][1] - byly.kola[i][1]) * t, sila = Math.min(1, p.pasta / 2.8);
          if (blisko.some(({ plama: q }) => { const dx = x - q.x, dz = z - q.z, c = Math.cos(q.kat ?? 0), a = Math.sin(q.kat ?? 0); return ((dx * c - dz * a) / q.rx) ** 2 + ((dx * a + dz * c) / q.rz) ** 2 < 0.6; })) continue; // inside the paste there are grooves
          o.position.set(x, p.y + 0.1, z); o.rotation.set(-p.pochyl, p.kat, 0, 'YXZ'); o.scale.set(0.25 + 0.6 * sila, 1, 0.4 + 0.6 * sila); o.updateMatrix(); odciski.setMatrixAt(nr % ILE, o.matrix); nr++; odciski.count = Math.min(nr, ILE); odciski.instanceMatrix.needsUpdate = true;
        }
        dawne.set(p, { kola: teraz, droga });
      }
    },
  };
}

function zbiorOdciskow(ile) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.85, 0.62).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#cde3ec', roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -2 }), ile);
  m.count = 0; m.frustumCulled = false; m.receiveShadow = true; return m;
}
