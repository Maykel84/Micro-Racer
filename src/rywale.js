// Rywale: kto jedzie, jak szybko i jakie robi błędy. Oraz zderzenia autek między sobą.
import { TOR, KOLIZJE, TRASA, najblizszyPunkt, lokalnie } from './tor.js';
import { kierowca } from './kierowca.js';

// tempa: część największej prędkości autka gracza, losowana między rywali. zakrety: jaką część bezpiecznej prędkości trzymają na łukach.
// coIle i dlugosc: sekundy między błędami i czas błędu.
// szybciej: o ile rywale są szybsi od podanych temp, losowane dla każdego. powrot: sekundy po ominięciu bramki. chmura: sekundy po upadku.
// czekaja: rywal zwalnia o tyle na każdą bramkę przewagi ponad dozwoloną, ale nie bardziej niż do "najmniej".
// goni: rywal z tyłu przyspiesza, więc potrafi dogonić, ale nie bardziej niż do "najwiecej".
// Dozwolona przewaga maleje od "start" do "meta", więc pod koniec gracz ma kogo wyprzedzać.
// blisko: po upadku gracz wraca tuż przed miejsce, z którego spadł, a nie na ostatnią bramkę. spycha: jak często rywal obok gracza celuje w niego.
export const POZIOMY = {
  latwy: { nazwa: 'Łatwy', tempa: [0.62, 0.7, 0.78], zakrety: 0.84, brawura: 0.7, coIle: [3, 6], dlugosc: [0.4, 0.9], powrot: 3, chmura: 0.7, czekaja: { naBramke: 0.25, najmniej: 0.5, start: 1, meta: -2.5 }, goni: { naBramke: 0.08, najwiecej: 1.15 }, blisko: true, spycha: 0 },
  normalny: { nazwa: 'Normalny', tempa: [0.8, 0.85, 0.9], zakrety: 0.94, brawura: 0.75, coIle: [5, 11], dlugosc: [0.3, 0.7], powrot: 5, chmura: 1.1, spycha: 0.15 },
  trudny: { nazwa: 'Trudny', tempa: [0.8, 0.85, 0.9], szybciej: [0.05, 0.07], zakrety: 1, brawura: 0.78, coIle: [6, 13], dlugosc: [0.3, 0.6], powrot: 5, chmura: 1.1, spycha: 0.6 },
};
// Wszystkie autka w grze. Gracz wybiera jedno, a pozostałe jadą jako rywale.
export const SKLAD = [
  { imie: 'Sportowe', auto: 'sportowe', kolor: '#c4120c' },
  { imie: 'Van', auto: 'van', kolor: '#00939c' },
  { imie: 'Terenówka', auto: 'terenowka', kolor: '#f2b705' },
  { imie: 'Kombi', auto: 'osobowka', kolor: '#0b4fd0' },
  { imie: 'Kompakt', auto: 'kompakt', kolor: '#1f9a3d' },
  { imie: 'Autobus', auto: 'autobus', kolor: '#f06a00' },
];
const BLEDY = ['gapiSie', 'zaSzybko', 'wLewo', 'wPrawo', 'zwalnia'];

export function noweSterowanie(poziom, tempo, los) {
  const z = ([a, b]) => a + (b - a) * los(), jedz = kierowca(poziom.brawura, tempo, poziom.zakrety);
  let doBledu = z(poziom.coIle), blad = null, pas = 0, celPas = (los() - 0.5) * 6, doZmiany = 0, atak = 0, czekaNaKlape = true, petla = Math.floor(los() * 2);
  return (p, dt, plamy, { zwolnij = 1, gracz = null, klapa = null, rolki = [], auta = [], stoj = false } = {}) => {
    if (stoj) return { gaz: 0, hamulec: p.predkosc > 2 ? 1 : 0, skret: 0, reczny: 0 };
    doBledu -= dt;
    if (doBledu <= 0) { blad = blad ? null : BLEDY[Math.floor(los() * BLEDY.length)]; doBledu = z(blad ? poziom.dlugosc : poziom.coIle); }
    if ((doZmiany -= dt) <= 0) { doZmiany = 0.2; celPas = wybierzPas(p, celPas, plamy, los, rolki, auta); }
    atak = Math.max(0, atak - dt);
    if (poziom.spycha && gracz) { const g = obokNiego(p, gracz); if (g !== null && !atak && los() < poziom.spycha * dt * 2) atak = 0.7; if (g !== null && atak) celPas = pas + Math.sign(g) * 5; }
    pas += Math.max(-9 * dt, Math.min(9 * dt, celPas - pas));
    if (klapa === null) czekaNaKlape = los() < 0.8; // czasem się zagapi i wpada do kosza
    else if (TOR.klapa && czekaNaKlape && klapa > KLAPA_BLISKO && przedKlapa(p, TOR.klapa)) return { gaz: 0, hamulec: p.predkosc > 2 ? 1 : 0, skret: 0, reczny: 0 };
    let dokad = null; if (TOR.petle) { // na każdym okrążeniu losuje, w którą pętlę wjedzie
      const w = TOR.petle[petla]; if (p.petla) petla = Math.floor(los() * 2); else if (p.y < 3 && p.x > w.wjazd - 4 && p.x < 485 && Math.abs(p.z - w.z) < 40) dokad = { x: p.x - 22, z: w.z };
    }
    return jedz(p, dt, { pas, blad: p.rura || dokad ? null : blad, zwolnij, dokad });
  };
}

