// Living room surprises, no drawing: soundbar, cables, the cat's tail, candles with wax and playing keys.
// Each gives a warning first: the speaker trembles or the tip of the tail twitches before anything happens.
import { TOR, lokalnie } from './track.js';
import { POZIOMY } from './rivals.js';
import { PODLOZA_SILOWNI, nowySprzet, krokSprzetu } from './gymEquipment.js';
import { PODLOZA_POKOJU, noweZabawki, krokZabawek, podlozePokoju } from './toys.js';
import { kolaAutka, odbij, PROMIEN } from './obstacles.js';

export const BAS = { drzy: 1, przerwa: [4, 9], przerwaLatwo: [7, 12], mocny: 0.45, slabo: 38, mocno: 46, podrzut: 24, fala: 0.5 };
export const OGON = { drga: 1, zamiata: 3, przerwa: [4, 7.5], hak: -3.1, pcha: 60 }; // hak = how strongly the tip curls towards the cat (radians), pcha = top speed of the sweep
export const LAPA = { szykuje: 0.65, macha: 0.45, lezy: 1.5, cofa: 0.65, przerwa: [4, 8], przerwaLatwo: [8, 13], pchnie: 34, pcha: 60, szansa: 0.75, zauwaza: 62 };
export const KLAWISZY = 24;
const WOSK = { klei: 13, razem: 17, przesuniecie: 5.5 }; // seconds: how long it sticks, after how long it drips again
const KABEL = { zwalnia: 0.93, podrzut: 12, przerwa: 0.35 };
const miedzy = (los, [a, b]) => a + (b - a) * los();

// The surface depends on what the car drives on, not on spills.
export const PODLOZA = {
  koc: { opor: 0.9, przyczepnosc: 0.95, drgania: 0.3 }, sofa: { opor: 0.4, przyczepnosc: 0.92, drgania: 0 }, poduszka: { opor: 0.6, przyczepnosc: 0.92, drgania: 0 },
  dywan: { opor: 0.2, przyczepnosc: 1, drgania: 0.15, sztywno: 0.82 }, // the thick pile brakes a little and keeps the wheels straight
  posadzka: { szybko: 1.06 }, ksiazki: { szybko: 1.06 }, skocznia: { szybko: 1.06 }, pomost: { szybko: 1.06 }, schody: { szybko: 1.06 }, stopien: { szybko: 1.06 }, atlasy: { szybko: 1.06 }, magazyny: { szybko: 1.06 }, // smooth and fast
  deskorolka: { przyczepnosc: 1, drgania: 0.7 }, // sandpaper
  ...Object.fromEntries(['komoda', 'rtv', 'parapet', 'stolik', 'regal'].map((t) => [t, { przyczepnosc: 0.86 }])), // varnished wood
  otwarta: { opor: 0.5, przyczepnosc: 0.8, drgania: 1.8 }, // the pages ripple under the wheels
};
export function naPodlozu(grunt, typ) {
  const w = TOR.salon ? PODLOZA[typ] : TOR.silownia ? PODLOZA_SILOWNI[typ] : TOR.pokojZabaw ? PODLOZA_POKOJU[typ] : null; if (!w) return grunt;
  return { ...grunt, typ: grunt.typ ?? w.typ ?? null, przyczepnosc: Math.min(grunt.przyczepnosc, w.przyczepnosc ?? 1), opor: Math.max(grunt.opor, w.opor ?? 0), drgania: Math.max(grunt.drgania, w.drgania ?? 0), szybko: w.szybko, sztywno: w.sztywno, trzyma: w.trzyma };
}

// What the car stands on. The rug lies on the parquet and has no height of its own.
export function podlozePod(p) {
  if (TOR.pokojZabaw) return podlozePokoju(p);
  const d = TOR.dywan, typ = p.pod?.typ; return typ === 'posadzka' && d && p.x > d.x0 && p.x < d.x1 && p.z > d.z0 && p.z < d.z1 ? 'dywan' : typ;
}
const SPI_HAK = -0.35;
const wysStolika = () => TOR.powierzchnie.find((p) => p.typ === 'stolik').y;
export function noweNiespodzianki(los) {
  if (TOR.silownia) return nowySprzet(los);
  if (TOR.pokojZabaw) return noweZabawki(los);
  if (!TOR.salon) return null;
  return { bas: { faza: 'cisza', czas: miedzy(los, BAS.przerwa), nr: 0, mocny: false }, ogon: { faza: 'spi', czas: miedzy(los, OGON.przerwa), kat: TOR.kot.ogon.spi, hak: SPI_HAK }, lapa: { faza: 'czeka', czas: miedzy(los, LAPA.przerwa), trafil: null }, kotPatrzy: -9, klawisze: Array(KLAWISZY).fill(-9) };
}
export const noweKrople = () => (TOR.swiece ?? []).map((s, i) => ({ typ: 'wosk', x: s.wosk[0], z: s.wosk[1], y: wysStolika(), rx: 6.5, rz: 5, moc: 1, od: -WOSK.przesuniecie * i, nowa: true, swieca: i }));

