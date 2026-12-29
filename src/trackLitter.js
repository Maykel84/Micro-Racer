// Cereal and dry pasta along the track line. Cars and oranges scatter them, but they do not change the driving.
import * as ZWYKLE from 'three'; // the bits are small and numerous, so they keep the plain mesh, and on phones get the simplified one
import * as PROSTE from './three.js';
import { LEKKO } from './device.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TOR, TRASA, BRAMKI, KOLIZJE, PLAMY, REKWIZYTY, najblizszyPunkt, podpora, sciana, dnoPod, lokalnie } from './track.js';
import { pocztowka } from './drawings.js';
import { kolaAutka } from './obstacles.js';
const THREE = LEKKO ? PROSTE : ZWYKLE;

// The track data say how many cm apart they lie and what is on each stretch: odstepPlatkow and odcinki.
const ZA_LINIA = 1.9; // cm outwards from the line
const MEBLE = ['blat', 'szafka', 'kredens', 'stol', 'taca', 'gorna', 'polka', 'nadstawka', 'podest', 'posadzka', 'wanna', 'sedes', 'umywalka', 'pralka', 'pomost', 'komoda', 'rtv', 'atlasy', 'parapet', 'fotel', 'sofa', 'stolik', 'regal', 'skrzynie', 'materac', 'biurko', 'lozko'];

const TOCZY = ['kulka', 'szpulka', 'perla', 'orzech', 'szklana'];
const szum = (n) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };

// A slightly uneven surface, so that the flakes do not look like plastic.
function chropowato(g, ile) {
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + ile * Math.sin(v.x * 9 + 1) * Math.sin(v.y * 11 + 2) * Math.sin(v.z * 10);
    p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  g.computeVertexNormals(); return g;
}
function lokowka() { // hair curler: a soft roll with a hole and a plastic clip
  const barwa = (g, k) => { const c = new THREE.Color(k), n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); return g; };
  const gabka = chropowato(new THREE.LatheGeometry([[0.24, -1.6], [0.62, -1.68], [0.82, -1.5], [0.86, 0], [0.82, 1.5], [0.62, 1.68], [0.24, 1.6], [0.24, -1.6]].map(([x, y]) => new THREE.Vector2(x, y)), 24), 0.06);
  const pasek = new THREE.BoxGeometry(0.3, 3.7, 0.16).translate(0, 0, 0.9), konce = [1, -1].map((s) => new THREE.SphereGeometry(0.3, 12, 10).translate(0, s * 1.85, 0.72));
  return mergeGeometries([barwa(gabka, '#ff9cc4'), barwa(pasek, '#8a4fd0'), ...konce.map((g) => barwa(g, '#8a4fd0'))]).rotateX(Math.PI / 2);
}
function rurka() { // penne: a tube cut at an angle, with grooves
  const g = new THREE.LatheGeometry([[0.42, -1.6], [0.6, -1.6], [0.6, 1.6], [0.42, 1.6], [0.42, -1.6]].map(([x, y]) => new THREE.Vector2(x, y)), 26);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), rowek = r > 0.5 ? 1 + 0.035 * Math.cos(Math.atan2(z, x) * 20) : 1;
    p.setXYZ(i, x * rowek, p.getY(i) + x * 0.75, z * rowek);
  }
  g.rotateX(Math.PI / 2); g.computeVertexNormals(); return g;
}
function kokardka() { // farfalle: a sheet pinched in the middle and wavy
  const g = new THREE.PlaneGeometry(3.4, 2.2, 18, 12).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), t = Math.min(1, Math.abs(x) / 1.1), zw = 0.3 + 0.7 * t ** 0.8;
    const zab = Math.abs(x) > 1.69 ? 0.1 * Math.cos(z * 17) : 0;
    p.setXYZ(i, x + Math.sign(x) * zab, 0.42 * Math.cos(z * 4.2) * (1 - 0.65 * t) + 0.12 * t, z * zw);
  }
  g.computeVertexNormals(); return g;
}

