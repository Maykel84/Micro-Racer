// Rivals: who drives, how fast and what mistakes they make. Also collisions between cars.
import { TOR, KOLIZJE, TRASA, najblizszyPunkt, lokalnie } from './track.js';
import { kierowca } from './driver.js';

// tempa: share of the player's top speed, dealt randomly among the rivals. zakrety: what share of the safe speed they keep in bends.
// coIle and dlugosc: seconds between mistakes and how long a mistake lasts.
// szybciej: how much faster the rivals are than the given paces, drawn for each. powrot: seconds after a missed gate. chmura: seconds after a fall.
// czekaja: a rival slows down by "naBramke" for every gate of lead above the allowed one, but no lower than "najmniej", and never right in front of the player.
// The allowed lead shrinks from "start" to "meta", so near the end the player has someone to overtake.
// goni: rivals behind the player speed up on straights by "naBramke" for every gate they are behind (more than "od" gates), up to "najwiecej".
// pierwszy: the same for the rival directly behind the player, who chases the hardest. When the player overtakes the next one, this role passes to that one.
// ustepuje: after how many seconds of driving just in front of the player a rival moves aside. utkniecie: how soon a rival that got stuck returns to the track.
// blisko: after a fall the player returns just before the spot, not to the last gate. spycha: how often a rival beside the player aims at them.
export const POZIOMY = {
  latwy: { nazwa: 'Łatwy', tempa: [0.55, 0.62, 0.7], zakrety: 0.84, brawura: 0.7, coIle: [3, 6], dlugosc: [0.3, 0.7], powrot: 3, chmura: 0.7, czekaja: { naBramke: 0.1, najmniej: 0.65, start: 1, meta: -1 }, goni: { od: 0.7, naBramke: 0.06, najwiecej: 1.07 }, ustepuje: 1.2, utkniecie: 2.5, blisko: true, spycha: 0 },
  normalny: { nazwa: 'Normalny', tempa: [0.75, 0.8, 0.85], zakrety: 0.94, brawura: 0.75, coIle: [5, 11], dlugosc: [0.3, 0.7], powrot: 4, chmura: 1.1, goni: { od: 0, naBramke: 0.1, najwiecej: 1.1 }, spycha: 0.15 },
  trudny: { nazwa: 'Trudny', tempa: [0.8, 0.85, 0.9], szybciej: [0.05, 0.07], zakrety: 1, brawura: 0.78, coIle: [6, 13], dlugosc: [0.3, 0.6], powrot: 5, chmura: 1.1, goni: { od: 0, naBramke: 0.04, najwiecej: 1.04 }, pierwszy: { od: 0, naBramke: 0.3, najwiecej: 1.1 }, spycha: 0.6 },
};

// How much faster or slower than its own pace a rival drives now. przewaga = gates ahead of the player (negative = behind), ulamek = how much of the race
// the player has done, zaraz = it is the first one behind the player, blisko = it is within sight of the player.
export function tempoWzgledem({ czekaja, goni, pierwszy }, { przewaga, ulamek, zaraz, blisko }) {
  if (przewaga > 0) { if (!czekaja || blisko) return 1; const wolno = czekaja.start + (czekaja.meta - czekaja.start) * ulamek; return Math.max(czekaja.najmniej, Math.min(1, 1 - czekaja.naBramke * (przewaga - wolno))); }
  const g = (zaraz && pierwszy) || goni; return g ? Math.min(g.najwiecej, 1 + g.naBramke * Math.max(0, -przewaga - g.od)) : 1;
}
// All cars in the game. The player picks one and the others drive as rivals.
export const SKLAD = [
  { imie: 'Apex Sport', auto: 'apex', kolor: '#b00c18' },
  { imie: 'Turbo Hauler', auto: 'hauler', kolor: '#4a1a78' },
  { imie: 'Drift Wagon', auto: 'wagon', kolor: '#12397f' },
  { imie: 'Rally Storm', auto: 'rally', kolor: '#f2f0ea' },
  { imie: 'Terra-Beast 4x4', auto: 'beast', kolor: '#c94a0e' },
  { imie: 'Mad Bus', auto: 'madbus', kolor: '#f2a100' },
  { imie: 'Micro Monster', auto: 'monster', kolor: '#86cf1a' },
  { imie: 'Sand Storm', auto: 'buggy', kolor: '#0aa6c2' },
];
// Names of the computer drivers. Every visit to the page deals them out again, and nobody is called the same as the player.
const KIEROWCY = ['Turbo Tola', 'Kuba Gazik', 'Zuza Zoom', 'Szybki Olo', 'Max Drift', 'Mila Nitro', 'Leo Rakieta', 'Iga Iskra', 'Bruno Bam', 'Pola Pirat', 'Franek Fura', 'Nina Neon', 'Oskar Opona', 'Hela Hop', 'Antek As', 'Lena Lont'];
export function rozdajImiona(ile, los = Math.random) {
  const pula = [...KIEROWCY], imiona = Array.from({ length: ile + 1 }, () => pula.splice(Math.floor(los() * pula.length), 1)[0]);
  return (nr, gracz) => (imiona[nr].toLowerCase() === gracz.trim().toLowerCase() ? imiona[ile] : imiona[nr]);
}
const BLEDY = ['gapiSie', 'zaSzybko', 'wLewo', 'wPrawo', 'zwalnia'];

