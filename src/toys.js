// Moving toys of the playroom, no drawing: three trains, drawbridge, marbles, robot with spinning tops, game fields, soldiers with dominoes,
// racing track with a launcher, ball pit, brick wall, squishies and foam dart gun. After every lap of the leader the room changes a little.
import { TOR, KOLIZJE, naPoziomie, najblizszyPunkt, podpora, lokalnie } from './track.js';
import { POZIOMY } from './rivals.js';
import { CIAZENIE, kolaAutka, odbij, styk, PROMIEN } from './obstacles.js';

const miedzy = (los, [a, b]) => a + (b - a) * los();
const kat = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const podrzuc = (p, vy) => { p.wLocie = true; p.odbicie = p.y; p.vy = vy; p.y += 0.3; };
const przetasuj = (los, l) => l.map((x) => [los(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

// Glove: aims for a moment and a target shows on the floor. "blokada" seconds before the punch it stops following the car, so braking or turning fools it.
export const PAJACYK = { przerwa: [1.6, 4], celuje: [0.55, 0.8], blokada: 0.14, tempo: 340, stoi: 0.16, wraca: 0.4, r: 3.9, pcha: 92, wGore: 26, zasiegWzroku: 60, rozrzut: 14, rozrzutLatwo: 22, podwojny: 0.3 };
// Kinetic sand: the slower the car, the deeper it sinks. Two funnels circle slowly and pull it in.
export const PIASEK = { opor: [0.7, 2.7], przyczepnosc: 0.5, tonie: 1.5, wynurza: 2.6, lej: 13, wciaga: 34, tempo: 0.33 };
// Play dough: wygina = angle per cm/s of impact, plaszczy = how fast a lying figure goes flat, zostaje = share of the bounce that returns to the car.
export const CIASTO = { wygina: 0.021, plaszczy: 0.008, zostaje: 1.28, lezaca: 1.05, prog: 7, mocno: 38, skreca: 0.03, wgniata: [0.7, 0.034, 2.6], trzyma: 0.62, kesek: 1.5, najwiecejKeskow: 14, r: 2.9, opor: 2.6, dl: { waz: 15, kaktus: 13, wieza: 14, grzyb: 11, balwan: 12 } };
export const PODLOZA_POKOJU = {
  posadzka: { szybko: 1.05 }, ulica: { trzyma: 1.05 }, dywan: { opor: 0.75, trzyma: 1.1, drgania: 0.25, sztywno: 0.85 }, tory: { drgania: 2.2, opor: 0.2 }, rampa: { trzyma: 1.1 },
  pudelka: { drgania: 0.4, trzyma: 1.15 }, lozko: { opor: 0.55, drgania: 1.1, trzyma: 1.05 }, zamek: { drgania: 0.6 }, most: { trzyma: 1.1 }, rynna: { przyczepnosc: 0.85 }, naKulkach: { przyczepnosc: 0.45, drgania: 1.6 }, poPiance: { przyczepnosc: 0.3 }, poPianceNaMoscie: { przyczepnosc: 0.1 },
  plastik: { szybko: 1.12, trzyma: 1.15 }, klawisze: { drgania: 0.5 }, biurko: { szybko: 1.04 }, plansza: { szybko: 1.05 }, stol: { trzyma: 1.05 }, basen: { opor: 1.9, przyczepnosc: 0.75, drgania: 0.7 }, piasek: { typ: 'piasek', przyczepnosc: PIASEK.przyczepnosc, drgania: 0.25 }, ciasto: { opor: CIASTO.opor, przyczepnosc: 0.85 },
};
// Trains: sklad is the distance of the wagons from the front of the engine. dzwoni = the warning flashes this many cm before the crossing.
// The goods train has tall wagons far apart with low flat ones between them, so you can jump through the gap from a ramp.
export const POCIAGI = [
  { tempo: 98, latwo: 68, sklad: [0, 56, 112, 168, 224, 280, 336], wys: 9.5, dzwoni: 115 }, { tempo: 145, latwo: 104, sklad: [0, 14, 28, 42, 56], wys: 7, dzwoni: 135 }, { tempo: 112, latwo: 80, sklad: [0, 12, 25.5, 39.5, 53.5], wys: 8, dzwoni: 120 },
];
export const POCIAG = { pcha: 1.5, najwyzej: 72, naBok: 62, zostaje: 0.75, przyparte: 0.2, wGore: 70, skok: 40 };
export const MOST = { lezy: 3, lezyLatwo: 5, ostrzega: 0.8, wGore: 0.9, stoi: 1, wDol: 1.1, kat: 0.56 }; // seconds and the largest opening in radians
export const POLA = { skokPrzod: 95, skokGora: 56, baczek: 9, predkosc: 128, stoi: 1, przerwa: 3, wTyl: 58, wGore: 52, mandat: 0.35, tama: 6.2 };
export const STRZALKI = { przerwa: [0.8, 1.9], przerwaLatwo: [2, 3.6], celuje: 0.6, zamraza: 0.12, seria: 24, seriaLatwo: 14, co: 0.06, predkosc: 620, rozrzut: 1, rozrzutLatwo: 5, dociaga: 0.3, dokreca: 0.9, pcha: 16, obraca: 0.9, odporny: 0.15, odpornyWLocie: 0.05, slizg: 0.24, oszczedza: 25, najwiecej: 110, dl: 7 };
export const ROBOT = { r: 4.6, tempo: 24, mysli: [0.3, 1.3] };
export const BACZKI = { r: 2, tempo: [38, 72], skret: 5.5, zryw: [0.25, 0.9], pcha: 24, skreca: 0.24 };
export const PETLA = { start: 170, ciaz: 95, wyskok: 125, wGore: 30 };
export const PILECZKA = { r: 2.5, ciaz: 300, plusk: 105, najszybciej: 210, traci: 0.985 };
const DOMINO = { tempo: 11, zwalnia: 0.88, podrzut: 9 };
export const PARADA = { tempo: 25, zaMama: 7, odstep: 4.6, r: 3.4, rMale: 1.9, przerwa: [2, 4.2], ostrzega: 1.1 };
const GNIOTEK = { sprezyna: 2.1, najmniej: 34 };
const KLOCEK = { dl: 6.4, wys: 3.2, rzedy: 3, ile: 5, zwalnia: 0.87 };

// ---------- tracks/railway.js lays the rails. Here we add the place where each one crosses the route.
const trasy = new Map();
export function torKolejki(nr) {
  const k = TOR.kolej[nr]; if (trasy.has(k)) return trasy.get(k); const p = k.tor;
  const przejazdy = k.przejazdy.map(({ x, z }) => { let naj = 1e9, gdzie = 0; for (let i = 1; i < p.length; i++) { const a = p[i - 1], dx = p[i].x - a.x, dz = p[i].z - a.z, l2 = dx * dx + dz * dz || 1, q = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2)), d = Math.hypot(a.x + dx * q - x, a.z + dz * q - z); if (d < naj) { naj = d; gdzie = a.s + (p[i].s - a.s) * q; } } return { x, z, droga: gdzie, kat: najblizszyPunkt(x, z, 0).kat }; });
  const wynik = { p, dl: p.at(-1).s, przejazdy }; trasy.set(k, wynik); return wynik;
}
export function naTorze(nr, droga) {
  const { p, dl } = torKolejki(nr), d = ((droga % dl) + dl) % dl; let a = 0, b = p.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (p[m].s <= d) a = m; else b = m; }
  const u = p[a], w = p[b], q = (d - u.s) / (w.s - u.s || 1); return { x: u.x + (w.x - u.x) * q, z: u.z + (w.z - u.z) * q, y: u.y + (w.y - u.y) * q, kat: Math.atan2(w.x - u.x, w.z - u.z) };
}
export const wagony = (n, nr) => POCIAGI[nr].sklad.map((d) => naTorze(nr, n.pociagi[nr].s - d));
// How many cm the engine is from the crossing. Negative = the train is still passing it.
export function doPrzejazdu(n, nr, c) { const { dl } = torKolejki(nr), d = (((c.droga - n.pociagi[nr].s) % dl) + dl) % dl; return dl - d < POCIAGI[nr].sklad.at(-1) + 12 ? d - dl : d; }
// Whether a wagon will stand on the crossing in t seconds.
const zajete = (n, nr, c, t, luz) => { const o = n.pociagi[nr], { dl } = torKolejki(nr); return POCIAGI[nr].sklad.some((d) => { let e = (((o.s + o.v * t - d - c.droga) % dl) + dl) % dl; e = Math.min(e, dl - e); return e < luz; }); };

// ---------- The bridge leaves are two slopes that get shorter horizontally as they rise.
function ustawMost(a) {
  const m = TOR.most, [s1, s2] = TOR.powierzchnie.filter((p) => p.typ === 'most'), b = m.dl * Math.cos(a), y1 = m.y + m.dl * Math.sin(a);
  Object.assign(s1, { x: m.x1 - b / 2, b, y1 }); Object.assign(s2, { x: m.x0 + b / 2, b, y1 });
}

// ---------- Placing the toys
// Every field does something. Good and bad ones alternate, and on bad ones only the half with a sticker works, so the other half is always passable. strona 1 = left half.
function rozlozPola(los) {
  const zle = przetasuj(los, ['stoj', 'cofnij', 'mandat', 'tama']), strona = () => (los() < 0.5 ? 1 : -1);
  return [{ typ: los() < 0.5 ? 'skok' : 'ruch' }, { typ: zle[0], strona: strona() }, { typ: los() < 0.6 ? 'kostka' : 'ruch' }, { typ: zle[1], strona: strona() }];
}
export const naklejka = (q, strona, ile = 9) => ({ x: q.x + Math.cos(q.kat) * strona * ile, z: q.z - Math.sin(q.kat) * strona * ile });
export const tamy = (n) => TOR.pola.lista.flatMap((q, i) => (n.pola[i].typ === 'tama' ? [{ ...naklejka(q, n.pola[i].strona, 11), y: TOR.pola.y, r: POLA.tama, kat: q.kat, nr: i }] : []));
// The wall stands differently every time: whole, with a gap on one side or with a window at the bottom.
export const MURY = ['caly', 'lukaL', 'lukaP', 'brama'];
function nowyMur(uklad) {
  const m = TOR.mur, w = []; for (let r = 0; r < KLOCEK.rzedy; r++) for (let i = 0; i < KLOCEK.ile; i++) {
    const przes = (i - (KLOCEK.ile - 1) / 2 + (r % 2 ? 0.25 : -0.25)) * KLOCEK.dl; if ((uklad === 'lukaL' && i < 2) || (uklad === 'lukaP' && i > 2) || (uklad === 'brama' && i === 2 && r < 2)) continue;
    w.push({ x: m.x, z: m.z + przes, y: r * KLOCEK.wys, kat: 0, prz: 0, vx: 0, vz: 0, vy: 0, obr: 0, stoi: true, barwa: (r * 2 + i * 3) % 5 });
  } return w;
}
const nowiZolnierze = () => TOR.zolnierze.map(([x, z]) => ({ x, z, lezy: null, kier: 0 })), noweDomino = () => ({ stoi: TOR.domino.map(() => null), luzem: TOR.domino.map(() => null) });
const noweKulki = (los) => Array.from({ length: TOR.kulki.ile }, (_, i) => { const { x0, x1, z, ile } = TOR.kulki, x = x0 + ((x1 - x0) * (i + 0.5)) / ile; return { x, z: z + ((i * 7) % 5 - 2) * 5.4 + (los() - 0.5) * 3, y: podpora(x, z, 99)?.h ?? 0, vx: 0, vz: 0, r: 1.1 + 0.5 * ((i * 3) % 4) / 3, barwa: i % 6, ruszona: false }; });
// The balls are dropped once in a trial run and every race gets that arrangement, so they lie in the pit naturally, one and a half layers deep.
let ulozone; function nowyBasen() {
  const b = TOR.basen, los = (i) => { const q = Math.sin(i * 127.1 + 31.7) * 43758.5; return q - Math.floor(q); };
  if (!ulozone) { const k = Array.from({ length: b.ile }, (_, i) => ({ x: b.x0 + 4 + los(i) * (b.x1 - b.x0 - 8), z: b.z0 + 4 + los(i + 700) * (b.z1 - b.z0 - 8), y: 1 + 14 * los(i + 1400), vx: 0, vy: 0, vz: 0, wolna: 0 })); for (let i = 0; i < 260; i++) { toczPileczki(k, [], 1 / 60); for (const q of k) q.z = Math.max(q.z, b.z0 + PILECZKA.r); } ulozone = k.map(({ x, y, z }) => [x, y, z]); }
  return ulozone.map(([x, y, z]) => ({ x, y, z, vx: 0, vy: 0, vz: 0, wolna: 0 }));
}
export function noweZabawki(los) {
  ustawMost(0); const r = TOR.robot, b = TOR.baczki;
  return {
    zmiana: 0, czas: 0, pociagi: TOR.kolej.map((_, i) => ({ s: [300, 640, 420][i] ?? 0, v: 0, gwizd: [false, false] })), most: { faza: 'lezy', czas: miedzy(los, [1, 4]), kat: 0 },
    kulki: noweKulki(los), robot: { x: r.x1 - 20, z: (r.z0 + r.z1) / 2, kat: -Math.PI / 2, cel: null, czas: 0.5, zly: 0 },
    baczki: Array.from({ length: b.ile }, (_, i) => ({ x: b.x0 + ((b.x1 - b.x0) * (i + 0.5)) / b.ile, z: miedzy(los, [b.z0 + 4, b.z1 - 4]), kier: los() * 6.28, v: miedzy(los, BACZKI.tempo), skret: 0, czas: 0 })),
    pola: rozlozPola(los), zolnierze: nowiZolnierze(), domino: noweDomino(), mur: nowyMur('caly'), uklad: 'caly', basen: nowyBasen(), basenRuch: 0, klawisze: Array(24).fill(-9), gniotki: TOR.gniotki.map((g) => ({ ...g, y: g.y ?? 0, od: -9, sila: 0 })),
    pistolety: TOR.pistolety.map(() => ({ faza: 'czeka', czas: 2.5, cel: null, zostalo: 0 })), strzalki: [],
    parada: { s: 0, czas: 1 + 2 * los(), male: Array.from({ length: TOR.parada.ile }, () => ({ dx: 0, dz: 0, vx: 0, vz: 0, od: -9 })), od: -9 }, pajacyk: { faza: 'siedzi', czas: 0, d: 0, kat: TOR.pajacyk.kat, cel: null }, ciasto: noweCiasto(los), keski: [], rzut: null,
  };
}