// The tail is a row of balls from base to tip. hak curls it more and more towards the tip.
export function kulkiOgona({ ogon }) {
  const o = TOR.kot.ogon, ile = 9, wynik = []; let x = o.x, z = o.z;
  for (let i = 1; i <= ile; i++) { const k = ogon.kat + ogon.hak * (i / ile) ** 1.6 + (ogon.faza === 'drga' ? 0.06 * i * Math.sin(ogon.czas * 26) : 0); x += (Math.sin(k) * o.dl) / ile; z += (Math.cos(k) * o.dl) / ile; wynik.push({ x, z, y: TOR.kot.y, r: 2.3 - 0.06 * i }); }
  return wynik;
}
const plynnie = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const przytnij = (vx, vz, ile) => { const v = Math.hypot(vx, vz), k = v > ile ? ile / v : 1; return [vx * k, vz * k]; };

// zawodnicy: player and rivals. zglos(typ, dane, zawodnik) adds an event.
export function krokNiespodzianek(s, zawodnicy, dt, zglos) {
  if (TOR.silownia) { krokSprzetu(s, zawodnicy, dt, zglos); return; }
  if (TOR.pokojZabaw) { krokZabawek(s, zawodnicy, dt, zglos); return; }
  const n = s.niespodzianki, wGrze = zawodnicy.filter(({ p }) => !p.upadek);
  soundbar(s, n.bas, wGrze, dt, zglos); ogon(s, n, wGrze, dt, zglos); lapa(s, n, wGrze, dt, zglos); wosk(s);
  for (const z of wGrze) {
    const { p } = z;
    if (p.pod?.typ === 'klawisze' && !p.wLocie) {
      const nr = Math.max(0, Math.min(KLAWISZY - 1, Math.floor((lokalnie(p.pod, p.x, p.z).lz / p.pod.b + 0.5) * KLAWISZY)));
      if (nr !== p.klawisz) { p.klawisz = nr; n.klawisze[nr] = s.czas; zglos('klawisz', { nr }, z); }
    } else p.klawisz = null;
    kable(p, dt, () => zglos('kabel', {}, z));
  }
}

function soundbar(s, b, zawodnicy, dt, zglos) {
  const g = TOR.soundbar;
  if ((b.czas -= dt) > 0) return;
  if (b.faza === 'cisza') { b.faza = 'drzy'; b.czas = BAS.drzy; b.nr = Math.floor(s.los() * g.glosniki.length); b.mocny = s.los() < BAS.mocny; zglos('zapowiedz', { x: g.glosniki[b.nr], y: g.y, z: g.z, blisko: Math.abs(s.p.y - g.y) < 3 && Math.abs(s.p.x - 286) < 90 && s.p.z < 60 }); return; }
  if (b.faza === 'drzy') {
    b.faza = 'huk'; b.czas = BAS.fala; const x = g.glosniki[b.nr]; zglos('bas', { x, y: g.y, z: g.z, mocny: b.mocny });
    for (const { p } of zawodnicy) {
      if (p.nietykalny || Math.abs(p.y - g.y) > 4 || Math.abs(p.x - x) > g.zasieg || p.z < g.z || p.z > g.do) continue;
      const sila = 1 - 0.4 * (Math.abs(p.x - x) / g.zasieg); p.vz += (b.mocny ? BAS.mocno : BAS.slabo) * sila; p.vx += Math.sign(p.x - x) * 6; p.obrot += (p.x - x) * 0.04;
      if (b.mocny && !p.wLocie) { p.wLocie = true; p.odbicie = p.y; p.vy = BAS.podrzut * sila; p.y += 0.3; }
    }
    return;
  }
  b.faza = 'cisza'; b.czas = miedzy(s.los, s.poziom === POZIOMY.latwy ? BAS.przerwaLatwo : BAS.przerwa);
}

