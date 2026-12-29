// How the bathroom looks: walls, bathtub, toilet, washbasin, washing machine, pipes, ramps, laundry and gates. Moving parts are in ruchomeLazienki().
import * as THREE from './three.js';
import { LEKKO } from './device.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TOR, BRAMKI, dnoTunelu } from './track.js';
import { KLAPA } from './world.js';
import { ubranie } from './laundry.js';
import { siatka, std, lakier, ksztalt, prostokat, plyta, scal } from './kitchenFurniture.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z), v2 = (x, y) => new THREE.Vector2(x, y);
const szum = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const porcelana = () => new THREE.MeshPhysicalMaterial({ color: '#f7f8f6', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
const chrom = () => std('#c9ced3', 0.16, { metalness: 1 });
const brzegi = (p) => [p.x - p.a / 2, p.x + p.a / 2, p.z - p.b / 2, p.z + p.b / 2];

// A flat mesh with tiles at true scale.
function plytki(szer, wys, mat) {
  const geo = new THREE.PlaneGeometry(szer, wys), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * szer, uv.getY(i) * wys);
  return siatka(geo, mat, false);
}

export function zbudujLazienke(tekstury, obrazek) {
  const g = new THREE.Group(), { x: W, z: D } = TOR.pokoj, H = 236, jakie = (typ) => TOR.powierzchnie.filter((p) => p.typ === typ);
  const biel = porcelana(), chr = chrom(), guma = std('#24282c', 0.7), farba = std('#f3efe6', 0.95), emalia = new THREE.MeshPhysicalMaterial({ color: '#fbfbf9', roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.15 });
  const orzech = new THREE.MeshPhysicalMaterial({ ...tekstury.orzech, color: '#d9b896', roughness: 0.6, clearcoat: 0.2 }), marmur = new THREE.MeshPhysicalMaterial({ color: '#e3e7e6', roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.2 });
  const dodaj = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
  const pudlo = (x0, x1, y0, y1, z0, z1, mat) => dodaj(siatka(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const rura = (punkty, r, mat, ile = 48) => g.add(siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkty), ile, r, 16), mat));

  // ---------- Floor, walls and ceiling
  const pod = plytki(W, D, tekstury.podloga); pod.rotation.x = -Math.PI / 2; dodaj(pod, W / 2, 0, D / 2);
  const KAFLE = 150;
  for (const [x, z, dl, kat] of [[W / 2, 0, W, 0], [0, D / 2, D, Math.PI / 2], [W, D / 2, D, -Math.PI / 2], [W / 2, D, W, Math.PI]]) {
    const k = plytki(dl, KAFLE, tekstury.sciana); k.rotation.y = kat; dodaj(k, x, KAFLE / 2, z);
    const f = siatka(new THREE.PlaneGeometry(dl, H - KAFLE), farba, false); f.rotation.y = kat; dodaj(f, x, (H + KAFLE) / 2, z);
    const l = siatka(new THREE.BoxGeometry(dl, 3, 1.6), biel, false); l.rotation.y = kat; dodaj(l, x, KAFLE, z);
  }
  dodaj(siatka(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), std('#ffffff', 1), false), W / 2, H, D / 2);
  const lampa = siatka(new THREE.SphereGeometry(17, 40, 20, 0, 7, Math.PI / 2, Math.PI / 2), std('#ffffff', 0.4, { emissive: '#fff1d6', emissiveIntensity: 1.3 }), false); dodaj(lampa, W / 2, H, D / 2);

  // ---------- Tiled-in bathtub
  const { zlew: w } = TOR, wy = jakie('wanna')[0].y, [ox0, ox1, oz0, oz1] = [0, 104, 184, 404];
  const wierzch = ksztalt(prostokat(ox0, ox1, oz0, oz1), 1.5); wierzch.holes.push(ksztalt(prostokat(w.x0, w.x1, w.z0, w.z1), TOR.rant.rog)); g.add(plyta(wierzch, 4, wy, marmur, 0.7));
  const bok = plytki(oz1 - oz0, wy - 4, tekstury.sciana); bok.rotation.y = Math.PI / 2; dodaj(bok, ox1 - 1.5, (wy - 4) / 2, (oz0 + oz1) / 2);
  const tyl = plytki(ox1, wy - 4, tekstury.sciana); tyl.rotation.y = Math.PI; dodaj(tyl, ox1 / 2, (wy - 4) / 2, oz0 + 1.5);
  const nisza = ksztalt(prostokat(w.x0, w.x1, w.z0, w.z1), TOR.rant.rog).getPoints(14), sciankaW = [], idxW = [];
  nisza.forEach((p, i) => { for (const [k, y] of [[1, wy - 0.4], [0.985, wy - 6], [0.93, 18], [0.8, 12]]) sciankaW.push(52 + (p.x - 52) * k, y, 302 + (p.y - 302) * (k > 0.95 ? k : k + 0.04)); if (i) for (let r = 0; r < 3; r++) { const a = (i - 1) * 4 + r, b = i * 4 + r; idxW.push(a, a + 1, b, b, a + 1, b + 1); } });
  const misa = new THREE.BufferGeometry(); misa.setAttribute('position', new THREE.Float32BufferAttribute(sciankaW, 3)); misa.setIndex(idxW); misa.computeVertexNormals(); misa.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((sciankaW.length / 3) * 2), 2)); g.add(siatka(misa, biel, false));
  dodaj(siatka(new THREE.PlaneGeometry(50, 154).rotateX(-Math.PI / 2), biel, false), 52, 12.2, 302);
  const rant = siatka(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nisza.slice(0, -1).map((p) => v(p.x + Math.sign(p.x - 52) * 0.3, wy + 0.1, p.y + Math.sign(p.y - 302) * 0.3)), true), 320, 1.15, 14, true), biel); g.add(rant);
  rura([v(104 - 12, wy, 318), v(92, wy + 20, 318), v(86, wy + 27, 318), v(74, wy + 26, 318), v(70, wy + 19, 318)], 1.8, chr); // tap
  for (const z of [306, 330]) { dodaj(siatka(new THREE.CylinderGeometry(2.6, 3, 4, 28), chr), 91, wy + 2, z); dodaj(siatka(new THREE.CapsuleGeometry(0.8, 6, 6, 14).rotateZ(Math.PI / 2), chr), 91, wy + 5, z); }
  // bathtub shelf: rolled towels, candles and shells
  [['#f0b323', 238], ['#f7f2e6', 246.5], ['#e2703a', 255]].forEach(([k, z]) => dodaj(siatka(new THREE.CapsuleGeometry(3.9, 14, 10, 24).rotateZ(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: k, roughness: 1, sheen: 0.6 })), 91, wy + 3.9, z));
  for (const [z, h] of [[352, 9], [361, 6.5], [369, 11]]) { dodaj(siatka(new THREE.CylinderGeometry(3, 3, h, 32), std('#fff3dc', 0.5)), 91, wy + h / 2, z); dodaj(siatka(new THREE.SphereGeometry(0.55, 14, 12).scale(1, 2.1, 1), std('#ffb648', 0.5, { emissive: '#ff9a2a', emissiveIntensity: 4 }), false), 91, wy + h + 1.6, z); }

  // ---------- Towel hung over the rim of the bathtub, which you drive on
  const pr = TOR.plamy.find((p) => p.typ === 'recznik'), rg = new THREE.PlaneGeometry(44, pr.rz * 2, 110, 40).rotateX(-Math.PI / 2), rp = rg.attributes.position;
  for (let i = 0; i < rp.count; i++) { const s = rp.getX(i) + 22, z = rp.getZ(i), f = 0.14 * Math.sin(z * 0.9 + s * 0.1), kraw = 26.4, poza = s - kraw + 1; if (poza < 0) rp.setXYZ(i, s + 0.6, 0.22 + f * 0.4, z); else { const k = Math.min(poza / 1.4, Math.PI / 2); rp.setXYZ(i, kraw + 0.8 * Math.sin(k) + f, 0.3 - 0.8 * (1 - Math.cos(k)) - Math.max(0, poza - 2.2), z); } }
  rg.computeVertexNormals();
  const wzor = obrazek(256, 256, (c) => { c.fillStyle = '#f4a63a'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#fff4e0'; for (const y of [18, 40, 206, 228]) c.fillRect(0, y, 256, 10); c.fillStyle = 'rgb(255 255 255 / .13)'; for (let i = 0; i < 256; i += 5) for (let j = 0; j < 256; j += 5) c.fillRect(i, j, 2.6, 2.6); });
  dodaj(siatka(rg, new THREE.MeshPhysicalMaterial({ map: wzor, roughness: 1, sheen: 0.7, side: THREE.DoubleSide })), 0, wy, pr.z);

  // ---------- Toilet: seat with lid, bowl and cistern
  const [s0, s1, s2, s3] = brzegi(jakie('sedes')[0]), sy = jakie('sedes')[0].y, sz = (s2 + s3) / 2;
  g.add(plyta(ksztalt([[s0, s2], [s1 - 14, s2], [s1, s2], [s1, s3], [s1 - 14, s3], [s0, s3]], 7), 3.2, sy, lakier('#f0f4f2'), 0.9)); g.add(plyta(ksztalt(prostokat(s0 + 1, s1 - 1, s2 + 1, s3 - 1), 8), 2.4, sy - 3.4, biel, 0.6));
  const misaS = siatka(new THREE.LatheGeometry([v2(0, 0), v2(15, 0), v2(15, 3), v2(11.5, 10), v2(13, 20), v2(21, 30), v2(24, 36), v2(0, 36)], 56), biel); misaS.scale.set(1.18, 1, 0.98); dodaj(misaS, (s0 + s1) / 2 + 1, 0, sz);
  g.add(plyta(ksztalt(prostokat(4, 36, sz - 23, sz + 23), 5), 36, 78, biel, 1.6)); pudlo(4, 34, 0, 42, sz - 14, sz + 14, biel); g.add(plyta(ksztalt(prostokat(3, 37, sz - 24, sz + 24), 5), 3, 80.5, biel, 0.8)); dodaj(siatka(new THREE.CylinderGeometry(3.4, 3.4, 1.4, 36), chr), 20, 81, sz);

  // ---------- Cabinet with washbasin, mirror and small items
  const [u0, , , u3] = brzegi(jakie('umywalka')[0]), uy = jakie('umywalka')[0].y, um = TOR.kolizje.find((k) => k.y === uy);
  g.add(plyta(ksztalt(prostokat(u0, W, 0, u3), 1.4), 4, uy, marmur, 0.5)); pudlo(u0 + 3, W, 9, uy - 4, 0, u3 - 3, orzech); pudlo(u0 + 9, W, 0, 9, 0, u3 - 8, guma);
  const front = lakier('#e8f0ee'); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const z = 35 + i * 69, y = 25 + j * 30; pudlo(u0 + 1.6, u0 + 3.4, y - 14, y + 14, z - 33.6, z + 33.6, front); const o = siatka(new THREE.CapsuleGeometry(0.7, 18, 6, 14).rotateX(Math.PI / 2), chr); dodaj(o, u0 - 0.6, y + 8, z); }
  dodaj(siatka(new THREE.LatheGeometry([v2(0, 0.6), v2(6, 0.6), v2(10.5, 3), v2(13, 9.6), v2(13.6, 10), v2(14, 9.6), v2(11.6, 2.4), v2(7, 0), v2(0, 0)], 64), biel), um.x, uy, um.z);
  dodaj(siatka(new THREE.CircleGeometry(11.4, 48).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#8ccbe0', roughness: 0.04, transparent: true, opacity: 0.7, clearcoat: 1 }), false), um.x, uy + 5.6, um.z);
  rura([v(um.x, uy, um.z - 18), v(um.x, uy + 17, um.z - 18), v(um.x, uy + 22, um.z - 14), v(um.x, uy + 21, um.z - 7), v(um.x, uy + 17.5, um.z - 5)], 1.3, chr);
  const lustro = siatka(new THREE.PlaneGeometry(108, 84), std('#dfe9ec', 0.03, { metalness: 1 }), false); lustro.rotation.y = -Math.PI / 2; dodaj(lustro, W - 1.2, 134, 72); for (const [z0, z1, y0, y1] of [[16, 128, 90, 93], [16, 128, 175, 178], [16, 19, 90, 178], [125, 128, 90, 178]]) pudlo(W - 3, W, y0, y1, z0, z1, orzech);

  // ---------- Washing machine
  const [p0, p1, , p3] = brzegi(jakie('pralka')[0]), py = jakie('pralka')[0].y, px = (p0 + p1) / 2;
  g.add(plyta(ksztalt(prostokat(p0, p1, 0, p3), 3), 4, py, emalia, 1)); pudlo(p0 + 1, p1 - 1, 5, py - 3.6, 1, p3 - 1.5, emalia); pudlo(p0 + 4, p1 - 4, 0, 5, 3, p3 - 6, guma); pudlo(p0 + 2, p1 - 2, py - 17, py - 5, p3 - 2, p3 - 0.8, lakier('#dce6ea'));
  const drzwi = siatka(new THREE.TorusGeometry(19, 3.2, 18, 64), chr); dodaj(drzwi, px, 35, p3 - 0.6); const szyba = siatka(new THREE.SphereGeometry(18, 40, 20, 0, 7, 0, 1).rotateX(Math.PI / 2).scale(1, 1, 0.35), new THREE.MeshPhysicalMaterial({ color: '#27506a', roughness: 0.05, clearcoat: 1 })); dodaj(szyba, px, 35, p3 - 4.5);
  const galka = siatka(new THREE.CylinderGeometry(3.6, 4, 3, 36).rotateX(Math.PI / 2), chr); dodaj(galka, p1 - 16, py - 11, p3); for (let i = 0; i < 4; i++) dodaj(siatka(new THREE.CylinderGeometry(1.1, 1.1, 1, 20).rotateX(Math.PI / 2), std(['#36c275', '#f0b323', '#f7f7f7', '#f7f7f7'][i], 0.4, i ? {} : { emissive: '#36c275', emissiveIntensity: 1.6 })), p0 + 14 + i * 5, py - 11, p3 - 0.4);
  // box of washing powder on the machine, by the wall
  const proszek = obrazek(256, 320, (c) => { c.fillStyle = '#1f6fd0'; c.fillRect(0, 0, 256, 320); c.fillStyle = '#ffd23f'; for (let i = 0; i < 16; i++) { c.save(); c.translate(128, 150); c.rotate((i * Math.PI) / 8); c.beginPath(); c.moveTo(-14, 0); c.lineTo(0, -122); c.lineTo(14, 0); c.fill(); c.restore(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(128, 150, 76, 0, 7); c.fill(); c.fillStyle = '#e02f63'; c.textAlign = 'center'; c.font = '900 54px system-ui, sans-serif'; c.fillText('PUCH', 128, 148); c.fillText('OLEK', 128, 196); c.fillStyle = '#fff'; c.font = '700 26px system-ui, sans-serif'; c.fillText('proszek do prania', 128, 290); });
  const karton = siatka(new THREE.BoxGeometry(17, 22, 7), std('#ffffff', 0.7)); karton.material.map = proszek; karton.rotation.y = 0.5; dodaj(karton, 130, py + 11, 12);

  // ---------- Ducks in the audience and a tube of toothpaste
  for (const [postac, x, z, y, obrot, r] of TOR.widownia) { const k = kaczka(postac); k.scale.setScalar(r); k.rotation.y = obrot; dodaj(k, x, y + r * 0.98, z); }
  const tubka = new THREE.Group(), tg = new THREE.CylinderGeometry(2.5, 2.5, 15, 40, 12, true).rotateZ(Math.PI / 2), tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) { const k = (tp.getX(i) + 7.5) / 15; tp.setY(i, tp.getY(i) * (0.08 + 0.92 * Math.min(1, k * 1.5))); tp.setZ(i, tp.getZ(i) * (1.25 - 0.25 * k)); } tg.computeVertexNormals();
  const etykieta = obrazek(256, 256, (c) => { c.fillStyle = '#f7fbff'; c.fillRect(0, 0, 256, 256); for (const [k, y] of [['#2fa8dc', 0], ['#e6397c', 34], ['#2fa8dc', 128], ['#e6397c', 162]]) { c.fillStyle = k; c.fillRect(0, y, 256, 26); } }); etykieta.rotation = Math.PI / 2; etykieta.wrapS = etykieta.wrapT = THREE.RepeatWrapping;
  tubka.add(siatka(tg, new THREE.MeshPhysicalMaterial({ map: etykieta, roughness: 0.35, clearcoat: 0.5, side: THREE.DoubleSide })), siatka(new THREE.CylinderGeometry(1.1, 2.5, 1.4, 32).rotateZ(-Math.PI / 2).translate(8.2, 0, 0), biel), siatka(new THREE.CylinderGeometry(0.9, 0.9, 1.6, 24).rotateZ(-Math.PI / 2).translate(9.6, 0, 0), biel)); tubka.rotation.y = 0.25; dodaj(tubka, 316, uy + 2.5, 99);

  // ---------- Laundry basket and door
  const wiklina = obrazek(256, 256, (c) => { c.fillStyle = '#c79a5e'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) for (let j = 0; j < 16; j++) { c.fillStyle = (i + j) % 2 ? '#e0b87c' : '#a87a42'; c.beginPath(); c.roundRect(i * 32 + 2, j * 16 + 2, 28, 12, 6); c.fill(); } }); wiklina.wrapS = wiklina.wrapT = THREE.RepeatWrapping; wiklina.repeat.set(4, 2);
  dodaj(siatka(new THREE.CylinderGeometry(26, 21, 56, 48, 1, true), new THREE.MeshStandardMaterial({ map: wiklina, roughness: 0.85, side: THREE.DoubleSide })), 60, 28, 40); dodaj(siatka(new THREE.TorusGeometry(26, 1.6, 12, 60).rotateX(Math.PI / 2), std('#b98a52', 0.85)), 60, 56, 40);
  [['bokserki', '#8ed0f0', 'donuty', '#e6397c', 48, 32, 0.4], ['majtki', '#fff3f6', 'serduszka', '#e0214f', 70, 47, 2], ['koszulka', '#f7f2e6', 'paski', '#2f7fb8', 60, 38, 4]].forEach(([rodzaj, kolor, wzor, dodatek, x, z, o], i) => { const t = ubranie(rodzaj, 17, kolor, wzor, dodatek, i + 3, obrazek, 4.5); t.rotation.y = o; dodaj(t, x, 50 + i * 2, z); });
  pudlo(W - 2, W, 0, 200, 262, 346, front); pudlo(W - 3.4, W, 0, 204, 258, 262, biel); pudlo(W - 3.4, W, 0, 204, 346, 350, biel); dodaj(siatka(new THREE.CapsuleGeometry(1, 10, 8, 16).rotateX(Math.PI / 2), chr), W - 7, 100, 336);
  // towels on the rack above the bathtub
  rura([v(5, 112, 236), v(5, 112, 372)], 1, chr); for (const [z, k] of [[262, '#e6397c'], [304, '#f7f2e6'], [345, '#2f9e9a']]) { const t = new THREE.PlaneGeometry(34, 44, 40, 20), q = t.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 0.8 * Math.sin(q.getX(i) * 0.55 + z)); t.computeVertexNormals(); const m = siatka(t, new THREE.MeshPhysicalMaterial({ color: k, roughness: 1, sheen: 0.6, side: THREE.DoubleSide })); m.rotation.y = Math.PI / 2; dodaj(m, 6.5, 90, z); }
  pranie = []; TOR.ubrania.forEach(([rodzaj, x, z, obrot, r, kolor, wzor, dodatek], i) => { const u = ubranie(rodzaj, r, kolor, wzor, dodatek, i * 1.7 + 1, obrazek); u.rotation.y = obrot; u.position.set(x, 0.04, z); const g2 = new THREE.Group(); g2.add(scal(u)); pranie.push({ o: g2, x, z }); });

  // ---------- Rails: shower rods on rubber feet
  const gora = v(0, 1, 0), stopka = lakier('#1fa7b5'), drazek = (a, b, r, mat) => { const m = siatka(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 14), mat); m.position.lerpVectors(a, b, 0.5); m.quaternion.setFromUnitVectors(gora, b.clone().sub(a).normalize()); g.add(m); };
  for (const b of TOR.barierki) b.slice(1).forEach(([x, z, y], i) => {
    const a = v(b[i][0], b[i][2], b[i][1]), k = v(x, y, z), ile = Math.max(1, Math.round(a.distanceTo(k) / 26));
    for (const h of [1.2, 2.7]) drazek(a.clone().setY(a.y + h), k.clone().setY(k.y + h), 0.38, chr);
    for (let j = 0; j <= ile; j++) { const p = a.clone().lerp(k, j / ile); dodaj(siatka(new THREE.CapsuleGeometry(0.72, 2.3, 6, 16), stopka), p.x, p.y + 1.6, p.z); }
  });

  // ---------- Ramps: squeegee, washboard, combs and the ramp to the bin
  const pochylo = (p, buduj) => { const o = new THREE.Group(), y1 = p.y1 ?? p.y; buduj(o, p.a, Math.hypot(p.b, y1 - p.y)); o.rotation.set(-Math.atan2(y1 - p.y, p.b), p.kat, 0, 'YXZ'); o.position.set(p.x, (p.y + y1) / 2, p.z); g.add(o); };
  const kosc = (x0, x1, y0, y1, z0, z1, mat) => { const m = siatka(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return m; };
  for (const p of jakie('sciagaczka')) {
    pochylo(p, (o, a, dl) => { o.add(plyta(ksztalt(prostokat(-a / 2, a / 2, -dl / 2, dl / 2), 2), 1, 0, lakier('#2fb3c4'), 0.25), kosc(-a / 2 - 1, a / 2 + 1, -1.4, 0.05, -dl / 2, -dl / 2 + 3, guma)); for (let z = -dl / 2 + 10; z < dl / 2 - 4; z += 9) o.add(kosc(-a / 2 + 2, a / 2 - 2, -0.1, 0.07, z, z + 1.6, std('#e8fbff', 0.8))); });
  }
  for (const p of jakie('tara')) pochylo(p, (o, a, dl) => {
    o.add(plyta(ksztalt(prostokat(-a / 2, a / 2, -dl / 2, dl / 2), 1.6), 1.2, 0, orzech, 0.25)); const s = new THREE.PlaneGeometry(a - 4, dl - 14, 1, 420).rotateX(-Math.PI / 2), q = s.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, 0.1 + 0.09 * Math.sin(q.getZ(i) * 3.4)); s.computeVertexNormals(); o.add(siatka(s, std('#c3cbd1', 0.3, { metalness: 0.9 }), false));
  });
  // Supports: hair rollers clipped into a column, or a round brush standing on its handle
  const siateczka = (k) => { const m = obrazek(256, 128, (c) => { c.fillStyle = k; c.fillRect(0, 0, 256, 128); for (let i = 0; i < 16; i++) for (let q = 0; q < 8; q++) { c.fillStyle = 'rgb(0 0 0 / .42)'; c.beginPath(); c.roundRect(i * 16 + 3, q * 16 + (i % 2) * 8 - 5, 10, 10, 3); c.fill(); c.fillStyle = 'rgb(255 255 255 / .35)'; c.fillRect(i * 16 + 3, q * 16 + (i % 2) * 8 + 5, 10, 1.6); } }); m.wrapS = m.wrapT = THREE.RepeatWrapping; return new THREE.MeshPhysicalMaterial({ map: m, roughness: 0.55, clearcoat: 0.25 }); };
  const BARWY = ['#ff5f9e', '#36c2b4', '#ffc23d', '#9a6be0'], walkiMat = BARWY.map(siateczka), obrecze = BARWY.map((k) => lakier(k)), wloski = std('#fff3f8', 0.9), WALEK = 6.4;
  const kolce = (x, z, y0, y1, r, dl, mat, rzedy, wKole) => { const igla = new THREE.CylinderGeometry(0.05, 0.09, dl, LEKKO ? 3 : 5, 1, LEKKO).rotateZ(-Math.PI / 2).translate(r + dl / 2, 0, 0), geo = []; for (let q = 0; q < rzedy; q++) for (let i = 0; i < wKole; i++) geo.push(igla.clone().rotateY(((i + (q % 2) / 2) / wKole) * Math.PI * 2).translate(0, y0 + ((q + 0.5) * (y1 - y0)) / rzedy, 0)); dodaj(siatka(mergeGeometries(geo), mat), x, 0, z); };
  TOR.filary.forEach(([x, z, h, rodzaj], nr) => {
    if (rodzaj === 'szczotka') {
      const g0 = h * 0.42, m = obrecze[nr % 4]; dodaj(siatka(new THREE.LatheGeometry([v2(0, 0), v2(2.3, 0), v2(2.4, 0.8), v2(1.3, 2), v2(1.15, g0 * 0.5), v2(1.5, g0 * 0.8), v2(1.1, g0), v2(0, g0)], 32), m), x, 0, z);
      dodaj(siatka(new THREE.CylinderGeometry(1.5, 1.5, h - g0 - 0.6, 32), walkiMat[(nr + 1) % 4]), x, (h + g0) / 2 - 0.3, z); dodaj(siatka(new THREE.CylinderGeometry(1.9, 1.6, 0.8, 32), m), x, h - 0.4, z);
      kolce(x, z, g0 + 0.8, h - 1, 1.4, 1.1, std('#2b2430', 0.7), Math.round((h - g0) / 1.1), 14); return;
    }
    const ile = Math.max(1, Math.round(h / WALEK)), d = h / ile;
    for (let i = 0; i < ile; i++) {
      const b = (i + nr) % 4; dodaj(siatka(new THREE.CylinderGeometry(2, 2, d - 0.5, 32), walkiMat[b]), x, (i + 0.5) * d, z);
      for (const s of [0.35, d - 0.35]) dodaj(siatka(new THREE.TorusGeometry(2, 0.3, 10, 32).rotateX(Math.PI / 2), obrecze[b]), x, i * d + s, z);
      kolce(x, z, i * d + 0.7, (i + 1) * d - 0.7, 1.95, 0.4, wloski, LEKKO ? 4 : 6, LEKKO ? 11 : 16);
      if (i) { const s = siatka(new THREE.CapsuleGeometry(0.32, 2.4, 6, 12), obrecze[(b + 2) % 4]); dodaj(s, x + 2.35 * Math.cos(nr), i * d, z + 2.35 * Math.sin(nr)); } // a hairpin joins two rollers
    }
  });
  const KOLORY = ['#e6397c', '#f0b323', '#36a3d9'], gumka = lakier('#5b2a86'); let nr = 0;
  for (const p of jakie('grzebien')) pochylo(p, (o, a, dl) => {
    for (let i = 0; i < p.ile; i++) { // the spine at the side, teeth across the road
      const mat = new THREE.MeshPhysicalMaterial({ color: KOLORY[nr++ % 3], roughness: 0.25, clearcoat: 0.8 }), d = dl / p.ile, z0 = -dl / 2 + i * d, s = i % 2 ? 1 : -1, zeby = [];
      o.add(kosc(s > 0 ? a / 2 - 4 : -a / 2, s > 0 ? a / 2 : -a / 2 + 4, -1.1, 0.1, z0, z0 + d, mat)); for (let z = z0 + 0.5; z < z0 + d - 0.6; z += 1.55) o.add(kosc(-a / 2 + 0.6, a / 2 - 0.6, -0.9, 0, z, z + 1, mat));
      if (i) o.add(...[-1, 1].map((k) => { const t = siatka(new THREE.TorusGeometry(1.7, 0.55, 10, 24), gumka); t.position.set((k * a) / 2, -0.4, z0); return t; }));
    }
  });
  for (const p of jakie('podjazd')) pochylo(p, (o, a, dl) => { const gabka = std('#f4c430', 0.95); o.add(plyta(ksztalt(prostokat(-a / 2, a / 2, -dl / 2, dl / 2), 1), 1, 0, lakier('#4d9a4a'), 0.25)); for (const z of [-6, 2, 10]) o.add(kosc(-a / 2 + 2, a / 2 - 2, -0.05, 0.06, z, z + 1.4, gabka)); });

  // ---------- Pedal bin: steel body with round corners, black plinth and collar, bag and pedal. The lid moves.
  const k = TOR.klapa, stal = new THREE.MeshPhysicalMaterial({ color: '#c3cad0', roughness: 0.28, metalness: 0.9, clearcoat: 0.3 }), czern = lakier('#22252a');
  const pierscien = (luz, grub) => { const o = (l) => prostokat(k.x - k.a / 2 + l, k.x + k.a / 2 - l, k.z - k.b / 2 + l, k.z + k.b / 2 - l), s = ksztalt(o(luz), 6); s.holes.push(ksztalt(o(luz + grub), 5)); return s; };
  g.add(plyta(pierscien(0.9, 0.9), k.y - 4, k.y - 2.2, stal, 0.15), plyta(pierscien(0.3, 1.6), 2.2, k.y - 1.3, czern, 0.4), plyta(pierscien(0.1, 3), 3, 3, czern, 0.5)); pudlo(k.x - 11, k.x + 11, 0.2, 0.8, k.z - 11, k.z + 11, guma);
  // edge of the white bag hangs from under the lid
  const obrys = ksztalt(prostokat(k.x - k.a / 2 + 0.4, k.x + k.a / 2 - 0.4, k.z - k.b / 2 + 0.4, k.z + k.b / 2 - 0.4), 6).getSpacedPoints(150), worek = [], idxS = [];
  obrys.forEach((p, i) => { const dx = p.x - k.x, dz = p.y - k.z, l = Math.hypot(dx, dz), f = 0.35 * Math.sin(i * 1.3) + 0.25 * Math.sin(i * 2.9); [[0, 1.2], [0.45 + f * 0.5, 2.6], [0.5 + f, 5.2 + 1.1 * Math.sin(i * 0.7)]].forEach(([o, y]) => worek.push(p.x + (dx / l) * o, k.y - y, p.y + (dz / l) * o)); if (i) for (const r of [0, 1]) { const a = (i - 1) * 3 + r, b = i * 3 + r; idxS.push(a, b, a + 1, b, b + 1, a + 1); } });
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(worek, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((worek.length / 3) * 2), 2)); wg.setIndex(idxS); wg.computeVertexNormals(); g.add(siatka(wg, new THREE.MeshPhysicalMaterial({ color: '#f6f8fa', roughness: 0.35, clearcoat: 0.4, side: THREE.DoubleSide })));
  // bin symbol on the side facing the track
  const znak = obrazek(256, 256, (c) => { c.fillStyle = '#e6397c'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(62, 72, 132, 18, 8); c.fill(); c.fillRect(108, 54, 40, 20); c.beginPath(); c.moveTo(74, 100); c.lineTo(182, 100); c.lineTo(172, 204); c.lineTo(84, 204); c.fill(); c.fillStyle = '#e6397c'; for (const x of [100, 123, 146]) c.fillRect(x, 116, 10, 72); });
  const zn = siatka(new THREE.CircleGeometry(5, 40), new THREE.MeshPhysicalMaterial({ map: znak, roughness: 0.4, clearcoat: 0.5 }), false); zn.rotation.y = -Math.PI / 2; dodaj(zn, k.x - k.a / 2 + 0.8, 10.5, k.z);
  pudlo(k.x - k.a / 2 - 6, k.x - k.a / 2 + 1, 1, 1.8, k.z - 1.2, k.z + 1.2, stal); g.add(plyta(ksztalt(prostokat(k.x - k.a / 2 - 9, k.x - k.a / 2 - 4.5, k.z - 4, k.z + 4), 1.6), 1.2, 2.3, czern, 0.3));
  // what missed the bin: crumpled papers and a banana skin
  for (const [x, z, r] of [[325, 203, 2.4], [320, 212, 1.9], [326, 219, 2.1]]) { const geo = new THREE.IcosahedronGeometry(r, 3), q = geo.attributes.position; for (let i = 0; i < q.count; i++) { const f = 0.84 + 0.2 * Math.abs(Math.sin(q.getX(i) * 2.7 + x) * Math.cos(q.getY(i) * 3.1 + z) + 0.4 * Math.sin(q.getZ(i) * 4)); q.setXYZ(i, q.getX(i) * f, q.getY(i) * f, q.getZ(i) * f); } geo.computeVertexNormals(); dodaj(siatka(geo, std('#f4f1ea', 1)), x, r * 0.85, z); }

  // ---------- Toilet with the seat up, brush and spare paper
  const to = TOR.toaleta, wyd = to.rx / to.rz, elipsa = (r, kr = 1) => { return new THREE.Shape(Array.from({ length: 80 }, (_, i) => new THREE.Vector2(r * wyd * kr * Math.cos((i * Math.PI) / 40), r * Math.sin((i * Math.PI) / 40)))); }, naMisce = (m) => { m.position.x += to.x; m.position.z += to.z; g.add(m); return m; };
  const misaT = siatka(new THREE.LatheGeometry([v2(0, 0), v2(9.5, 0), v2(10, 1.5), v2(9, 8), v2(9.4, 18), v2(12.5, 29), v2(15.6, 37), v2(16, 40.5), v2(15.4, 41.6), v2(12.4, 41.8), v2(11.4, 40.6), v2(11.6, 36), v2(10.6, 30), v2(8, 22), v2(4.5, 16), v2(0, 15)], 72), biel); misaT.scale.x = wyd; naMisce(misaT);
  const deska = elipsa(16.2); deska.holes.push(elipsa(11)); naMisce(plyta(deska, 1.6, 43.4, emalia, 0.5));
  g.add(plyta(ksztalt(prostokat(340, 360, to.z - 14, to.z + 14), 4), 41.6, 41.6, biel, 1)); // base at the wall
  const pokrywa = plyta(elipsa(16.6, 0.98), 1.6, 0, emalia, 0.6); pokrywa.rotation.z = Math.PI / 2 - 0.05; pokrywa.position.set(357.6, 43 + 16.6 * wyd, to.z); g.add(pokrywa);
  for (const s of [-6, 6]) dodaj(siatka(new THREE.CylinderGeometry(1.1, 1.1, 3, 20).rotateX(Math.PI / 2), chr), 354, 43, to.z + s);
  const przycisk = plyta(ksztalt(prostokat(-8, 8, -5, 5), 1.6), 1, 0, chr, 0.3); przycisk.rotation.set(0, Math.PI / 2, Math.PI / 2); przycisk.position.set(359, 106, to.z); g.add(przycisk); for (const s of [-3.4, 3.4]) dodaj(siatka(new THREE.CylinderGeometry(2.6, 2.6, 0.6, 32).rotateZ(Math.PI / 2), biel), 357.8, 106, to.z + s);
  dodaj(siatka(new THREE.LatheGeometry([v2(0, 0), v2(4.4, 0), v2(4.6, 1), v2(3.9, 13), v2(3.4, 13), v2(3.4, 11), v2(0, 11)], 40), lakier('#2fb3c4')), 354, 0, 146.5); dodaj(siatka(new THREE.CapsuleGeometry(0.7, 22, 8, 16), biel), 354, 23, 146.5); dodaj(siatka(new THREE.SphereGeometry(1.4, 20, 14), lakier('#e6397c')), 354, 35, 146.5);
  const zapas = new THREE.LatheGeometry([v2(2.1, 0), v2(4.8, 0), v2(5.05, 0.25), v2(5.05, 9.4), v2(4.8, 9.6), v2(2.1, 9.6), v2(2.1, 0)], 48), papierek = std('#fbfaf6', 1); for (const [i, dx] of [[0, 0], [1, 0.4], [2, -0.3]]) dodaj(siatka(zapas, papierek), 354 + dx, i * 9.65, 190.5);

  // ---------- Corrugated drain pipes
  // The pipe bends over the edge of the washing machine and lies down on the floor. Every ring stands at right angles to the bottom that the car drives on.
  const PASY = [['#eef3f5', '#b9cdd6'], ['#8fdbe8', '#46a9bd']], pas = new THREE.Color(), rurka = (t, i) => {
    const n = Math.round(t.dl / 0.45), m = 48, poz = [], kol = [], idx = [], T = { ...t, b: t.dl };
    for (let k = 0; k <= n; k++) { const lz = -t.dl / 2 + (k / n) * t.dl, { h, nach } = dnoTunelu(T, lz), a = Math.atan(nach), sr = t.r, kraj = Math.min(k, n - k) * 0.45, r = t.r + 0.24 + 0.2 * Math.sin(k * 0.95) * Math.min(1, kraj / 3); pas.set(PASY[i][Math.floor((lz + 200) / 9) % 2]);
      for (let j = 0; j <= m; j++) { const f = (j / m + 0.5) * 2 * Math.PI, w = -Math.cos(f) * r, dno = (lz < 3.4 - t.dl / 2 ? t.y : t.y1) + 0.04; poz.push(t.x + Math.sin(f) * r, Math.max(dno, h + sr * Math.cos(a) + w * Math.cos(a)), t.z + lz - sr * Math.sin(a) - w * Math.sin(a)); kol.push(pas.r, pas.g, pas.b); if (k < n && j < m) { const q = k * (m + 1) + j; idx.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(kol, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return siatka(geo, new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.42, clearcoat: 0.3, side: THREE.DoubleSide }));
  };
  const [ta, tb] = TOR.tunele, srodekRur = (ta.x + tb.x) / 2, opis = { ...ta, b: ta.dl }, dnoRury = (z) => dnoTunelu(opis, z - ta.z).h; TOR.tunele.forEach((t, i) => g.add(rurka(t, i)));
  // Housings at both ends hold the pipes on the machine and on the floor, and rubber lips cover the edge.
  const otwor = (x, r) => { const p = new THREE.Path(); p.absarc(x, r, r, 0, 2 * Math.PI); return p; };
  for (const [z, y, s] of [[ta.z - ta.dl / 2 + 0.6, ta.y, -1], [ta.z + ta.dl / 2 - 0.6, ta.y1, 1]]) {
    const plytaO = ksztalt(prostokat(-18.6, 18.6, -0.35, 18.4), 3.2); for (const t of TOR.tunele) plytaO.holes.push(otwor(t.x - srodekRur, t.r + 0.05));
    const o = siatka(new THREE.ExtrudeGeometry(plytaO, { depth: 2.2, bevelEnabled: true, bevelThickness: 0.35, bevelSize: 0.3, bevelOffset: -0.3, bevelSegments: 4, curveSegments: 40 }), lakier('#2fb3c4')); o.position.set(srodekRur, y, z - 1.1); g.add(o);
    for (const t of TOR.tunele) { const k = siatka(new THREE.TorusGeometry(t.r + 0.35, 0.4, 12, 56), biel); k.position.set(t.x, y + t.r + 0.1, z + s * 1.4); g.add(k); }
    const naj = new THREE.Shape(); naj.moveTo(0, 0); naj.lineTo(8, 0); naj.lineTo(0, 0.3); naj.closePath(); const guma = siatka(new THREE.ExtrudeGeometry(naj, { depth: 33, bevelEnabled: false }).rotateY(-s * Math.PI / 2), stopka); guma.position.set(srodekRur + s * 16.5, y + 0.02, z + s * 1.4); g.add(guma);
  }
  // Supports: a crossbar under the pipes and a cradle they lie on, on two posts.
  for (const z of ta.podpory) { const y = dnoRury(z), a = Math.atan(dnoTunelu(opis, z - ta.z).nach); const b = siatka(new THREE.CapsuleGeometry(1.2, 36, 8, 20).rotateZ(Math.PI / 2), lakier('#2fb3c4')); b.position.set(srodekRur, y - 3.4, z); b.rotation.x = -a; g.add(b); for (const t of TOR.tunele) { const k = siatka(new THREE.TorusGeometry(t.r + 0.9, 0.7, 12, 30, Math.PI * 0.7).rotateZ(Math.PI * 1.15), stopka); k.position.set(t.x, y + t.r * Math.cos(a), z - t.r * Math.sin(a)); k.rotation.x = -a; g.add(k); } }
  for (const c of TOR.kliny) { const s = new THREE.Shape(); s.moveTo(-0.2, -0.04 * c.b); s.lineTo(0.2, -0.04 * c.b); s.lineTo(2, c.b / 2); s.lineTo(-2, c.b / 2); s.closePath(); const m = siatka(new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.3, bevelSegments: 5 }).rotateX(Math.PI / 2).translate(0, 3.5, 0), lakier('#f39ac0')); m.rotation.y = c.kat; dodaj(m, c.x, c.y, c.z); }
  return scal(g);
}