// Surface under the car: on the floor it depends on the place, on the chute on the marbles under the wheels.
export function podlozePokoju(p) {
  const typ = p.pod?.typ; if (p.naKulkach > 0) return 'naKulkach'; if (p.poPiance > 0) return typ === 'most' ? 'poPianceNaMoscie' : 'poPiance'; if (p.naCiescie > 0) return 'ciasto'; if (typ === 'lozko' && wPiaskownicy(p)) return 'piasek'; if (typ !== 'posadzka') return typ;
  const { ulice: u, basen: b, kolej: k } = TOR;
  if (p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1) return 'basen';
  if (k.some((_, nr) => torKolejki(nr).przejazdy.some((c) => { const dx = p.x - c.x, dz = p.z - c.z; return Math.abs(dx * Math.sin(c.kat) + dz * Math.cos(c.kat)) < 3.5 && Math.abs(dx * Math.cos(c.kat) - dz * Math.sin(c.kat)) < 17; }))) return 'tory';
  if (p.x > u.x0 && p.x < u.x1 && p.z > u.z0 && p.z < u.z1) return najblizszyPunkt(p.x, p.z, p.y).odleglosc < u.gladko ? 'ulica' : 'dywan';
  return typ;
}

// A rival waits before an open bridge and before a crossing that a wagon is about to enter.
export function maCzekac(s, p) {
  const n = s.niespodzianki, m = TOR.most; if (p.wLocie || p.petla) return false;
  if (p.y > m.y - 8 && Math.abs(p.z - m.z) < 30 && p.x > m.x1 + 1 && p.x < m.x1 + 24 && n.most.faza !== 'lezy' && !(n.most.faza === 'wDol' && n.most.kat < 0.15)) return true;
  if (p.y < 1) for (const [nr, k] of TOR.kolej.entries()) for (const c of torKolejki(nr).przejazdy) {
    const dx = c.x - p.x, dz = c.z - p.z, d = dx * Math.sin(c.kat) + dz * Math.cos(c.kat), bok = Math.abs(dx * Math.cos(c.kat) - dz * Math.sin(c.kat)), od = k.skok ? 39 : 13;
    if (bok > 20 || d < od || d > od + 20 || Math.cos(p.kat - c.kat) < 0.4) continue;
    const t = d / Math.max(52, p.predkosc); if ([-0.12, 0, 0.12, 0.25].some((e) => zajete(n, nr, c, t + e, 11))) return true;
  }
  return false;
}
export const zabawkiNaDrodze = (s) => { const n = s.niespodzianki; return [{ ...n.robot, y: TOR.robot.y, r: ROBOT.r }, ...n.gniotki, ...tamy(n), ...n.ciasto.filter((c) => c.plask < 1).flatMap((c) => { const e = koniecCiasta(c); return [0, 0.5, 1].map((t) => ({ x: c.x + (e.x - c.x) * t, z: c.z + (e.z - c.z) * t, y: TOR.ciastolina.y, r: c.r })); }), { ...kaczki(n)[0], y: 0 }]; };

export function krokZabawek(s, zawodnicy, dt, zglos) {
  const n = s.niespodzianki, latwo = s.poziom === POZIOMY.latwy, wGrze = zawodnicy.filter(({ p }) => !p.upadek); n.czas += dt;
  for (const { p } of wGrze) { p.poZabawce = Math.max(0, (p.poZabawce ?? 0) - dt); p.poPolu = Math.max(0, (p.poPolu ?? 0) - dt); p.naKulkach = Math.max(0, (p.naKulkach ?? 0) - dt); p.poRampie = Math.max(0, (p.poRampie ?? 0) - dt); p.poPiance = Math.max(0, (p.poPiance ?? 0) - dt); if (p.odchyl) odchylaj(p, dt); p.poStrzale = Math.max(0, (p.poStrzale ?? 0) - dt); p.poSerii = Math.max(0, (p.poSerii ?? 0) - dt); }
  if (s.okrazenPrzezKogos > n.zmiana) zmienPokoj(s, n, zawodnicy, zglos);
  pociag(s, n, wGrze, dt, latwo, zglos); most(s, n, wGrze, dt, latwo, zglos); kulki(n, wGrze, dt, zglos); robot(s, n, wGrze, dt, zglos);
  pola(s, n, wGrze, dt, zglos); zolnierze(n, wGrze, dt, zglos); mur(n, wGrze, dt, zglos); baczki(s, n, wGrze, dt, zglos); gniotki(n, wGrze, zglos); basen(n, wGrze, dt, zglos); n.pistolety.forEach((o, nr) => pistolet(s, n, o, TOR.pistolety[nr], wGrze, dt, latwo, zglos)); { const sklady = n.strzalki.some((k) => !k.lezy) ? n.pociagi.flatMap((o, nr) => czesciSkladu(n, nr).map((c) => ({ ...c, v: o.v }))) : []; for (const k of n.strzalki) strzalka(k, wGrze, dt, zglos, sklady); } parada(s, n, wGrze, dt, zglos); piaskownica(n, wGrze, dt); ciastolina(s, n, wGrze, dt, zglos); pajacyk(s, n, wGrze, dt, latwo, zglos); cymbalki(s, n, wGrze, zglos);
}

// After a lap of the leader: other fields on the board, another wall, soldiers and dominoes stand again, marbles return to the chute. Nothing grows under the wheels.
function zmienPokoj(s, n, zawodnicy, zglos) {
  n.zmiana = s.okrazenPrzezKogos; n.doMuru = n.doWojska = n.doKulek = n.doPol = n.doBasenu = true; zglos('zmianaPokoju');
}
const pusto = (zawodnicy, x, z, r) => zawodnicy.every(({ p }) => Math.hypot(p.x - x, p.z - z) > r);

function pociag(s, n, zawodnicy, dt, latwo, zglos) {
  n.pociagi.forEach((o, nr) => {
    const P = POCIAGI[nr], t = torKolejki(nr); o.v = latwo ? P.latwo : P.tempo; o.s = (o.s + o.v * dt) % t.dl;
    t.przejazdy.forEach((c, i) => { const d = doPrzejazdu(n, nr, c), blisko = d > 0 && d < P.dzwoni; if (blisko && !o.gwizd[i]) { const dx = c.x - s.p.x, dz = c.z - s.p.z, przed = dx * Math.sin(c.kat) + dz * Math.cos(c.kat); zglos('gwizdek', { x: c.x, y: 0, z: c.z, skok: !!TOR.kolej[nr].skok, blisko: s.p.y < 4 && Math.hypot(dx, dz) < 120 && przed > 10 }); } o.gwizd[i] = blisko; });
    const w = czesciSkladu(n, nr);
    for (const z of zawodnicy) {
      const { p } = z;
      if (TOR.kolej[nr].skok && !p.wLocie && p.pod?.typ === 'rampa' && !p.poRampie) { const { lz } = lokalnie(p.pod, p.x, p.z), wprzod = p.vx * Math.sin(p.pod.kat) + p.vz * Math.cos(p.pod.kat); if (lz > p.pod.b / 2 - 2.5 && wprzod > 20) { p.poRampie = 1; podrzuc(p, POCIAG.skok); zglos('hop', {}, z); } } // the ramp launches the car over the coupling
      if (p.petla) continue; // a car that has just returned to the track bounces too, only without a penalty
      const czesc = w.find((v) => p.y < v.y + v.wys && p.y > v.y - 5 && Math.hypot(p.x - v.x, p.z - v.z) < 14 && kolaAutka(p).some((k) => styk(k, v, PROMIEN).wejscie > 0)); // you can drive under the viaduct
      p.przyPociagu = czesc ? (p.przyPociagu ?? 0) + dt : 0; if (czesc) odPociagu(p, czesc, o.v, z, zglos);
    }
  });
}

// The whole train as solid shapes: wagons, and in the goods train also the low flat ones between them.
const PLATFORMY = [14.2, 28, 41.8];
function czesciSkladu(n, nr) {
  const { sklad, wys } = POCIAGI[nr], l = sklad.map((d) => ({ ...naTorze(nr, n.pociagi[nr].s - d), a: 6.8, b: 12.6, wys }));
  if (TOR.kolej[nr].skok) sklad.slice(1).forEach((_, i) => PLATFORMY.forEach((d) => l.push({ ...naTorze(nr, n.pociagi[nr].s - sklad[i] - d), a: 4.8, b: 13.6, wys: 2.4 })));
  return l;
}
// A train never drives through a car: it pushes the whole car out and throws it aside. Pinned against a wall, the car is thrown up over the train.
function odPociagu(p, v, tempo, z, zglos) {
  const s = Math.sin(v.kat), c = Math.cos(v.kat), wBok = (p.x - v.x) * c - (p.z - v.z) * s, ruch = p.vx * c - p.vz * s; let sila = 0;
  const strona = Math.abs(wBok) > 0.5 ? Math.sign(wBok) : -Math.sign(ruch) || 1;
  for (const os of kolaAutka(p)) { const k = styk(os, v, PROMIEN); if (k.wejscie <= 0) continue; sila = Math.max(sila, odbij(p, os, k.nx, k.nz, k.wejscie, s * Math.min(POCIAG.najwyzej, tempo), c * Math.min(POCIAG.najwyzej, tempo), POCIAG.pcha)); }
  const bok = p.vx * c - p.vz * s, brak = strona * POCIAG.naBok - bok; if (brak * strona > 0) { p.vx += c * brak; p.vz -= s * brak; }
  if (p.przyPociagu > POCIAG.przyparte && !p.wLocie) { p.przyPociagu = 0; podrzuc(p, POCIAG.wGore); }
  if (p.poZabawce) return; p.poZabawce = 0.8; if (!p.nietykalny) { p.vx *= POCIAG.zostaje; p.vz *= POCIAG.zostaje; } zglos('pociag', { sila: Math.max(sila, POCIAG.naBok) }, z);
}

