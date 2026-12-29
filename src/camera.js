// The camera follows the car. When standing, drag with the mouse to look at it from every side.
import * as THREE from './three.js';
import { TOR, KOLIZJE, lokalnie } from './track.js';
import { telefon } from './controls.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Distances in centimetres, viewing angles in degrees.
const GON = { odleglosc: 13.5, wysokosc: 5.6, patrzPrzed: 9, patrzWysokosc: 2.2, kat: 62, katSzybko: 74, nadazanie: 5 };
const DALEJ = telefon() ? { odleglosc: 2.6, wysokosc: 1.5, patrzPrzed: 2 } : { odleglosc: 0, wysokosc: 0, patrzPrzed: 0 }; // a small screen shows more of the track, except in pipes

export function utworzKamere(plotno, autko, auto) {
  const katAutka = () => auto().kat;
  const kamera = new THREE.PerspectiveCamera(GON.kat, 1, 0.3, 3000);
  const mysz = new OrbitControls(kamera, plotno);
  mysz.enableDamping = true; mysz.enablePan = false;
  mysz.minDistance = 7; mysz.maxDistance = 90; mysz.maxPolarAngle = 1.53;

  let kierunek = 0, pped = 0, drzenie = 0, oglada = false;
  let poziom = 0, tunel = 0; // the height the car drives at and whether it is in a tunnel
  const cel = new THREE.Vector3();
  let blisko = 1, cios = 0;
  const doOsi = new THREE.Vector3(); let zanurza = 0; // inside a pipe the camera moves smoothly from the car to the middle of the pipe, and back after the exit
  // In a loop the camera moves inside it, because from behind the car the track would block the view. Returns 0 behind the car, 1 at the side.
  const zBoku = new THREE.Vector3(), zBokuNa = new THREE.Vector3(); let wBok = 0;
  function bokiem(p) {
    wBok = 0; const w = p.petla && TOR.petle?.[p.petla.nr]; if (!w) return 0;
    const s = p.petla.s - (w.wjazd - w.x), dl = 2 * Math.PI * w.r, q = (od, na) => { const t = Math.max(0, Math.min((s + od) / na, (dl + 50 - s) / 55, 1)); return t * t * (3 - 2 * t); };
    const z = w.z - w.przesun / 2; zBoku.set(w.x + 2, w.r + 1, z - 14.3); zBokuNa.set(w.x, w.r, z + 4).lerp(autko().position, 0.72); wBok = q(82, 45); return q(38, 50); // first sideways, then inwards, so as not to fly through the track
  }
  // Whether this spot is inside furniture or an object. The camera must not enter it, or you would see through walls.
  const LUZ = 1.2;
  const wSrodku = (x, y, z) => KOLIZJE.some((k) => {
    if (k.typ === 'barierka' || k.typ === 'klin') return false; const dol = (k.y ?? 0) - (k.typ === 'mebel' ? LUZ : 0);
    if (k.r) return y > dol && y < dol + (k.wys ?? 6) && Math.hypot(x - k.x, z - k.z) < k.r + LUZ;
    const { lx, lz } = lokalnie(k, x, z); if (Math.abs(lx) > k.a / 2 + LUZ || Math.abs(lz) > k.b / 2 + LUZ) return false;
    if (k.pochyla) { const h = k.pochyla[0] + (k.pochyla[1] - k.pochyla[0]) * Math.max(0, Math.min(1, lz / k.b + 0.5)); return y < h + LUZ && y > h - (k.grubo ?? 3) - LUZ; }
    return y > dol && y < (k.y ?? 0) + (k.wys ?? 5) + LUZ;
  });

  function ustaw() {
    const r = auto().rura, a0 = autko().position, x = a0.x + doOsi.x, y = a0.y + doOsi.y, z = a0.z + doOsi.z, s = Math.sin(kierunek), c = Math.cos(kierunek), dalej = 1 - tunel, d = GON.odleglosc + DALEJ.odleglosc * dalej - pped * 1.2 - tunel * 2.5, nad = y - poziom;
    kamera.position.set(x - s * d, poziom + GON.wysokosc + DALEJ.wysokosc * dalej - pped * 0.5 - tunel * 0.6 + nad * 0.6 + drzenie + cios * Math.sin(cios * 40), z - c * d);
    { // moves closer to the car when furniture is in the way; inside a pipe the way is clear
      const { x: kx, y: ky, z: kz } = kamera.position, ax = x, ay = y + 3.4, az = z; let t = 1; if (!r && tunel < 0.05) for (let i = 3; i <= 10; i++) { const q = i / 10; if (wSrodku(ax + (kx - ax) * q, ay + (ky - ay) * q, az + (kz - az) * q)) { t = Math.max(0.35, (i - 1) / 10); break; } }
      blisko += (t - blisko) * (t < blisko ? 0.35 : 0.06); kamera.position.set(ax + (kx - ax) * blisko, ay + (ky - ay) * blisko, az + (kz - az) * blisko);
    }
    const pokoj = TOR.pokoj; // the camera does not leave the kitchen walls
    if (pokoj) { kamera.position.x = Math.max(2, Math.min(pokoj.x - 2, kamera.position.x)); kamera.position.z = Math.max(2, Math.min(pokoj.zamkniety ? pokoj.z - 2 : Infinity, kamera.position.z)); }
    const przed = GON.patrzPrzed + DALEJ.patrzPrzed * dalej; cel.set(x + s * przed, poziom + GON.patrzWysokosc + nad * 0.7, z + c * przed);
    const bok = bokiem(auto()); if (wBok) { const k = kamera.position; k.set(k.x + (zBoku.x - k.x) * bok, k.y + (zBoku.y - k.y) * wBok, k.z + (zBoku.z - k.z) * wBok); cel.lerp(zBokuNa, bok); }
    kamera.lookAt(cel);
    const fov = GON.kat + (GON.katSzybko - GON.kat) * pped;
    if (Math.abs(fov - kamera.fov) > 0.01) { kamera.fov = fov; kamera.updateProjectionMatrix(); }
  }
  // Fall: the camera follows the car all the way to the floor.
  const patrzy = new THREE.Vector3(), miejsce = new THREE.Vector3();
  const skad = new THREE.Vector3(), naCo = new THREE.Vector3(), lagodnie = (q) => q * q * q * (q * (6 * q - 15) + 10);
  let upadek = false;
  function sledzUpadek(u, dt) {
    if (!upadek) { upadek = true; patrzy.copy(cel); skad.copy(kamera.position); naCo.copy(cel); }
    const a = autko().position, d = Math.min(1, Math.max(0, u.ky - a.y) / 60);
    if (u.toaleta) { // from above you see the flight over the bin and the inside of the bowl
      const t = TOR.toaleta, q = u.lot ? Math.min(1, u.czas / u.lot) : 1; miejsce.set(t.x - 26, t.brzeg + 40, t.z + 16);
      if (q < 1) { kamera.position.lerpVectors(skad, miejsce, lagodnie(q)); patrzy.lerpVectors(naCo, a, lagodnie(Math.min(1, q * 2.2))); } // one smooth movement for the whole flight
      else { kamera.position.lerp(miejsce, 1 - Math.exp(-3 * dt)); patrzy.lerp(miejsce.set(t.x, t.woda, t.z), 1 - Math.exp(-4 * dt)); }
      kamera.lookAt(patrzy); return;
    }
    // At first a side view of the edge, then the camera swoops down after the car above the floor.
    miejsce.set(a.x + u.nx * (4 + 12 * d) - u.nz * 21, a.y + 9 + 9 * d, a.z + u.nz * (4 + 12 * d) + u.nx * 21);
    kamera.position.lerp(miejsce, 1 - Math.exp(-4.5 * dt));
    patrzy.lerp(a, 1 - Math.exp(-11 * dt)); kamera.lookAt(patrzy);
  }
  function zaAutkiem() { oglada = upadek = false; doOsi.set(0, 0, 0); zanurza = tunel = 0; blisko = 1; pped = 0; poziom = auto().y; kierunek = katAutka(); ustaw(); }

  mysz.addEventListener('start', () => {
    if (upadek) return; oglada = true; mysz.target.copy(autko().position).setY(autko().position.y + 1.1); });
  zaAutkiem();

  return {
    kamera, zaAutkiem, wstrzasnij(sila) { cios = sila; },
    aktualizuj(p, dt, jedzie) {
      if (p.upadek) { oglada = false; sledzUpadek(p.upadek, dt); return; }
      if (upadek) zaAutkiem();
      if (oglada && jedzie) { // we are moving: the camera returns behind the car
        mysz.enableDamping = false; mysz.update(); mysz.enableDamping = true;
        zaAutkiem();
      }
      if (oglada) { mysz.update(); return; }
      // The camera turns with a small delay, so in a bend you see the side of the car and the slide.
      let r = katAutka() - kierunek; r = Math.atan2(Math.sin(r), Math.cos(r));
      kierunek += r * (1 - Math.exp(-GON.nadazanie * dt));
      pped += (Math.min(1, Math.abs(p.predkosc) / 92) - pped) * (1 - Math.exp(-3 * dt));
      poziom += (p.y + doOsi.y - poziom) * (1 - Math.exp(-(p.wLocie ? 3 : 9) * dt));
      tunel += (!!p.rura - tunel) * (1 - Math.exp(-3.5 * dt));
      if (p.rura?.osX !== undefined) { zanurza = Math.min(1, zanurza + 2.5 * dt); const q = zanurza * zanurza * (3 - 2 * zanurza); doOsi.set(p.rura.osX - p.x, p.rura.dno - p.y, p.rura.osZ - p.z).multiplyScalar(q); }
      else { zanurza = 0; doOsi.multiplyScalar(Math.exp(-5 * dt)); }
      cios *= Math.exp(-5 * dt);
      drzenie = p.wstrzas * 0.03 * Math.sin((p.x + p.z) * 2.1);
      ustaw();
    },
  };
}