const KLAPA_BLISKO = 0.15;
const przedKlapa = (p, k) => { const { lx, lz } = lokalnie(k, p.x, p.z); return Math.abs(lx) < 14 && lz < -k.b / 2 + 3 && lz > -k.b / 2 - 34; };

// O ile cm w bok od rywala jedzie gracz, dodatnie = z lewej. null, gdy nie jadą obok siebie.
function obokNiego(p, g) {
  if (g.upadek || g.nietykalny || g.wLocie || p.rura || Math.abs(g.y - p.y) > 2) return null;
  const dx = g.x - p.x, dz = g.z - p.z, s = Math.sin(p.kat), c = Math.cos(p.kat), wprzod = dx * s + dz * c, wBok = dx * c - dz * s;
  return Math.abs(wprzod) < 8 && Math.abs(wBok) < 13 ? wBok : null;
}

// Zostaje na swoim pasie, chyba że zaraz przed nim leży olej albo stoi przedmiot. Wtedy szuka wolnego miejsca obok.
function wybierzPas(p, pas, plamy, los, rolki, auta) {
  const n = TRASA.length, tu = najblizszyPunkt(p.x, p.z, p.y).nr, t = TRASA[(tu + 16) % n];
  const przeszkody = [...KOLIZJE.filter((k) => k.r && k.r !== 1.5), ...rolki, ...plamy.filter((x) => x.typ === 'olej').map((x) => ({ ...x, r: Math.max(x.rx, x.rz) }))]
    .filter((k) => Math.abs(k.y - p.y) < 4 && Math.hypot(k.x - t.x, k.z - t.z) < 26)
    .map((k) => { const q = TRASA[najblizszyPunkt(k.x, k.z, k.y).nr]; return { bok: (k.x - q.x) * Math.cos(q.kat) - (k.z - q.z) * Math.sin(q.kat), r: k.r + 2.6 }; });
  // Wolniejsze autko z przodu też wyprzedza bokiem, a nie wjeżdża mu w tył. Na brzegu wanny nikt nie wyprzedza.
  if (!TOR.rant || Math.abs(p.y - TOR.rant.y) > 1) for (const g of auta) { if (g === p || g.upadek || Math.abs(g.y - p.y) > 3 || Math.abs(g.predkosc) > p.predkosc - 4) continue; const s = Math.sin(p.kat), c = Math.cos(p.kat), wprzod = (g.x - p.x) * s + (g.z - p.z) * c; if (wprzod < 5 || wprzod > 14 + p.predkosc * 0.5) continue; const q = TRASA[najblizszyPunkt(g.x, g.z, g.y).nr]; przeszkody.push({ bok: (g.x - q.x) * Math.cos(q.kat) - (g.z - q.z) * Math.sin(q.kat), r: 4.4 }); }
  const wolny = (x) => przeszkody.every((k) => Math.abs(k.bok - x) > k.r), zakres = Math.max(0, t.pol - 4);
  if (Math.abs(pas) <= zakres && wolny(pas) && los() > 0.02) return pas;
  const mozliwe = [0, 2, -2, 4, -4, 6, -6, 8, -8].filter((x) => Math.abs(x) <= zakres);
  return mozliwe.filter(wolny).sort((a, b) => Math.abs(a - pas) - Math.abs(b - pas))[los() > 0.9 ? 1 : 0] ?? 0;
}

// Zderzenie dwóch autek jako prostokątów, tak dużych jak karoserie. Autka nigdy na siebie nie nachodzą.
// Lekki dotyk to przepychanie. Mocne uderzenie obraca autka, rozrzuca je i na chwilę odbiera im przyczepność.
export const ZDERZENIE = { pol: 1.98, dlugosc: 4.15, bezwladnosc: 9, sprezyste: 0.35, mocno: 26, odrzut: 0.5, podskok: 0.42, traci: 0.0075, najdluzej: 0.55, wypycha: 0.45 };
const osie = (p) => { const s = Math.sin(p.kat), c = Math.cos(p.kat); return [[s, c], [c, -s]]; };
const rogi = (p) => { const [w, b] = osie(p); return [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => [p.x + w[0] * i * ZDERZENIE.dlugosc + b[0] * j * ZDERZENIE.pol, p.z + w[1] * i * ZDERZENIE.dlugosc + b[1] * j * ZDERZENIE.pol]); };
const wewnatrz = (p, [x, z]) => { const [w, b] = osie(p), dx = x - p.x, dz = z - p.z; return Math.abs(dx * w[0] + dz * w[1]) <= ZDERZENIE.dlugosc + 0.05 && Math.abs(dx * b[0] + dz * b[1]) <= ZDERZENIE.pol + 0.05; };

