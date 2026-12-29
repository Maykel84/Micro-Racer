// Ruchomy sprzęt siłowni, bez rysowania: bieżnia, skakanka, stosy ciężarków, fala na linach, piłka gimnastyczna, worek i siodełko wioślarza.
// Każdy ruch da się przewidzieć: wszystko chodzi w rytmie albo zapowiada się wcześniej.
import { TOR, KOLIZJE, naBandzie, naPoziomie } from './tor.js';
import { POZIOMY } from './rywale.js';
import { kolaAutka, odbij, styk, PROMIEN } from './przeszkody.js';

const miedzy = (los, [a, b]) => a + (b - a) * los();
// trzyma > 1 = więcej przyczepności niż na suchym blacie, szybko = wyższa prędkość maksymalna.
const GUMA = { szybko: 1.1, trzyma: 1.12 };
export const PODLOZA_SILOWNI = {
  posadzka: GUMA, materac: { trzyma: 1.1 }, bieznia: { ...GUMA, szybko: 1.05 }, najazd: { trzyma: 1.1 }, banda: { szybko: 1.12, trzyma: 1.45 },
  liny: { drgania: 0.5 }, skrzynie: { przyczepnosc: 0.95 }, belka: { trzyma: 1.1 }, oparcie: { opor: 0.1 }, siedzisko: { opor: 0.1 }, obudowa: { trzyma: 1.1 }, pianka: { opor: 0.2 }, szyna: { trzyma: 1.1 },
};
export const BIEZNIA = { tempo: 30, latwo: 20, rozped: 0.6, rzadLatwo: 0.7, cierpliwosc: 2.5, slabnie: 1.5 }; // cm/s, z jaką pas niesie autko. Po cierpliwosc sekundach walki pod prąd pas słabnie, żeby nikt tam nie utknął. rozped = ile z tego zostaje przy zeskoku z pasa
export const SKAKANKA = { obrot: 1.8, latwo: 2.3, zostaje: 0.5, podrzut: 16, nisko: 3.4, przerwa: 1.3 }; // sekundy na obrót
// Każdy stos losuje przed każdym cyklem wysokość w cm i czasy w sekundach, więc nie da się nauczyć rytmu. dobitka = szansa, że zaraz spadnie drugi raz.
export const STOS = { wys: [9, 32], wisi: [0, 1.8], wisiLatwo: [0.8, 3.6], drzy: [0.5, 0.8], spada: [0.8, 2], lezy: [0.2, 0.9], wznosi: [0.25, 1.3], dobitka: 0.18, plaski: 3, tempa: [0.5, 0.7, 0.9, 1.15, 1.5, 2] }; // tempa = mnożnik czasów, każdy stos dostaje w wyścigu inny: jeden śpieszy się, drugi ledwo się wlecze
export const FALA = { przerwa: [0.9, 2.2], predkosc: 135, wys: 6, dlugosc: 8.5, podrzut: 40, latwo: 33, przejazd: 8, wTyl: 20, przerwaPo: 1.8 }; // podrzut w górę i cofnięcie w cm/s. przerwaPo = tyle sekund następna fala omija to samo autko
export const PILKA = { sprezyna: 1.95, zasieg: 9.2, skok: 0.55, odbicie: 0.78 };
export const WOREK = { czestosc: 1.9, najdalej: 30, tlumi: 0.03, skret: 0.13, hamuje: 0.72, odrzut: 1.5 }; // buja się długo: po okrążeniu zostaje około połowy wychylenia
export const SIODELKO = { okres: 4.6, pcha: 112, hamuje: 0.55, przerwa: 1.2 };

export function nowySprzet(los) {
  const { pilka, worek } = TOR, tempa = STOS.tempa.map((t) => [los(), t]).sort((a, b) => a[0] - b[0]).map(([, t]) => t);
  return {
    pas: { kier: 1, przesuw: 0, okrazenie: 0, czas: 0, mnoznik: 1 }, skakanka: { kat: Math.PI }, fala: { czas: miedzy(los, FALA.przerwa), z: null },
    stosy: TOR.stosy.map((_, i) => { const wys = miedzy(los, STOS.wys); return { faza: 'wisi', czas: miedzy(los, [0.5, 4]), trwa: 1, h: wys, wys, tempo: tempa[i % tempa.length] }; }),
    pilka: { x: pilka.x, z: pilka.z, y: 0, vx: 0, vz: 0, vy: 0, spokoj: 0 }, worek: { x: worek.x, z: worek.z, vx: 0, vz: 0 }, siodelko: { t: 0, z: TOR.siodelko.z, v: 0 },
  };
}