export function noweSterowanie(poziom, tempo, los) {
  const z = ([a, b]) => a + (b - a) * los(), jedz = kierowca(poziom.brawura, tempo, poziom.zakrety);
  let doBledu = z(poziom.coIle), blad = null, pas = 0, celPas = (los() - 0.5) * 6, doZmiany = 0, atak = 0, zaslania = 0, czekaNaKlape = true, petla = Math.floor(los() * 2);
  return (p, dt, plamy, { zwolnij = 1, gracz = null, klapa = null, rolki = [], auta = [], stoj = false } = {}) => {
    if (stoj) return { gaz: 0, hamulec: p.predkosc > 2 ? 1 : 0, skret: 0, reczny: 0 };
    doBledu -= dt;
    if (doBledu <= 0) { blad = blad ? null : BLEDY[Math.floor(los() * BLEDY.length)]; doBledu = z(blad ? poziom.dlugosc : poziom.coIle); }
    if ((doZmiany -= dt) <= 0) { doZmiany = 0.2; celPas = wybierzPas(p, celPas, plamy, los, rolki, auta); }
    atak = Math.max(0, atak - dt);
    if (poziom.spycha && gracz) { const g = obokNiego(p, gracz); if (g !== null && !atak && los() < poziom.spycha * dt * 2) atak = 0.7; if (g !== null && atak) celPas = pas + Math.sign(g) * 5; }
    if (poziom.ustepuje && gracz) { const g = tuzZa(p, gracz); zaslania = g === null ? 0 : zaslania + dt; if (zaslania > poziom.ustepuje) celPas = Math.max(-5, Math.min(5, pas - (Math.sign(g) || 1) * 4)); } // lets the player through
    pas += Math.max(-9 * dt, Math.min(9 * dt, celPas - pas));
    if (klapa === null) czekaNaKlape = los() < 0.8; // sometimes it daydreams and falls into the bin
    else if (TOR.klapa && czekaNaKlape && klapa > KLAPA_BLISKO && przedKlapa(p, TOR.klapa)) return { gaz: 0, hamulec: p.predkosc > 2 ? 1 : 0, skret: 0, reczny: 0 };
    let dokad = null; if (TOR.petle) { // on every lap it draws which loop to enter
      const w = TOR.petle[petla]; if (p.petla) petla = Math.floor(los() * 2); else if (p.y < 3 && p.x > w.wjazd - 4 && p.x < 485 && Math.abs(p.z - w.z) < 40) dokad = { x: p.x - 22, z: w.z };
    }
    return jedz(p, dt, { pas, blad: p.rura || dokad ? null : blad, zwolnij, dokad });
  };
}

const KLAPA_BLISKO = 0.15;
const przedKlapa = (p, k) => { const { lx, lz } = lokalnie(k, p.x, p.z); return Math.abs(lx) < 14 && lz < -k.b / 2 + 3 && lz > -k.b / 2 - 34; };

// How many cm beside the rival the player drives, positive = on the left. null when they are not side by side.
function obokNiego(p, g) {
  if (g.upadek || g.nietykalny || g.wLocie || p.rura || Math.abs(g.y - p.y) > 2) return null;
  const dx = g.x - p.x, dz = g.z - p.z, s = Math.sin(p.kat), c = Math.cos(p.kat), wprzod = dx * s + dz * c, wBok = dx * c - dz * s;
  return Math.abs(wprzod) < 8 && Math.abs(wBok) < 13 ? wBok : null;
}

// The same for a player who drives right behind the rival's back.
function tuzZa(p, g) {
  if (g.upadek || g.wLocie || p.rura || Math.abs(g.y - p.y) > 2) return null;
  const dx = g.x - p.x, dz = g.z - p.z, s = Math.sin(p.kat), c = Math.cos(p.kat), wprzod = dx * s + dz * c, wBok = dx * c - dz * s;
  return wprzod < 0 && wprzod > -26 && Math.abs(wBok) < 5 ? wBok : null;
}