// The tail slides out across the whole route, curls its tip behind the cars and pulls them towards the cat. Then it goes back.
function ogon(s, n, zawodnicy, dt, zglos) {
  const o = n.ogon, { spi, zamiata } = TOR.kot.ogon, bylo = o.kulki ?? kulkiOgona(n); o.czas -= dt;
  if (o.czas <= 0) {
    if (o.faza === 'spi') { if (n.lapa.faza !== 'czeka') return; o.faza = 'drga'; o.czas = OGON.drga; } // the tail and the paw do not attack together
    else if (o.faza === 'drga') { o.faza = 'zamiata'; o.czas = OGON.zamiata; zglos('ogon', { x: TOR.kot.ogon.x, y: TOR.kot.y, z: TOR.kot.ogon.z }); } else { o.faza = 'spi'; o.czas = miedzy(s.los, OGON.przerwa); }
  }
  const t = o.faza === 'zamiata' ? 1 - Math.max(0, o.czas) / OGON.zamiata : 0, wroc = plynnie(0.78, 1, t);
  o.kat = spi + (zamiata - spi) * plynnie(0, 0.32, t) * (1 - wroc); o.hak = SPI_HAK + (OGON.hak - SPI_HAK) * plynnie(0.26, 0.76, t) * (1 - wroc);
  const kulki = o.kulki = kulkiOgona(n);
  for (const z of zawodnicy) {
    const { p } = z; if (p.nietykalny || Math.abs(p.y - TOR.kot.y) > 3) continue;
    let trafiony = false;
    kulki.forEach((k, nr) => { for (const i of [0, 1]) {
      const os = kolaAutka(p)[i], dx = os.x - k.x, dz = os.z - k.z, d = Math.hypot(dx, dz) || 1, wejscie = k.r + PROMIEN - d; if (wejscie <= 0) continue;
      odbij(p, os, dx / d, dz / d, Math.min(wejscie, 0.9), ...przytnij((k.x - bylo[nr].x) / dt, (k.z - bylo[nr].z) / dt, OGON.pcha), 1); trafiony = true;
    } });
    if (trafiony && o.faza === 'zamiata' && s.czas - n.kotPatrzy > 2) { n.kotPatrzy = s.czas; zglos('zgarniecie', {}, z); }
  }
}