// Pas z tej strony, po której jedzie autko: 1 = do przodu, -1 = pod prąd. Pasy zamieniają się po każdym okrążeniu lidera.
export const kierunekPasa = (n, z) => ((z > (TOR.bieznia.z0 + TOR.bieznia.z1) / 2 ? 1 : -1) * n.pas.kier);

export function krokSprzetu(s, zawodnicy, dt, zglos) {
  const n = s.niespodzianki, latwo = s.poziom === POZIOMY.latwy, wGrze = zawodnicy.filter(({ p }) => !p.upadek);
  for (const { p } of wGrze) { p.poSprzecie = Math.max(0, (p.poSprzecie ?? 0) - dt); if (!p.wLocie && p.pod?.banda) przechyl(p, p.pod.banda, dt); }
  bieznia(s, n, wGrze, dt, latwo, zglos); skakanka(n, wGrze, dt, latwo, zglos); stosy(s, n, wGrze, dt, latwo, zglos);
  fala(s, n, wGrze, dt, latwo, zglos); pilka(n, wGrze, dt, zglos); worek(n, wGrze, dt, zglos); siodelko(n, wGrze, dt, zglos);
}

// Na przechylonym zakręcie autko kładzie się na bok i samo zsuwa się trochę do środka łuku.
function przechyl(p, b, dt) {
  const { d, spad } = naBandzie(b, p.x, p.z); if (!(spad >= 0) || !d) return;
  const nx = (p.x - b.x) / d, nz = (p.z - b.z) / d, a = Math.atan(spad), g = 180 * 0.35 * Math.sin(a) * dt;
  p.vx -= nx * g; p.vz -= nz * g; p.beczka += (a * (nx * Math.cos(p.kat) - nz * Math.sin(p.kat)) - p.beczka) * Math.min(1, 40 * dt);
}

function bieznia(s, n, zawodnicy, dt, latwo, zglos) {
  const b = TOR.bieznia, tempo = latwo ? BIEZNIA.latwo : BIEZNIA.tempo; n.pas.przesuw += tempo * dt;
  if (s.okrazenPrzezKogos > n.pas.okrazenie) { n.pas.okrazenie = s.okrazenPrzezKogos; n.pas.kier *= -1; zglos('zmianaPasow'); }
  n.pas.czas += dt; const mnoznik = n.pas.mnoznik = latwo ? BIEZNIA.rzadLatwo : 1;
  for (const z of zawodnicy) {
    const { p } = z; p.podPrad = Math.max(0, (p.podPrad ?? 0) - 0.25 * dt); if (p.wLocie) { p.naPasie = 0; continue; }
    if (p.pod?.typ === 'bieznia') {
      const r = TOR.rzad.find((q) => p.x > q.x0 && p.x < q.x1 && p.z > q.z0 && p.z < q.z1);
      if (r) { if (!p.naPasie) zglos('pas', { v: r.v }, z); if (r.v < 0) p.podPrad += 1.25 * dt; p.naPasie = -r.v * mnoznik * (r.v < 0 ? Math.max(0, 1 - Math.max(0, p.podPrad - BIEZNIA.cierpliwosc) / BIEZNIA.slabnie) : 1) || 0.001; p.x += p.naPasie * dt; } else if (p.x > b.x0 && p.x < b.x1 && p.z < b.z1 + 5) p.x += kierunekPasa(n, p.z) * tempo * dt;
    } else if (p.naPasie) { if (p.pod?.typ === 'obudowa') p.vx += p.naPasie * BIEZNIA.rozped; p.naPasie = 0; } // zeskok: część prędkości pasa zostaje
  }
}