// Jak głęboko zachodzą na siebie dwa autka i w którą stronę najbliżej je rozsunąć (kierunek od b do a). null = nie stykają się.
export function styk(a, b) {
  const Z = ZDERZENIE, dx = a.x - b.x, dz = a.z - b.z; if (Math.hypot(dx, dz) > 9.4) return null;
  const oa = osie(a), ob = osie(b), zasieg = (o, n) => Z.dlugosc * Math.abs(o[0][0] * n[0] + o[0][1] * n[1]) + Z.pol * Math.abs(o[1][0] * n[0] + o[1][1] * n[1]);
  let naj = null;
  for (const n of [...oa, ...ob]) { const d = dx * n[0] + dz * n[1], wejscie = zasieg(oa, n) + zasieg(ob, n) - Math.abs(d); if (wejscie <= 0) return null; if (!naj || wejscie < naj.wejscie) { const zn = d < 0 ? -1 : 1; naj = { wejscie, nx: n[0] * zn, nz: n[1] * zn }; } }
  const punkty = [...rogi(a).filter((r) => wewnatrz(b, r)), ...rogi(b).filter((r) => wewnatrz(a, r))], ile = punkty.length;
  return { ...naj, x: ile ? punkty.reduce((s, r) => s + r[0], 0) / ile : (a.x + b.x) / 2, z: ile ? punkty.reduce((s, r) => s + r[1], 0) / ile : (a.z + b.z) / 2 };
}

// Zwraca { sila, x, y, z } albo null, gdy autka się nie dotykają.
export function zderzAuta(a, b) {
  const Z = ZDERZENIE;
  if (a.upadek || b.upadek || a.petla || b.petla || Math.abs(a.y - b.y) > 3) return null;
  if (a.rura && b.rura) { const sila = wPuszce(a, b); return sila ? { sila, x: (a.x + b.x) / 2, y: a.y, z: (a.z + b.z) / 2 } : null; }
  const k = styk(a, b); if (!k) return null;
  // Autko w puszce trzyma się ścianki, więc odsuwa się tylko to drugie. Po powrocie na tor autka rozsuwają się łagodnie i bez uderzenia.
  const { nx, nz } = k, oslona = a.nietykalny > 0 || b.nietykalny > 0, ile = oslona ? Math.min(Z.wypycha, k.wejscie) : k.wejscie, wa = a.rura ? 0 : b.rura ? 1 : 0.5;
  a.x += nx * ile * wa; a.z += nz * ile * wa; b.x -= nx * ile * (1 - wa); b.z -= nz * ile * (1 - wa);
  const ramie = (p) => { const rx = k.x - p.x, rz = k.z - p.z; return { rx, rz, m: rz * nx - rx * nz }; }, ra = ramie(a), rb = ramie(b);
  const vn = (a.vx + a.obrot * ra.rz - b.vx - b.obrot * rb.rz) * nx + (a.vz - a.obrot * ra.rx - b.vz + b.obrot * rb.rx) * nz;
  if (vn >= 0) return { sila: 0, x: k.x, y: a.y, z: k.z };
  const sila = -vn, mocno = !oslona && sila > Z.mocno, u = (sila * (1 + (oslona ? 0 : Z.sprezyste)) + (mocno ? (sila - Z.mocno) * Z.odrzut : 0)) / (2 + (ra.m ** 2 + rb.m ** 2) / Z.bezwladnosc);
  for (const [p, r, zn, czyni] of [[a, ra, 1, wa > 0], [b, rb, -1, wa < 1]]) {
    if (!czyni) continue;
    p.vx += nx * u * zn; p.vz += nz * u * zn; p.obrot = Math.max(-7, Math.min(7, p.obrot + (r.m * u * zn) / Z.bezwladnosc));
    if (oslona) continue;
    if (sila > 12) p.potracony = Math.max(p.potracony, Math.min(Z.najdluzej, sila * Z.traci));
    if (mocno && !p.wLocie && !p.rura) { p.wLocie = true; p.odbicie = p.y; p.vy = Math.min(30, sila * Z.podskok); p.y += 0.2; p.obity = true; } // autko podskakuje i leci w bok
  }
  return { sila: oslona ? 0 : sila, x: k.x, y: a.y, z: k.z };
}

// W puszce autka stykają się tylko, gdy jadą po tym samym miejscu ścianki. Pętlą da się przejechać nad rywalem.
function wPuszce(a, b) {
  if (!a.rura || !b.rura || a.rura.t !== b.rura.t || a.rura.przod !== b.rura.przod) return 0;
  const f = a.rura.fi - b.rura.fi; if (Math.abs(Math.atan2(Math.sin(f), Math.cos(f))) > 0.9) return 0;
  const [tyl, przod] = (a.rura.lz - b.rura.lz) * a.rura.przod < 0 ? [a.rura, b.rura] : [b.rura, a.rura];
  const brak = 8 - Math.abs(tyl.lz - przod.lz); if (brak <= 0) return 0;
  tyl.lz -= tyl.przod * brak / 2; przod.lz += tyl.przod * brak / 2;
  const u = tyl.v - przod.v; if (u <= 0) return 0;
  tyl.v -= u * 0.6; przod.v += u * 0.6; return u;
}