const DALEJ = { lezy: 'ostrzega', ostrzega: 'wGore', wGore: 'stoi', stoi: 'wDol', wDol: 'lezy' };
function most(s, n, zawodnicy, dt, latwo, zglos) {
  const o = n.most, m = TOR.most; o.czas -= dt;
  if (o.czas <= 0) {
    o.faza = DALEJ[o.faza]; o.czas = o.faza === 'lezy' ? (latwo ? MOST.lezyLatwo : MOST.lezy) * (0.8 + 0.5 * s.los()) : MOST[o.faza];
    if (o.faza === 'ostrzega') zglos('mostDzwoni', { x: 390, y: m.y, z: m.z, blisko: Math.abs(s.p.y - m.y) < 37 && Math.abs(s.p.z - m.z) < 30 && s.p.x > m.x1 && s.p.x < m.x1 + 170 });
  }
  const t = Math.max(0, o.czas), k = o.faza === 'wGore' ? 1 - t / MOST.wGore : o.faza === 'stoi' ? 1 : o.faza === 'wDol' ? t / MOST.wDol : 0; o.kat = MOST.kat * k * k * (3 - 2 * k); ustawMost(o.kat);
  // You can drive onto the bridge during the first half of its rise. After that the raised leaf itself stops the car until the bridge is nearly down.
  o.zamkniety = o.faza === 'stoi' || (o.faza === 'wGore' && k >= 0.5) || (o.faza === 'wDol' && o.kat > 0.15);
  const b = TOR.wjazdNaMost; if (o.zamkniety) for (const z of zawodnicy) { const { p } = z; if (p.y < m.y - 3 || p.y > m.y + 8 || Math.abs(p.z - b.z) > b.pol + 6 || p.x < b.x - 1) continue; let sila = 0; for (const os of kolaAutka(p)) { const w = b.x + 0.7 + PROMIEN - os.x; if (w > 0) sila = Math.max(sila, odbij(p, os, 1, 0, w, 0, 0, 1.15)); } if (sila > 8) zglos('mostWGorze', { sila }, z); }
}

function kulki(n, zawodnicy, dt, zglos) {
  if (n.doKulek && pusto(zawodnicy, 235, TOR.kulki.z, 95)) { n.doKulek = false; n.kulki = noweKulki(Math.random); }
  for (const k of n.kulki) {
    for (const z of zawodnicy) {
      const { p } = z; if (Math.abs(p.y - k.y) > 3 || p.wLocie) continue;
      for (const os of kolaAutka(p)) { const dx = k.x - os.x, dz = k.z - os.z, d = Math.hypot(dx, dz) || 1, w = k.r + PROMIEN - d; if (w <= 0) continue; const nx = dx / d, nz = dz / d, v = (p.vx - k.vx) * nx + (p.vz - k.vz) * nz; k.x += nx * w; k.z += nz * w; if (v <= 0) continue; k.vx += nx * v * 1.5; k.vz += nz * v * 1.5; k.ruszona = true; if (!p.naKulkach) { zglos('kulki', {}, z); p.obrot += (Math.sin(k.x * 5) > 0 ? 1 : -1) * 0.9; } p.naKulkach = Math.max(p.naKulkach, p.pod?.typ === 'rynna' ? 0.4 : 0.12); }
    }
    if (!k.ruszona) continue;
    const pod = podpora(k.x, k.z, k.y + 0.5), stare = [k.x, k.z]; if (pod?.pow.typ === 'rynna') k.vx -= 45 * dt; // down the chute
    const t = Math.exp(-0.55 * dt); k.vx *= t; k.vz *= t; k.x += k.vx * dt; k.z += k.vz * dt; const h = podpora(k.x, k.z, k.y + 0.5)?.h; if (h === undefined) { [k.x, k.z] = stare; k.vx *= -0.5; k.vz *= -0.5; } else k.y = Math.max(h, k.y - 60 * dt);
    if (Math.hypot(k.vx, k.vz) < 1.2 && pod?.pow.typ !== 'rynna') { k.vx = k.vz = 0; }
    for (const c of KOLIZJE) { if (!naPoziomie(c, k.y, k.x, k.z) || c.typ === 'klin') continue; const w = styk(k, c, k.r); if (w.wejscie <= 0) continue; k.x += w.nx * w.wejscie; k.z += w.nz * w.wejscie; const vn = k.vx * w.nx + k.vz * w.nz; if (vn < 0) { k.vx -= 1.5 * vn * w.nx; k.vz -= 1.5 * vn * w.nz; } }
  }
}

// The robot wanders around the desk by itself: picks a place, turns and drives. When hit, it gets angry and moves aside to make room.
function robot(s, n, zawodnicy, dt, zglos) {
  const o = n.robot, r = TOR.robot, wPolu = (x, z) => ({ x: Math.max(r.x0, Math.min(r.x1, x)), z: Math.max(r.z0, Math.min(r.z1, z)) }); o.czas -= dt; o.zly = Math.max(0, o.zly - dt);
  if (!o.cel && o.czas <= 0) { const stad = o.x > (r.x0 + r.x1) / 2 ? [r.x0, r.x0 + 60] : [r.x1 - 60, r.x1]; o.cel = { x: miedzy(s.los, stad), z: miedzy(s.los, [r.z0, r.z1]) }; }
  o.idzie = false;
  if (o.cel && !o.zly) { const dx = o.cel.x - o.x, dz = o.cel.z - o.z, d = Math.hypot(dx, dz), e = kat(Math.atan2(dx, dz) - o.kat); o.kat += Math.max(-7 * dt, Math.min(7 * dt, e)); if (d < 2) { o.cel = null; o.czas = miedzy(s.los, ROBOT.mysli); } else if (Math.abs(e) < 0.7) { const v = ROBOT.tempo * dt; o.x += Math.sin(o.kat) * Math.min(v, d); o.z += Math.cos(o.kat) * Math.min(v, d); o.idzie = true; } }
  if (o.zly && o.bok !== undefined) o.z += Math.max(-42 * dt, Math.min(42 * dt, o.bok - o.z));
  for (const z of zawodnicy) { const { p: q } = z; if (q.nietykalny || Math.abs(q.y - r.y) > 5) continue; for (const os of kolaAutka(q)) { const ax = os.x - o.x, az = os.z - o.z, e = Math.hypot(ax, az) || 1, w = ROBOT.r + PROMIEN - e; if (w <= 0) continue; const v = o.idzie ? ROBOT.tempo : 0, u = odbij(q, os, ax / e, az / e, w, Math.sin(o.kat) * v, Math.cos(o.kat) * v); Object.assign(o, wPolu(o.x - (ax / e) * w * 0.6, o.z - (az / e) * w * 0.6)); if (u > 5) { if (!o.zly) o.bok = q.z > o.z ? r.z0 : r.z1; o.zly = 1.1; o.cel = null; if (!q.poZabawce) { q.poZabawce = 0.5; zglos('robot', { sila: u }, z); } } } }
}

// Spinning tops dash around the desk, keep changing direction and bounce off each other, the robot and the cars.
// A top turns the car together with its driving direction, smoothly in a split second.
function odchylaj(p, dt) { const d = p.odchyl * Math.min(1, 9 * dt), c = Math.cos(d), q = Math.sin(d), { vx, vz } = p; p.kat += d; p.vx = vx * c + vz * q; p.vz = vz * c - vx * q; p.odchyl = Math.abs(p.odchyl) < 0.01 || p.wLocie ? 0 : p.odchyl - d; }
function baczki(s, n, zawodnicy, dt, zglos) {
  const b = TOR.baczki, { r } = BACZKI, odKogo = (o, nx, nz, pchnij = 0) => { const vx = Math.sin(o.kier) * o.v, vz = Math.cos(o.kier) * o.v, vn = vx * nx + vz * nz, x = vx - 2 * Math.min(0, vn) * nx + nx * pchnij, z = vz - 2 * Math.min(0, vn) * nz + nz * pchnij; o.kier = Math.atan2(x, z); o.v = Math.min(120, Math.max(o.v, Math.hypot(x, z))); };
  n.baczki.forEach((o, i) => {
    if ((o.czas -= dt) <= 0) { o.czas = miedzy(s.los, BACZKI.zryw); o.skret = (s.los() - 0.5) * 2 * BACZKI.skret; if (s.los() < 0.4) o.v = miedzy(s.los, BACZKI.tempo); }
    if (o.v > BACZKI.tempo[1]) o.v -= 60 * dt; o.kier += o.skret * dt; o.x += Math.sin(o.kier) * o.v * dt; o.z += Math.cos(o.kier) * o.v * dt;
    if (o.x < b.x0 + r) { o.x = b.x0 + r; odKogo(o, 1, 0); } if (o.x > b.x1 - r) { o.x = b.x1 - r; odKogo(o, -1, 0); } if (o.z < b.z0 + r) { o.z = b.z0 + r; odKogo(o, 0, 1); } if (o.z > b.z1 - r) { o.z = b.z1 - r; odKogo(o, 0, -1); }
    for (const k of n.baczki.slice(i + 1)) { const dx = o.x - k.x, dz = o.z - k.z, d = Math.hypot(dx, dz) || 1, w = 2 * r - d; if (w <= 0) continue; const nx = dx / d, nz = dz / d; o.x += nx * w / 2; o.z += nz * w / 2; k.x -= nx * w / 2; k.z -= nz * w / 2; odKogo(o, nx, nz, 14); odKogo(k, -nx, -nz, 14); zglos('stukBaczkow', { x: o.x, y: b.y, z: o.z }); }
    { const dx = o.x - n.robot.x, dz = o.z - n.robot.z, d = Math.hypot(dx, dz) || 1, w = ROBOT.r + r - d; if (w > 0) { o.x += (dx / d) * w; o.z += (dz / d) * w; odKogo(o, dx / d, dz / d, 10); } }
    for (const z of zawodnicy) { const { p } = z; if (p.nietykalny || Math.abs(p.y - b.y) > 4) continue; for (const os of kolaAutka(p)) {
      const dx = os.x - o.x, dz = os.z - o.z, d = Math.hypot(dx, dz) || 1, w = r + PROMIEN - d; if (w <= 0) continue; const nx = dx / d, nz = dz / d, sila = odbij(p, os, nx, nz, w * 0.5, Math.sin(o.kier) * o.v * 0.6, Math.cos(o.kier) * o.v * 0.6, 0.7); o.x -= nx * w * 0.6; o.z -= nz * w * 0.6; odKogo(o, -nx, -nz, 22);
      if (!p.poZabawce) { p.poZabawce = 0.9; p.vx += nx * BACZKI.pcha * 0.5; p.vz += nz * BACZKI.pcha * 0.5; const bok = nx * Math.cos(p.kat) - nz * Math.sin(p.kat); p.odchyl = BACZKI.skreca * (Math.abs(bok) > 0.2 ? Math.sign(bok) : Math.sign(Math.sin(o.x * 5 + o.z))); zglos('baczek', { sila: Math.max(sila, 20), x: o.x, y: b.y, z: o.z }, z); }
    } }
  });
}