// Skakanka kręci się nad prostą. kat 0 = lina na samym dole. Nisko przy podłodze podcina autko.
export function linaSkakanki({ skakanka }) { const k = TOR.skakanka; return { x: k.x + Math.sin(skakanka.kat) * k.r, y: k.os - Math.cos(skakanka.kat) * k.r }; }
function skakanka(n, zawodnicy, dt, latwo, zglos) {
  const k = TOR.skakanka; n.skakanka.kat = (n.skakanka.kat + (Math.PI * 2 * dt) / (latwo ? SKAKANKA.latwo : SKAKANKA.obrot)) % (Math.PI * 2);
  const lina = linaSkakanki(n); if (lina.y > SKAKANKA.nisko) return;
  for (const z of zawodnicy) {
    const { p } = z; if (p.nietykalny || p.wLocie || p.poSprzecie || p.y > 3 || p.z < k.z0 || p.z > k.z1 || Math.abs(p.x - lina.x) > 3.8) continue;
    p.vx *= SKAKANKA.zostaje; p.vz *= SKAKANKA.zostaje; podrzuc(p, SKAKANKA.podrzut); p.obrot += 1.2 * Math.sin(p.z); p.poSprzecie = SKAKANKA.przerwa; zglos('skakanka', {}, z);
  }
}
const podrzuc = (p, vy) => { p.wLocie = true; p.odbicie = p.y; p.vy = vy; p.y += 0.3; };

// Stos ciężarków wisi, przez chwilę drży i spada na swoją połowę belki. Przygniecione autko robi się płaskie.
const DALEJ = { wisi: 'drzy', drzy: 'spada', spada: 'lezy', lezy: 'wznosi', wznosi: 'wisi' };
function stosy(s, n, zawodnicy, dt, latwo, zglos) {
  n.stosy.forEach((o, i) => {
    const t = TOR.stosy[i]; o.czas -= dt;
    if (o.czas <= 0) {
      o.faza = DALEJ[o.faza]; o.trwa = o.czas = miedzy(s.los, o.faza === 'wisi' && latwo ? STOS.wisiLatwo : STOS[o.faza]) * (o.faza === 'drzy' ? 1 : o.tempo);
      if (o.faza === 'wznosi') { o.wys = miedzy(s.los, STOS.wys); o.dobitka = s.los() < STOS.dobitka; if (o.dobitka) o.wys = STOS.wys[0]; }
      if (o.faza === 'wisi' && o.dobitka) o.trwa = o.czas = 0.1;
      if (o.faza === 'spada') o.trwa = o.czas = Math.sqrt((2 * o.wys) / 1600) * o.trwa; // wyżej podniesiony leci dłużej, a każdy ma inny opór linki
      if (o.faza === 'drzy') zglos('stosDrzy', { x: t.x, y: t.y, z: t.z, blisko: Math.abs(s.p.y - t.y) < 5 && s.p.x < t.x && s.p.x > t.x - 70 });
      if (o.faza === 'lezy') zglos('stosSpadl', { x: t.x, y: t.y, z: t.z });
    }
    const bylo = o.h, k = Math.max(0, o.czas);
    o.h = o.faza === 'spada' ? o.wys * (1 - (1 - k / o.trwa) ** 2) : o.faza === 'lezy' ? 0 : o.faza === 'wznosi' ? o.wys * (1 - k / o.trwa) : o.wys;
    if (o.h > 4.5) return;
    for (const z of zawodnicy) {
      const { p } = z; if (p.nietykalny || Math.abs(p.y - t.y) > 4) continue;
      if (Math.abs(p.x - t.x) < t.a / 2 && Math.abs(p.z - t.z) < t.b / 2 + 0.5 && (p.przygnieciony || o.faza === 'spada' || bylo > o.h)) { // pod stosem
        if (!p.przygnieciony) { p.przygnieciony = true; p.plaski = STOS.plaski; zglos('zgniecenie', { x: p.x, y: p.y, z: p.z }, z); }
        p.plaski = STOS.plaski; p.vx = p.vz = p.obrot = 0; continue;
      }
      for (const os of kolaAutka(p)) { const w = styk(os, { ...t, kat: 0 }, PROMIEN); if (w.wejscie > 0) { const sila = odbij(p, os, w.nx, w.nz, Math.min(w.wejscie, 2)); if (sila > 12) zglos('uderzenie', { sila }, z); } }
    }
  });
  for (const { p } of zawodnicy) if (p.przygnieciony && !n.stosy.some((o, i) => o.h <= 4.5 && Math.abs(p.x - TOR.stosy[i].x) < 12)) p.przygnieciony = false;
}

// O ile cm fala unosi linę w miejscu z. Z tego samego wzoru korzysta rysowanie lin, więc autko leży dokładnie na tym, co widać.
export const wysFali = (srodek, z) => (srodek === null ? 0 : FALA.wys * Math.exp(-(((z - srodek) / FALA.dlugosc) ** 2)));

