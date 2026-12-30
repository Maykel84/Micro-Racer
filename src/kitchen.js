// Kitchen: light, background, objects, track lines and scattered bits. The furniture of the large track is in kitchenFurniture.js.
// Coordinates as in the track plan: x to the right, z into the room, y up, in centimetres.
import { wczytajSwiatlo, plikSwiatla } from './bakedLight.js';
import * as THREE from './three.js';
import { LEKKO, OSZCZEDNIE, PLOTNO, nowePlotno, odchudz } from './device.js';
import { ponawiaj, zapamietane } from './files.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { zbudujPodloge } from './props.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { kafle } from './tiles.js';
import { TOR, TRASA, BRAMKI, PLAMY, podpora, poziomRzeczy } from './track.js';
import { zbudujMeble } from './kitchenFurniture.js';
import { zbudujLazienke } from './bathroom.js';
import { zbudujSalon } from './livingRoom.js';
import { zbudujSilownie } from './gym.js';
import { zbudujPokojZabaw } from './playroom.js';

const BLAT = { szerokosc: 480, wysokosc: 280 }; // warm-up worktop


// Always the same "random" numbers, so that the kitchen looks the same after a refresh.
function losowe(ziarno) {
  return () => { ziarno = (ziarno + 0x6D2B79F5) | 0; let t = Math.imul(ziarno ^ (ziarno >>> 15), 1 | ziarno); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const los = losowe(7);
const miedzy = (a, b) => a + (b - a) * los();

function obrazek(szer, wys, rysuj) {
  const c = nowePlotno(szer * PLOTNO, wys * PLOTNO), x = c.getContext('2d');
  x.scale(PLOTNO, PLOTNO); rysuj(x, szer, wys);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return t;
}

// A flat sticker on the worktop (shadow, flour, start tape).
let warstwa = 0;
function naklejka(tex, x, z, szer, dl, opcje = {}, obrot = 0, y = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(szer, dl).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.9, ...opcje }));
  warstwa = (warstwa + 1) % 40;
  m.position.set(x, y + 0.012 + 0.002 * warstwa, z); m.rotation.y = obrot; m.renderOrder = warstwa; m.receiveShadow = true;
  return m;
}

function blat(tekstury) {
  const g = new THREE.Group();
  const { szerokosc: sz, wysokosc: wy } = BLAT;
  const material = new THREE.MeshPhysicalMaterial({ ...tekstury, color: '#f3dcc0', roughness: 0.72, normalScale: new THREE.Vector2(0.5, 0.5), clearcoat: 0.08, clearcoatRoughness: 0.4, specularIntensity: 0.55 });
  const r = 1.2, ksztalt = new THREE.Shape();
  ksztalt.moveTo(r, 0); ksztalt.lineTo(sz - r, 0); ksztalt.quadraticCurveTo(sz, 0, sz, r); ksztalt.lineTo(sz, wy - r); ksztalt.quadraticCurveTo(sz, wy, sz - r, wy); ksztalt.lineTo(r, wy); ksztalt.quadraticCurveTo(0, wy, 0, wy - r); ksztalt.lineTo(0, r); ksztalt.quadraticCurveTo(0, 0, r, 0);
  const geo = new THREE.ExtrudeGeometry(ksztalt, { depth: 3, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.5, bevelSegments: 5 });
  geo.rotateX(Math.PI / 2).translate(0, -0.5, 0);
  const plyta = new THREE.Mesh(geo, material); plyta.receiveShadow = true; g.add(plyta);
  const szafki = new THREE.Mesh(new THREE.BoxGeometry(sz - 8, 84, wy - 8), new THREE.MeshStandardMaterial({ color: '#e7e2d8', roughness: 0.6 }));
  szafki.position.set(sz / 2, -46, wy / 2); g.add(szafki);
  return g;
}