// The mother duck leads the ducklings in single file in a circle: over one crossing to the right, along the roadside, over the other to the left and back.
// Before each crossing she stops, looks around and quacks, and only then sets off. A duckling that is hit jumps aside and catches up.
function naSciezceKaczek(u) {
  const { x0, x1, z0, z1 } = TOR.parada, w = x1 - x0, h = z1 - z0, pol = w + h, t = ((u % (2 * pol)) + 2 * pol) % (2 * pol), druga = t >= pol, d = druga ? t - pol : t, k = druga ? -1 : 1, x = druga ? x1 : x0, z = druga ? z1 : z0;
  return d < w ? { x: x + k * d, z, kat: (Math.PI / 2) * k } : { x: x + k * w, z: z + k * (d - w), kat: druga ? Math.PI : 0 };
}
export function kaczki(n) {
  const o = n.parada; return [{ ...naSciezceKaczek(o.s), r: PARADA.r, od: o.od }, ...o.male.map((k, i) => { const q = naSciezceKaczek(o.s - PARADA.zaMama - i * PARADA.odstep); return { ...q, x: q.x + k.dx, z: q.z + k.dz, r: PARADA.rMale, od: k.od, nr: i }; })];
}
function parada(s, n, zawodnicy, dt, zglos) {
  const T = TOR.parada, o = n.parada, pol = T.x1 - T.x0 + T.z1 - T.z0, czekala = o.czas > 0; o.czas -= dt;
  if (o.czas <= PARADA.ostrzega && !o.kwakala) { o.kwakala = true; const q = naSciezceKaczek(o.s); zglos('kaczkiIda', { x: q.x, y: 2, z: q.z, blisko: Math.abs(s.p.y) < 3 && Math.hypot(s.p.x - (T.x0 + T.x1) / 2, s.p.z - T.z0) < 90 }); }
  if (o.czas <= 0) {
    if (czekala) { const q = naSciezceKaczek(o.s + 9); if (zawodnicy.some(({ p }) => p.y < 4 && Math.hypot(p.x - q.x, p.z - q.z) < 9)) o.czas = 0.2; } // does not step under the wheels
    if (o.czas <= 0) { const dalej = (Math.floor(o.s / pol + 1e-6) + 1) * pol; o.s = Math.min(dalej, o.s + PARADA.tempo * dt); if (o.s >= dalej) { o.czas = miedzy(s.los, PARADA.przerwa); o.kwakala = false; } }
  }
  for (const k of o.male) { k.dx += k.vx * dt; k.dz += k.vz * dt; const t = Math.exp(-3.5 * dt), w = Math.exp(-0.9 * dt); k.vx *= t; k.vz *= t; k.dx *= w; k.dz *= w; }
  kaczki(n).forEach((k) => { for (const z of zawodnicy) { const { p } = z; if (p.y > 4 || Math.hypot(p.x - k.x, p.z - k.z) > 10) continue;
    for (const os of kolaAutka(p)) { const dx = os.x - k.x, dz = os.z - k.z, d = Math.hypot(dx, dz) || 1, w = k.r + PROMIEN - d; if (w <= 0) continue; const nx = dx / d, nz = dz / d, mala = k.nr !== undefined, v = Math.hypot(p.vx, p.vz), sila = odbij(p, os, nx, nz, mala ? w * 0.4 : w, 0, 0, mala ? 0.35 : 1.5);
      const m = mala ? o.male[k.nr] : o; if (mala) { m.dx -= nx * w * 0.6; m.dz -= nz * w * 0.6; m.vx = -nx * (20 + v * 0.8); m.vz = -nz * (20 + v * 0.8); } if (n.czas - m.od > 0.5) { m.od = n.czas; zglos('kwak', { sila, mala }, z); } } } });
}
// ---------- Sandbox
export const wPiaskownicy = (p) => { const b = TOR.piaskownica; return p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1; };
export const leje = (n) => { const b = TOR.piaskownica, x = (b.x0 + b.x1) / 2, t = n.czas * PIASEK.tempo; return [{ x: x + 15 * Math.sin(t * 1.7), z: b.z0 + 38 + 12 * Math.sin(t) }, { x: x - 15 * Math.sin(t * 1.3 + 1), z: b.z1 - 36 + 12 * Math.cos(t * 1.1) }]; };
function piaskownica(n, zawodnicy, dt) {
  for (const { p } of zawodnicy) if (!p.wLocie && !p.nietykalny && Math.abs(p.y - TOR.piaskownica.y) < 1 && wPiaskownicy(p)) for (const l of leje(n)) {
    const dx = l.x - p.x, dz = l.z - p.z, d = Math.hypot(dx, dz) || 1, moc = Math.max(0, 1 - d / (PIASEK.lej * 1.6)) * Math.min(1, d / 5); p.vx += (dx / d) * moc * PIASEK.wciaga * dt; p.vz += (dz / d) * moc * PIASEK.wciaga * dt;
  }
}
// A fast car glides on top, a slow one sinks. Returns the resistance of the sand.
export function grzeznie(p, dt) { const v = Math.hypot(p.vx, p.vz), cel = Math.max(0.1, Math.min(1, 1.15 - v / 75)), t = p.zapad ?? 0; p.zapad = t + (cel - t) * Math.min(1, (cel > t ? PIASEK.tonie : PIASEK.wynurza) * dt); return PIASEK.opor[0] + (PIASEK.opor[1] - PIASEK.opor[0]) * p.zapad; }

// ---------- Play dough. A figure keeps every dent for the whole race: later hits, also on the next laps, only damage it more, until it is a pancake that gets thinner and wider.
export const FIGURKI = Object.keys(CIASTO.dl);
const noweCiasto = (los) => { const kto = przetasuj(los, [...FIGURKI, FIGURKI[Math.floor(los() * FIGURKI.length)]]); return TOR.ciastolina.miejsca.map(([x, z], i) => ({ x: x + (los() - 0.5) * 5, z: z + (los() - 0.5) * 6, jaka: kto[i], barwa: Math.floor(los() * 6), r: CIASTO.r, dl: CIASTO.dl[kto[i]], kier: 0, kat: los() * 6.28, gnie: 0, cel: 0, skret: 0, skretCel: 0, plask: 0, plaskCel: 0, wgniecenia: [], rozjechane: 0, urwane: 0, wersja: 0, od: -9 })); };
// How far a figure reaches at the height of the car: a standing one nowhere, a lying one over its full length.
export const koniecCiasta = (c) => { const l = Math.min(c.dl - c.r, 4.5 / Math.max(0.05, Math.cos(c.gnie))) * Math.sin(c.gnie); return { x: c.x + Math.sin(c.kier) * l, z: c.z + Math.cos(c.kier) * l, l }; };
function ciastolina(s, n, zawodnicy, dt, zglos) {
  const y = TOR.ciastolina.y; for (const { p } of zawodnicy) p.naCiescie = Math.max(0, (p.naCiescie ?? 0) - dt);
  const przytrzymaj = (z) => { const { p } = z; if (!(p.naCiescie > 0)) { p.vx *= CIASTO.trzyma; p.vz *= CIASTO.trzyma; zglos('ciasto', { sila: 25, stan: 'klei', x: p.x, y: p.y + 1, z: p.z }, z); } p.naCiescie = 0.14; }; // flattened dough grabs the wheels
  for (const k of n.keski) { // torn-off pieces: they roll for a moment, and under the wheels become small pancakes
    k.x += k.vx * dt; k.z += k.vz * dt; const t = Math.exp(-3.2 * dt); k.vx *= t; k.vz *= t; k.vy -= 260 * dt; k.h = Math.max(0, k.h + k.vy * dt); if (!k.h) k.vy = Math.abs(k.vy) > 20 ? -k.vy * 0.3 : 0; k.plask += (k.plaskCel - k.plask) * Math.min(1, 12 * dt);
    const m = TOR.ciastolina.mata; k.x = Math.max(m.x0 + 2, Math.min(m.x1 - 2, k.x)); k.z = Math.max(m.z0 + 2, Math.min(m.z1 - 2, k.z));
    if (n.czas - k.od > 0.5 && k.h < 1) for (const z of zawodnicy) { const { p } = z; if (p.nietykalny || p.wLocie || Math.abs(p.y - y) > 3) continue; if (kolaAutka(p).some((os) => Math.hypot(os.x - k.x, os.z - k.z) < PROMIEN + k.r * 0.8)) { k.plaskCel = 1; przytrzymaj(z); } }
  }
  for (const c of n.ciasto) {
    const g = c.gnie, f = c.plask; c.gnie += (c.cel - c.gnie) * Math.min(1, 7 * dt); const sk = c.skret; c.skret += (c.skretCel - c.skret) * Math.min(1, 7 * dt); if (Math.abs(sk - c.skret) > 1e-4) c.wersja++; c.plask += (c.plaskCel - c.plask) * Math.min(1, 8 * dt); if (c.plaskCel >= 1 && c.plask > 0.97) c.plask = 1; if (Math.abs(g - c.gnie) + Math.abs(f - c.plask) > 1e-4) c.wersja++;
    const e = koniecCiasta(c), ux = Math.sin(c.kier), uz = Math.cos(c.kier), r = c.r * (1 + 0.45 * c.plask);
    for (const z of zawodnicy) { const { p } = z; if (p.nietykalny || p.wLocie && p.y > y + 5 || Math.abs(p.y - y) > 7) continue;
      for (const os of kolaAutka(p)) {
        const t = Math.max(0, Math.min(e.l, (os.x - c.x) * ux + (os.z - c.z) * uz)), dx = os.x - c.x - ux * t, dz = os.z - c.z - uz * t, d = Math.hypot(dx, dz) || 1, w = r + PROMIEN - d; if (w <= 0) continue;
        if (c.plask >= 1) { if (n.czas - c.od > 0.8 && c.rozjechane < 4) { c.rozjechane++; c.wersja++; } c.od = n.czas; przytrzymaj(z); continue; } // you can drive over a pancake, but it sticks
        const nx = dx / d, nz = dz / d, u = odbij(p, os, nx, nz, Math.min(w, 1.4), 0, 0, c.gnie > 1.3 ? CIASTO.lezaca : CIASTO.zostaje); c.x -= nx * w * 0.12; c.z -= nz * w * 0.12; c.wersja++;
        if (u < CIASTO.prog || n.czas - c.od < 0.25) continue;
        c.od = n.czas; const pcha = Math.atan2(-nx, -nz), gdzie = c.dl * Math.min(0.5, 2.5 / c.dl) + t; c.wgniecenia = [...c.wgniecenia.slice(-13), { s: gdzie, kat: Math.atan2(nx, nz), ile: Math.min(CIASTO.wgniata[2], CIASTO.wgniata[0] + u * CIASTO.wgniata[1]) }]; const strona = Math.sign(p.vx * nz - p.vz * nx) || (s.los() < 0.5 ? -1 : 1); c.skretCel = Math.max(-2.6, Math.min(2.6, c.skretCel + strona * u * CIASTO.skreca * miedzy(s.los, [0.6, 1.3])));
        if (c.gnie < 0.35) { const mocno = u > CIASTO.mocno; c.kier = pcha + (mocno ? strona * miedzy(s.los, [0.7, 1.3]) : (s.los() - 0.5) * 0.9); c.cel = mocno ? 1.571 : Math.min(1.571, c.cel + u * CIASTO.wygina * miedzy(s.los, [0.8, 1.3])); } // a hard hit lays the figure across at once
        else { const bok = Math.sin(pcha - c.kier); c.kier += bok * Math.min(0.9, u * 0.014) * Math.min(1, 0.35 + t / 8); c.cel = Math.min(1.571, c.cel + u * CIASTO.wygina); if (c.gnie > 1.3) c.plaskCel = Math.min(1, c.plaskCel + u * CIASTO.plaszczy + 0.22); }
        if (c.cel > 1.15) c.cel = 1.571; // bent far enough, it lies down under its own weight
        if (u > 24 && c.urwane < 3 && n.keski.length < CIASTO.najwiecejKeskow) { c.urwane++; const k = Math.atan2(-nx, -nz) + (s.los() - 0.5) * 2, v = 22 + u * 0.4; n.keski.push({ x: e.x, z: e.z, h: 4, vx: Math.sin(k) * v, vz: Math.cos(k) * v, vy: 45, r: CIASTO.kesek * (0.7 + 0.6 * s.los()), kat: s.los() * 6, jaka: c.jaka, barwa: c.barwa, plask: 0, plaskCel: 0, od: n.czas }); }
        zglos('ciasto', { sila: u, stan: c.plaskCel >= 1 ? 'placek' : c.cel > 1.5 ? 'lezy' : 'gnie', x: os.x, y: p.y + 2, z: os.z }, z);
      } }
  }
}
// The surprise box turns after a car, takes aim and then shoots a glove on a spring. There is one punch: the glove hits, bounces off and goes straight back.
export const rekawica = (n) => { const q = TOR.pajacyk, o = n.pajacyk; return { x: q.x + Math.sin(o.kat) * o.d, z: q.z + Math.cos(o.kat) * o.d, d: o.d }; };
const roznica = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function celRekawicy(z, q, za) { // where the car will be in a moment if it keeps turning like this
  const { p } = z, k = p.obrot * za * 0.5, c = Math.cos(k), s = Math.sin(k), x = p.x + (p.vx * c + p.vz * s) * za, zz = p.z + (p.vz * c - p.vx * s) * za, kat = Math.atan2(x - q.x, zz - q.z), d = Math.hypot(x - q.x, zz - q.z);
  return { x, z: zz, kat, d, widzi: d < q.zasieg && d > 10 && Math.abs(roznica(kat, q.kat)) < q.wachlarz };
}
function pajacyk(s, n, zawodnicy, dt, latwo, zglos) {
  const o = n.pajacyk, q = TOR.pajacyk, P = PAJACYK, skad = { x: q.x, y: q.y, z: q.z }; o.czas -= dt;
  const moze = (z) => !z.p.nietykalny && !z.p.wLocie && Math.abs(z.p.y - q.y) < (o.faza === 'siedzi' ? 0.3 : 3) && z.p.predkosc > 10;
  let cel = zawodnicy.find((z) => z.p === o.cel);
  if (o.faza === 'siedzi') {
    if (o.czas > 0) return;
    const z = zawodnicy.find((k) => moze(k) && Math.hypot(k.p.x - q.x, k.p.z - q.z) < P.zasiegWzroku && k.p.poCiosie !== s.okrazenPrzezKogos && celRekawicy(k, q, 0.75).widzi); if (!z) return;
    o.faza = 'celuje'; o.cel = z.p; cel = z; o.czas = o.ma = miedzy(s.los, P.celuje); const b = latwo ? P.rozrzutLatwo : P.rozrzut; o.pudlo = [(s.los() - 0.5) * 2 * b, (s.los() - 0.5) * 2 * b]; o.podwojny = !latwo && s.los() < P.podwojny; zglos('korbka', skad); zglos('rekawicaCeluje', {}, z);
  }
  if (o.faza === 'celuje') {
    if (!cel || !moze(cel)) { o.faza = 'siedzi'; o.czas = 0.5; o.tarcza = null; return; }
    if (o.czas > P.blokada) { const d0 = Math.hypot(cel.p.x - q.x, cel.p.z - q.z), c = celRekawicy(cel, q, o.czas + d0 / P.tempo), x = c.x + o.pudlo[0], z = c.z + o.pudlo[1], kat = Math.atan2(x - q.x, z - q.z); o.kat += roznica(q.kat + Math.max(-q.wachlarz, Math.min(q.wachlarz, roznica(kat, q.kat))), o.kat) * Math.min(1, 14 * dt); o.siega = Math.max(16, Math.min(q.zasieg, Math.hypot(x - q.x, z - q.z) + 7)); o.tarcza = { x: q.x + Math.sin(o.kat) * (o.siega - 7), z: q.z + Math.cos(o.kat) * (o.siega - 7) }; }
    if (o.czas <= 0) { o.faza = 'cios'; o.trafil = false; zglos('pajacyk', skad); }
    return;
  }
  if (o.faza === 'cios') {
    const dawne = o.d; o.d = Math.min(o.siega, o.d + P.tempo * dt); const sx = Math.sin(o.kat), sz = Math.cos(o.kat);
    for (const z of zawodnicy) { const { p } = z; if (o.trafil || p.nietykalny || p.y < q.y - 2 || p.y > q.y + 7) continue;
      if (!kolaAutka(p).some((os) => { const dx = os.x - q.x, dz = os.z - q.z, wzdluz = dx * sx + dz * sz; return wzdluz > dawne - 2 && wzdluz < o.d + P.r + PROMIEN && Math.abs(dx * sz - dz * sx) < P.r + PROMIEN; })) continue;
      const vn = p.vx * sx + p.vz * sz, bok = ((p.x - q.x) * sz - (p.z - q.z) * sx) / 6; p.vx += sx * (P.pcha - vn); p.vz += sz * (P.pcha - vn); podrzuc(p, P.wGore); p.obrot += Math.max(-1, Math.min(1, bok)) * 3; p.poCiosie = s.okrazenPrzezKogos; o.trafil = true; zglos('cios', { sila: P.pcha, x: p.x, y: p.y + 3, z: p.z }, z); }
    if (o.trafil || o.d >= o.siega) { o.faza = 'stoi'; o.czas = o.trafil ? 0.04 : P.stoi; o.tarcza = null; }
    return;
  }
  if (o.faza === 'stoi') { if (o.czas <= 0) { o.faza = 'wraca'; o.czas = P.wraca; o.zKad = o.d; if (!o.trafil && cel?.p) zglos('unik', {}, cel); } return; }
  const t = Math.max(0, o.czas / P.wraca); o.d = o.zKad * t * t;
  if (o.czas > 0) return; o.d = 0;
  if (o.podwojny && !o.trafil && cel && moze(cel) && celRekawicy(cel, q, 0.35).widzi) { o.podwojny = false; o.faza = 'celuje'; o.czas = o.ma = 0.3; return; }
  o.faza = 'siedzi'; o.cel = null; o.czas = miedzy(s.los, P.przerwa) * (latwo ? 1.6 : 1);
}