// ---------- Rubber ducks. The body is cast in one piece: smoothly joined torso, tail, wings and head.
const GLOWA = v(0, 0.62, 0.42), R_GLOWY = 0.58;
const elipsoida = (p, x, y, z, a, b, c) => { const [dx, dy, dz] = [p.x - x, p.y - y, p.z - z], k = Math.hypot(dx / a, dy / b, dz / c); return (k * (k - 1)) / (Math.hypot(dx / a / a, dy / b / b, dz / c / c) || 1); };
const zlej = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function cialo(p) {
  const x = Math.abs(p.x), q = { x, y: p.y, z: p.z };
  let f = zlej(elipsoida(q, 0, -0.38, -0.05, 0.86, 0.6, 1.02), elipsoida({ x, y: p.y + (p.z + 0.95) * 0.7, z: p.z }, 0, -0.02, -0.98, 0.3, 0.2, 0.42), 0.4);
  f = zlej(f, elipsoida({ x, y: p.y + (p.z + 0.2) * 0.35, z: p.z }, 0.78, -0.2, -0.2, 0.17, 0.3, 0.56), 0.07);
  return zlej(f, elipsoida(q, GLOWA.x, GLOWA.y, GLOWA.z, R_GLOWY, R_GLOWY * 0.97, R_GLOWY), 0.22);
}
let odlew;
function geometriaKaczki() {
  if (odlew) return odlew;
  odlew = new THREE.SphereGeometry(1, 72, 54); const p = odlew.attributes.position, n = odlew.attributes.normal, c = v(0, 0.08, 0.14), k = v(0, 0, 0), w = v(0, 0, 0), g = v(0, 0, 0), e = 0.01;
  for (let i = 0; i < p.count; i++) {
    k.fromBufferAttribute(p, i).normalize(); let a = 0, b = 2; for (let t = 0.05; t < 2; t += 0.04) if (cialo(w.copy(c).addScaledVector(k, t)) > 0) { a = t - 0.04; b = t; break; }
    for (let j = 0; j < 12; j++) { const t = (a + b) / 2; if (cialo(w.copy(c).addScaledVector(k, t)) > 0) b = t; else a = t; }
    w.copy(c).addScaledVector(k, a); p.setXYZ(i, w.x, w.y, w.z);
    const d = (x, y, z) => cialo(v(w.x + x, w.y + y, w.z + z)) - cialo(v(w.x - x, w.y - y, w.z - z)); g.set(d(e, 0, 0), d(0, e, 0), d(0, 0, e)).normalize(); n.setXYZ(i, g.x, g.y, g.z);
  }
  return odlew;
}
const guma = (kolor) => new THREE.MeshPhysicalMaterial({ color: kolor, roughness: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.3, sheen: 0.5, sheenColor: '#fff2b0', sheenRoughness: 0.5 });
const KULA = (r, a = 28, b = 20) => new THREE.SphereGeometry(r, a, b);