// Masking tape along the edge of the track. It lies only on furniture, not on bridges and chairs.
const POD_TASME = ['blat', 'szafka', 'kredens', 'stol', 'taca', 'gorna', 'polka', 'nadstawka', 'podest', 'posadzka', 'wanna', 'sedes', 'umywalka', 'pralka', 'komoda', 'rtv', 'atlasy', 'parapet', 'fotel', 'sofa', 'stolik', 'regal', 'biurko', 'lozko'];
function tasma(strona, material) {
  const poz = [], uv = [], idx = [], n = TRASA.length; let dl = 0, bylo = null, ile = 0;
  for (let i = 0; i <= n; i += 2) {
    const p = TRASA[i % n], plyta = TOR.kuchenka && p.y < 1 && p.z < 70 && p.x > TOR.kuchenka.x0 - 2 && p.x < TOR.kuchenka.x1 + 2 ? 0.14 : 0, cx = Math.cos(p.kat) * strona, cz = -Math.sin(p.kat) * strona, x = p.x + cx * p.pol, z = p.z + cz * p.pol;
    const pod = podpora(x, z, p.y), ok = pod && !p.puszka && POD_TASME.includes(pod.pow.typ) && Math.abs(pod.h - p.y) < 1.6 && podpora(x + cx, z + cz, p.y);
    if (bylo) dl += Math.hypot(x - bylo.x, z - bylo.z);
    if (ok) {
      for (const s of [-0.9, 0.9]) { poz.push(x + cx * s, pod.h + 0.035 + plyta, z + cz * s); uv.push(dl / 8, s < 0 ? 0 : 1); }
      if (bylo?.ok) { const a = ile - 2, k = [a, a + 1, a + 2, a + 1, a + 3, a + 2]; idx.push(...(strona > 0 ? k.reverse() : k)); }
      ile += 2;
    }
    bylo = { x, z, ok };
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(poz.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, material); m.receiveShadow = true; m.renderOrder = 50;
  return m;
}

// Scattered bits. The warm-up has them placed by hand, the large track takes them from the list of spills.
function szczegoly(zPlam) {
  const g = new THREE.Group(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const rozsyp = (geo, mat, lista) => {
    const s = new THREE.InstancedMesh(geo, mat, lista.length);
    lista.forEach(([x, y, z, sx, sy, sz, barwa], i) => {
      s.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(sy === sx ? los() * 6 : 0, los() * 6, 0)), new THREE.Vector3(sx, sy, sz)));
      if (barwa) s.setColorAt(i, new THREE.Color(barwa));
    });
    s.castShadow = s.receiveShadow = true; g.add(s);
  };
  // Crumbs: irregular lumps, densest near the croissant.
  const okruch = new THREE.IcosahedronGeometry(1, 2), pp = okruch.attributes.position;
  for (let i = 0; i < pp.count; i++) { // the same points get the same offset
    const [x, y, z] = [pp.getX(i), pp.getY(i), pp.getZ(i)], k = 0.86 + 0.2 * Math.sin(x * 5 + y * 3) * Math.cos(z * 6 - y * 4);
    pp.setXYZ(i, x * k, y * k * 0.75, z * k);
  }
  okruch.computeVertexNormals();
  const okruchy = [];
  const kupki = zPlam ? PLAMY.filter((p) => p.typ === 'okruchy').map((p) => [p.x, p.z, p.rx, 80, p.y]) : [[232, 214, 16, 90], [262, 228, 26, 50], [190, 232, 30, 60], [285, 222, 12, 26], [140, 225, 30, 40], [245, 74, 24, 60], [330, 62, 26, 40], [66, 120, 20, 30], [430, 130, 24, 70]];
  for (const [x, z, rozrzut, ile, y = 0] of kupki) for (let i = 0; i < ile; i++) {
    const kat = los() * 7, d = rozrzut * Math.sqrt(los()) * los() * 1.4, r = 0.08 + 0.42 * los() ** 4;
    okruchy.push([x + Math.cos(kat) * d, y + r * 0.55, z + Math.sin(kat) * d, r, r, r, ['#c98a45', '#e0b070', '#a8642c', '#eccb94'][Math.floor(los() * 4)]]);
  }
  rozsyp(okruch, new THREE.MeshStandardMaterial({ roughness: 0.95 }), okruchy);
  // Sugar crystals.
  const cukier = [];
  for (const p of PLAMY.filter((q) => q.typ === 'cukier')) for (let i = 0; i < 420; i++) { const kat = los() * 7, d = 1.3 * los() ** 1.6, r = miedzy(0.05, 0.1); cukier.push([p.x + Math.cos(kat) * d * p.rx, p.y + r * 0.8, p.z + Math.sin(kat) * d * p.rz, r, r, r]); }
  rozsyp(new THREE.BoxGeometry(1.6, 1.6, 1.6), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.25 }), cukier);
  // Water drops.
  const krople = [];
  const w = PLAMY.find((q) => q.typ === 'woda'); for (let i = 0; w && i < 46; i++) { const r = 0.12 + 1.0 * los() ** 3; krople.push([w.x + (los() - 0.5) * 40, w.y, w.z + (los() - 0.5) * (zPlam ? 18 : 26), r, r * 0.38, r * miedzy(0.8, 1.1)]); }
  rozsyp(new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: '#b98d5c', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.42, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 1.6 }), krople);
  // Scattered flour.
  const maka = obrazek(512, 512, (c) => {
    for (let i = 0; i < 9000; i++) {
      const a = los() * 7, d = 250 * los() ** 1.3, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d * 0.7, r = miedzy(0.4, 2.4) + (los() < 0.03 ? 9 * (1 - d / 250) : 0);
      c.fillStyle = `rgb(252 249 242 / ${0.16 + 0.5 * los() * (1 - d / 260)})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
  });
  if (zPlam) for (const p of PLAMY.filter((q) => q.typ === 'maka')) g.add(naklejka(maka, p.x, p.z, p.rx * 2.5, p.rz * 3, {}, p.kat ?? 0, p.y));
  else g.add(naklejka(maka, 268, 224, 34, 26), naklejka(maka, 150, 240, 46, 30, {}, 2));
  return g;
}

// A checked cloth hung over the edge of the worktop.
function sciereczka() {
  const kratka = obrazek(512, 512, (c) => {
    c.fillStyle = '#f3efe6'; c.fillRect(0, 0, 512, 512);
    c.fillStyle = 'rgb(38 92 140 / .55)';
    for (let i = 0; i < 4; i++) { c.fillRect(i * 128 + 20, 0, 58, 512); c.fillRect(0, i * 128 + 20, 512, 58); }
    c.fillStyle = 'rgb(255 255 255 / .16)'; for (let i = 0; i < 512; i += 4) { c.fillRect(i, 0, 1.5, 512); c.fillRect(0, i, 512, 1.5); }
  });
  const geo = new THREE.PlaneGeometry(44, 62, 90, 130), p = geo.attributes.position;
  const krawedz = BLAT.wysokosc + 0.9;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), s = p.getY(i) + 31; // s: distance along the fabric
    const fala = 0.22 + 0.55 * Math.sin(x * 0.42 + s * 0.12) ** 2 * (0.5 + 0.5 * Math.sin(s * 0.21 + 1)) + 0.18 * Math.sin(x * 0.9 - s * 0.3);
    const zs = 261 + s + Math.sin(x * 0.2) * 0.8, poza = zs - krawedz;
    if (poza < 0) p.setXYZ(i, x, Math.max(0.12, fala), zs);
    else { const k = Math.min(poza / 2.2, Math.PI / 2); p.setXYZ(i, x, Math.max(0.12, fala) * Math.cos(k) - 1.4 * (1 - Math.cos(k)) - Math.max(0, poza - 3.4), krawedz + 1.4 * Math.sin(k) + fala * 0.9 * Math.sin(k)); }
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: kratka, roughness: 0.95, sheen: 0.4, side: THREE.DoubleSide }));
  m.position.x = 222; m.castShadow = m.receiveShadow = true;
  return m;
}

// Loads what all tracks share: light, background and textures. zbudujTor() returns a group with the whole current track.
export async function zbudujKuchnie(scena, renderer) {
  const wczytaj = new GLTFLoader(), obraz = new THREE.TextureLoader();
  const tekstura = async (nazwa, cm, obrot, barwna) => {
    const t = await ponawiaj(() => obraz.loadAsync(`./assets/textures${LEKKO ? '-light' : ''}/${nazwa}.webp`));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.rotation = obrot; t.repeat.set(1 / cm, 1 / cm); t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    if (barwna) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const pamiec = {}; // textures and models are loaded once, only when needed
  const raz = (klucz, f) => zapamietane(pamiec, klucz, f);
  const material = (nazwa, cm, obrot = 0) => raz(nazwa, async () => {
    const [map, normalMap, roughnessMap] = await Promise.all([tekstura(`${nazwa}_diffuse`, cm, obrot, true), tekstura(`${nazwa}_nor_gl`, cm, obrot), tekstura(`${nazwa}_rough`, cm, obrot)]);
    return { map, normalMap, roughnessMap };
  });
  const model = (n) => raz(`model ${n}`, () => ponawiaj(() => wczytaj.loadAsync(`./assets/models${LEKKO ? '-light' : ''}/${n}.glb`)));
  const spisRzeczy = (tor) => tor.przedmioty ?? tor.rzeczy;
  // Starts loading the files of a track ahead of time. Building it later takes them from memory.
  function przygotuj(tor = TOR) {
    const duzy = !!tor.pokoj, wspolne = [material('oak_veneer_01', 62, Math.PI / 2), ...spisRzeczy(tor).map((p) => model(p[0]))];
    if (tor.swiatlo) wspolne.push(plikSwiatla(tor.swiatlo));
    if (tor.lazienka || tor.salon || (duzy && !tor.silownia && !tor.pokojZabaw)) wspolne.push(material('natural_walnut_veneer', 70));
    if (tor.salon) wspolne.push(material('herringbone_parquet', 150), material('wool_boucle', 34)); else if (duzy && !tor.lazienka && !tor.silownia && !tor.pokojZabaw) wspolne.push(material('marble_01', 190));
    return Promise.all(wspolne);
  }
  przygotuj().catch(() => { /* the same error is reported when the track is built */ });
  const hdr = await ponawiaj(() => new HDRLoader().loadAsync('./assets/lighting/kitchen.hdr'));

  // Background and reflections: a panoramic photo of a real room, slightly blurred.
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  scena.background = hdr; scena.environment = hdr;
  scena.backgroundBlurriness = 0.035; scena.backgroundIntensity = 1.0; scena.environmentIntensity = 0.8;
  scena.backgroundRotation.y = scena.environmentRotation.y = 0.2;

  const cienTex = obrazek(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgb(30 14 4 / .75)'); g.addColorStop(0.62, 'rgb(30 14 4 / .55)'); g.addColorStop(1, 'rgb(30 14 4 / 0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
  const cien = (x, z, sz, dl, obrot = 0, y = 0) => naklejka(cienTex, x, z, sz, dl, { color: '#000' }, obrot, y);
  const paski = obrazek(256, 64, (c) => {
    c.fillStyle = '#f5f0e4'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#d8261c';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(128, 0); c.lineTo(160, 64); c.lineTo(32, 64); c.fill();
  });
  paski.wrapS = THREE.RepeatWrapping;
  const matTasmy = new THREE.MeshStandardMaterial({ map: paski, roughness: 0.65, side: THREE.DoubleSide });
  const szachownica = obrazek(128, 768, (c) => {
    for (let y = 0; y < 18; y++) for (let x = 0; x < 3; x++) { c.fillStyle = (x + y) % 2 ? '#f5f2ea' : '#17171a'; c.fillRect(x * 43, y * 42.7, 43, 43); }
  });

  // Sun from the window. On a large track shadows are computed only around the car.
  const slonce = new THREE.DirectionalLight('#ffdcab', 4.6);
  slonce.castShadow = true; slonce.shadow.mapSize.setScalar(LEKKO ? (OSZCZEDNIE ? 512 : 1024) : 4096);
  slonce.shadow.bias = -0.0004; slonce.shadow.normalBias = 0.05; slonce.shadow.radius = 3;
  scena.add(slonce, slonce.target);
  function oswietl(x, y, z) {
    if (!TOR.pokoj) { x = 240; y = 0; z = 140; } else { x = Math.round(x / 30) * 30; z = Math.round(z / 30) * 30; y = Math.max(-30, Math.round(y / 10) * 10); }
    slonce.position.set(x - 170, y + 200, z + 250); slonce.target.position.set(x, y, z);
  }

  // On a phone, models of the previous track leave the memory.
  function zwolnij() {
    if (!LEKKO) return; const potrzebne = new Set(spisRzeczy(TOR).map((p) => `model ${p[0]}`));
    for (const klucz of Object.keys(pamiec)) if (klucz.startsWith('model ') && !potrzebne.has(klucz)) { const m = pamiec[klucz]; delete pamiec[klucz]; m.catch(() => ({ scene: new THREE.Group() })).then(({ scene }) => scene.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const t of Object.values(o.material)) if (t?.isTexture) { t.dispose(); t.image?.close?.(); } })); }
  }
  async function zbudujTor() {
    zwolnij();
    await wczytajSwiatlo(TOR.swiatlo, TOR.barwnoscSwiatla);
    slonce.intensity = TOR.swiatlo ? 5.4 : 4.6; // with precomputed shadows the sun can be stronger
    const g = new THREE.Group(), duzy = !!TOR.pokoj, gladkosc = renderer.capabilities.getMaxAnisotropy();
    Object.assign(slonce.shadow.camera, LEKKO ? { left: -110, right: 110, top: 90, bottom: -90, near: 20, far: 640 } : { left: -255, right: 255, top: 170, bottom: -170, near: 20, far: 640 }); slonce.shadow.camera.updateProjectionMatrix();
    const rzeczy = TOR.przedmioty ?? TOR.rzeczy.map(([plik, czesc, x, z, obrot, skala, r, y, pietro]) => { const h = poziomRzeczy(x, z, pietro); return [plik, czesc, x, z, obrot, skala, h + y, y < 1 ? r * 1.05 : 0, h]; });
    const [dab] = await Promise.all([material('oak_veneer_01', 62, Math.PI / 2), ...rzeczy.map((p) => model(p[0]))]);
    if (!TOR.lazienka && !TOR.salon && !TOR.silownia && !TOR.pokojZabaw) g.add(await zbudujPodloge(obraz, duzy ? [260, 195, 1100] : [240, 140, 620]));
    if (TOR.lazienka) g.add(zbudujLazienke({ orzech: await material('natural_walnut_veneer', 70), sciana: await raz('kafle sciana', () => kafle(gladkosc, 'sciana')), podloga: await raz('kafle podloga', () => kafle(gladkosc, 'podloga')) }, obrazek));
    else if (TOR.salon) g.add(zbudujSalon({ dab, orzech: await material('natural_walnut_veneer', 70), parkiet: await material('herringbone_parquet', 150), pled: await material('wool_boucle', 34), splot: await raz('splot', () => tekstura('knitted_fleece_nor_gl', 16, 0)) }));
    else if (TOR.silownia) g.add(zbudujSilownie({ dab }));
    else if (TOR.pokojZabaw) g.add(zbudujPokojZabaw({ dab }));
    else if (duzy) g.add(zbudujMeble({ dab, marmur: await material('marble_01', 190), orzech: await material('natural_walnut_veneer', 70), kafle: await raz('kafle', () => kafle(gladkosc)) }, obrazek));
    else g.add(blat(dab), sciereczka());

    for (const [plik, czesc, x, z, obrot, skala, y, rCienia, poziom = 0] of rzeczy) {
      const zrodlo = (await model(plik)).scene, o = (czesc ? zrodlo.getObjectByName(czesc) : zrodlo).clone();
      o.position.set(x, y, z); o.rotation.set(0, obrot, 0); o.scale.setScalar(100 * skala);
      if (plik === 'lemon') o.rotation.z = 1.4;
      o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
      g.add(o);
      if (rCienia) g.add(cien(x, z, rCienia * 2.5, rCienia * 2.5, 0, poziom));
    }

    const meta = BRAMKI[0];
    g.children.forEach((m) => { m.userData.stale = true; }); // this is what the light baking tool sees
    g.add(tasma(-1, matTasmy), tasma(1, matTasmy), szczegoly(duzy),
      naklejka(szachownica, meta.x, meta.z, 5.4, (meta.pol - 2) * 2 - 1.6, { transparent: false, roughness: 0.6 }, meta.kat + Math.PI / 2, meta.y));
    odchudz(g); return g;
  }
  return { cien, slonce, oswietl, zbudujTor, przygotuj };
}
