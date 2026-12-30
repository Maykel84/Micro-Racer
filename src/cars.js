// How the cars look: body from a GLB file, paint, windows, lights and wheels.
// Unit: centimetre. The front of the car faces +z.
import * as THREE from './three.js';
import { LEKKO, nowePlotno } from './device.js';
import { trafWBryle } from './bodyRays.js';
import { wczytajBufor, zapamietane } from './files.js';
import { dodajNierownosci } from './graphics.js';
import { zapalSwiatla } from './carLights.js';
import { detaleAuta, polaczCzesci } from './carDetails.js';
import { kolo } from './carWheels.js';
import { LAKIERY, MALUJ, S, SZER, WYS, PZ, PX, PY } from './carPaint.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export { LAKIERY };
const METAL = (kolor) => LAKIERY.find((l) => l.kolor === kolor)?.metal ?? 0.55;

// The eight cars. plik: body file in assets/cars/, wys: height of the side view of the paint, skala: tall cars are made a little smaller so that they fit in the pipes,
// cien: length of the shadow, podglad: height on the title page, kola: [axle z, radius, width, x] front and rear, nadkola: [z, y, -, -, radius] of the dark inside of the arches,
// stop: glow of the brake lights [x, y, z, size] on both sides and in the middle.
export const AUTA = {
  apex: { plik: 'apex-sport', wys: 2.6, jakosc: 1, skala: 0.96, cien: 10.4, podglad: 2.7, kola: [[2.35, 0.7, 0.58, 1.53], [-2.3, 0.74, 0.68, 1.5]], stop: [[[1.4, 1.14, -4.0, 1.4]], null] },
  hauler: { plik: 'turbo-hauler', wys: 3.2, jakosc: 0.75, skala: 0.95, cien: 10.4, podglad: 3.8, kola: [[2.45, 0.68, 0.54, 1.56], [-2.3, 0.68, 0.6, 1.54]], stop: [[[1.2, 1.5, -3.9, 1.6]], null] },
  wagon: { plik: 'drift-wagon', wys: 3, jakosc: 0.75, cien: 10.4, podglad: 3.3, kola: [[2.42, 0.64, 0.54, 1.52], [-2.2, 0.64, 0.6, 1.5]], stop: [[[1.24, 1.18, -4.0, 1.6]], null] },
  rally: { plik: 'rally-storm', wys: 3, jakosc: 0.75, cien: 9, podglad: 3.1, kola: [[2.15, 0.64, 0.5, 1.5], [-2.1, 0.64, 0.5, 1.5]], stop: [[[1.18, 1.14, -3.5, 1.5]], null] },
  beast: { plik: 'terra-beast', wys: 4, jakosc: 0.75, skala: 0.94, cien: 10.4, podglad: 3.9, kola: [[2.5, 0.96, 0.78, 1.66], [-2.4, 0.96, 0.78, 1.66]], nadkola: [[2.5, 1.2, 0, 0, 0.9], [-2.4, 1.2, 0, 0, 0.9]], stop: [[[1.32, 2.04, -4.0, 1.5]], null] },
  madbus: { plik: 'mad-bus', wys: 4.8, jakosc: 0.75, skala: 0.88, cien: 9.6, podglad: 4.5, kola: [[2.7, 0.98, 0.78, 1.52], [-2.35, 0.98, 0.78, 1.56]], nadkola: [[2.7, 1.2, 0, 0, 0.95], [-2.35, 1.2, 0, 0, 0.95]], stop: [[[1.3, 2.52, -4.0, 1.5]], null] },
  monster: { plik: 'micro-monster', wys: 4.8, jakosc: 0.75, skala: 0.85, cien: 8, podglad: 3.9, kola: [[2.1, 1.35, 1.1, 1.78], [-2.05, 1.35, 1.1, 1.78]], nadkola: [[1.62, 2.42, 0, 0, 0.5], [-1.5, 2.42, 0, 0, 0.5]], stop: [[[0.8, 2.8, -2.6, 1.1]], null] },
  buggy: { plik: 'sand-storm', wys: 3.4, jakosc: 0.75, skala: 0.92, cien: 10, podglad: 3.5, kola: [[2.6, 0.84, 0.44, 1.72], [-2.4, 1.0, 0.86, 1.72]], nadkola: [[2.6, 0.84, 0, 0, 0.01], [-2.4, 1, 0, 0, 0.01]], stop: [[[0.5, 1.4, -3.8, 1.2]], null] },
};