function guzik() { // a disc with a rim and four holes
  const s = new THREE.Shape(); s.absarc(0, 0, 1, 0, Math.PI * 2); for (let i = 0; i < 4; i++) { const h = new THREE.Path(); h.absarc(Math.cos(i * 1.571 + 0.785) * 0.34, Math.sin(i * 1.571 + 0.785) * 0.34, 0.13, 0, Math.PI * 2); s.holes.push(h); }
  return mergeGeometries([new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2, curveSegments: 20 }).rotateX(Math.PI / 2), new THREE.TorusGeometry(0.92, 0.13, 8, 28).rotateX(Math.PI / 2).toNonIndexed()]);
}
function popcorn() { const kule = [[0, 0, 0, 0.55], [0.5, 0.1, 0.2, 0.45], [-0.45, 0.15, 0.25, 0.48], [0.1, 0.35, -0.4, 0.45], [-0.1, 0.4, 0.35, 0.38], [0.2, -0.15, -0.35, 0.4]]; return mergeGeometries(kule.map(([x, y, z, r]) => chropowato(new THREE.SphereGeometry(r, 12, 9), 0.1).translate(x, y, z))); }
function puzel() { // puzzle piece: two tabs and two blanks
  const s = new THREE.Shape(), a = 1.05, r = 0.36; s.moveTo(-a, -a); s.lineTo(-r, -a); s.absarc(0, -a, r, Math.PI, 0, true); s.lineTo(a, -a); s.lineTo(a, -r); s.absarc(a + 0.12, 0, r, -Math.PI / 2 - 0.3, Math.PI / 2 + 0.3, false); s.lineTo(a, a); s.lineTo(r, a); s.absarc(0, a + 0.12, r, -0.3, Math.PI + 0.3, false); s.lineTo(-a, a); s.lineTo(-a, r); s.absarc(-a, 0, r, Math.PI / 2, -Math.PI / 2, true); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 8 }).rotateX(-Math.PI / 2);
}
function kawalek(nr) { // each piece has a different part of one of four pictures
  const g = puzel(), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, x0 = 0.14 + 0.18 * (nr % 5), y0 = nr % 2 ? 0.7 : 0.36; for (let i = 0; i < p.count; i++) n.getY(i) > 0.5 ? u.setXY(i, x0 + p.getX(i) * 0.075, y0 - p.getZ(i) * 0.1) : u.setXY(i, 0.01, 0.06); return g;
}
function szpulka(nr) { // wooden spool with wound thread, lying on its side
  const barwa = (g, k) => { const c = new THREE.Color(k), n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); return g; }, V = (l) => l.map(([x, y]) => new THREE.Vector2(x, y));
  const zwoje = Array.from({ length: 19 }, (_, i) => [0.62 + (i % 2 ? 0.05 : 0), -0.72 + i * 0.08]);
  return mergeGeometries([barwa(new THREE.LatheGeometry(V([[0.14, -1.05], [0.8, -1.05], [0.86, -0.98], [0.8, -0.8], [0.45, -0.74], [0.45, 0.74], [0.8, 0.8], [0.86, 0.98], [0.8, 1.05], [0.14, 1.05], [0.14, -1.05]]), 24), '#dcb27a'), barwa(new THREE.LatheGeometry(V([[0.4, -0.76], ...zwoje, [0.4, 0.76]]), 24), ['#d6352b', '#2f78c4', '#f2a51f', '#2f9e6b', '#c94f9a'][nr])]).rotateX(Math.PI / 2);
}
const krazek = () => new THREE.LatheGeometry([[0.25, 0], [1.2, 0], [1.3, 0.1], [1.3, 0.4], [1.2, 0.5], [0.95, 0.5], [0.88, 0.38], [0.55, 0.38], [0.48, 0.5], [0.25, 0.5], [0.25, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
function zacisk() { // spring clamp with two handles
  const V = (x, y, z) => new THREE.Vector3(x, y, z), zwoje = Array.from({ length: 49 }, (_, i) => { const a = 0.6 + i * 0.27; return V(0.85 * Math.cos(a), -0.25 + i * 0.0105, 0.85 * Math.sin(a)); });
  return mergeGeometries([new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(2.3, -0.25, 0.9), ...zwoje, V(2.3, 0.25, -0.3)]), 90, 0.14, 7), ...[[0.9, -0.25], [-0.3, 0.25]].map(([z, y]) => new THREE.CapsuleGeometry(0.26, 0.8, 5, 10).rotateZ(Math.PI / 2).translate(2.4, y * 0.6, z))]);
}
const mat = (color, roughness = 0.85, side = THREE.FrontSide) => new THREE.MeshStandardMaterial({ color, roughness, side });
const RODZAJE = {
  kolko: () => ({ geo: chropowato(new THREE.TorusGeometry(0.76, 0.36, 10, 20).rotateX(Math.PI / 2), 0.05), mat: mat('#d9a04e'), wys: 0.36 }),
  kulka: () => ({ geo: chropowato(new THREE.SphereGeometry(0.85, 18, 12), 0.09), mat: mat('#5a2f17'), wys: 0.83 }),
  rurka: () => ({ geo: rurka(), mat: mat('#e8bf62', 0.6, THREE.DoubleSide), wys: 0.6 }),
  // bathroom: hair curlers, bath pearls and cotton buds
  lok: () => ({ geo: lokowka(), mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), wys: 0.85 }),
  perla: () => ({ geo: new THREE.SphereGeometry(0.8, 20, 14), mat: new THREE.MeshPhysicalMaterial({ color: '#f29ac0', roughness: 0.2, clearcoat: 1 }), wys: 0.8 }),
  patyczek: () => ({ geo: mergeGeometries([new THREE.CylinderGeometry(0.13, 0.13, 4.6, 10), ...[1, -1].map((s) => new THREE.SphereGeometry(0.36, 14, 10).scale(1, 1.9, 1).translate(0, s * 2.4, 0))]).rotateX(Math.PI / 2), mat: mat('#f4f8fb', 0.8), wys: 0.34 }),
  // living room: buttons, popcorn, coins, nuts and puzzle pieces
  guzik: () => ({ geo: guzik(), mat: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.25, clearcoat: 0.8 }), wys: 0.2, barwy: ['#e0453a', '#2f78c4', '#f2a51f', '#2f9e6b', '#8a5bb0'] }),
  popcorn: () => ({ geo: popcorn(), mat: mat('#fff0c4', 0.95), wys: 0.45 }),
  moneta: () => ({ geo: mergeGeometries([new THREE.CylinderGeometry(1.02, 1.02, 0.18, 30), new THREE.TorusGeometry(0.98, 0.1, 8, 30).rotateX(Math.PI / 2), new THREE.CylinderGeometry(0.5, 0.5, 0.26, 5)]), mat: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 1 }), wys: 0.12, barwy: ['#d9a94a', '#c8cdd2', '#b87440'] }),
  orzech: () => ({ geo: chropowato(new THREE.SphereGeometry(0.85, 26, 20).scale(1, 0.95, 1.1), 0.07), mat: mat('#a8713c', 0.8), wys: 0.8 }),
  puzel: (nr) => ({ geo: kawalek(nr), mat: new THREE.MeshStandardMaterial({ map: pocztowka(nr % 4), roughness: 0.45 }), wys: 0.05 }),
  szpulka: (nr) => ({ geo: szpulka(nr), mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), wys: 0.84 }),
  // gym: small plates, exercise bands and barbell clamps
  krazek: () => ({ geo: krazek(), mat: mat('#ffffff', 0.5), wys: 0, barwy: ['#e23b2e', '#1f6fd0', '#f2b90f', '#2f9e5b'] }),
  opaska: () => ({ geo: new THREE.TorusGeometry(1.25, 0.2, 10, 32).scale(1.25, 1, 1).rotateX(Math.PI / 2), mat: mat('#ffffff', 0.6), wys: 0.2, barwy: ['#ff4f9a', '#26c6da', '#9ccc3c', '#ff9d2e'] }),
  zacisk: () => ({ geo: zacisk(), mat: new THREE.MeshStandardMaterial({ color: '#d5dade', roughness: 0.25, metalness: 1 }), wys: 0.32 }),
  kokardka: () => ({ geo: kokardka(), mat: mat('#edc565', 0.6, THREE.DoubleSide), wys: 0.3 }),
};
// playroom: bricks, counters, board game houses, marbles and crayons
const klocek = () => mergeGeometries([new THREE.BoxGeometry(2.6, 1.2, 1.4).translate(0, 0.6, 0), ...[-0.65, 0.65].map((x) => new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14).translate(x, 1.33, 0))]);
const domek = () => mergeGeometries([new THREE.BoxGeometry(1.9, 1.3, 1.6).translate(0, 0.65, 0).toNonIndexed(), new THREE.ExtrudeGeometry(new THREE.Shape([[-1.05, 0], [1.05, 0], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 2, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-1, 1.3, 0)]);
const kredka = () => mergeGeometries([new THREE.CylinderGeometry(0.42, 0.42, 4, 14), new THREE.CylinderGeometry(0.14, 0.42, 0.8, 14).translate(0, 2.4, 0)]).rotateX(Math.PI / 2);
const ZABAWKOWE = ['#e5352d', '#1f74d1', '#f7b90f', '#2ea043', '#ff7f1f'];
Object.assign(RODZAJE, {
  klocek: () => ({ geo: klocek(), mat: mat('#ffffff', 0.35), wys: 0, barwy: ZABAWKOWE }),
  zeton: () => ({ geo: mergeGeometries([new THREE.CylinderGeometry(1.15, 1.15, 0.26, 28), new THREE.TorusGeometry(0.75, 0.09, 8, 28).rotateX(Math.PI / 2).translate(0, 0.13, 0)]), mat: mat('#ffffff', 0.35), wys: 0.13, barwy: ZABAWKOWE }),
  domek: () => ({ geo: domek(), mat: mat('#ffffff', 0.35), wys: 0, barwy: ['#2ea043', '#e5352d'] }),
  szklana: () => ({ geo: new THREE.SphereGeometry(0.85, 20, 14), mat: new THREE.MeshPhysicalMaterial({ roughness: 0.04, clearcoat: 1 }), wys: 0.85, barwy: ['#3fa9f5', '#ff5a7a', '#7ed957', '#b07cff'] }),
  kredka: () => ({ geo: kredka(), mat: mat('#ffffff', 0.6), wys: 0.42, barwy: ZABAWKOWE }),
});
const ODMIANY = { puzel: 8, szpulka: 5 }; // how many different versions a bit has

// Places are computed once. We skip objects, spills, the jump and the edge of the worktop.
export function rozlozPlatki() {
  const n = TRASA.length, granice = BRAMKI.map((b) => b.nr), wynik = [];
  const naMeblu = (x, z, y) => { const p = podpora(x, z, y); return p && Math.abs(p.h - y) < 1.6 && MEBLE.includes(p.pow.typ); };
  const przyBarierce = (k, x, z) => { const { lx, lz } = lokalnie(k, x, z); return Math.abs(lx) < 2.6 && Math.abs(lz) < k.b / 2 + 2; };
  const zajete = (x, z, y) => [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => !naMeblu(x + a, z + b, y))
    || KOLIZJE.some((k) => k.typ !== 'mebel' && Math.abs((k.y ?? 0) - y) < 12 && (k.typ === 'barierka' ? przyBarierce(k, x, z) : Math.hypot(k.x - x, k.z - z) < (k.r ?? Math.hypot(k.a, k.b) / 2) + 2))
    || REKWIZYTY.some((r) => Math.hypot(r.x - x, r.z - z) < r.r + 2)
    || PLAMY.some((q) => ['woda', 'olej', 'szampon', 'zel', 'odzywka', 'recznik', 'pasta'].includes(q.typ) && Math.hypot(q.x - x, q.z - z) < Math.max(q.rx, q.rz) + 1)
    || TOR.powierzchnie.some((w) => w.typ === 'szpatulka' && Math.hypot(w.x - x, w.z - z) < 11)
    || ((q) => q.odleglosc < q.pol + ZA_LINIA - 0.8)(najblizszyPunkt(x, z, y)); // inside tight bends
  for (const s of [1, -1]) {
    let droga = 0, ile = 0, px = null, pz = null;
    for (let i = 0; i < n; i++) {
      const t = TRASA[i], od = (t.pol + ZA_LINIA) * s, x = t.x + Math.cos(t.kat) * od, z = t.z - Math.sin(t.kat) * od;
      if (px !== null) droga += Math.hypot(x - px, z - pz);
      px = x; pz = z;
      if (droga < TOR.odstepPlatkow) continue;
      droga = 0; ile++;
      if (t.puszka || zajete(x, z, t.y)) continue;
      const nr = granice.reduce((naj, g, k) => ((i - g + n) % n < (i - granice[naj] + n) % n ? k : naj), 0), typy = TOR.odcinki[nr % TOR.odcinki.length];
      wynik.push({ typ: typy[ile % typy.length], x, z, y: t.y, kat: t.kat + (szum(i + s) - 0.5) * 0.9 });
    }
  }
  return wynik;
}

// Puzzle on the coffee table: cars scatter it, so the path gets clearer with every lap.
const rozsypane = () => (TOR.rozsypane ?? []).flatMap((r, k) => Array.from({ length: r.ile }, (_, i) => { const a = szum(i + k * 50) * 6.3, d = Math.sqrt(szum(i + 200)); return { typ: r.typ, x: r.x + Math.cos(a) * d * r.rx, z: r.z + Math.sin(a) * d * r.rz, y: r.y + 0.004 * (i % 30), kat: szum(i + 400) * 6.3 }; }));

export function utworzPlatki(scena) {
  const miejsca = [...rozlozPlatki(), ...rozsypane()], o = new THREE.Object3D(), barwa = new THREE.Color(), kula = new THREE.Quaternion(), os = new THREE.Vector3();
  const grupy = {}, sztuki = [];
  for (const [typ, zrob] of Object.entries(RODZAJE)) for (let nr = 0, ile = ODMIANY[typ] ?? 1; nr < ile; nr++) {
    const moje = miejsca.filter((m) => m.typ === typ).filter((_, i) => i % ile === nr); if (!moje.length) continue; const { geo, mat: material, wys, barwy } = zrob(nr);
    const siatka = new THREE.InstancedMesh(geo, material, moje.length);
    siatka.castShadow = siatka.receiveShadow = true; siatka.frustumCulled = false; scena.add(siatka); const grupa = typ + nr; grupy[grupa] = siatka;
    moje.forEach((m, i) => { siatka.setColorAt(i, (barwy ? barwa.set(barwy[Math.floor(szum(i + 70) * barwy.length)]) : barwa.setScalar(1)).multiplyScalar(0.85 + 0.25 * szum(i + 40))); sztuki.push({ typ, grupa, i, wys, start: m, q: new THREE.Quaternion() }); });
  }
  const rysuj = (p) => { o.position.set(p.x, p.y + p.wys, p.z); o.quaternion.copy(p.q); o.updateMatrix(); grupy[p.grupa].setMatrixAt(p.i, o.matrix); grupy[p.grupa].instanceMatrix.needsUpdate = true; };
  function odNowa() {
    for (const p of sztuki) { Object.assign(p, { x: p.start.x, z: p.start.z, y: p.start.y, vx: 0, vy: 0, vz: 0, rusza: false, spadl: false }); p.q.setFromEuler(new THREE.Euler(0, p.start.kat, 0)); rysuj(p); }
  }
  odNowa();

  return {
    odNowa, sztuki,
    aktualizuj(s, dt) {
      const ciala = s.pomarancze.filter((w) => !w.wPowietrzu).map((w) => ({ x: w.x, y: w.y, z: w.z, r: w.r * 0.8, vx: w.vx, vz: w.vz }));
      for (const { p } of [s, ...s.rywale]) if (!p.upadek && !p.wLocie) ciala.push(...kolaAutka(p).map((k) => ({ ...k, r: 2.1, vx: p.vx, vz: p.vz })));
      for (const p of sztuki) {
        if (p.spadl) continue;
        for (const c of ciala) {
          if (Math.abs(p.x - c.x) > 9 || Math.abs(p.z - c.z) > 9) continue;
          const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1, wejscie = c.r + 0.7 - d;
          if (wejscie <= 0 || Math.abs(p.y - c.y) > 2) continue;
          const v = Math.hypot(c.vx, c.vz);
          p.x += (dx / d) * wejscie; p.z += (dz / d) * wejscie;
          if (v > 5) { p.vx = c.vx * 0.6 + (dx / d) * v * 0.5; p.vz = c.vz * 0.6 + (dz / d) * v * 0.5; p.vy = v * 0.35 * szum(p.i + p.x); }
          p.rusza = true;
        }
        if (!p.rusza) continue;
        const px = p.x, pz = p.z;
        p.vy -= 180 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (sciana(p.x, p.z, p.y)) { p.x = px; p.z = pz; p.vx *= -0.4; p.vz *= -0.4; }
        const pod = podpora(p.x, p.z, p.y + 0.5), h0 = pod ? pod.h : -999, v = Math.hypot(p.vx, p.vz);
        if (p.y <= h0) {
          p.y = h0; p.vy = p.vy < -25 ? -p.vy * 0.3 : 0;
          const h = Math.exp(-(TOCZY.includes(p.typ) ? 1.6 : 4) * dt); p.vx *= h; p.vz *= h;
          if (v < 1.5 && !p.vy) p.rusza = false;
        }
        if (v > 0.5 && (TOCZY.includes(p.typ) || p.y > h0)) p.q.premultiply(kula.setFromAxisAngle(os.set(p.vz / v, 0, -p.vx / v), (v * dt) / 0.85)); // rolls
        else if (!TOCZY.includes(p.typ)) { // has landed: lies down flat
          os.set(0, 1, 0).applyQuaternion(p.q); const cel = new THREE.Vector3(0, os.y < 0 ? -1 : 1, 0);
          p.q.premultiply(kula.identity().slerp(new THREE.Quaternion().setFromUnitVectors(os, cel), Math.min(1, 12 * dt)));
        }
        if (!pod && p.y < dnoPod(p.x, p.z)) { p.spadl = true; p.y = -400; }
        rysuj(p);
      }
    },
  };
}