// A squishy gives way and pushes back: the car bounces off harder than it drove in.
function gniotki(n, zawodnicy, zglos) {
  for (const g of n.gniotki) for (const z of zawodnicy) {
    const { p } = z; if (p.nietykalny || p.petla || p.y > g.y + g.r * 1.5 || p.y < g.y - 2) continue;
    for (const os of kolaAutka(p)) { const dx = os.x - g.x, dz = os.z - g.z, d = Math.hypot(dx, dz) || 1, w = g.r + PROMIEN - 0.5 - d; if (w <= 0) continue; const nx = dx / d, nz = dz / d, u = odbij(p, os, nx, nz, Math.min(w, 1.2), 0, 0, GNIOTEK.sprezyna); if (u > 6) { const vn = p.vx * nx + p.vz * nz; if (vn < GNIOTEK.najmniej) { p.vx += nx * (GNIOTEK.najmniej - vn); p.vz += nz * (GNIOTEK.najmniej - vn); } g.od = n.czas; g.sila = Math.min(1, u / 60); g.kier = Math.atan2(nx, nz); zglos('gniotek', { sila: u }, z); } }
  }
}

// Game fields: some help, some hinder. Each works once per entry, and a bad one only on the half with a sticker.
function pola(s, n, zawodnicy, dt, zglos) {
  const { lista, dl, szer, y } = TOR.pola;
  if (n.doPol && zawodnicy.every(({ p }) => Math.abs(p.y - y) > 20 || p.z < 660 || p.x < 400)) { n.doPol = false; n.pola = rozlozPola(s.los); }
  for (const h of tamy(n)) for (const { p } of zawodnicy) { if (p.nietykalny || Math.abs(p.y - h.y) > 6) continue; for (const os of kolaAutka(p)) { const w = styk(os, { x: h.x, z: h.z, a: 11, b: 11, kat: h.kat }, PROMIEN); if (w.wejscie > 0) { const sila = odbij(p, os, w.nx, w.nz, w.wejscie); if (sila > 14 && !p.poZabawce) { p.poZabawce = 0.5; zglos('tama', { sila }, zawodnicy.find((z) => z.p === p)); } } } }
  for (const z of zawodnicy) {
    const { p } = z; if (p.stoiNaPolu > 0) { p.stoiNaPolu -= dt; p.vx = p.vz = p.obrot = 0; continue; }
    if (p.wLocie || p.nietykalny || Math.abs(p.y - y) > 1) { if (Math.abs(p.y - y) > 20) p.poleNr = null; continue; }
    const nr = lista.findIndex((q) => { const { lx, lz } = lokalnie(q, p.x, p.z); return Math.abs(lz) < dl / 2 && Math.abs(lx) < szer / 2; }); if (nr === p.poleNr) continue; p.poleNr = nr; if (nr < 0 || p.poPolu) continue;
    const pole = n.pola[nr], q = lista[nr], v = Math.hypot(p.vx, p.vz); if (v < 3 || pole.typ === 'tama') continue;
    if (pole.typ === 'zwykle') continue;
    if (pole.strona && lokalnie(q, p.x, p.z).lx * pole.strona < 0) { p.poleNr = null; continue; } // drives on the free half
    p.poPolu = pole.strona ? POLA.przerwa : 0.15; const oczka = pole.typ === 'kostka' ? 1 + Math.floor(s.los() * 6) : 0; zglos('pole', { co: pole.typ, nr, oczka }, z); if (oczka) n.rzut = { oczka, od: n.czas };
    if (pole.typ === 'skok' && Math.cos(p.kat - q.kat) > 0.2) { p.vx = Math.sin(q.kat) * POLA.skokPrzod; p.vz = Math.cos(q.kat) * POLA.skokPrzod; p.obrot *= 0.2; podrzuc(p, POLA.skokGora); }
    if (oczka === 1) p.obrot += (s.los() < 0.5 ? 1 : -1) * POLA.baczek; else if (oczka && oczka < 4) { p.vx *= 0.6; p.vz *= 0.6; }
    if (pole.typ === 'ruch' || oczka > 3) { const k = Math.max(v, oczka && oczka < 6 ? POLA.predkosc * 0.85 : POLA.predkosc) / (v || 1); if (Math.cos(p.kat - q.kat) > 0.2) { p.vx *= k; p.vz *= k; } }
    if (pole.typ === 'stoj') p.stoiNaPolu = POLA.stoi;
    if (pole.typ === 'mandat') { p.vx *= POLA.mandat; p.vz *= POLA.mandat; }
    if (pole.typ === 'cofnij') { podrzuc(p, POLA.wGore); p.vx = -Math.sin(q.kat) * POLA.wTyl; p.vz = -Math.cos(q.kat) * POLA.wTyl; p.obrot = 0; }
  }
}