// Stays in its lane unless oil or an object is just ahead. Then it looks for free space beside it.
function wybierzPas(p, pas, plamy, los, rolki, auta) {
  const n = TRASA.length, tu = najblizszyPunkt(p.x, p.z, p.y).nr, t = TRASA[(tu + 16) % n];
  const przeszkody = [...KOLIZJE.filter((k) => k.r && k.r !== 1.5), ...rolki, ...plamy.filter((x) => x.typ === 'olej').map((x) => ({ ...x, r: Math.max(x.rx, x.rz) }))]
    .filter((k) => Math.abs(k.y - p.y) < 4 && Math.hypot(k.x - t.x, k.z - t.z) < 26)
    .map((k) => { const q = TRASA[najblizszyPunkt(k.x, k.z, k.y).nr]; return { bok: (k.x - q.x) * Math.cos(q.kat) - (k.z - q.z) * Math.sin(q.kat), r: k.r + 2.6 }; });
  // It also passes a slower car at the side instead of driving into its back. Nobody overtakes on the rim of the bathtub.
  if (!TOR.rant || Math.abs(p.y - TOR.rant.y) > 1) for (const g of auta) { if (g === p || g.upadek || Math.abs(g.y - p.y) > 3 || Math.abs(g.predkosc) > p.predkosc - 4) continue; const s = Math.sin(p.kat), c = Math.cos(p.kat), wprzod = (g.x - p.x) * s + (g.z - p.z) * c; if (wprzod < 5 || wprzod > 14 + p.predkosc * 0.5) continue; const q = TRASA[najblizszyPunkt(g.x, g.z, g.y).nr]; przeszkody.push({ bok: (g.x - q.x) * Math.cos(q.kat) - (g.z - q.z) * Math.sin(q.kat), r: 4.4 }); }
  const wolny = (x) => przeszkody.every((k) => Math.abs(k.bok - x) > k.r), zakres = Math.max(0, t.pol - 4);
  if (Math.abs(pas) <= zakres && wolny(pas) && los() > 0.02) return pas;
  const mozliwe = [0, 2, -2, 4, -4, 6, -6, 8, -8].filter((x) => Math.abs(x) <= zakres);
  return mozliwe.filter(wolny).sort((a, b) => Math.abs(a - pas) - Math.abs(b - pas))[los() > 0.9 ? 1 : 0] ?? 0;
}

// Collision of two cars as rectangles as large as their bodies. Cars never overlap.
// A touch is shoving: the cars hardly bounce, and the one pressing faster pushes the other away (pcha). Only a really hard hit
// spins the cars, lifts them slightly and takes away their grip for a moment.
export const ZDERZENIE = { pol: 1.98, dlugosc: 4.15, bezwladnosc: 14, sprezyste: 0.08, mocno: 45, odrzut: 0.22, podskok: 0.2, traci: 0.005, najdluzej: 0.35, wypycha: 0.45, pcha: 26, slabnie: 0.4 };
const osie = (p) => { const s = Math.sin(p.kat), c = Math.cos(p.kat); return [[s, c], [c, -s]]; };
const rogi = (p) => { const [w, b] = osie(p); return [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => [p.x + w[0] * i * ZDERZENIE.dlugosc + b[0] * j * ZDERZENIE.pol, p.z + w[1] * i * ZDERZENIE.dlugosc + b[1] * j * ZDERZENIE.pol]); };
const wewnatrz = (p, [x, z]) => { const [w, b] = osie(p), dx = x - p.x, dz = z - p.z; return Math.abs(dx * w[0] + dz * w[1]) <= ZDERZENIE.dlugosc + 0.05 && Math.abs(dx * b[0] + dz * b[1]) <= ZDERZENIE.pol + 0.05; };

// How deep two cars overlap and the shortest way to separate them (direction from b to a). null = they do not touch.
export function styk(a, b) {
  const Z = ZDERZENIE, dx = a.x - b.x, dz = a.z - b.z; if (Math.hypot(dx, dz) > 9.4) return null;
  const oa = osie(a), ob = osie(b), zasieg = (o, n) => Z.dlugosc * Math.abs(o[0][0] * n[0] + o[0][1] * n[1]) + Z.pol * Math.abs(o[1][0] * n[0] + o[1][1] * n[1]);
  let naj = null;
  for (const n of [...oa, ...ob]) { const d = dx * n[0] + dz * n[1], wejscie = zasieg(oa, n) + zasieg(ob, n) - Math.abs(d); if (wejscie <= 0) return null; if (!naj || wejscie < naj.wejscie) { const zn = d < 0 ? -1 : 1; naj = { wejscie, nx: n[0] * zn, nz: n[1] * zn }; } }
  const punkty = [...rogi(a).filter((r) => wewnatrz(b, r)), ...rogi(b).filter((r) => wewnatrz(a, r))], ile = punkty.length;
  return { ...naj, x: ile ? punkty.reduce((s, r) => s + r[0], 0) / ile : (a.x + b.x) / 2, z: ile ? punkty.reduce((s, r) => s + r[1], 0) / ile : (a.z + b.z) / 2 };
}