// Costumes. d adds a part relative to the middle of the head: (shape, material, x, y, z).
const POSTACIE = {
  trener(d, mat) { // sweatband on the forehead and a whistle
    d(new THREE.TorusGeometry(0.545, 0.085, 14, 48).rotateX(Math.PI / 2 + 0.12).scale(1, 1.3, 1), mat('#e23b2e', 0.95), 0, 0.29, 0); d(new THREE.TorusGeometry(0.5, 0.03, 8, 48).rotateX(1.35), mat('#1b1d20', 0.6), 0, -0.44, 0.02);
    d(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 20).rotateZ(Math.PI / 2), mat('#d6dade', 0.15, 1), 0, -0.62, 0.56); d(new THREE.BoxGeometry(0.08, 0.07, 0.2), mat('#d6dade', 0.15, 1), 0, -0.55, 0.68);
  },
  cylinder(d, mat) {
    const czern = mat('#1b1b22', 0.45); d(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 40), czern, 0, 0.47, -0.04); d(new THREE.CylinderGeometry(0.44, 0.37, 0.72, 40), czern, 0, 0.84, -0.04); d(new THREE.CylinderGeometry(0.385, 0.38, 0.14, 40), mat('#c8202c', 0.5), 0, 0.57, -0.04);
    d(new THREE.TorusGeometry(0.2, 0.025, 10, 32), mat('#e2b43a', 0.2, 0.9), 0.24, 0.12, 0.6).rotation.y = 0.42; d(new THREE.CapsuleGeometry(0.012, 0.6, 4, 8), mat('#e2b43a', 0.2, 0.9), 0.42, -0.24, 0.42);
    for (const s of [1, -1]) d(new THREE.ConeGeometry(0.17, 0.32, 20).rotateZ((s * Math.PI) / 2), mat('#c8202c', 0.5), s * 0.17, -0.56, 0.55); d(KULA(0.08), mat('#c8202c', 0.5), 0, -0.56, 0.57);
  },
  rock(d, mat) {
    for (let i = 0; i < 8; i++) { const a = -0.75 + i * 0.3, s = d(new THREE.ConeGeometry(0.17, 0.66 - 0.03 * Math.abs(i - 3), 12), mat(i % 2 ? '#ff2d8e' : '#8f2bd6', 0.6), 0, Math.cos(a) * 0.78, -Math.sin(a) * 0.78); s.rotation.x = -a; }
    const czern = mat('#0c0c10', 0.08); for (const s of [1, -1]) { d(KULA(0.23).scale(1, 0.72, 0.32), czern, s * 0.25, 0.14, 0.53).rotation.y = s * 0.4; d(new THREE.CapsuleGeometry(0.022, 0.55, 4, 8).rotateX(Math.PI / 2), czern, s * 0.53, 0.16, 0.16); } d(new THREE.CapsuleGeometry(0.03, 0.2, 4, 8).rotateZ(Math.PI / 2), czern, 0, 0.18, 0.6);
    d(new THREE.TorusGeometry(0.5, 0.075, 12, 48).rotateX(1.4), mat('#17171b', 0.6), 0, -0.44, -0.03); for (let i = 0; i < 12; i++) { const a = i * 0.524; d(new THREE.ConeGeometry(0.045, 0.14, 10).rotateX(Math.PI / 2).rotateY(a), mat('#d6dade', 0.15, 1), Math.sin(a) * 0.6, -0.44 - Math.cos(a) * 0.1, Math.cos(a) * 0.6 - 0.03); }
  },
  klaun(d, mat) {
    const K = ['#e6332a', '#ff8a1f', '#2f8fe0', '#3fb54a']; for (const s of [1, -1]) for (let i = 0; i < 9; i++) d(KULA(0.17 + 0.05 * szum(i), 16, 12), mat(K[i % 4], 0.9), s * (0.5 + 0.12 * szum(i + 3)), -0.12 + 0.5 * szum(i + 7), -0.3 + 0.5 * szum(i + 11));
    d(KULA(0.16), mat('#e6332a', 0.2), 0, 0.1, 0.86); d(new THREE.ConeGeometry(0.24, 0.62, 28), mat('#2f8fe0', 0.5), 0.05, 0.82, -0.05).rotation.z = -0.12; for (const [y, r] of [[0.52, 0.09], [1.12, 0.11]]) d(KULA(r), mat('#ffd23f', 0.8), 0.05 + (y - 0.5) * 0.1, y + 0.02, y > 1 ? -0.05 : 0.18);
    for (let i = 0; i < 18; i++) { const a = i * 0.349; d(KULA(0.15, 14, 10).scale(1, 0.5, 1), mat(i % 2 ? '#ffffff' : '#e6332a', 0.8), Math.sin(a) * 0.55, -0.5, Math.cos(a) * 0.52 - 0.02); }
    for (const s of [1, -1]) d(KULA(0.13).scale(1, 1, 0.25), mat('#ff8f9c', 0.6), s * 0.4, -0.1, 0.42).rotation.y = s * 0.8;
  },
  recznik(d, mat) {
    const frotte = mat('#f48fb1', 1), jasny = mat('#fbd3df', 1); for (const [y, r, g, m] of [[0.3, 0.46, 0.17, frotte], [0.48, 0.38, 0.18, jasny], [0.66, 0.27, 0.18, frotte], [0.82, 0.14, 0.16, jasny]]) d(new THREE.TorusGeometry(r, g, 14, 40).rotateX(Math.PI / 2 + 0.16), m, 0, y, -0.07);
    d(KULA(0.17).scale(1.3, 1, 0.8), frotte, 0.05, 0.42, 0.5); for (const s of [1, -1]) { d(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 28).rotateX(Math.PI / 2), mat('#3f8f3a', 0.5), s * 0.27, 0.08, 0.55).rotation.y = s * 0.42; d(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 28).rotateX(Math.PI / 2), mat('#d9f0b8', 0.35), s * 0.27, 0.08, 0.555).rotation.y = s * 0.42; }
  },
  kask(d, mat) {
    const lak = mat('#1f6fe0', 0.2); d(new THREE.SphereGeometry(0.69, 44, 22, 0, 7, 0, 1.45), lak, 0, 0.02, -0.06).rotation.x = -0.42; d(new THREE.TorusGeometry(0.69, 0.045, 10, 56).rotateX(Math.PI / 2 - 0.42), mat('#ffffff', 0.3), 0, 0.1, -0.09);
    for (const x of [-0.1, 0.1]) d(new THREE.TorusGeometry(0.695, 0.045, 8, 40, 2.5).rotateY(-Math.PI / 2).rotateX(0.05), mat('#ffffff', 0.3), x, 0.02, -0.06).rotation.x = -0.62;
    for (const s of [1, -1]) { d(new THREE.TorusGeometry(0.19, 0.055, 12, 32), mat('#22262b', 0.5), s * 0.21, 0.5, 0.47).rotation.x = -0.75; d(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 28).rotateX(Math.PI / 2 - 0.75), mat('#ffb629', 0.05), s * 0.21, 0.5, 0.47); d(new THREE.CapsuleGeometry(0.035, 0.42, 4, 10), mat('#22262b', 0.7), s * 0.57, -0.2, 0.08).rotation.z = s * 0.25; }
  },
  pirat(d, mat) {
    const chusta = mat('#c8202c', 0.8); d(new THREE.SphereGeometry(0.625, 40, 18, 0, 7, 0, 1.3), chusta, 0, 0.03, -0.03).rotation.x = -0.3; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.18 + 0.045 * i; d(KULA(0.055, 12, 8), mat('#ffffff', 0.8), Math.sin(a) * r, 0.03 + Math.sqrt(0.6 ** 2 - r * r) + 0.03, Math.cos(a) * r - 0.05); }
    for (const s of [1, -1]) d(KULA(0.14).scale(0.6, 1.5, 0.5), chusta, s * 0.13, 0.02, -0.68).rotation.z = s * 0.5; d(KULA(0.19).scale(1, 1.05, 0.3), mat('#141417', 0.6), 0.25, 0.08, 0.53).rotation.y = 0.42; d(new THREE.TorusGeometry(0.605, 0.022, 8, 48).rotateY(0).rotateX(Math.PI / 2).rotateZ(0.32), mat('#141417', 0.6), 0, 0.1, 0);
    d(new THREE.TorusGeometry(0.1, 0.025, 10, 24), mat('#e2b43a', 0.2, 0.9), -0.6, -0.12, 0.05).rotation.y = 1.4;
  },
};

