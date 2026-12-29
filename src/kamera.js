// Kamera goni autko. Na postoju przeciągnięcie myszą pozwala je obejrzeć z każdej strony.
import * as THREE from './trojka.js';
import { TOR, KOLIZJE, lokalnie } from './tor.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Odległości w centymetrach, kąty widzenia w stopniach.
const GON = { odleglosc: 13.5, wysokosc: 5.6, patrzPrzed: 9, patrzWysokosc: 2.2, kat: 62, katSzybko: 74, nadazanie: 5 };

export function utworzKamere(plotno, autko, auto) {
  const katAutka = () => auto().kat;
  const kamera = new THREE.PerspectiveCamera(GON.kat, 1, 0.3, 3000);
  const mysz = new OrbitControls(kamera, plotno);
  mysz.enableDamping = true; mysz.enablePan = false;
  mysz.minDistance = 7; mysz.maxDistance = 90; mysz.maxPolarAngle = 1.53;

  let kierunek = 0, pped = 0, drzenie = 0, oglada = false;
  let poziom = 0, tunel = 0; // wysokość, na której jedzie autko, i czy jest w rolce
  const cel = new THREE.Vector3();
  let blisko = 1, cios = 0;
  const doOsi = new THREE.Vector3(); let zanurza = 0; // w rurze kamera płynnie przechodzi z autka na środek rury, a po wyjeździe z powrotem
  // W pętli kamera wjeżdża do jej środka, bo zza autka zasłaniałaby je taśma toru. Zwraca 0 za autkiem, 1 z boku.
  const zBoku = new THREE.Vector3(), zBokuNa = new THREE.Vector3(); let wBok = 0;
  function bokiem(p) {
    wBok = 0; const w = p.petla && TOR.petle?.[p.petla.nr]; if (!w) return 0;
    const s = p.petla.s - (w.wjazd - w.x), dl = 2 * Math.PI * w.r, q = (od, na) => { const t = Math.max(0, Math.min((s + od) / na, (dl + 50 - s) / 55, 1)); return t * t * (3 - 2 * t); };
    const z = w.z - w.przesun / 2; zBoku.set(w.x + 2, w.r + 1, z - 14.3); zBokuNa.set(w.x, w.r, z + 4).lerp(autko().position, 0.72); wBok = q(82, 45); return q(38, 50); // najpierw w bok, potem do środka, żeby nie przelecieć przez taśmę
  }
  // Czy w tym miejscu jest wnętrze mebla albo przedmiotu. Kamera nie może tam wejść, bo byłoby widać przez ściany.
  const LUZ = 1.2;
  const wSrodku = (x, y, z) => KOLIZJE.some((k) => {
    if (k.typ === 'barierka' || k.typ === 'klin') return false; const dol = (k.y ?? 0) - (k.typ === 'mebel' ? LUZ : 0);
    if (k.r) return y > dol && y < dol + (k.wys ?? 6) && Math.hypot(x - k.x, z - k.z) < k.r + LUZ;
    const { lx, lz } = lokalnie(k, x, z); if (Math.abs(lx) > k.a / 2 + LUZ || Math.abs(lz) > k.b / 2 + LUZ) return false;
    if (k.pochyla) { const h = k.pochyla[0] + (k.pochyla[1] - k.pochyla[0]) * Math.max(0, Math.min(1, lz / k.b + 0.5)); return y < h + LUZ && y > h - (k.grubo ?? 3) - LUZ; }
    return y > dol && y < (k.y ?? 0) + (k.wys ?? 5) + LUZ;
  });

  function ustaw() {
    const r = auto().rura, a0 = autko().position, x = a0.x + doOsi.x, y = a0.y + doOsi.y, z = a0.z + doOsi.z, s = Math.sin(kierunek), c = Math.cos(kierunek), d = GON.odleglosc - pped * 1.2 - tunel * 2.5, nad = y - poziom;
    kamera.position.set(x - s * d, poziom + GON.wysokosc - pped * 0.5 - tunel * 0.6 + nad * 0.6 + drzenie + cios * Math.sin(cios * 40), z - c * d);
    { // przysuwa się do autka, gdy po drodze jest mebel; w rurze ma wolną drogę
      const { x: kx, y: ky, z: kz } = kamera.position, ax = x, ay = y + 3.4, az = z; let t = 1; if (!r && tunel < 0.05) for (let i = 3; i <= 10; i++) { const q = i / 10; if (wSrodku(ax + (kx - ax) * q, ay + (ky - ay) * q, az + (kz - az) * q)) { t = Math.max(0.35, (i - 1) / 10); break; } }
      blisko += (t - blisko) * (t < blisko ? 0.35 : 0.06); kamera.position.set(ax + (kx - ax) * blisko, ay + (ky - ay) * blisko, az + (kz - az) * blisko);
    }
    const pokoj = TOR.pokoj; // kamera nie wychodzi za ściany kuchni
    if (pokoj) { kamera.position.x = Math.max(2, Math.min(pokoj.x - 2, kamera.position.x)); kamera.position.z = Math.max(2, Math.min(pokoj.zamkniety ? pokoj.z - 2 : Infinity, kamera.position.z)); }
    cel.set(x + s * GON.patrzPrzed, poziom + GON.patrzWysokosc + nad * 0.7, z + c * GON.patrzPrzed);
    const bok = bokiem(auto()); if (wBok) { const k = kamera.position; k.set(k.x + (zBoku.x - k.x) * bok, k.y + (zBoku.y - k.y) * wBok, k.z + (zBoku.z - k.z) * wBok); cel.lerp(zBokuNa, bok); }
    kamera.lookAt(cel);
    const fov = GON.kat + (GON.katSzybko - GON.kat) * pped;
    if (Math.abs(fov - kamera.fov) > 0.01) { kamera.fov = fov; kamera.updateProjectionMatrix(); }
  }
  // Upadek: kamera leci za autkiem aż do podłogi.
  const patrzy = new THREE.Vector3(), miejsce = new THREE.Vector3();
  const skad = new THREE.Vector3(), naCo = new THREE.Vector3(), lagodnie = (q) => q * q * q * (q * (6 * q - 15) + 10);
  let upadek = false;
  function sledzUpadek(u, dt) {
    if (!upadek) { upadek = true; patrzy.copy(cel); skad.copy(kamera.position); naCo.copy(cel); }
    const a = autko().position, d = Math.min(1, Math.max(0, u.ky - a.y) / 60);
    if (u.toaleta) { // z góry widać lot nad koszem i wnętrze miski
      const t = TOR.toaleta, q = u.lot ? Math.min(1, u.czas / u.lot) : 1; miejsce.set(t.x - 26, t.brzeg + 40, t.z + 16);
      if (q < 1) { kamera.position.lerpVectors(skad, miejsce, lagodnie(q)); patrzy.lerpVectors(naCo, a, lagodnie(Math.min(1, q * 2.2))); } // przez cały lot jeden płynny ruch
      else { kamera.position.lerp(miejsce, 1 - Math.exp(-3 * dt)); patrzy.lerp(miejsce.set(t.x, t.woda, t.z), 1 - Math.exp(-4 * dt)); }
      kamera.lookAt(patrzy); return;
    }
    // Na początku widok z boku na krawędź, potem kamera zlatuje za autkiem nad podłogę.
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
      if (oglada && jedzie) { // ruszamy: kamera wraca za autko
        mysz.enableDamping = false; mysz.update(); mysz.enableDamping = true;
        zaAutkiem();
      }
      if (oglada) { mysz.update(); return; }
      // Kamera skręca z małym opóźnieniem, więc w zakręcie widać bok autka i poślizg.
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