// A soldier that is hit falls and a moment later starts the dominoes. Lying dominoes bump the car, but there is a way past at the side.
function zolnierze(n, zawodnicy, dt, zglos) {
  if (n.doWojska && pusto(zawodnicy, 485, 465, 70)) { n.doWojska = false; n.zolnierze = nowiZolnierze(); n.domino = noweDomino(); zglos('zbiorka'); }
  for (const o of n.zolnierze) if (o.lot) { o.x += o.lot.vx * dt; o.z += o.lot.vz * dt; const h = Math.exp(-5 * dt); o.lot.vx *= h; o.lot.vz *= h; }
  const d = n.domino, tracone = (i) => { d.stoi[i] ??= n.czas; };
  for (const z of zawodnicy) {
    const { p } = z; if (p.petla || p.y > 5 || p.x < 425 || p.x > 545 || p.z < 430 || p.z > 500) continue;
    for (const os of kolaAutka(p)) {
      for (const o of n.zolnierze) if (o.lezy === null && Math.hypot(os.x - o.x, os.z - o.z) < PROMIEN + 1.1) { // flies aside, so that the car does not drive over it
        const kurs = Math.atan2(p.vx, p.vz), strona = (o.x - os.x) * Math.cos(kurs) - (o.z - os.z) * Math.sin(kurs) >= 0 ? 1 : -1, bok = strona * 45;
        o.lezy = n.czas; o.lot = { vx: p.vx * 0.9 + Math.cos(kurs) * bok, vz: p.vz * 0.9 - Math.sin(kurs) * bok }; o.kier = kurs + strona * 1.3; p.vx *= 0.94; p.vz *= 0.94; zglos('zolnierz', {}, z); if (d.start === undefined && d.stoi[0] === null) d.start = n.czas + 0.25; }
      for (const o of n.zolnierze) if (o.lezy !== null) { // the car pushes a lying one aside and does not drive over it
        const ax = o.x + 2.6 * Math.sin(o.kier) - os.x, az = o.z + 2.6 * Math.cos(o.kier) - os.z, e = Math.hypot(ax, az) || 1, w = PROMIEN + 3.6 - e; if (w > 0) { const bok = 0.6 * Math.sign(ax * Math.cos(p.kat) - az * Math.sin(p.kat) || 1); o.x += (ax / e + bok * Math.cos(p.kat)) * w; o.z += (az / e - bok * Math.sin(p.kat)) * w; }
      }
      TOR.domino.forEach(([x, dz], i) => {
        const upadla = d.stoi[i], lezy = upadla !== null && n.czas - upadla > 0.25; if (lezy) d.luzem[i] ??= lezaca(i); const k = d.luzem[i], [kx, kz] = k ? [k.x, k.z] : [x, dz]; if (Math.hypot(os.x - kx, os.z - kz) > PROMIEN + (k ? 2.6 : 1.3)) return;
        if (upadla === null) { tracone(i); p.vx *= 0.92; p.vz *= 0.92; zglos('domino', {}, z); return; }
        if (!k) return; // still falling
        const ax = kx - os.x, az = kz - os.z, e = Math.hypot(ax, az) || 1, w = PROMIEN + 2.6 - e, v = Math.max(8, (p.vx * ax + p.vz * az) / e); k.x += (ax / e) * w * 0.7; k.z += (az / e) * w * 0.7; k.vx = (ax / e) * v * 0.9; k.vz = (az / e) * v * 0.9; k.obr = 5 * Math.sin(x * 3 + dz) * Math.min(1, v / 40); k.ruszona = true; // a domino can be pushed
        if (!p.poZabawce && !p.wLocie && Math.hypot(p.vx, p.vz) > 15) { p.poZabawce = 0.45; p.vx *= DOMINO.zwalnia; p.vz *= DOMINO.zwalnia; podrzuc(p, DOMINO.podrzut); p.obrot += 0.5 * Math.sin(x + dz); zglos('poDomino', {}, z); }
      });
    }
  }
  suwajKostki(d, dt);
  if (d.start !== undefined && n.czas > d.start) { if (d.stoi[0] === null) { tracone(0); zglos('dominoRusza', { x: 485, y: 0, z: 450 }); } d.start = undefined; }
  d.stoi.forEach((t, i) => { if (t !== null && n.czas - t > 1 / DOMINO.tempo && i + 1 < d.stoi.length && d.stoi[i + 1] === null) { tracone(i + 1); zglos('kostkaDomina', { nr: i, x: TOR.domino[i][0], y: 0, z: TOR.domino[i][1] }); } });
}
const lezaca = (i) => { const [x, z] = srodekKostki(i); return { x, z, kat: TOR.domino[i][2], vx: 0, vz: 0, obr: 0, ruszona: false }; };
function suwajKostki(d, dt) { // pushed dominoes slide on the floor and stay where they stop
  for (const k of d.luzem) if (k && (k.vx || k.vz || k.obr)) { k.x += k.vx * dt; k.z += k.vz * dt; k.kat += k.obr * dt; const t = Math.exp(-4 * dt); k.vx *= t; k.vz *= t; k.obr *= t; if (Math.hypot(k.vx, k.vz) < 1) k.vx = k.vz = k.obr = 0; for (const c of KOLIZJE) { if (c.y > 2 || Math.hypot(c.x - k.x, c.z - k.z) > 90 || !naPoziomie(c, 0.5, k.x, k.z)) continue; const w = styk(k, c, 1.8); if (w.wejscie > 0) { k.x += w.nx * w.wejscie; k.z += w.nz * w.wejscie; } } }
}
export const srodekKostki = (i) => { const [x, z, k] = TOR.domino[i]; return [x + Math.sin(k) * 3.4, z + Math.cos(k) * 3.4]; };

// Brick wall: a car at speed breaks through it, and the bricks stay on the route and can be pushed.
function mur(n, zawodnicy, dt, zglos) {
  const m = TOR.mur;
  if (n.doMuru && pusto(zawodnicy, m.x, m.z, 70)) { n.doMuru = false; const inne = MURY.filter((u) => u !== n.uklad); n.uklad = inne[Math.floor(Math.random() * inne.length)]; n.mur = nowyMur(n.uklad); }
  for (const k of n.mur) {
    for (const z of zawodnicy) {
      const { p } = z; if (p.nietykalny || Math.abs(k.x - p.x) > 9 || Math.abs(k.z - p.z) > 9 || k.y > p.y + 4.2 || p.y > k.y + 4) continue;
      for (const os of kolaAutka(p)) {
        const dx = k.x - os.x, dz = k.z - os.z, ox = Math.max(0, Math.abs(dx) - (k.stoi ? 1.5 : 1.8)) * Math.sign(dx), oz = Math.max(0, Math.abs(dz) - (k.stoi ? 3.1 : 1.8)) * Math.sign(dz), d = Math.hypot(ox, oz); if (d > PROMIEN) continue;
        const a = Math.hypot(dx, dz) || 1, nx = dx / a, nz = dz / a, v = Math.max(0, (p.vx - k.vx) * nx + (p.vz - k.vz) * nz);
        if (k.stoi) { for (const g of n.mur) if (g.stoi && Math.abs(g.z - k.z) < 5 && g.y >= k.y) { g.stoi = false; g.vx = p.vx * (0.75 + 0.1 * g.y); g.vz = p.vz * 0.6 + (g.z - p.z) * 5; g.vy = 14 + 5 * g.y; g.obr = 3 * Math.sin(g.z * 5 + g.y); } if (!p.poZabawce) { zglos('mur', { sila: Math.hypot(p.vx, p.vz), x: k.x, y: 4, z: k.z }, z); p.poZabawce = 0.25; } p.vx *= KLOCEK.zwalnia; p.vz *= KLOCEK.zwalnia; }
        else { k.x += nx * (PROMIEN - d) * 0.8; k.z += nz * (PROMIEN - d) * 0.8; k.vx += nx * v * 0.9; k.vz += nz * v * 0.9; k.obr += 0.05 * v * Math.sin(k.x + k.z); if (v > 12) { p.vx *= 0.97; p.vz *= 0.97; } }
      }
    }
    if (k.stoi) continue;
    k.vy -= 180 * dt; k.y += k.vy * dt; if (k.y <= 0) { k.y = 0; k.vy = k.vy < -25 ? -k.vy * 0.3 : 0; const t = Math.exp(-3 * dt); k.vx *= t; k.vz *= t; k.obr *= t; k.prz = Math.round(k.prz / (Math.PI / 2)) * (Math.PI / 2); } else k.prz += 7 * dt;
    k.x += k.vx * dt; k.z += k.vz * dt; k.kat += k.obr * dt; k.x = Math.max(8, Math.min(752, k.x)); k.z = Math.max(m.z - 34, Math.min(m.z + 34, k.z));
  }
}

// Ball pit: every ball is a separate sphere with weight. A car pushes them apart, splashes them when falling in, and a few can roll out onto the route.
function basen(n, zawodnicy, dt, zglos) {
  const b = TOR.basen, blisko = [];
  for (const z of zawodnicy) {
    const { p } = z, w = p.y < 3 && !p.petla && p.x > b.x0 - 3 && p.x < b.x1 + 3 && p.z > b.z0 - 3 && p.z < b.z1 + 3;
    if (w && !p.wBasenie) { // the harder it falls in, the higher they fly
      const zGory = p.zPetli, sila = zGory ? PILECZKA.plusk : 0.45 * Math.hypot(p.vx, p.vz), R = zGory ? 27 : 12; p.zPetli = false; zglos('basen', { x: p.x, y: 1, z: p.z, zGory }, z);
      for (const k of n.basen) { const dx = k.x - p.x, dz = k.z - p.z, d = Math.hypot(dx, dz) || 1; if (d > R) continue; const u = sila * (1 - d / R) * (0.65 + 0.35 * Math.sin(k.x * 9 + k.z * 5)); k.vx += (dx / d) * u * 0.8 + p.vx * 0.25; k.vz += (dz / d) * u * 0.8 + p.vz * 0.25; k.vy += u * 1.15; }
    }
    p.wBasenie = w; if (p.y < 14 && !p.petla && p.x > b.x0 - 12 && p.x < b.x1 + 12 && p.z > b.z0 - 95 && p.z < b.z1 + 8) blisko.push(p);
  }
  if (n.doBasenu && pusto(zawodnicy, 390, 370, 130)) { n.doBasenu = false; for (const k of n.basen) if (k.z < b.z0) { Object.assign(k, { x: b.x0 + 8 + ((k.x * 7.3) % (b.x1 - b.x0 - 16)), z: b.z0 + 12 + ((-k.z * 3.7) % 60 + 60) % 60, y: 16, vx: 0, vy: 0, vz: 0, wolna: 0 }); n.basenRuch = 2; } }
  if (blisko.length) n.basenRuch = 1; if (!(n.basenRuch > 0)) return;
  if (toczPileczki(n.basen, blisko, dt) < 2.5 && !blisko.length) n.basenRuch -= dt; else if (!blisko.length) n.basenRuch = Math.max(n.basenRuch - dt * 0.15, 0.01);
}
// One step of the balls: they fall and move apart so as not to enter each other, the cars or the sides, and their speed comes from the shift. Returns the highest speed.
const KRATKA = 5.2, SZER = 40, kratki = new Map();
function toczPileczki(l, auta, dt) {
  const b = TOR.basen, { r: R, ciaz, najszybciej, traci } = PILECZKA, kola = auta.flatMap((p) => kolaAutka(p).map((o) => ({ x: o.x, y: p.y + 1.7, z: o.z }))), RA = R + 2.7;
  for (const k of l) { k.vy -= ciaz * dt; k.px = k.x; k.py = k.y; k.pz = k.z; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; k.wolna = Math.max(0, k.wolna - dt); }
  kratki.clear(); const nr = (k) => Math.floor((k.x - 300) / KRATKA) + SZER * Math.floor((k.z - 240) / KRATKA); for (const k of l) { const i = nr(k), g = kratki.get(i); k.kr = i; g ? g.push(k) : kratki.set(i, [k]); }
  for (let it = 0; it < 4; it++) {
    for (const [i, g] of kratki) for (const o of [0, 1, SZER - 1, SZER, SZER + 1]) { const h = kratki.get(i + o); if (!h) continue; for (let a = 0; a < g.length; a++) for (let c = o ? 0 : a + 1; c < h.length; c++) {
      const k = g[a], j = h[c], dx = j.x - k.x, dy = j.y - k.y, dz = j.z - k.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= 4 * R * R) continue; const d = Math.sqrt(d2) || 0.01, e = (0.5 * (2 * R - d)) / d; k.x -= dx * e; k.y -= dy * e; k.z -= dz * e; j.x += dx * e; j.y += dy * e; j.z += dz * e; } }
    for (const k of l) {
      for (const o of kola) { const dx = k.x - o.x, dy = k.y + R - o.y, dz = k.z - o.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= RA * RA) continue; const d = Math.sqrt(d2) || 1, e = Math.min(1.6, RA - d) / d; k.x += dx * e; k.y += dy * e; k.z += dz * e; k.wolna = 0.35; }
      if (k.y < 0) k.y = 0; const x0 = b.x0 + R, x1 = b.x1 - R, zewn = k.pz < b.z0; k.x = Math.max(x0, Math.min(x1, k.x)); if (k.z > b.z1 - R) k.z = b.z1 - R;
      if (!zewn && !k.wolna && k.y < 8 && k.z < b.z0 + R) k.z = Math.max(k.z, Math.min(b.z0 + R, k.pz + 0.5)); if (k.z < b.z0 - 95) k.z = b.z0 - 95; // only pushed balls roll out of the pit
    }
  }
  let naj = 0; for (const k of l) { k.vx = (k.x - k.px) / dt; k.vz = (k.z - k.pz) / dt; let vy = (k.y - k.py) / dt; if (k.y === 0 && k.vy < -45) vy = -0.42 * k.vy; k.vy = vy; const v = Math.hypot(k.vx, k.vy, k.vz), t = (v > najszybciej ? najszybciej / v : 1) * traci * (k.y < 0.1 ? Math.exp(-2.4 * dt) : 1); k.vx *= t; k.vy *= t; k.vz *= t; if (v < 9 && !k.wolna) { const h = 0.8; k.vx *= h; k.vy *= h; k.vz *= h; } naj = Math.max(naj, v); } return naj;
}