// Duck of radius 1. It faces +z.
export function kaczka(postac) {
  const g = new THREE.Group(), maty = {}, mat = (kolor, szorstkosc = 0.4, metalness = 0) => (maty[kolor + szorstkosc] ??= std(kolor, szorstkosc, { metalness }));
  const dodaj = (geo, m, x, y, z) => { const o = siatka(geo, m); o.position.set(x, y, z); g.add(o); return o; }, d = (geo, m, x, y, z) => dodaj(geo, m, GLOWA.x + x, GLOWA.y + y, GLOWA.z + z);
  dodaj(geometriaKaczki(), guma('#ffc40c'), 0, 0, 0); const dziob = guma('#f26a16');
  d(KULA(0.3).scale(1.05, 0.34, 1.15), dziob, 0, -0.06, 0.62).rotation.x = -0.22; d(KULA(0.25).scale(1, 0.3, 1), dziob, 0, -0.17, 0.57).rotation.x = 0.16;
  for (const s of [1, -1]) { d(KULA(0.17).scale(0.86, 1.12, 0.34), mat('#ffffff', 0.15), s * 0.24, 0.14, 0.49).rotation.y = s * 0.45; d(KULA(0.105).scale(0.86, 1.15, 0.34), mat('#101114', 0.08), s * 0.235, 0.12, 0.535).rotation.y = s * 0.4; d(KULA(0.032, 10, 8), mat('#ffffff', 0.1), s * 0.235 + 0.035, 0.175, 0.57); }
  POSTACIE[postac]?.(d, mat); return scal(g);
}

