// Duck family on the rug: a mother in a top hat and ducklings in single file, two zebra crossings with footprints and flashing lights.
import * as THREE from './three.js';
import { TOR } from './track.js';
import { siatka, std } from './kitchenFurniture.js';
import { v, plotno, kaczuszka } from './drawings.js';
import { kaczka } from './bathroom.js';
import { plastik, pret } from './playroomFurniture.js';
import { kaczki, PARADA } from './toys.js';

const PI = Math.PI, STOPA = 0.16; // the belly floats this high above the floor, the feet fit in between
function kaczkaNaLapkach(skala, postac) {
  const g = new THREE.Group(), cialo = kaczka(postac), dol = new THREE.Box3().setFromObject(cialo).min.y; cialo.position.y = -dol + STOPA; g.add(cialo);
  const lapki = [-1, 1].map((s) => { const l = siatka(new THREE.SphereGeometry(0.34, 18, 10).scale(0.8, 0.34, 1.25), plastik('#f26a16')); l.position.set(s * 0.36, STOPA * 0.75, 0.15); g.add(l); return l; });
  g.scale.setScalar(skala); return { g, cialo, lapki, wysB: cialo.position.y };
}

export function zbudujKaczaRodzine(scena) {
  const T = TOR.parada, X0 = T.x0 - 6, X1 = T.x1 + 6, Z0 = T.z0 - 6, Z1 = T.z1 + 6, K = 16;
  const mapa = plotno((X1 - X0) * K, (Z1 - Z0) * K, (c, ...r) => {
    const px = (x) => (x - X0) * K, pz = (z) => (z - Z0) * K, POL = 14.2, SR = (T.x0 + T.x1) / 2;
    for (const z of [T.z0, T.z1]) for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#ffd23f' : '#ffffff'; c.beginPath(); c.roundRect(px(SR - POL + i * 4.9), pz(z - 4.2), 3.1 * K, 8.4 * K, 0.6 * K); c.fill(); }
    const lapka = (x, z, kat, s) => { c.save(); c.translate(px(x), pz(z)); c.rotate(PI - kat); c.translate(s * 11, 0); c.fillStyle = '#e8590c'; c.beginPath(); c.moveTo(0, 12); for (const a of [-0.6, 0, 0.6]) { c.lineTo(Math.sin(a) * 19, -Math.cos(a) * 19); c.lineTo(Math.sin(a + 0.3) * 9, -Math.cos(a + 0.3) * 9); } c.closePath(); c.fill(); c.restore(); };
    let nr = 0; for (let x = T.x0 + 1; x < T.x1; x += 2.6) { const s = nr++ % 2 ? 1 : -1; lapka(x, T.z0, PI / 2, s); lapka(T.x1 + T.x0 - x, T.z1, -PI / 2, s); }
    for (let z = T.z0 + 2; z < T.z1; z += 2.6) { const s = nr++ % 2 ? 1 : -1; lapka(T.x1, z, 0, s); lapka(T.x0, T.z1 + T.z0 - z, PI, s); }
  }); mapa.anisotropy = 16;
  const znak = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: mapa, transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); znak.receiveShadow = true; znak.position.set((X0 + X1) / 2, 0.05, (Z0 + Z1) / 2); scena.add(znak);
  // Lights with black and white stripes. They flash before the ducks step onto the crossing.
  const tablica = plotno(256, 256, (c) => { c.fillStyle = '#1f74d1'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(128, 22); c.lineTo(238, 226); c.lineTo(18, 226); c.fill(); kaczuszka(c, 128, 160, 1); });
  const kule = TOR.kolizje.filter((k) => k.latarnia).map((k) => {
    const g = new THREE.Group(); for (let i = 0; i < 5; i++) g.add(pret(v(0, i * 2, 0), v(0, i * 2 + 2, 0), 0.5, plastik(i % 2 ? '#ffffff' : '#24262b')));
    const kula = siatka(new THREE.SphereGeometry(1.5, 28, 20), std('#ff9a1c', 0.35, { emissive: '#ff8a10', emissiveIntensity: 0.2 })), t = siatka(new THREE.BoxGeometry(5, 5, 0.4), [0, 1, 2, 3, 4, 5].map((i) => (i > 3 ? std('#ffffff', 0.5, { map: tablica }) : plastik('#ffffff'))));
    kula.position.y = 11.3; t.position.set(0, 6.6, -0.8); t.rotation.y = 0; g.add(kula, t); g.position.set(k.x, 0, k.z); scena.add(g); return kula;
  });
  const rodzina = Array.from({ length: T.ile + 1 }, (_, i) => { const k = kaczkaNaLapkach(i ? 1.8 : 3.2, i ? undefined : 'cylinder'); scena.add(k.g); return k; });
  return (n, czas, dt) => {
    const idzie = n.parada.czas <= 0, rusza = !idzie && n.parada.czas < PARADA.ostrzega, miga = (idzie || rusza) && Math.sin(czas * 13) > 0; for (const k of kule) k.material.emissiveIntensity = miga ? 4 : 0.2;
    kaczki(n).forEach((k, i) => {
      const { g, cialo, lapki, wysB } = rodzina[i], krok = czas * (i ? 15 : 9) + i, t = n.czas - k.od, bujniecie = t < 0.8 ? Math.sin(t * 22) * 0.35 * (1 - t / 0.8) : 0, patrzy = !i && rusza ? Math.sin((PARADA.ostrzega - n.parada.czas) * 6) * 0.6 : 0; // the mother looks around before the crossing
      g.position.set(k.x, 0.03, k.z); const cel = k.kat + patrzy; g.rotation.y += Math.atan2(Math.sin(cel - g.rotation.y), Math.cos(cel - g.rotation.y)) * Math.min(1, 9 * dt);
      cialo.rotation.z = (idzie ? Math.sin(krok) * 0.13 : 0) + bujniecie; cialo.position.y = wysB + (idzie ? Math.abs(Math.sin(krok)) * 0.12 : 0);
      lapki.forEach((l, s) => { const f = Math.sin(krok + s * PI); l.position.y = STOPA * 0.75 + (idzie ? Math.max(0, f) * 0.22 : 0); l.position.z = 0.15 + (idzie ? Math.cos(krok + s * PI) * -0.25 : 0); });
    });
  };
}