// The gun follows the car with a laser dot and then fires a long burst like a machine gun. Every dart really flies: it hits, bounces off and stays on the route.
const wStrefie = (p, g, luz = 0) => { const q = g.strefa; return p.x > q.x0 - luz && p.x < q.x1 + luz && p.z > q.z0 - luz && p.z < q.z1 + luz && p.y > q.y0 && p.y < q.y1 && !(Math.hypot(p.x - g.x, p.z - g.z) > (q.zasieg ?? 999)); };
function pistolet(s, n, o, g, zawodnicy, dt, latwo, zglos) {
  const L = STRZALKI; o.czas -= dt; const wPolu = ({ p }) => !p.nietykalny && !p.petla && !p.upadek && wStrefie(p, g);
  // It aims where the car will be by the time the dart arrives. It leads a turning car along an arc and a jumping one along its flight path.
  const przewidz = ({ p }, t) => { const w = Math.max(-2.5, Math.min(2.5, o.skret ?? 0)) * t / 2, c = Math.cos(w), q = Math.sin(w); return { x: p.x + (p.vx * c + p.vz * q) * t, z: p.z + (p.vz * c - p.vx * q) * t, y: p.wLocie ? Math.max(p.y - 40, p.y + p.vy * t - 0.5 * CIAZENIE * t * t) : p.y }; }, LUFA = 15;
  if (o.kto) o.skret = (o.skret ?? 0) + ((o.kto.p.obrot || 0) - (o.skret ?? 0)) * Math.min(1, 10 * dt); // smoothed turn, because hits jerk the car
  if (o.faza === 'czeka' && o.czas <= 0) { const cele = zawodnicy.filter((z) => wPolu(z) && !(o.oszczedza?.get(z) > n.czas)); if (cele.length && g.szansa && s.los() > g.szansa[latwo ? 1 : 0]) o.czas = 2.2; /* lets it pass this time */ else if (cele.length) { o.kto = cele[Math.floor(s.los() * cele.length)]; o.faza = 'celuje'; o.czas = L.celuje; if (g.szansa) (o.oszczedza ??= new Map()).set(o.kto, n.czas + L.oszczedza); zglos('laser', { x: g.x, y: g.y, z: g.z }, o.kto); } }
  if (o.faza === 'celuje') {
    const { p } = o.kto; if (o.czas > L.zamraza && !p.upadek) o.cel = przewidz(o.kto, o.czas + Math.hypot(p.x - g.x, p.z - g.z) / L.predkosc);
    if (o.czas <= 0) { o.faza = 'seria'; o.zostalo = Math.round((latwo ? L.seriaLatwo : L.seria) * (g.seria ?? 1) * (g.seria ? 0.7 + 0.6 * s.los() : 1)); o.czas = 0; o.blad = null; }
  }
  if (o.faza === 'seria' && o.czas <= 0) {
    const q = o.kto.p.upadek ? o.cel : przewidz(o.kto, Math.max(0.05, (Math.hypot(o.kto.p.x - g.x, o.kto.p.z - g.z) - LUFA) / L.predkosc) + 0.02), r = latwo ? L.rozrzutLatwo : L.rozrzut; o.blad ??= { x: o.cel.x - q.x, z: o.cel.z - q.z }; o.cel = { x: q.x + o.blad.x, z: q.z + o.blad.z, y: q.y }; o.blad.x *= L.dociaga; o.blad.z *= L.dociaga; o.zostalo--; // the burst follows the car and quickly corrects the first error
    const cel = { x: o.cel.x + (s.los() - 0.5) * 2 * r, z: o.cel.z + (s.los() - 0.5) * 2 * r }, dx = cel.x - g.x, dz = cel.z - g.z, d = Math.hypot(dx, dz) || 1, t = Math.max(0.05, (d - LUFA) / L.predkosc);
    const nowa = { x: g.x + (dx / d) * LUFA, y: g.y, z: g.z + (dz / d) * LUFA, vx: (dx / d) * L.predkosc, vz: (dz / d) * L.predkosc, vy: (o.cel.y + 2.1 - g.y) / t + 30.5 * t, kat: Math.atan2(dx, dz), leci: true, tocz: 0, obr: 0, cel: o.kto.p, dokreca: latwo ? 0 : L.dokreca };
    if (!wolnyStrzal(nowa, d - LUFA, n.pociagi.flatMap((_, i) => czesciSkladu(n, i))) && (o.zaslania = (o.zaslania ?? 0) + 1) < 14) { o.zostalo++; o.czas = 0.05; return; } // the car hid behind an obstacle: the gun waits a moment, following with the barrel
    if (o.zaslania >= 14) { o.zaslania = 0; o.zostalo = 0; o.faza = 'czeka'; o.cel = null; o.czas = 0.5; return; } o.zaslania = 0;
    n.strzalki.push(nowa); if (n.strzalki.length > L.najwiecej) n.strzalki.shift();
    zglos('strzal', { x: g.x, y: g.y, z: g.z, blisko: o.kto === zawodnicy[0] }); o.odrzut = n.czas;
    o.czas = L.co; if (o.kto.p.upadek || o.kto.p.petla || o.kto.p.nietykalny || (!g.strefa.zasieg && !wStrefie(o.kto.p, g, 60))) o.zostalo = 0; if (!o.zostalo) { o.faza = 'czeka'; o.cel = null; o.czas = miedzy(s.los, latwo ? L.przerwaLatwo : L.przerwa); }
  }
}
// What stops darts: everything a car bounces off, plus furniture, trains and railway viaducts.
const wPoblizu = (x0, z0, x1, z1, luz) => KOLIZJE.filter((c) => { const g = (c.r ?? Math.hypot(c.a, c.b) / 2) + luz, dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((c.x - x0) * dx + (c.z - z0) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x0 + dx * t - c.x, z0 + dz * t - c.z) < g; });
const wPrzedmiocie = (c, x, y, z) => (c.pochyla ? naPoziomie(c, y, x, z) : y > c.y - 0.5 && y < c.y + (c.wys ?? 5) + 0.4);
const mosty = new Map(); // points of the rails raised above the floor
const wiadukty = () => { if (!mosty.has(TOR.kolej)) mosty.set(TOR.kolej, TOR.kolej.flatMap((_, nr) => torKolejki(nr).p.filter((q) => q.y > 3))); return mosty.get(TOR.kolej); };
const CO = 1.4; // every how many cm we check whether a dart has hit something
// Whether nothing stands between the barrel and the car. The gun does not waste darts on a bank or furniture.
function wolnyStrzal(k, dal, sklady) {
  const v = Math.hypot(k.vx, k.vz), ile = Math.floor(Math.max(0, dal - 5) / 2), t1 = dal / v, blisko = wPoblizu(k.x, k.z, k.x + k.vx * t1, k.z + k.vz * t1, 1).filter((c) => !c.statyw); const tory = wiadukty(); let x = k.x, y = k.y, z = k.z, vy = k.vy; const dt = 2 / v;
  for (let i = 0; i < ile; i++) { vy -= 60 * dt; x += k.vx * dt; y += vy * dt; z += k.vz * dt; if (blisko.some((c) => wPrzedmiocie(c, x, y, z) && styk({ x, z }, c, 0.8).wejscie > 0)) return false; if (y > 2.5 && tory.some((q) => Math.abs(y - q.y + 0.4) < 1.6 && Math.hypot(x - q.x, z - q.z) < 3.4)) return false; if (i * 2 < dal - 14 && sklady.some((c) => y > c.y - 1 && y < c.y + c.wys && styk({ x, z }, c, 0.8).wejscie > 0)) return false; }
  return true;
}
function strzalka(k, zawodnicy, dt, zglos, sklady) {
  const L = STRZALKI, pol = L.dl / 2, x0 = k.x, z0 = k.z;
  for (const z of zawodnicy) {
    const { p } = z; if (p.petla) continue; const bx = k.x - (k.leci ? k.vx * dt : 0), bz = k.z - (k.leci ? k.vz * dt : 0), ex = k.x - bx, ez = k.z - bz, q = Math.max(0, Math.min(1, ((p.x - bx) * ex + (p.z - bz) * ez) / (ex * ex + ez * ez || 1))), sx = bx + ex * q, sz = bz + ez * q, sy = k.y - (k.leci ? k.vy * dt * (1 - q) : 0), blisko = Math.hypot(p.x - sx, p.z - sz); // a fast dart covers over ten cm in a step, so the whole stretch counts
    if (Math.abs(p.y + 1.2 - sy) > 3 || blisko > 9) continue;
    if (k.leci) { // a speeding dart nudges the car and bounces off the body
      if (blisko > 4.6 || p.nietykalny) continue; const v = Math.hypot(k.vx, k.vz) || 1; k.leci = false; k.x = sx; k.z = sz; k.y = sy;
      if (!p.poStrzale) { p.poStrzale = p.wLocie || p.pod?.typ === 'most' ? L.odpornyWLocie : L.odporny; if (!p.wLocie) p.poPiance = L.slizg; p.vx = p.vx * 0.95 + (k.vx / v) * L.pcha; p.vz = p.vz * 0.95 + (k.vz / v) * L.pcha; p.obrot += L.obraca * Math.sign(Math.sin(k.x * 7 + k.z)); zglos(p.poSerii ? 'strzalkaOdbita' : 'trafienie', { lot: p.wLocie, x: p.x, y: p.y, z: p.z }, z); p.poSerii = 0.9; }
      k.vx *= -0.22; k.vz *= -0.22; k.vy = 34; k.obr = 14; continue;
    }
    for (const os of kolaAutka(p)) { // a lying dart pops out from under the wheels
      const dx = k.x - os.x, dz = k.z - os.z, wzdluz = Math.max(-pol, Math.min(pol, -(dx * Math.sin(k.kat) + dz * Math.cos(k.kat)))), ex = dx + Math.sin(k.kat) * wzdluz, ez = dz + Math.cos(k.kat) * wzdluz, d = Math.hypot(ex, ez) || 1; if (d > PROMIEN + 0.6) continue;
      const v = Math.hypot(p.vx, p.vz); k.x += (ex / d) * (PROMIEN + 0.7 - d); k.z += (ez / d) * (PROMIEN + 0.7 - d); k.vx = p.vx * 0.6 + (ex / d) * v * 0.6; k.vz = p.vz * 0.6 + (ez / d) * v * 0.6; k.lezy = false; if (v > 20 && !k.vy) { k.vy = 12 + v * 0.35; k.obr = 9 * Math.sign(Math.sin(k.x * 3)); if (!p.naKulkach) { p.naKulkach = 0.14; p.obrot += 0.5 * Math.sign(Math.sin(k.x * 7)); zglos('strzalkaOdbita', {}, z); } }
    }
  }
  const v = Math.hypot(k.vx, k.vz); if (!v && k.lezy) return;
  if (k.leci && k.dokreca && !k.cel.upadek) { // the foam turns slightly after the car in flight, so it also hits when the car accelerates or turns
    const t = Math.hypot(k.cel.x - k.x, k.cel.z - k.z) / v, chce = Math.atan2(k.cel.x + k.cel.vx * t - k.x, k.cel.z + k.cel.vz * t - k.z), ma = Math.atan2(k.vx, k.vz), r = Math.atan2(Math.sin(chce - ma), Math.cos(chce - ma)); if (Math.abs(r) < 0.5) { k.kat = ma + Math.max(-k.dokreca * dt, Math.min(k.dokreca * dt, r)); k.vx = Math.sin(k.kat) * v; k.vz = Math.cos(k.kat) * v; }
  }
  k.wiek = (k.wiek ?? 0) + dt; k.kat += k.obr * dt; k.tocz += v * dt;
  const ile = Math.max(1, Math.ceil((v * dt) / CO)), blisko = wPoblizu(k.x, k.z, k.x + k.vx * dt, k.z + k.vz * dt, 3).filter((c) => !(c.statyw && k.wiek < 0.15)), h = dt / ile; // short steps, so as not to skip a thin bank
  const odskok = (nx, nz, wejscie, ux = 0, uz = 0) => { k.x += nx * wejscie; k.z += nz * wejscie; const vn = (k.vx - ux) * nx + (k.vz - uz) * nz; if (vn < 0) { k.vx -= 1.4 * vn * nx; k.vz -= 1.4 * vn * nz; if (k.leci) { k.leci = false; k.vx *= 0.4; k.vz *= 0.4; k.obr = 9; } } };
  for (let i = 0; i < ile; i++) {
    k.vy -= (k.leci ? 60 : 180) * h; k.x += k.vx * h; k.z += k.vz * h; k.y += k.vy * h;
    for (const c of blisko) { if (!wPrzedmiocie(c, k.x, k.y, k.z)) continue; const w = styk(k, c, 0.8); if (w.wejscie > 0) odskok(w.nx, w.nz, Math.min(w.wejscie, 3)); }
    for (const c of sklady) { if (k.y < c.y - 1 || k.y > c.y + c.wys || Math.hypot(k.x - c.x, k.z - c.z) > 9) continue; const w = styk(k, c, 0.8); if (w.wejscie > 0) odskok(w.nx, w.nz, w.wejscie, Math.sin(c.kat) * c.v, Math.cos(c.kat) * c.v); }
    if (k.y > 2.5) for (const q of wiadukty()) if (Math.abs(k.y - q.y + 0.4) < 1.2 && Math.hypot(k.x - q.x, k.z - q.z) < 3.2) { const d = Math.hypot(k.vx, k.vz) || 1; if (k.leci) odskok(-k.vx / d, -k.vz / d, 1); break; }
  }
  const pod = podpora(k.x, k.z, k.y + 0.6), most = pod?.pow.typ === 'most', ziemia = Math.min(pod?.h ?? 0, k.y + 1) + 0.68; k.lezy = false; // a dart stays on the castle and on the board too
  if (most) { const h = (o) => podpora(k.x + o, k.z, k.y + 3)?.h ?? 0; k.vx -= Math.max(-2, Math.min(2, (h(1) - h(-1)) / 2)) * 160 * dt; } // slides off a raised leaf
  if (k.y <= ziemia) { k.y = ziemia; if (k.leci) { k.leci = false; k.vx *= 0.35; k.vz *= 0.35; k.obr = 8 * Math.sin(k.x); } k.vy = k.vy < -14 ? -k.vy * 0.42 : 0; k.vx *= 0.9; k.vz *= 0.9; k.obr *= 0.75; const t = Math.exp(-2.2 * dt); k.vx *= t; k.vz *= t; if (Math.hypot(k.vx, k.vz) < 1.5 && !k.vy && !most) { k.vx = k.vz = k.obr = 0; k.lezy = true; } }
  // A wheel can press a dart into a bank. It then stays on its side and bounces off.
  for (const c of KOLIZJE) { if (c.typ !== 'barierka' || c.pochyla || Math.hypot(c.x - k.x, c.z - k.z) > c.b / 2 + 8 || k.y < (c.y ?? 0) - 0.5 || k.y > (c.y ?? 0) + c.wys) continue; const C = Math.cos(c.kat), S = Math.sin(c.kat), a0 = (x0 - c.x) * C - (z0 - c.z) * S, a1 = (k.x - c.x) * C - (k.z - c.z) * S, b1 = (k.x - c.x) * S + (k.z - c.z) * C; if (a0 * a1 < 0 && Math.abs(b1) < c.b / 2) { k.x = x0; k.z = z0; const vn = k.vx * C - k.vz * S; k.vx -= 1.3 * vn * C; k.vz += 1.3 * vn * S; k.leci = false; } }
  k.x = Math.max(2, Math.min(TOR.pokoj.x - 2, k.x)); k.z = Math.max(2, Math.min(TOR.pokoj.z - 2, k.z));
}