// Gates: toothbrushes as posts, with coloured beads on the string between them.
export function bramkiZeSzczoteczek(H) {
  const g = new THREE.Group(), czesci = {
    trzonek: { geo: new THREE.CapsuleGeometry(0.62, H - 3.4, 8, 18).translate(0, (H - 3) / 2, 0), mat: new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.8 }), gdzie: [] },
    wlosie: { geo: new THREE.BoxGeometry(1.1, 3.4, 1.7).translate(0, H + 0.1, 0.9), mat: std('#f4fbff', 0.9), gdzie: [] }, glowka: { geo: new THREE.CapsuleGeometry(0.6, 3.2, 8, 16).translate(0, H, 0), mat: std('#ffffff', 0.35), gdzie: [] },
    podstawa: { geo: new THREE.LatheGeometry([v2(0, 0), v2(2.1, 0), v2(2.2, 0.5), v2(1.5, 2.6), v2(0, 2.8)], 32), mat: lakier('#1fa7b5'), gdzie: [] },
    nitka: { geo: new THREE.CylinderGeometry(0.12, 0.12, 1, 8).rotateZ(Math.PI / 2), mat: std('#ffffff', 0.6), gdzie: [] }, perla: { geo: new THREE.SphereGeometry(1, 24, 18), mat: new THREE.MeshPhysicalMaterial({ roughness: 0.15, clearcoat: 1 }), gdzie: [] },
  }, o = new THREE.Object3D(), baza = new THREE.Object3D(); baza.add(o);
  const poloz = (typ, x, y, sk = 1, kolor = '#ffffff') => { o.position.set(x, y, 0); o.scale.set(...(Array.isArray(sk) ? sk : [sk, sk, sk])); baza.updateMatrixWorld(true); czesci[typ].gdzie.push([o.matrixWorld.clone(), kolor]); };
  const K = ['#e6397c', '#f0b323', '#36a3d9', '#4dbb63', '#8a5bb0'];
  BRAMKI.forEach((b, nr) => {
    baza.position.set(b.x, b.y, b.z); baza.rotation.y = b.kat + Math.PI;
    for (const s of [1, -1]) for (const t of ['podstawa', 'trzonek', 'glowka', 'wlosie']) poloz(t, s * b.pol, 0, 1, t === 'trzonek' ? K[nr % 5] : t === 'podstawa' ? '#ffffff' : '#ffffff');
    poloz('nitka', 0, H - 2, [b.pol * 2, 1, 1]); for (let x = 5, i = 0; x < b.pol - 0.9; x += 2.1, i++) for (const s of [1, -1]) poloz('perla', s * x, H - 2, i % 2 ? 0.7 : 1.05, K[(i + nr) % 5]);
  });
  for (const { geo, mat, gdzie } of Object.values(czesci)) { const m = new THREE.InstancedMesh(geo, mat, gdzie.length), c = new THREE.Color(); gdzie.forEach(([x, k], i) => { m.setMatrixAt(i, x); m.setColorAt(i, c.set(k)); }); m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}