// Fala biegnie po linach z góry na dół. Bierze autko na grzbiet, wyrzuca je w górę i lekko w tył, a ono leci bezwładnie, z zadartym przodem
// i przechylone na bok. Autko, które dopiero co oberwało, tylko przejeżdża po grzbiecie.
function fala(s, n, zawodnicy, dt, latwo, zglos) {
  const l = TOR.powierzchnie.find((p) => p.typ === 'liny'), f = n.fala, dol = l.z - l.b / 2, gora = l.z + l.b / 2;
  if (f.z === null) { if ((f.czas -= dt) <= 0) { f.z = gora + FALA.dlugosc * 2; zglos('falaRusza', { x: l.x, y: l.y1, z: gora }); } return; }
  f.z -= FALA.predkosc * dt; if (f.z < dol - FALA.dlugosc * 2) { f.z = null; f.czas = miedzy(s.los, FALA.przerwa); return; }
  const lina = (z) => l.y + (l.y1 - l.y) * ((z - dol) / l.b) + wysFali(f.z, z);
  for (const z of zawodnicy) {
    const { p } = z; if (p.z < dol || p.z > gora || Math.abs(p.x - l.x) > l.a / 2 || p.y > lina(p.z) + 4 || p.y < lina(p.z) - FALA.wys - 2) continue;
    const c = Math.cos(p.kat), grzbiet = Math.max(...[-2.2, 0, 2.2].map((o) => lina(p.z + o * c) - o * Math.sin(p.pochyl))); // tak wysoko, żeby ani przód, ani tył nie wszedł w linę
    if (wysFali(f.z, p.z + 2.2) < 0.4 && wysFali(f.z, p.z - 2.2) < 0.4) continue;
    const cel = !p.nietykalny && !p.poSprzecie && p.y < grzbiet;
    if (!p.wLocie || cel) {
      if (!p.wLocie) p.odbicie = p.y; p.wLocie = true; p.wyrzut = cel ? (latwo ? FALA.latwo : FALA.podrzut) : FALA.przejazd; p.vy = p.wyrzut;
      if (cel) { p.vz = -FALA.wTyl; p.vx *= 0.3; p.obrot = 0; p.bezwlad = { t: 0, strona: s.los() < 0.5 ? -1 : 1 }; p.poSprzecie = FALA.przerwaPo; zglos('falaLiny', {}, z); }
    }
    if (p.y < grzbiet) { p.y = grzbiet; p.vy = Math.max(p.vy, p.wyrzut ?? 0); } // dopóki lina jest pod kołami, niesie autko w górę
  }
}

// Piłka gimnastyczna odbija autko jak trampolina, a sama skacze po środku sali. Kiedy się uspokoi, wraca na miejsce.
function pilka(n, zawodnicy, dt, zglos) {
  const o = n.pilka, { r, x: dx0, z: dz0, pole } = TOR.pilka;
  o.vy -= 180 * dt; o.y += o.vy * dt; if (o.y <= 0) { o.y = 0; o.vy = o.vy < -14 ? -o.vy * PILKA.odbicie : 0; }
  const v = Math.hypot(o.vx, o.vz), t = Math.exp(-(o.y > 0.5 ? 0.1 : 0.55) * dt); o.vx *= t; o.vz *= t; o.spokoj = v < 9 ? o.spokoj + dt : 0;
  if (o.spokoj > 1.5) { const ex = dx0 - o.x, ez = dz0 - o.z, d = Math.hypot(ex, ez); const w = Math.min(8, d * 0.6); o.vx = d ? (ex / d) * w : 0; o.vz = d ? (ez / d) * w : 0; }
  o.x += o.vx * dt; o.z += o.vz * dt;
  if (o.x < pole[0] + r || o.x > pole[1] - r) { o.x = Math.max(pole[0] + r, Math.min(pole[1] - r, o.x)); o.vx *= -0.85; } if (o.z < pole[2] + r || o.z > pole[3] - r) { o.z = Math.max(pole[2] + r, Math.min(pole[3] - r, o.z)); o.vz *= -0.85; }
  if (o.y < 5) for (const k of KOLIZJE) { if (k.typ === 'barierka' || !naPoziomie(k, 1, o.x, o.z)) continue; const w = styk(o, k, PILKA.zasieg); if (w.wejscie <= 0) continue; o.x += w.nx * w.wejscie; o.z += w.nz * w.wejscie; const vn = o.vx * w.nx + o.vz * w.nz; if (vn < 0) { o.vx -= 1.8 * vn * w.nx; o.vz -= 1.8 * vn * w.nz; } }
  if (o.y > 4) return;
  for (const z of zawodnicy) {
    const { p } = z; if (p.y > 8) continue; let sila = 0;
    for (const os of kolaAutka(p)) { const dx = os.x - o.x, dz = os.z - o.z, d = Math.hypot(dx, dz) || 1, w = PILKA.zasieg + PROMIEN - d; if (w <= 0) continue; const u = odbij(p, os, dx / d, dz / d, Math.min(w, 2), o.vx, o.vz, PILKA.sprezyna); o.vx -= (dx / d) * u * 0.8; o.vz -= (dz / d) * u * 0.8; sila = Math.max(sila, u); }
    if (sila > 15) { o.vy = Math.max(o.vy, 18 + sila * PILKA.skok); if (!p.wLocie && sila > 30) podrzuc(p, 10 + 0.12 * sila); zglos('trampolina', {}, z); }
  }
}