// Paw: the cat notices an approaching car, raises the paw, swats and leaves it across the route for a moment.
// bark = where it comes from, x and z = middle of the paw. wysun = 0 hidden, 1 fully out. unies = 1 raised, 0 on the sofa.
export function gdzieLapa({ lapa }) {
  const { x, z, dl } = TOR.kot.lapa, f = lapa.faza;
  let wysun = 0, bok = 0, unies = 0;
  if (f === 'szykuje') { // raises the paw and swings it to the side
    const k = plynnie(0, 0.5, LAPA.szykuje - lapa.czas); wysun = 0.12 * k; bok = 10 * k; unies = k;
  } else if (f === 'macha') { // reaches over the top, drops faster and faster, then after the swat sweeps and slows down
    const t = 1 - Math.max(0, lapa.czas) / LAPA.macha, opada = Math.max(0, Math.min(1, (t - 0.1) / 0.32)), zgarnia = Math.max(0, Math.min(1, (t - 0.28) / 0.72));
    wysun = 0.12 + 0.88 * plynnie(0, 0.42, t); unies = 1 - opada * opada; bok = 10 - 18 * (1 - (1 - zgarnia) ** 2);
  } else if (f === 'lezy') { wysun = 1; bok = -8; } else if (f === 'cofa') { // lifts it slightly and tucks it underneath
    const t = Math.max(0, lapa.czas) / LAPA.cofa; wysun = plynnie(0, 1, t); bok = -8 * wysun; unies = 0.3 * Math.sin(Math.PI * t);
  }
  return { x: x - 6 + bok, z: z - 3 - dl * wysun, bark: { x: x - 6, z: z + 5 }, r: 4.3, wysun, unies };
}
function lapa(s, n, zawodnicy, dt, zglos) {
  const l = n.lapa, k = TOR.kot, bylo = gdzieLapa(n); l.czas -= dt;
  if (l.faza === 'czeka') {
    if (l.czas > 0 || n.ogon.faza !== 'spi') return;
    const cel = zawodnicy.find(({ p }) => Math.abs(p.y - k.y) < 3 && !p.nietykalny && p.vx < -15 && p.x > k.lapa.x + 20 && p.x < k.lapa.x + LAPA.zauwaza && p.z > 355);
    if (cel && s.los() > LAPA.szansa) { l.czas = 2.5; return; } // cannot be bothered this time
    if (cel) { l.faza = 'szykuje'; l.czas = LAPA.szykuje; l.trafieni = []; l.cel = cel; n.kotPatrzy = s.czas; zglos('lapaWGorze', {}, cel); }
    return;
  }
  if (l.faza === 'szykuje' && l.czas < 0.15) { const { p } = l.cel, d = p.x - k.lapa.x; l.czas = d > 4 - p.vx * 0.12 && d < LAPA.zauwaza && l.czas > -1.2 ? l.czas : 0; if (l.czas) return; } // waits until a car comes closer
  if (l.czas <= 0) {
    const dalej = { szykuje: 'macha', macha: 'lezy', lezy: 'cofa', cofa: 'czeka' }[l.faza]; l.faza = dalej;
    l.czas = dalej === 'czeka' ? miedzy(s.los, s.poziom === POZIOMY.latwy ? LAPA.przerwaLatwo : LAPA.przerwa) : LAPA[dalej]; return;
  }
  const g = gdzieLapa(n); if (g.unies > 0.6 || !g.wysun) return;
  // The whole extended part is solid: from shoulder to toes. When moving, it drags cars along.
  const ax = g.bark.x, az = g.bark.z, bx = g.x - ax, bz = g.z - az, dd = bx * bx + bz * bz;
  for (const z of zawodnicy) {
    const { p } = z; if (p.nietykalny || p.y > k.y + 5 || p.y < k.y - 2) continue;
    let trafiony = false;
    for (const i of [0, 1]) {
      const os = kolaAutka(p)[i], t = Math.max(0, Math.min(1, ((os.x - ax) * bx + (os.z - az) * bz) / dd)), dx = os.x - ax - bx * t, dz = os.z - az - bz * t, d = Math.hypot(dx, dz) || 1, wejscie = g.r - 0.8 * (1 - t) + PROMIEN - d; if (wejscie <= 0) continue;
      odbij(p, os, dx / d, dz / d, Math.min(wejscie, 2), ...przytnij(((g.x - bylo.x) / dt) * t, ((g.z - bylo.z) / dt) * t, LAPA.pcha), 1.1); trafiony = true;
    }
    if (!trafiony || l.trafieni.includes(p)) continue;
    l.trafieni.push(p); if (l.faza !== 'macha') { zglos('lapaBlokuje', {}, z); continue; }
    p.vz -= LAPA.pchnie; p.vx -= 14; p.obrot += 3; p.wstrzas = 9; zglos('lapa', { x: p.x, y: p.y, z: p.z }, z);
  }
}

export function kotUderzony(s, z, zglos) { // the car drove into the cat itself
  const n = s.niespodzianki, { p } = z, k = TOR.kot;
  if (!n || !k || Math.abs(p.y - k.y) > 3 || s.czas - n.kotPatrzy < 2 || Math.abs(p.x - k.x) > k.a / 2 + 5 || Math.abs(p.z - k.z) > k.b / 2 + 5) return;
  n.kotPatrzy = s.czas; zglos('kot');
}

function wosk(s) {
  for (const q of s.plamy) if (q.swieca !== undefined) {
    const t = s.czas - q.od; if (t > WOSK.razem) { q.od = s.czas; q.typ = 'wosk'; } else if (t > WOSK.klei) q.typ = 'woskTwardy';
  }
}

// A cable bumps the car when its middle crosses the wire.
function kable(p, dt, zglos) {
  p.poKablu = Math.max(0, (p.poKablu ?? 0) - dt);
  const x = p.x, z = p.z, stad = p.przedtem; p.przedtem = { x, z };
  if (!stad || p.wLocie || p.nietykalny || p.poKablu || Math.hypot(x - stad.x, z - stad.z) > 6) return;
  for (const [x0, z0, x1, z1, y] of TOR.kable) {
    if (Math.abs(p.y - y) > 1.5) continue;
    const strona = (ax, az) => (x1 - x0) * (az - z0) - (z1 - z0) * (ax - x0), wzdluz = ((x - x0) * (x1 - x0) + (z - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2);
    if (wzdluz < 0 || wzdluz > 1 || strona(x, z) * strona(stad.x, stad.z) > 0) continue;
    const v = Math.hypot(p.vx, p.vz); p.poKablu = KABEL.przerwa; if (v < 15) return;
    p.vx *= KABEL.zwalnia; p.vz *= KABEL.zwalnia; p.obrot += 0.5 * Math.sin(x * 3 + z);
    p.wLocie = true; p.odbicie = p.y; p.vy = KABEL.podrzut + 0.1 * v; p.y += 0.3; zglos(); return;
  }
}