// Water in the bathtub, foam, a floating duck, the stream from the tap, steam and the bin lid.
// The laundry gives way for a moment when a car drives into it, so it is drawn separately.
let pranie = [];
export function ruchomeLazienki(scena) {
  for (const { o } of pranie) scena.add(o); const ubrania = pranie;
  const { zlew: w, klapa: k } = TOR, sx = (w.x0 + w.x1) / 2, sz = (w.z0 + w.z1) / 2;
  const geo = new THREE.PlaneGeometry(w.x1 - w.x0 - 2, w.z1 - w.z0 - 2, 26, 60).rotateX(-Math.PI / 2), fala = geo.attributes.position;
  const woda = siatka(geo, new THREE.MeshPhysicalMaterial({ color: '#58bfd6', roughness: 0.05, transparent: true, opacity: 0.8, clearcoat: 1 }), false); woda.position.set(sx, w.woda, sz); scena.add(woda);
  const banka = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.15, transparent: true, opacity: 0.72, clearcoat: 1 }), 170), o = new THREE.Object3D(); banka.frustumCulled = false; scena.add(banka);
  const kepy = [[40, 250], [64, 276], [36, 318], [66, 356], [46, 362]], dane = Array.from({ length: 170 }, (_, i) => { const [x, z] = kepy[i % 5], a = szum(i) * 6.3, d = 9 * Math.sqrt(szum(i + 50)); return [x + Math.cos(a) * d, z + Math.sin(a) * d * 1.3, 0.5 + 1.9 * szum(i + 99) * (1 - d / 12)]; });
  const plywaki = TOR.plywaja.map((postac) => { const k = kaczka(postac); k.scale.setScalar(6); scena.add(k); return k; });
  const strumien = siatka(new THREE.CylinderGeometry(1.1, 1.5, 1, 18), new THREE.MeshPhysicalMaterial({ color: '#bfe6f2', roughness: 0.05, transparent: true, opacity: 0.6, clearcoat: 1 }), false); scena.add(strumien);
  const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgb(255 255 255 / .55)'); gr.addColorStop(1, 'rgb(255 255 255 / 0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const mgla = new THREE.CanvasTexture(c);
  const para = Array.from({ length: 26 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mgla, transparent: true, depthWrite: false })); s.renderOrder = 180; scena.add(s); return s; });
  const zawias = new THREE.Group(), klapa = plyta(ksztalt(prostokat(-k.a / 2, k.a / 2, -k.b, 0), 2.5), 1.3, 0, new THREE.MeshPhysicalMaterial({ color: '#e6397c', roughness: 0.3, clearcoat: 0.8 }), 0.4);
  const strzalki = siatka(new THREE.ShapeGeometry([0, 9].map((d) => { const s = new THREE.Shape(); s.moveTo(-6, d); s.lineTo(0, d + 6); s.lineTo(6, d); s.lineTo(6, d + 4); s.lineTo(0, d + 10); s.lineTo(-6, d + 4); s.closePath(); return s; })).rotateX(-Math.PI / 2).translate(0, 0.05, -5), std('#ffffff', 0.5), false);
  klapa.position.z = strzalki.position.z = k.b; zawias.add(klapa, strzalki); zawias.position.set(k.x, k.y, k.z - k.b / 2); scena.add(zawias); // hinge on the washbasin side
  // Water in the toilet: after a car falls in, it swirls, drops and fills up again.
  const to = TOR.toaleta, smugi = document.createElement('canvas'); smugi.width = smugi.height = 256; const c2 = smugi.getContext('2d'); c2.fillStyle = '#7cc8dc'; c2.fillRect(0, 0, 256, 256); c2.translate(128, 128); c2.lineCap = 'round';
  for (let i = 0; i < 5; i++) { c2.rotate((Math.PI * 2) / 5); c2.strokeStyle = 'rgb(255 255 255 / .8)'; for (let k = 0; k < 40; k++) { const a = k * 0.09, b = a + 0.1, q = 122 * (1 - k / 42), e = 122 * (1 - (k + 1) / 42); c2.lineWidth = 9 * (1 - k / 44); c2.beginPath(); c2.moveTo(Math.cos(a) * q, Math.sin(a) * q); c2.lineTo(Math.cos(b) * e, Math.sin(b) * e); c2.stroke(); } }
  const wir = new THREE.CanvasTexture(smugi); wir.colorSpace = THREE.SRGBColorSpace; const tafla = new THREE.Group(), spokoj = siatka(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#8fd2e2', roughness: 0.05, clearcoat: 1 }), false), krecony = siatka(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: wir, roughness: 0.15, clearcoat: 1, transparent: true }), false);
  krecony.position.y = 0.08; tafla.add(spokoj, krecony); scena.add(tafla);
  return (s) => {
    const t = s.czas, y = w.woda;
    ubrania.forEach(({ o, x, z }, i) => { const d = s.pranie[i], u = d ? t - d.od : 9, a = u < 2 ? Math.min(1, d.sila / 45) * Math.min(1, u / 0.07) * Math.exp(-2.6 * u) : 0; // pushed away and crumpled upwards, then it settles
      o.scale.set(1, 1 + 0.55 * a, 1); o.position.set(a ? Math.sin(d.kat) * 1.5 * a : 0, 0, a ? Math.cos(d.kat) * 1.5 * a : 0); });
    { const f = s.splukanie === null ? 99 : t - s.splukanie, ubylo = f < 1.7 ? (f / 1.7) ** 2 : Math.max(0, 1 - (f - 1.7) / 2.6), pt = to.woda - 9 * ubylo, sz2 = 10.7 - 3.9 * ubylo; tafla.position.set(to.x, pt, to.z); tafla.scale.set((sz2 * to.rx) / to.rz, 1, sz2); krecony.visible = f < 4.3; krecony.material.opacity = Math.min(1, f * 5) * Math.min(1, Math.max(0, 4.3 - f)); krecony.rotation.y = 3 * f + 7 * Math.min(f, 1.7) ** 2; }
    for (let i = 0; i < fala.count; i++) fala.setY(i, 0.35 * Math.sin(fala.getX(i) * 0.22 + t * 1.8) * Math.cos(fala.getZ(i) * 0.17 + t * 1.3)); fala.needsUpdate = true; woda.position.y = y;
    dane.forEach(([bx, bz, r], i) => { o.position.set(bx + Math.sin(t * 0.3 + i % 5) * 2, y + r * 0.35, bz + Math.cos(t * 0.25 + i % 5) * 2); o.scale.setScalar(r); o.updateMatrix(); banka.setMatrixAt(i, o.matrix); }); banka.instanceMatrix.needsUpdate = true;
    plywaki.forEach((k, i) => { // each circles in its own part of the bathtub
      const a = t * (0.16 + 0.03 * i) + i * 2; k.position.set(52 + Math.sin(a) * 13, y + 3.4 + 0.3 * Math.sin(t * 2 + i), 252 + i * 47 + Math.cos(a) * 15); k.rotation.set(0.05 * Math.sin(t * 1.7 + i), a + Math.PI / 2, 0.06 * Math.sin(t * 2.1 + i));
    });
    const kran = 56 + 18.5; strumien.visible = y < w.dno + 100 && t - s.start < TOR.napelnianie.czas; strumien.scale.y = kran - y; strumien.position.set(70, (kran + y) / 2, 318);
    para.forEach((p, i) => { const f = (t * 0.09 + i / 26) % 1; p.position.set(24 + 58 * szum(i) + Math.sin(t * 0.4 + i) * 6, y + 6 + f * 80, 214 + 170 * szum(i + 7)); p.scale.setScalar(26 + 48 * f); p.material.opacity = 0.2 * Math.sin(f * Math.PI); });
    const e = s.klapa === null ? 0 : Math.min(1, s.klapa / 0.07) * (1 - Math.max(0, s.klapa - KLAPA.zamyka + 0.16) / 0.16); zawias.rotation.x = -1.75 * e;
  };
}