function tekstura(plotno, barwna) {
  const t = new THREE.CanvasTexture(plotno.canvas);
  t.userData.bajty = plotno.canvas.width * plotno.canvas.height * 16 / 3; t.flipY = false; t.anisotropy = LEKKO ? 4 : 16;
  t.onUpdate = () => { t.image.width = t.image.height = 0; }; // the graphics card has its own copy now, and phones allow little memory for canvases
  if (barwna) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Paint: metallic or plain colour under a thick layer of clear gloss.
function materialKaroserii(malowanie, kola) {
  const mat = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.09, envMapIntensity: 1.2 });
  const u = { barwa: { value: tekstura(malowanie.barwa, true) }, cechy: { value: tekstura(malowanie.cechy) }, stop: { value: 0 }, oslona: { value: 0 },
    kolaPrzod: { value: new THREE.Vector3(kola[0][0], kola[0][1], kola[0][4] ?? kola[0][1]) }, kolaTyl: { value: new THREE.Vector3(kola[1][0], kola[1][1], kola[1][4] ?? kola[1][1]) }, ky: { value: malowanie.ky } };
  mat.userData = u;
  mat.onBeforeCompile = (sh) => {
    dodajNierownosci(sh, [0.018, 0, 2.2]); Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 color; varying vec3 vP; varying vec3 vNo; varying float vCien;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vNo = normal; vCien = color.r;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vP; varying vec3 vNo; varying float vCien;
        uniform sampler2D barwa, cechy; uniform vec3 kolaPrzod, kolaTyl; uniform float stop, oslona, ky;
        vec3 mCechy; vec2 gUV, gDX, gDY;
        // Picks the view (side, top, front, rear) by the direction of the surface.
        void wybierzWidok() {
          vec3 n = normalize(vNo), a = abs(n), dx = dFdx(vP), dy = dFdy(vP); vec2 p;
          if (a.x > 0.66 || (a.x > a.y && a.x > a.z)) {
            float s = n.x > 0. ? -1. : 1.;
            p = vec2(${PZ} + s * vP.z, ${PY} - vP.y * ky) + vec2(0., n.x > 0. ? 0. : ${620 / S});
            gDX = vec2(s * dx.z, -dx.y * ky); gDY = vec2(s * dy.z, -dy.y * ky);
          } else if (a.y > 0.62) {
            p = vec2(vP.z + ${PZ}, vP.x + ${PX} + ${1240 / S}); gDX = dx.zx; gDY = dy.zx;
          } else {
            float s = n.z > 0. ? 1. : -1.;
            p = vec2(${PX} + s * vP.x + (n.z > 0. ? 0. : ${1024 / S}), ${PY} - vP.y * ky + ${2264 / S});
            gDX = vec2(s * dx.x, -dx.y * ky); gDY = vec2(s * dy.x, -dy.y * ky);
          }
          vec2 skala = vec2(${S / SZER}, ${S / WYS}); gUV = p * skala; gDX *= skala; gDY *= skala;
        }
        // Black inside of the wheel arches and the underside. k = (axle z, axle height, wheel radius).
        float wnetrze(vec3 k) {
          vec3 n = normalize(vNo); vec2 d = vec2(vP.z - k.x, vP.y - k.y); float od = length(d), x = abs(vP.x);
          float w = max(1. - smoothstep(-.6, -.4, dot(n.zy, d) / od), 1. - smoothstep(1.12, 1.16, x));
          return w * step(.95, x) * (1. - smoothstep(k.z + .12, k.z + .15, od));
        }`)
      .replace('#include <map_fragment>', `
        wybierzWidok();
        mCechy = textureGrad(cechy, gUV, gDX, gDY).rgb;
        diffuseColor.rgb = textureGrad(barwa, gUV, gDX, gDY).rgb;
        float czern = max(max(wnetrze(kolaPrzod), wnetrze(kolaTyl)), smoothstep(.75, .85, -normalize(vNo).y));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.006), czern);
        mCechy = mix(mCechy, vec3(.9, 0., 0.), czern);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mCechy.r;')
      .replace('#include <metalnessmap_fragment>', 'float lak = step(.4, mCechy.g) * step(mCechy.g, .7) * (1. - czern); float metalnessFactor = mCechy.g;')
      .replace('#include <normal_fragment_maps>', `
        if (swSila > 0.) { // depth of the paint: the colour gets darker and richer towards the edges
          float skos = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * diffuseColor.rgb * .8, skos * .3 * step(.4, mCechy.g) * step(mCechy.g, .7) * (1. - czern));
        }`)
      .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal = nonPerturbedNormal;')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        material.clearcoat *= 1. - czern; `)
      .replace('#include <aomap_fragment>', `
        float zac = mix(.12, 1., smoothstep(0., .8, vCien));
        reflectedLight.indirectDiffuse *= zac; reflectedLight.indirectSpecular *= zac;
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect *= zac;
        #endif`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += mCechy.b * mix(diffuseColor.rgb * 2.2, diffuseColor.rgb * (.35 + 9. * stop) + stop * vec3(1.1, .16, .06), step(diffuseColor.g * 5., diffuseColor.r)) + oslona * vec3(.25, .75, 1.) * (.12 + 1.6 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.));');
  };
  return mat;
}