// Returns { sila, x, y, z }, or null when the cars do not touch.
export function zderzAuta(a, b) {
  const Z = ZDERZENIE;
  if (a.upadek || b.upadek || a.petla || b.petla || Math.abs(a.y - b.y) > 3) return null;
  if (a.rura && b.rura) { const sila = wPuszce(a, b); return sila ? { sila, x: (a.x + b.x) / 2, y: a.y, z: (a.z + b.z) / 2 } : null; }
  const k = styk(a, b); if (!k) return null;
  // A car in a can keeps to the wall, so only the other one moves away. After a return to the track the cars separate gently, without a hit.
  const { nx, nz } = k, oslona = a.nietykalny > 0 || b.nietykalny > 0, ile = oslona ? Math.min(Z.wypycha, k.wejscie) : k.wejscie, wa = a.rura ? 0 : b.rura ? 1 : 0.5;
  a.x += nx * ile * wa; a.z += nz * ile * wa; b.x -= nx * ile * (1 - wa); b.z -= nz * ile * (1 - wa);
  const ramie = (p) => { const rx = k.x - p.x, rz = k.z - p.z; return { rx, rz, m: rz * nx - rx * nz }; }, ra = ramie(a), rb = ramie(b);
  if (!oslona && !a.rura && !b.rura) napieraj(a, b, nx, nz);
  const vn = (a.vx + a.obrot * ra.rz - b.vx - b.obrot * rb.rz) * nx + (a.vz - a.obrot * ra.rx - b.vz + b.obrot * rb.rx) * nz;
  if (vn >= 0) return { sila: 0, x: k.x, y: a.y, z: k.z };
  const sila = -vn, mocno = !oslona && sila > Z.mocno, u = (sila * (1 + (oslona ? 0 : Z.sprezyste)) + (mocno ? (sila - Z.mocno) * Z.odrzut : 0)) / (2 + (ra.m ** 2 + rb.m ** 2) / Z.bezwladnosc);
  for (const [p, r, zn, czyni] of [[a, ra, 1, wa > 0], [b, rb, -1, wa < 1]]) {
    if (!czyni) continue;
    p.vx += nx * u * zn; p.vz += nz * u * zn; p.obrot = Math.max(-7, Math.min(7, p.obrot + (r.m * u * zn) / Z.bezwladnosc));
    if (oslona) continue;
    if (sila > 12) p.potracony = Math.max(p.potracony, Math.min(Z.najdluzej, sila * Z.traci));
    if (mocno && !p.wLocie && !p.rura) { p.wLocie = true; p.odbicie = p.y; p.vy = Math.min(30, sila * Z.podskok); p.y += 0.2; p.obity = true; } // the car hops and flies sideways
  }
  return { sila: oslona ? 0 : sila, x: k.x, y: a.y, z: k.z };
}

// Shoving side by side: a car that steers towards the other or drives harder gains the advantage and slides it off its line.
function napieraj(a, b, nx, nz) {
  const Z = ZDERZENIE, nacisk = (p, zn) => { const s = Math.sin(p.kat), c = Math.cos(p.kat); return zn * (s * nx + c * nz) * Math.min(1, Math.abs(p.predkosc) / 45) + 0.25 * Math.max(0, zn * (p.vx * nx + p.vz * nz)) / 20; };
  const roznica = Math.max(-1, Math.min(1, (nacisk(a, -1) - nacisk(b, 1)) * 2.2)); if (Math.abs(roznica) < 0.08) return;
  const [spychany, zn] = roznica > 0 ? [b, -1] : [a, 1], u = Z.pcha * Math.abs(roznica) / 6;
  spychany.vx += nx * zn * u; spychany.vz += nz * zn * u; spychany.potracony = Math.max(spychany.potracony, Z.slabnie * Math.abs(roznica) * 0.4); // the tyres of the shoved car slide sideways
}

// In a can the cars touch only when they drive on the same part of the wall. A loop can take you over a rival.
function wPuszce(a, b) {
  if (!a.rura || !b.rura || a.rura.t !== b.rura.t || a.rura.przod !== b.rura.przod) return 0;
  const f = a.rura.fi - b.rura.fi; if (Math.abs(Math.atan2(Math.sin(f), Math.cos(f))) > 0.9) return 0;
  const [tyl, przod] = (a.rura.lz - b.rura.lz) * a.rura.przod < 0 ? [a.rura, b.rura] : [b.rura, a.rura];
  const brak = 8 - Math.abs(tyl.lz - przod.lz); if (brak <= 0) return 0;
  tyl.lz -= tyl.przod * brak / 2; przod.lz += tyl.przod * brak / 2;
  const u = tyl.v - przod.v; if (u <= 0) return 0;
  tyl.v -= u * 0.6; przod.v += u * 0.6; return u;
}