function cymbalki(s, n, zawodnicy, zglos) {
  for (const z of zawodnicy) {
    const { p } = z; if (p.pod?.typ !== 'klawisze' || p.wLocie) { p.klawisz = null; continue; }
    const ILE = 15, nr = Math.max(0, Math.min(ILE - 1, Math.floor((lokalnie(p.pod, p.x, p.z).lx / p.pod.a + 0.5) * ILE))); if (nr !== p.klawisz) { p.klawisz = nr; n.klawisze[nr] = s.czas; zglos('klawisz', { nr: nr + 5 }, z); }
  }
}

// ---------- Racing strips: two launchers, each with its own loop and a jump into the pool. The same samples guide the car and draw the plastic strip.
const przebiegi = new Map();
export function torWyscigowy(nr) {
  const l = TOR.petle[nr]; if (przebiegi.has(l)) return przebiegi.get(l);
  const ZACHOD = -Math.PI / 2, rozbieg = []; for (let x = l.wjazd; x > l.x; x -= 2) rozbieg.push({ x, y: 0, z: l.z, kat: ZACHOD, pochyl: 0, beczka: 0 });
  for (let i = 0; i <= 96; i++) { const a = (i / 96) * 2 * Math.PI; rozbieg.push({ x: l.x - l.r * Math.sin(a), y: l.r * (1 - Math.cos(a)), z: l.z - l.przesun * (1 - Math.cos(a / 2)) / 2, kat: ZACHOD, pochyl: a, beczka: 0, wPetli: true }); }
  const g = [], p = l.nitka; for (let i = 0; i + 1 < p.length; i++) { const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]], ile = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 2); for (let k = 0; k < ile; k++) { const t = k / ile, f = (o) => 0.5 * (2 * b[o] + (c[o] - a[o]) * t + (2 * a[o] - 5 * b[o] + 4 * c[o] - d[o]) * t * t + (3 * b[o] - a[o] - 3 * c[o] + d[o]) * t ** 3); g.push({ x: f(0), z: f(1), y: Math.max(0, f(2)) }); } } { const [x, z, y] = p.at(-1); g.push({ x, y, z }); }
  g.forEach((q, i) => { const a = g[Math.max(0, i - 1)], b = g[Math.min(g.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.kat = Math.atan2(b.x - a.x, b.z - a.z); q.pochyl = 2 * Math.PI + Math.atan2(b.y - a.y, d); });
  g.forEach((q, i) => { const a = g[Math.max(0, i - 5)], b = g[Math.min(g.length - 1, i + 5)], ds = Math.hypot(b.x - a.x, b.z - a.z) || 1; q.beczka = Math.max(-0.62, Math.min(0.62, (-kat(b.kat - a.kat) / ds) * 24)) * Math.min(1, i / 8, (g.length - 1 - i) / 8); });
  for (let k = 0; k < 3; k++) { const b = g.map((_, i) => { let u = 0; for (let j = -4; j <= 4; j++) u += g[Math.max(0, Math.min(g.length - 1, i + j))].beczka; return u / 9; }); g.forEach((q, i) => { q.beczka = b[i] * Math.min(1, i / 4, (g.length - 1 - i) / 4); }); } // gentle entry into the banking
  const w = [...rozbieg, ...g.slice(1)]; let s = 0; w.forEach((q, i) => { if (i) s += Math.hypot(q.x - w[i - 1].x, q.y - w[i - 1].y, q.z - w[i - 1].z); q.s = s; }); przebiegi.set(l, w); return w;
}
const naDrodze = (g, s) => { let a = 0, b = g.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (g[m].s <= s) a = m; else b = m; } const p = g[a], q = g[b], t = Math.max(0, Math.min(1, (s - p.s) / (q.s - p.s || 1))), m = (o) => p[o] + (q[o] - p[o]) * t; return { x: m('x'), y: m('y'), z: m('z'), kat: p.kat + kat(q.kat - p.kat) * t, pochyl: m('pochyl'), beczka: m('beczka') }; };
// Returns true when the car drives along the racing strip by itself in this step.
export function wPetli(p, dt, zglos) {
  if (!p.petla) {
    if (p.wLocie || p.y > 3) return false; const nr = TOR.petle.findIndex((w) => p.x <= w.wjazd && p.x > w.koniec && Math.abs(p.z - w.z) < w.pol); if (nr < 0) return false; const w = TOR.petle[nr];
    p.petla = { nr, s: Math.max(0, w.wjazd - p.x), e: Math.max(-3, Math.min(3, p.z - w.z)), v: PETLA.start }; p.nietykalny = 0; zglos('wyrzutnia', { nr, x: p.x, y: 0, z: p.z });
  }
  const o = p.petla, w = TOR.petle[o.nr], g = torWyscigowy(o.nr), doPetli = w.wjazd - w.x, przed = o.s; o.v = Math.sqrt(Math.max(w.najmniej ** 2, PETLA.start ** 2 - 2 * PETLA.ciaz * p.y)); o.s += o.v * dt;
  if (przed <= doPetli && o.s > doPetli) zglos('petla', { ile: 1 });
  if (o.s >= g.at(-1).s) { // end of the strip: a flight straight into the pool
    const q = g.at(-1); Object.assign(p, { petla: null, zPetli: true, x: q.x, y: q.y, z: q.z, kat: q.kat, vx: Math.sin(q.kat) * PETLA.wyskok, vz: Math.cos(q.kat) * PETLA.wyskok, predkosc: PETLA.wyskok, obrot: 0, beczka: 0, pochyl: 0.25, wLocie: true, odbicie: 10, vy: PETLA.wGore, pod: null, naKulkach: 0 }); zglos('wyskok', { x: q.x, y: q.y, z: q.z }); return true;
  }
  const q = naDrodze(g, o.s); if (o.s > doPetli) o.e *= Math.exp(-1.5 * dt);
  p.obrot = p.poslizg = 0; p.kola = 0; p.wLocie = false; p.hamuje = false; p.grunt = null; p.pod = null;
  p.x = q.x + Math.cos(q.kat) * o.e; p.z = q.z - Math.sin(q.kat) * o.e; p.y = q.y + Math.sin(q.beczka) * o.e; p.kat += kat(q.kat - p.kat) * Math.min(1, 24 * dt); p.pochyl = q.pochyl >= 2 * Math.PI ? q.pochyl - 2 * Math.PI : q.pochyl; p.beczka = q.beczka;
  const v = o.v * Math.cos(q.pochyl); p.vx = Math.sin(q.kat) * v; p.vz = Math.cos(q.kat) * v; p.predkosc = o.v; return true;
}