// Worek to wahadło nad samym środkiem nawrotu. Wisi spokojnie, dopóki ktoś w niego nie wjedzie. Potem buja się jeszcze na następnych okrążeniach
// i powoli zmienia kierunek wahań. Uderzone autko zwalnia, a rozpędzony worek wypycha je z toru.
function worek(n, zawodnicy, dt, zglos) {
  const o = n.worek, w = TOR.worek, k = WOREK.czestosc ** 2, ex = o.x - w.x, ez = o.z - w.z, t = Math.exp(-WOREK.tlumi * dt), kr = 2 * WOREK.skret * dt;
  o.vx -= ex * k * dt; o.vz -= ez * k * dt; const vx = o.vx * t + o.vz * kr; o.vz = o.vz * t - o.vx * kr; o.vx = vx;
  o.x += o.vx * dt; o.z += o.vz * dt; const d0 = Math.hypot(o.x - w.x, o.z - w.z); if (d0 > WOREK.najdalej) { o.x = w.x + ((o.x - w.x) / d0) * WOREK.najdalej; o.z = w.z + ((o.z - w.z) / d0) * WOREK.najdalej; o.vx *= 0.5; o.vz *= 0.5; }
  for (const z of zawodnicy) {
    const { p } = z; if (p.nietykalny || p.y > 10) continue;
    for (const os of kolaAutka(p)) { const dx = os.x - o.x, dz = os.z - o.z, d = Math.hypot(dx, dz) || 1, wejscie = w.r + PROMIEN - d; if (wejscie <= 0) continue; const u = odbij(p, os, dx / d, dz / d, Math.min(wejscie, 1.5), o.vx, o.vz, WOREK.odrzut); o.vx -= (dx / d) * u * 0.7; o.vz -= (dz / d) * u * 0.7; if (u > 12) { if (!p.poSprzecie) { p.vx *= WOREK.hamuje; p.vz *= WOREK.hamuje; p.poSprzecie = 0.6; } zglos('worek', { sila: u }, z); } }
  }
}

// Siodełko wioślarza jeździ po szynie. Jadące do przodu podwozi autko, a wracające je przyhamowuje. Bokiem da się je minąć.
function siodelko(n, zawodnicy, dt, zglos) {
  const o = n.siodelko, w = TOR.siodelko, om = (Math.PI * 2) / SIODELKO.okres; o.t += dt; o.z = w.z + w.zasieg * Math.cos(o.t * om); o.v = -w.zasieg * om * Math.sin(o.t * om);
  for (const z of zawodnicy) {
    const { p } = z; if (p.nietykalny || p.wLocie || p.poSprzecie || Math.abs(p.y - w.y) > 2 || Math.abs(p.x - w.x) > w.a / 2 || Math.abs(p.z - o.z) > w.b / 2) continue;
    p.poSprzecie = SIODELKO.przerwa; if (o.v < 0) { p.vz = Math.min(p.vz, -SIODELKO.pcha); zglos('podwiezienie', {}, z); } else { p.vx *= SIODELKO.hamuje; p.vz *= SIODELKO.hamuje; zglos('siodelkoWraca', {}, z); }
  }
}