// Lumps of toothpaste on the wheels and lower body. They grow after driving into the paste and then slowly drop off.
const PASTA_NA_AUCIE = new THREE.MeshPhysicalMaterial({ color: '#fbfdff', roughness: 0.3, clearcoat: 0.6 }), GRUDKA = new THREE.SphereGeometry(1, 14, 10);
function oblepienie(auto, karoseria, kola) {
  const los = (n) => { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); }, zbiory = [], o = new THREE.Object3D(), os = new THREE.Vector3(0, 0, 1);
  const dodaj = (rodzic, grudki) => { const m = new THREE.InstancedMesh(GRUDKA, PASTA_NA_AUCIE, grudki.length); m.frustumCulled = false; m.visible = false; rodzic.add(m); zbiory.push({ m, grudki }); };
  kola.forEach((k, i) => { const r = k.userData.r, sz = r * 0.32; dodaj(k.children[0], Array.from({ length: 13 }, (_, n) => { const a = n * 0.483 + los(n + i), bok = los(n * 3 + i) * 2 - 1; return { p: new THREE.Vector3(bok * sz, Math.sin(a) * r * (0.99 - 0.12 * bok * bok), Math.cos(a) * r * (0.99 - 0.12 * bok * bok)), n: new THREE.Vector3(0, Math.sin(a), Math.cos(a)), r: 0.13 + 0.13 * los(n + 7 * i) }; })); });
  // Spots on the body are found by rays cast from the sides, front and rear, low above the ground.
  const grudki = [];
  for (let i = 0; i < 26; i++) {
    const y = 0.75 + 0.75 * los(i), strona = i % 2 ? 1 : -1, bokiem = i < 18, skad = bokiem ? new THREE.Vector3(6 * strona, y, -3.3 + 6.6 * los(i + 40)) : new THREE.Vector3(-1.2 + 2.4 * los(i + 40), y, 9 * strona);
    const t = trafWBryle(karoseria.geometry, skad, bokiem ? new THREE.Vector3(-strona, 0, 0) : new THREE.Vector3(0, 0, -strona)); if (t && Math.abs(bokiem ? t.point.x : t.point.z) > (bokiem ? 1.2 : 2.5)) grudki.push({ p: t.point, n: t.normal, r: 0.1 + 0.2 * los(i + 9) });
  }
  if (grudki.length) dodaj(auto, grudki);
  let ile = 0, dawne = -1;
  return (sekundy, dt) => {
    ile += (Math.min(1, sekundy / 2.6) - ile) * Math.min(1, dt * (sekundy > 3 ? 7 : 2)); if (!sekundy && ile < 0.03) ile = 0; if (Math.abs(ile - dawne) < 0.004 && (ile || !dawne)) return; dawne = ile;
    for (const { m, grudki } of zbiory) {
      m.visible = ile > 0;
      grudki.forEach(({ p, n, r }, i) => { const k = Math.max(0.001, r * Math.min(1, ile * (1 + 1.4 * los(i + 3)))); o.position.copy(p); o.quaternion.setFromUnitVectors(os, n); o.scale.set(k * 1.25, k, k * 0.55); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true;
    }
  };
}

const bryly = {};
let blask = null;
function plamaSwiatla() { // soft red spot, shared by all cars
  if (blask) return blask; const p = nowePlotno(64, 64), c = p.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [t, k] of [[0, 'rgb(255,150,110)'], [0.16, 'rgb(255,58,34)'], [0.42, 'rgb(120,12,6)'], [0.72, 'rgb(34,2,1)'], [1, '#000']]) g.addColorStop(t, k); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  blask = new THREE.CanvasTexture(p); blask.colorSpace = THREE.SRGBColorSpace; return blask;
}
// Brake lights: a glow around the lamps and a red reflection on the ground behind the car. Returns a function that sets the brightness 0-1.
function swiatlaStop(auto, typ) {
  const wspolne = { map: plamaSwiatla(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false }, m = new THREE.SpriteMaterial(wspolne), g = new THREE.Group(), [boki, srodek] = AUTA[typ].stop;
  const lampa = (x, y, z, w) => { const s = new THREE.Sprite(m); s.position.set(x, y, z - 0.12); s.scale.setScalar(w); g.add(s); };
  for (const [x, y, z, w] of boki) for (const s of [1, -1]) lampa(s * x, y, z, w); if (srodek) lampa(...srodek);
  const ziemia = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 4.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(wspolne)); ziemia.position.set(0, 0.07, boki[0][2] - 1.1); ziemia.name = 'odblask'; g.add(ziemia); auto.add(g); g.visible = false;
  return (ile, naZiemi) => { g.visible = ile > 0.02; m.opacity = 0.95 * ile; ziemia.material.opacity = 0.5 * ile; ziemia.visible = naZiemi; };
}
// Bodies are stored as whole numbers to keep the files small. Here they become ordinary coordinates in centimetres again.
async function wczytajBryle(adres) {
  const { scene } = await new GLTFLoader().parseAsync(await wczytajBufor(adres), ''), siatka = scene.getObjectByProperty('isMesh', true), { geometry } = siatka;
  for (const [nazwa, skala] of [['position', siatka.scale.x], ['normal', 1]]) { const a = geometry.attributes[nazwa], t = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { t[i * 3] = a.getX(i) * skala; t[i * 3 + 1] = a.getY(i) * skala; t[i * 3 + 2] = a.getZ(i) * skala; } geometry.setAttribute(nazwa, new THREE.BufferAttribute(t, 3)); }
  geometry.computeBoundingSphere(); geometry.computeBoundingBox(); return geometry;
}
export async function zbudujAutko(kolor, typ, imie = '') {
  const opis = AUTA[typ], { skala = 1 } = opis; zapamietane(bryly, typ, () => wczytajBryle(`./assets/cars/${opis.plik}${LEKKO ? '-light' : ''}.glb.gz`));
  const geo = await bryly[typ];
  const auto = new THREE.Group(); auto.name = 'autko';
  const material = materialKaroserii(MALUJ[typ](kolor, { ...opis, imie: imie.toUpperCase() }), opis.nadkola ?? opis.kola);
  const karoseria = new THREE.Mesh(geo, material);
  karoseria.castShadow = karoseria.receiveShadow = true;
  auto.add(karoseria);

  const mat = {
    chrom: new THREE.MeshStandardMaterial({ color: '#dfe2e6', roughness: 0.14, metalness: 1 }),
    tarcza: new THREE.MeshStandardMaterial({ color: '#8b8e92', roughness: 0.35, metalness: 1, side: THREE.DoubleSide }),
    ciemny: new THREE.MeshStandardMaterial({ color: '#0a0a0b', roughness: 0.7, side: THREE.DoubleSide }), studnia: new THREE.MeshStandardMaterial({ color: '#4a4e54', roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }),
    biel: new THREE.MeshStandardMaterial({ color: '#f4f2ec', roughness: 0.35 }),
    pomarancz: new THREE.MeshStandardMaterial({ color: '#ff9a1c', roughness: 0.25, emissive: '#ff7a00', emissiveIntensity: 0.5 }), czerwien: new THREE.MeshStandardMaterial({ color: '#c4120c', roughness: 0.4 }),
    lakierKola: new THREE.MeshPhysicalMaterial({ color: kolor, roughness: 0.38, metalness: METAL(kolor), clearcoat: 1, clearcoatRoughness: 0.05 }),
  };
  auto.scale.setScalar(skala);
  const kola = [];
  for (const [z, r, szer, x] of opis.kola) for (const s of [1, -1]) {
    const os = new THREE.Group(), k = kolo(r, szer, mat, typ === 'buggy' && z < 0 ? 'buggyTyl' : typ);
    os.position.set(s * x, r, z); os.userData.r = r; if (s < 0) k.rotation.y = Math.PI;
    os.add(k); auto.add(os); kola.push(os);
  }
  const lampy = zapalSwiatla(auto, karoseria, typ, mat); detaleAuta(auto, karoseria, typ, mat); polaczCzesci(auto, [karoseria, ...kola]); const oblep = oblepienie(auto, karoseria, kola);
  auto.traverse((o) => { if (o.isMesh) o.castShadow = !o.material.transparent; });

  // Everything except the wheels goes into the body, which leans in bends.
  const nadwozie = new THREE.Group();
  nadwozie.add(...auto.children.filter((o) => !kola.includes(o)));
  auto.add(nadwozie);

  const poswiata = swiatlaStop(nadwozie, typ); let stop = 0, trzyma = 0;
  // On a curved floor (pipe, loop) the outer edges of wide wheels would sink into the wall, so the car rides slightly higher there.
  const polowa = Math.max(...opis.kola.map(([, , szer, x]) => x + szer / 2)) * skala, wRurze = Math.max(0.06, 8 - Math.sqrt(64 - polowa * polowa) + 0.04) / skala, wPetli = 0.14 / skala;
  let wyzej = 0, zgniot = 0, topi = 0, toczenie = 0, dawna = 0, dawneY = null, dawneVy = 0;
  // Suspension. Wheels and axles (unsprung mass) follow the bumps at once, while the heavy body sways above them on springs.
  const sprezyna = (twardosc, tlumienie) => { const s = { x: 0, v: 0, krok(cel, dt) { const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n; i++) { s.v += ((cel - s.x) * twardosc - s.v * tlumienie) * h; s.x += s.v * h; } return s.x; } }; return s; };
  const ugiecie = sprezyna(330, 9), przechyl = sprezyna(210, 9), nurek = sprezyna(230, 10), kolaY = kola.map(() => sprezyna(2600, 42)), z01 = THREE.MathUtils.clamp;
  auto.userData = {
    kola,
    // Wheels, leaning and lights according to the physics state (vehicle.js).
    ustaw(p, dt) {
      // On a hot burner the rubber melts, and returns to shape after cooling down.
      topi += ((p.stopione > 0.4 ? 1 : 0) - topi) * Math.min(1, dt * 4);
      // Under a weight stack the car goes flat as a pancake and then springs back into shape.
      zgniot += ((p.plaski > 0.35 ? 1 : 0) - zgniot) * Math.min(1, dt * (p.plaski > 0 ? 22 : 7)); auto.scale.set(skala * (1 + 0.32 * zgniot), skala * (1 - 0.72 * zgniot), skala * (1 + 0.14 * zgniot));
      toczenie += p.predkosc * dt; wyzej += ((p.rura ? wRurze : p.petla ? wPetli : 0) - wyzej) * Math.min(1, dt * 14);
      const jedzie = Math.min(1, Math.abs(p.predkosc) / 60), droga = toczenie; // each wheel hits a different bump
      const skok = (i) => (0.018 * jedzie + 0.075 * Math.min(1.6, p.wstrzas)) * Math.max(0, Math.sin(droga * (1.7 + 0.23 * i) + i * 2.1) + 0.5 * Math.sin(droga * 3.9 + i * 1.3));
      kola.forEach((os, i) => {
        os.rotation.y = i < 2 ? p.kola : 0; os.scale.set(1 + topi * 0.5, 1 - topi * 0.62, 1 + topi * 0.45); os.position.y = os.userData.r * (1 - topi * 0.62) + kolaY[i].krok(p.wLocie ? -0.16 : skok(i), dt) + wyzej;
        os.children[0].rotation.x = (i % 2 ? -toczenie : toczenie) / (os.userData.r * skala);
      });
      oblep(p.upadek ? 0 : p.pasta, dt);
      const zmiana = dt > 0 ? (p.predkosc - dawna) / dt : 0; dawna = p.predkosc;
      // A change of vertical speed (bump, landing, step) compresses or stretches the springs.
      const vy = dt > 0 && dawneY !== null ? z01((p.y - dawneY) / dt, -160, 160) : 0; if (Math.abs(p.y - (dawneY ?? p.y)) < 8) ugiecie.v -= z01(vy - dawneVy, -90, 90) * 0.055; dawneY = p.y; dawneVy = vy;
      const srednio = (kolaY[0].x + kolaY[1].x + kolaY[2].x + kolaY[3].x) / 4, bok = (kolaY[1].x + kolaY[3].x - kolaY[0].x - kolaY[2].x) * 0.12, dlugo = (kolaY[2].x + kolaY[3].x - kolaY[0].x - kolaY[1].x) * 0.07;
      ugiecie.krok(p.wLocie ? 0.1 : srednio * 0.4, dt); ugiecie.x = z01(ugiecie.x, -0.24, 0.26);
      przechyl.krok(z01(p.obrot * p.predkosc * 0.00036, -0.13, 0.13) - bok, dt); nurek.krok(z01(-zmiana * 0.0003, -0.045, 0.06) + dlugo, dt);
      nadwozie.rotation.set(z01(nurek.x, -0.1, 0.1), 0, z01(-przechyl.x, -0.17, 0.17));
      nadwozie.position.y = -0.32 * topi + ugiecie.x + wyzej;
      // After a return to the track the car pulses blue while it cannot be touched.
      const n = p.nietykalny; material.userData.oslona.value = n > 0 ? 0.55 + 0.45 * Math.cos(n * 14) : 0;
      // The lights come on at once and fade smoothly, so even short braking is visible.
      trzyma = p.hamuje ? 0.18 : trzyma - dt; stop += ((trzyma > 0 ? 1 : 0) - stop) * Math.min(1, dt * (trzyma > 0 ? 40 : 11)); material.userData.stop.value = stop; poswiata(stop, !p.wLocie && !p.upadek); lampy(stop, !p.wLocie && !p.upadek && !p.rura);
    },
    zwolnij() { material.userData.barwa.value.dispose(); material.userData.cechy.value.dispose(); },
    przemaluj(nowy, imie = '') {
      const m = MALUJ[typ](nowy, { ...opis, imie: imie.toUpperCase() });
      const u = material.userData;
      u.barwa.value.image = m.barwa.canvas; u.barwa.value.needsUpdate = true;
      u.cechy.value.image = m.cechy.canvas; u.cechy.value.needsUpdate = true;
      mat.lakierKola.color.set(nowy); mat.lakierKola.metalness = METAL(nowy);
    },
  };
  return auto;
}
