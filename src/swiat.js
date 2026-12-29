// Stan gry i jeden krok świata: jazda, nawierzchnie, przeszkody, skoki i upadki. Bez rysowania.
import { wysypKwiaty, krokKwiatu } from './kwiaty.js';
import { TOR, START, PLAMY, REKWIZYTY, DROGI_POMARANCZY, BRAMKI, TRASA, poziomPodlogi, najblizszyPunkt, podpora, sciana, dnoPod, lokalnie } from './tor.js';
import { JAZDA, nowyPojazd, krokPojazdu } from './pojazd.js';
import { wjazdDoRury, krokRury } from './rura.js';
import { kierowca } from './kierowca.js';
import { POZIOMY, SKLAD, noweSterowanie, zderzAuta } from './rywale.js';
import { krokNiespodzianek, noweNiespodzianki, noweKrople, naPodlozu, podlozePod, kotUderzony } from './niespodzianki.js';
import { wPetli, maCzekac, zabawkiNaDrodze, grzeznie } from './zabawki.js';
import { CIAZENIE, gruntPod, zderzenia, odsunOdMebli, PROMIEN, kolaAutka, odbij, nowaPomarancza, noweWarzywo, krokPomaranczy, zderzZOwocem, zderzPomarancze, nowyRekwizyt, krokRekwizytu, krokGarnkow } from './przeszkody.js';


const PLYNY = ['woda', 'mleko', 'kakao', 'szampon', 'magnezja']; // te plamy chlapią na ekran
export const CZAS_STOPIENIA = 3; // sekundy postoju po wjechaniu na rozgrzany palnik
const NIETYKALNOSC = 3;
export const KLAPA = { razem: 0.4, zamyka: 1 }; // przez ułamek sekundy klapa wystrzeliwuje też następnych, a po sekundzie się zamyka
const CZESC_ODCINKA = 0.62; // dalej niż 60% drogi od poprzedniej bramki do ominiętej
const ODLICZANIE = 3;
const CIERPLIWOSC = 20; // po tylu sekundach bez bramki rywal wraca na ostatni punkt
const PIERWSZA_POMARANCZA = 2.5; // sekundy od startu
export const MAKS_POMARANCZY = 6;

// Stan jednego uczestnika wyścigu. Okrążenie 0 = jeszcze przed linią startu.
const nowyZawodnik = (miejsce) => ({
  p: nowyPojazd(miejsce), okrazenie: 0, nastepna: 0, czasStartu: 0, ostatni: null, najlepszy: null, meta: null,
  ominiety: 0, doPowrotu: 0, obok: 0, postoj: { x: 0, z: 0, czas: 0 }, kat: { x: 0, z: 0, czas: 0 }, odBramki: 0, pewne: null, obcy: 0, przewaga: 0, przejazdy: [], // przejazdy = kiedy minął kolejne bramki, pewne = ostatnie bezpieczne miejsce na trasie
});

// Gracz jest polem świata, a rywale są na liście. wyscig: true ustawia rywali na starcie i włącza odliczanie.
export function nowySwiat({ wyscig = false, poziom = POZIOMY.normalny, los = Math.random, rywale = SKLAD.slice(1, 4) } = {}) {
  const pola = wyscig ? poleStartowe() : [START];
  const tempa = [...poziom.tempa].map((t) => [los(), t]).sort((a, b) => a[0] - b[0]).map(([, t]) => (poziom.szybciej ? t * (1 + poziom.szybciej[0] + (poziom.szybciej[1] - poziom.szybciej[0]) * los()) : t));
  return {
    czas: 0, los, ...nowyZawodnik(pola.at(-1)), imie: 'Ty',
    wyscig, poziom, doStartu: wyscig ? ODLICZANIE : 0, start: 0, okrazenPrzezKogos: 0,
    rywale: wyscig ? rywale.map((r, i) => ({ ...r, ...nowyZawodnik(pola[i]), tempo: tempa[i], steruj: noweSterowanie(poziom, tempa[i], los) })) : [],
    plamy: [...PLAMY.map((x) => ({ ...x })), ...noweKrople()],
    niespodzianki: noweNiespodzianki(los),
    pomarancze: [], ilePomaranczy: 0,
    klapa: null, // ile sekund temu otworzyła się klapa kosza, null = zamknięta
    splukanie: null, // kiedy ostatnio spłukała się toaleta
    rekwizyty: REKWIZYTY.map(nowyRekwizyt), kwiaty: [], krople: [],
    garnki: (TOR.garnki ?? []).map((g) => ({ ...g, y: podpora(g.x, g.z, 1)?.h ?? 0 })),
  };
}

// Cztery pola przed linią startu, po dwa w rzędzie. Gracz rusza z ostatniego.
function poleStartowe() {
  const n = TRASA.length;
  return [[8, 1], [8, -1], [16, 1], [16, -1]].map(([o, s]) => { const t = TRASA[(BRAMKI[0].nr - o + n) % n]; return { x: t.x + Math.cos(t.kat) * 4.6 * s, z: t.z - Math.sin(t.kat) * 4.6 * s, y: t.y, kat: t.kat }; });
}

const STOI = { gaz: 0, hamulec: 0, skret: 0, reczny: 0 };
const poMecie = kierowca(0.6, 0.7); // po mecie autkiem gracza jedzie dalej komputer

// Zwraca listę zdarzeń, na które reaguje obraz (rozlanie, lądowanie, upadek...). Zdarzenia rywali mają pole "rywal".
export function krokSwiata(s, wejscie, dt) {
  const zdarzenia = [], zglos = (typ, dane = {}) => zdarzenia.push({ typ, ...dane });
  s.czas += dt;
  if (s.doStartu > 0) { // odliczanie: autka czekają na linii
    const bylo = Math.ceil(s.doStartu); s.doStartu = Math.max(0, s.doStartu - dt); const jest = Math.ceil(s.doStartu);
    if (jest !== bylo) zglos('odliczanie', { ile: jest });
    if (!s.doStartu) s.start = s.czas;
    return zdarzenia;
  }
  if (TOR.napelnianie) { const w = TOR.napelnianie; TOR.zlew.woda = w.od + (w.do - w.od) * Math.min(1, (s.czas - s.start) / w.czas); }
  if (s.klapa !== null && (s.klapa += dt) > KLAPA.zamyka) { s.klapa = null; zglos('zamkniecie'); }
  krokZawodnika(s, s, s.meta ? poMecie(s.p, dt) : wejscie, dt, zglos);
  const pojazdy = [s, ...s.rywale].map((z) => z.p);
  if (s.poziom.czekaja && s.rywale.length && Math.floor(s.czas * 2) !== Math.floor((s.czas - dt) * 2)) { const moja = droga(s), ulamek = Math.max(0, Math.min(1, moja / (TOR.okrazenia * BRAMKI.length))), c = s.poziom.czekaja, wolno = c.start + (c.meta - c.start) * ulamek; for (const r of s.rywale) r.przewaga = droga(r) - moja - wolno; }
  const zwolnij = (r) => { const c = s.poziom.czekaja; if (!c || s.meta) return 1; if (r.przewaga > 0) return Math.max(c.najmniej, 1 - c.naBramke * r.przewaga); const g = s.poziom.goni; return Math.min(g.najwiecej, 1 + g.naBramke * Math.max(0, -r.przewaga - 2)); };
  for (const r of s.rywale) krokZawodnika(r, s, r.p.upadek ? STOI : r.steruj(r.p, dt, s.plamy, { zwolnij: zwolnij(r), gracz: s.meta ? null : s.p, klapa: s.klapa, rolki: naDrodze(s), auta: pojazdy, stoj: !!TOR.pokojZabaw && maCzekac(s, r.p) }), dt, (typ, dane = {}) => zdarzenia.push({ typ, ...dane, rywal: r }));

  if (s.niespodzianki) krokNiespodzianek(s, [s, ...s.rywale], dt, (typ, dane, z) => zdarzenia.push({ typ, ...dane, ...(z && z !== s ? { rywal: z } : {}) }));

  // Dwa przejścia, żeby autka nie nachodziły na siebie także wtedy, gdy ściska się ich kilka.
  for (const razem of [0, 1]) pojazdy.forEach((a, i) => pojazdy.slice(i + 1).forEach((b) => { const z = zderzAuta(a, b); if (!razem && z?.sila > 10) zdarzenia.push({ typ: 'uderzenie', ...z, auta: true, ...(i ? { rywal: true } : {}) }); }));


  const { p } = s, cele = pojazdy.filter((x) => !(x.upadek || x.nietykalny > 0 || x.wLocie)); // kogo dotyczą przeszkody
  if (!s.ilePomaranczy && s.czas - s.start > PIERWSZA_POMARANCZA) for (let i = 0; i < (TOR.pomaranczeNaStart ?? 1); i++) { dodajPomarancze(s); if (!i) s.pomarancze.push(...(TOR.warzywa ?? []).map((w, nr) => noweWarzywo({ ...w, los: s.los }, nr))); }
  for (const o of s.pomarancze) {
    krokPomaranczy(o, dt, null, CIAZENIE); if (o.plusk) { o.plusk = false; zglos('plusk', { x: o.x, y: o.y, z: o.z, rywal: true }); }
    for (const x of cele) { const sila = zderzZOwocem(o, x); if (x === p && sila > 8) zglos(o.kg ? 'pilkaLekarska' : 'uderzenie', { sila, kg: o.kg }); }
  }
  s.pomarancze.forEach((a, i) => s.pomarancze.slice(i + 1).forEach((b) => zderzPomarancze(a, b)));
  if (s.pomarancze.some((o) => o.koniec)) s.pomarancze = s.pomarancze.map((o) => (o.koniec && o.petla ? noweWarzywo(o, o.nr) : o)).filter((o) => !o.koniec); // warzywo wraca na swoją drogę

  const ciala = s.pomarancze.filter((o) => !o.wPowietrzu);
  for (const x of cele) ciala.push(...kolaAutka(x).map((k) => ({ ...k, r: PROMIEN, vx: x.vx, vz: x.vz, p: x })));
  for (const r of s.rekwizyty) {
    const z = krokRekwizytu(r, ciala, s.czas, dt);
    if (!z) continue;
    if ((z.typ === 'rozlanie' && z.plama.rx) || z.nowa) s.plamy.push(z.plama); if (r.typ === 'wazon' && r.uderzony && !r.wylane) { r.wylane = true; s.kwiaty.push(...wysypKwiaty(r)); }
    zdarzenia.push({ ...z, rekwizyt: r, ...(z.typ === 'uderzenie' && z.autko !== p ? { rywal: true } : {}) });
    if (z.autko === p && PLYNY.includes(z.plama?.typ)) zglos('ochlapanie', { plyn: z.plama.typ, ile: 4 });
  }
  for (const f of s.kwiaty) { const kto = krokKwiatu(f, ciala, dt); if (kto) zdarzenia.push({ typ: 'kwiat', kolor: f.kolor, x: f.w.at(-1).x, y: f.y, z: f.w.at(-1).z, ...(kto === p ? {} : { rywal: true }) }); }
  if (s.garnki.length || TOR.kapie) { zdarzenia.push(...krokGarnkow(s.garnki, s.krople, s.p, s.czas, dt, CIAZENIE)); s.krople = s.krople.filter((k) => !k.koniec); }
  return zdarzenia;
}

// Przedmioty, które rywale omijają: rolki, stojące ramki i wazony oraz figurka, także przewrócona.
function naDrodze(s) {
  const stosy = (s.niespodzianki?.stosy ?? []).flatMap((o, i) => (o.faza === 'wisi' ? [] : [{ ...TOR.stosy[i], r: 8 }]));
  if (TOR.pokojZabaw) return zabawkiNaDrodze(s);
  if (TOR.silownia) return [...stosy, { ...s.niespodzianki.pilka, r: 9 }, { ...s.niespodzianki.worek, y: 0, r: 7 }];
  return s.rekwizyty.filter((r) => r.typ === 'papier' || r.typ === 'figurka' || ((r.typ === 'wazon' || r.typ === 'ramka') && !r.uderzony)).map((r) => (r.typ === 'figurka' && r.uderzony ? { x: r.x + Math.sin(r.pada) * 5, z: r.z + Math.cos(r.pada) * 5, y: r.y, r: 8 } : r));
}

// Ruch jednego autka razem z upadkiem, bramkami i powrotami na tor.
function krokZawodnika(z, s, wejscie, dt, zglos) {
  const { p } = z, s0 = z.byl && Math.hypot(z.byl.x - p.x, z.byl.z - p.z) < 5 ? z.byl : p, x0 = s0.x, z0 = s0.z, wroc = () => { if (z === s && s.poziom.blisko && z.pewne) naPewneMiejsce(z); else naOstatniPunkt(z); zglos('powrot'); };
  p.poOwocu = Math.max(0, p.poOwocu - dt); z.odBramki += dt;
  if (p.upadek) {
    const lezal = p.upadek.lezy, wraca = krokUpadku(p, dt, zglos, s.poziom.chmura), { toaleta } = p.upadek;
    if (toaleta && !lezal && p.upadek.lezy) s.splukanie = s.czas;
    if (wraca) { if (toaleta) przedWyrzutnie(z); else wroc(); if (toaleta) zglos('powrot'); }
    return;
  }
  jazda(s, p, wejscie, dt, zglos);
  if (p.upadek) return;
  bramki(z, s, x0, z0, dt, zglos); z.byl = { x: p.x, z: p.z }; // od poprzedniej klatki, żeby liczyło się też przesunięcie przez pas albo zderzenie
  if (z === s) kierunek(z, dt, zglos);
  if (z.ominiety && (z.doPowrotu -= dt) <= 0) { wrocPrzedBramke(z); zglos('powrot'); }
  else if (utknelo(z, wejscie, dt) || (z !== s && z.odBramki > CIERPLIWOSC)) wroc();
}

// Ile bramek autko minęło, razem z ułamkiem drogi do następnej. Przed startem liczy się odległość do linii.
function droga(z) {
  const n = TRASA.length, ile = BRAMKI.length, cel = BRAMKI[z.nastepna], stad = BRAMKI[(z.nastepna + ile - 1) % ile], tu = najblizszyPunkt(z.p.x, z.p.z, z.p.y).nr;
  if (!z.przejazdy.length) return -((cel.nr - tu + n) % n) / n;
  const odcinek = (cel.nr - stad.nr + n) % n, zostalo = (cel.nr - tu + n) % n;
  return z.przejazdy.length + (zostalo > odcinek ? 0 : 1 - zostalo / odcinek);
}

// Kolejność na torze: najpierw ci, którzy skończyli, potem według przejechanej drogi. strata = sekundy do lidera na ostatniej wspólnej bramce.
export function klasyfikacja(s) {
  const lista = [s, ...s.rywale].map((z) => ({ z, droga: droga(z) }));
  lista.sort((a, b) => (a.z.meta ?? Infinity) - (b.z.meta ?? Infinity) || b.droga - a.droga); // Infinity - Infinity daje NaN, czyli dalej decyduje droga
  const lider = lista[0].z;
  return lista.map(({ z }, i) => {
    const k = z.przejazdy.length - 1;
    return { z, miejsce: i + 1, gracz: z === s, strata: i && k >= 0 && lider.przejazdy[k] !== undefined ? Math.max(0, z.przejazdy[k] - lider.przejazdy[k]) : 0 };
  });
}

function dodajPomarancze(s) {
  if (s.pomarancze.filter((o) => !o.petla).length >= MAKS_POMARANCZY) return;
  s.pomarancze.push(nowaPomarancza(DROGI_POMARANCZY[s.ilePomaranczy % DROGI_POMARANCZY.length], s.ilePomaranczy)); s.ilePomaranczy++;
}

// Czy autko w tym kroku przecięło linię punktu kontrolnego we właściwą stronę.
function bramki(z, s, x0, z0, dt, zglos) {
  const nr = z.nastepna, b = BRAMKI[nr], sx = Math.sin(b.kat), sz = Math.cos(b.kat), { p } = z;
  const przed = (x0 - b.x) * sx + (z0 - b.z) * sz, po = (p.x - b.x) * sx + (p.z - b.z) * sz;
  const wysoko = p.wLocie && TOR.bramkiWLocie?.includes(nr) ? 48 : 9;
  if (przed < 0 && po >= 0 && p.y - b.y >= -9 && p.y - b.y <= wysoko && Math.abs((p.x - b.x) * sz - (p.z - b.z) * sx) <= b.pol + 3) zalicz(z, s, nr, zglos);
  pilnujBramki(z, s, dt, zglos);
}

function zalicz(z, s, nr, zglos) {
  z.nastepna = (nr + 1) % BRAMKI.length; z.ominiety = 0; z.pewne = null; z.odBramki = 0; if (!z.meta) z.przejazdy.push(s.czas);
  if (nr) { zglos('punkt', { nr }); return; }
  if (z.okrazenie) {
    z.ostatni = s.czas - z.czasStartu; const rekord = z.najlepszy === null || z.ostatni < z.najlepszy;
    if (rekord) z.najlepszy = z.ostatni;
    if (!z.meta) zglos('okrazenie', { nr: z.okrazenie, czas: z.ostatni, rekord });
    if (z.okrazenie > s.okrazenPrzezKogos) { s.okrazenPrzezKogos = z.okrazenie; dodajPomarancze(s); } // po każdym okrążeniu lidera nowa pomarańcza
    if (s.wyscig && z.okrazenie === TOR.okrazenia && !z.meta) { z.meta = s.czas - s.start; zglos('meta', { czas: z.meta }); }
  }
  z.czasStartu = s.wyscig && !z.okrazenie ? s.start : s.czas; // w wyścigu pierwsze okrążenie liczy się od startu
  z.okrazenie++;
}

function naOstatniPunkt(z) {
  z.p = nowyPojazd(z.okrazenie ? BRAMKI[(z.nastepna + BRAMKI.length - 1) % BRAMKI.length] : START);
  z.p.nietykalny = NIETYKALNOSC; z.ominiety = 0; z.odBramki = 0;
}

// Kawałek przed miejscem, z którego autko spadło, na płaskim odcinku i nie dalej wstecz niż ostatnia bramka.
function naPewneMiejsce(z) {
  const n = TRASA.length, stad = BRAMKI[(z.nastepna + BRAMKI.length - 1) % BRAMKI.length].nr, ile = (z.pewne - stad + n) % n; let i = Math.max(0, ile - 14);
  const punkt = (o) => TRASA[(stad + o + n) % n];
  while (i > 0 && (naMoscie(punkt(i)) || punkt(i).puszka || punkt(i + 8).puszka || punkt(i).lot || punkt(i + 8).lot || Math.abs(punkt(i).y - punkt(i + 6).y) > 0.5)) i--;
  z.p = nowyPojazd(punkt(i)); z.p.nietykalny = NIETYKALNOSC; z.ominiety = 0; z.odBramki = 0;
}

// Autko zaklinowane: z gazem lub wstecznym przez 4 sekundy stoi w miejscu albo przez 9 sekund kręci się w jednym kącie.
const ZAKLINOWANIE = [{ pole: 'postoj', promien: 4, czas: 4 }, { pole: 'kat', promien: 14, czas: 9 }];
function utknelo(z, wejscie, dt) {
  const { p } = z;
  return ZAKLINOWANIE.map(({ pole, promien, czas }) => {
    const m = z[pole];
    if (Math.hypot(p.x - m.x, p.z - m.z) > promien || p.stopione > 0) Object.assign(m, { x: p.x, z: p.z, czas: 0 });
    else if (wejscie.gaz || wejscie.hamulec) m.czas += dt;
    if (m.czas < czas) return false;
    m.czas = 0; return true;
  }).some(Boolean);
}

// Po ominięciu bramki autko wraca na odcinek przed nią, za 60% drogi od poprzedniej. Nigdy do puszki ani na pochyłą deskę.
const naMoscie = (q) => !!TOR.most && Math.abs(q.z - TOR.most.z) < 20 && q.x > TOR.most.x0 - 6 && q.x < TOR.most.x1 + 6 && q.y > 20; // zwodzony most może być akurat podniesiony
function wrocPrzedBramke(z) {
  const n = TRASA.length, ile = BRAMKI.length, b = BRAMKI[z.nastepna], stad = BRAMKI[(z.nastepna + ile - 1) % ile], odcinek = (b.nr - stad.nr + n) % n;
  const punkt = (o) => TRASA[(b.nr - o + n) % n], dobry = (o) => !naMoscie(punkt(o)) && !punkt(o).puszka && !punkt(o).lot && !punkt(o - 8).puszka && !punkt(o - 8).lot && [6, -6].every((k) => Math.abs(punkt(o).y - punkt(o + k).y) < 0.5); // płasko pod całym autkiem
  const od = Math.floor(odcinek * (1 - CZESC_ODCINKA)); let i = od;
  while (i > 14 && !dobry(i)) i--; // najpierw szuka bliżej bramki
  if (!dobry(i)) { i = od; while (i < odcinek && !dobry(i)) i++; }
  z.p = nowyPojazd(punkt(i)); z.p.nietykalny = NIETYKALNOSC; z.ominiety = 0;
}

// Tuż przed bramką ostrzega, że autko jedzie obok, a zaraz za nią mówi, że została ominięta.
function pilnujBramki(z, s, dt, zglos) {
  z.obok = 0;
  if (!z.okrazenie) return;
  if (z.p.petla) { z.obcy = z.ominiety = 0; return; } // długi tor wyścigowy sam dowozi do basenu przed bramką
  const { p } = z, n = TRASA.length, b = BRAMKI[z.nastepna], tu = najblizszyPunkt(p.x, p.z, p.y);
  let zaBramka = tu.nr - b.nr; // w próbkach trasy co około 1,5 cm, ujemne = przed bramką
  if (zaBramka > n / 2) zaBramka -= n; else if (zaBramka < -n / 2) zaBramka += n;
  if (zaBramka < 0 && !p.wLocie && !p.rura && !tu.puszka && tu.odleglosc < tu.pol - 2 && Math.abs(tu.y - p.y) < 1) z.pewne = tu.nr;
  const wBok = (p.x - b.x) * Math.cos(b.kat) - (p.z - b.z) * Math.sin(b.kat); // dodatnie = autko z lewej
  // Zgubiona trasa: autko jest za bramką albo od dłuższej chwili na zupełnie innym odcinku, na przykład po zjeździe pod prąd puszką.
  const stad = BRAMKI[(z.nastepna + BRAMKI.length - 1) % BRAMKI.length].nr, odStad = (tu.nr - stad + n) % n, obcy = odStad > (b.nr - stad + n) % n + 4 && odStad < n - 60;
  z.obcy = obcy ? z.obcy + dt : 0;
  if (z.ominiety && !obcy && zaBramka < 0) z.ominiety = 0; // zdążył zawrócić
  if ((zaBramka > 4 && zaBramka < n * 0.45) || z.obcy > 0.8) {
    if (!z.ominiety) { z.doPowrotu = s.poziom.powrot; z.ominiety = z.nastepna || BRAMKI.length; zglos('pominiety', { nr: z.nastepna }); }
  } else if (!z.ominiety && zaBramka > -35 && tu.odleglosc > b.pol - 2) z.obok = Math.sign(wBok);
}

// Jazda pod prąd: autko na trasie jedzie przodem w złą stronę dłużej niż chwilę. Samo cofanie i obrót w poślizgu się nie liczą.
function kierunek(z, dt, zglos) {
  if (z.p.petla) { z.podPrad = z.zle = 0; return; }
  const { p } = z, tu = najblizszyPunkt(p.x, p.z, p.y), zgodnie = Math.cos(p.kat - tu.kat), naTrasie = tu.odleglosc < tu.pol + 3 && Math.abs(tu.y - p.y) < 6;
  if (z.podPrad) { if (!naTrasie || zgodnie > 0.1 || z.ominiety) z.podPrad = z.zle = 0; return; }
  z.zle = naTrasie && !z.ominiety && !p.wLocie && zgodnie < -0.35 && p.predkosc > 8 ? (z.zle ?? 0) + dt : 0;
  if (z.zle > 0.6) { z.podPrad = 1; zglos('podPrad'); }
}

const PASTA = { czas: 3.5, opor: 1.1, trzyma: 0.6, opor2: 13, odskok: 22, przerwa: 2.5 }; // trzyma = ile sekund gazu trzeba, żeby się oderwać
const KLEJE = ['pasta', 'wosk'];
// Pasta i świeży wosk łapią koła raz na wjazd: autko prawie staje, chwilę ciągnie i odrywa się z lekkim szarpnięciem.
function klej(p, grunt, wejscie, dt, zglos) {
  p.klejPrzerwa = Math.max(0, (p.klejPrzerwa ?? 0) - dt);
  if (!p.klej && KLEJE.includes(grunt.typ) && !p.klejPrzerwa) { p.klej = PASTA.trzyma; zglos('przyklejenie', { czym: grunt.typ }); }
  if (!p.klej) return;
  if (!KLEJE.includes(grunt.typ)) { p.klej = 0; p.klejPrzerwa = PASTA.przerwa; return; }
  grunt.opor = PASTA.opor2; const ciagnie = wejscie.gaz ? 1 : wejscie.hamulec ? -1 : 0;
  if (!ciagnie) return;
  p.klej = Math.max(0, p.klej - dt); p.obrot += 5 * Math.sin(p.klej * 34) * dt;
  if (!p.klej) { p.klejPrzerwa = PASTA.przerwa; p.vx += Math.sin(p.kat) * PASTA.odskok * ciagnie; p.vz += Math.cos(p.kat) * PASTA.odskok * ciagnie; zglos('oderwanie'); }
}
function jazda(s, p, wejscie, dt, zglos) {
  p.odporny = Math.max(0, p.odporny - dt);
  if (p.stopione > 0) { // koła przykleiły się do palnika
    p.stopione = Math.max(0, p.stopione - dt); p.vx = p.vz = p.obrot = p.predkosc = p.wstrzas = 0; p.hamuje = false; p.grunt = null;
    if (!p.stopione) { p.odporny = 2.5; zglos('ostygly'); }
    return;
  }
  if (TOR.petle && wPetli(p, dt, zglos)) return;
  if (p.rura) { krokRury(p, wejscie, dt, CIAZENIE, zglos); return; }
  p.beczka *= Math.exp(-9 * dt);
  const palnik = !p.wLocie && !p.nietykalny && !p.odporny && (TOR.palniki ?? []).find((b) => Math.abs(p.y) < 2 && kolaAutka(p).some((k) => Math.hypot(k.x - b.x, k.z - b.z) < b.r + 0.6));
  if (palnik) { p.stopione = CZAS_STOPIENIA; p.olej = 0; zglos('stopienie', { x: p.x, z: p.z }); return; }
  p.nietykalny = Math.max(0, p.nietykalny - dt); p.olej = Math.max(0, p.olej - dt);
  const grunt = naPodlozu(p.wLocie || p.nietykalny ? { przyczepnosc: 1, opor: 0, drgania: 0, typ: null } : gruntPod(p, s.plamy, s.czas, p.pod?.typ === 'posadzka' ? TOR.slisko : 1), p.wLocie ? null : podlozePod(p));
  if (grunt.typ === 'olej' && p.grunt !== 'olej') { // wjazd w olej
    p.olej = JAZDA.olej.czas;
    const strona = Math.sign(p.obrot * 4 + wejscie.skret) || (Math.sin(p.x * 3) > 0 ? 1 : -1);
    p.obrot += strona * JAZDA.olej.szarpniecie * Math.min(1, Math.abs(p.predkosc) / 60);
    zglos('olej');
  }
  if (PLYNY.includes(grunt.typ) && p.grunt !== grunt.typ && Math.hypot(p.vx, p.vz) > 25) zglos('ochlapanie', { plyn: grunt.typ, ile: 3 });
  p.grunt = grunt.typ;
  p.mydlo = grunt.typ === 'mydliny' ? JAZDA.mydlo.czas : Math.max(0, p.mydlo - dt);
  // Pasta oblepia koła: jeszcze przez chwilę po wyjechaniu z niej autko jedzie ciężej.
  p.pasta = grunt.typ === 'pasta' ? PASTA.czas : Math.max(0, p.pasta - dt); if (p.pasta && !p.wLocie) grunt.opor = Math.max(grunt.opor, (PASTA.opor * p.pasta) / PASTA.czas);
  if (grunt.typ === 'piasek') { if (!(p.zapad > 0)) zglos('piasek'); grunt.opor = grzeznie(p, dt); } else p.zapad = 0;
  klej(p, grunt, wejscie, dt, zglos);
  if (p.plaski > 0) { p.plaski = Math.max(0, p.plaski - dt); if (!p.wLocie) grunt.opor = Math.max(grunt.opor, 1.1); if (!p.plaski) zglos('ostygly'); } // zgniecione autko jedzie wolniej

  const x = p.x, z = p.z;
  krokPojazdu(p, wejscie, dt, grunt);
  skok(p, x, z, dt, zglos);
  if (p.upadek) return;
  if (TOR.klapa && naKlapie(p, TOR.klapa)) { wjazdNaKlape(s, p, TOR.klapa, zglos); return; }
  if (p.pod?.typ === 'tunel' && !p.wLocie) { wjazdDoRury(p); if (p.rura) return; }
  if (TOR.rant && !p.wLocie) rant(p, TOR.rant, zglos);
  const sila = zderzenia(p); if (sila > 12) { zglos('uderzenie', { sila }); if (s.niespodzianki) kotUderzony(s, { p }, zglos); }
}

// Rant wanny to niski garb przy wodzie. Szybkie autko wyskakuje na nim i leci do wody, wolne się odbija. Jadące wzdłuż tylko się o niego ociera.
const RANT = { szer: 1.45 + PROMIEN, // zderzak dotyka zewnętrznego skraju rantu
   wzdluz: 0.22, wyskok: 16, zPredkosci: 0.2 };
function rant(p, r, zglos) {
  if (Math.abs(p.y - r.y) > 1) return;
  const v = Math.hypot(p.vx, p.vz), sx = (r.x0 + r.x1) / 2, sz = (r.z0 + r.z1) / 2;
  for (const os of kolaAutka(p)) {
    // Odległość od zaokrąglonego otworu wanny i kierunek od wody na zewnątrz.
    const dx = os.x - sx, dz = os.z - sz, qx = Math.abs(dx) - (r.x1 - r.x0) / 2 + r.rog, qz = Math.abs(dz) - (r.z1 - r.z0) / 2 + r.rog, ax = Math.max(qx, 0), az = Math.max(qz, 0), d = Math.hypot(ax, az);
    const brak = RANT.szer - (d + Math.min(Math.max(qx, qz), 0) - r.rog); if (brak <= 0) continue;
    const nx = (d ? ax / d : qx > qz ? 1 : 0) * Math.sign(dx), nz = (d ? az / d : qx > qz ? 0 : 1) * Math.sign(dz), vn = -(p.vx * nx + p.vz * nz); if (vn <= 0 && brak < 0.3) continue;
    if (v >= r.prog && vn > RANT.wzdluz * v) { p.wLocie = true; p.odbicie = p.y; p.vy = RANT.wyskok + RANT.zPredkosci * v; p.y += 0.9; p.grunt = null; p.obrot *= 0.4; zglos('skok'); return; }
    const sila = odbij(p, os, nx, nz, Math.min(brak, 2), 0, 0, v >= r.prog ? 1.05 : 1.55); if (sila > 6) zglos('uderzenie', { sila });
  }
}

// Klapa kosza: wystrzeliwuje autko łukiem w tę stronę, w którą na nią wjechało. Krzywy najazd to krzywy lot. Otwarta dłużej niż chwilę to już dziura.
const naKlapie = (p, k) => !p.wLocie && Math.abs(p.y - k.y) < 1.5 && Math.abs(p.x - k.x) < k.a / 2 && Math.abs(p.z - k.z) < k.b / 2 - 3;
// Klapa losuje: częściej wrzuca autko do toalety, niż wyrzuca je na umywalkę. Najwyżej dwa razy z rzędu to samo autko.
export const TOALETA = { szansa: 0.65, zRzedu: 2, lot: 1.6, luk: 44, wir: 6.5 }; // lot w sekundach, luk i wir w centymetrach
function losToalety(s, p) {
  const wpada = (p.seria ?? 0) < TOALETA.zRzedu && s.los() < TOALETA.szansa; p.seria = wpada ? (p.seria ?? 0) + 1 : 0; return wpada;
}
function doToalety(p, t) { // spokojny, wysoki łuk z jednym fikołkiem, prosto na brzeg wiru w misce
  const a0 = Math.atan2(p.x - t.x, p.z - t.z), kat1 = a0 + Math.PI / 2, obrot = Math.atan2(Math.sin(kat1 - p.kat), Math.cos(kat1 - p.kat));
  p.vx = p.vz = p.vy = p.obrot = 0; p.bezwlad = null; p.poslizg = 0; p.pochyl = 0; p.olej = 0; p.grunt = null; p.hamuje = false;
  p.upadek = { nx: 0, nz: 1, kx: p.x, kz: p.z, ky: p.y, podparte: false, polowa: 0, teta: 0, w: 0, lezy: 0, toaleta: true, a0, lot: TOALETA.lot, czas: 0, z: { x: p.x, y: p.y, z: p.z, kat: p.kat }, do: { x: t.x + Math.sin(a0) * TOALETA.wir, y: t.woda + 0.4, z: t.z + Math.cos(a0) * TOALETA.wir * 0.75, kat: p.kat + obrot } };
}
// Po spłukaniu autko wraca na trasę przed podjazdem do kosza.
function przedWyrzutnie(z) {
  const { x, z: gdzie } = TOR.toaleta.powrot, { seria } = z.p; z.p = nowyPojazd(najblizszyPunkt(x, gdzie, 0)); z.p.seria = seria; z.p.nietykalny = NIETYKALNOSC; z.ominiety = 0; z.odBramki = 0;
}
function wjazdNaKlape(s, p, k, zglos) {
  if (s.klapa !== null && s.klapa > KLAPA.razem) {
    p.upadek = { nx: 0, nz: 0, kx: p.x, kz: p.z, ky: p.y, podparte: false, polowa: 0, teta: 0, w: 3, lezy: 0, kosz: true }; p.vx *= 0.1; p.vz *= 0.1; p.vy = 0; p.obrot = 0; p.pochyl = 0; return;
  }
  if (s.klapa === null) s.klapa = 0;
  if (TOR.toaleta && losToalety(s, p)) { doToalety(p, TOR.toaleta); zglos('wystrzal', { x: p.x, y: p.y, z: p.z }); return; }
  const { cel } = k, wys = cel.y + k.nadCelem - p.y, vy = Math.sqrt(2 * CIAZENIE * wys), t = vy / CIAZENIE + Math.sqrt((2 * k.nadCelem) / CIAZENIE);
  const kierunek = Math.hypot(p.vx, p.vz) > 5 ? Math.atan2(p.vx, p.vz) : p.kat, v = Math.hypot(cel.x - k.x, cel.z - p.z) / t;
  p.vx = Math.sin(kierunek) * v; p.vz = Math.cos(kierunek) * v; p.vy = vy; p.obrot = 0; p.poslizg = 0;
  p.wLocie = true; p.odbicie = p.y; p.y += 0.8; p.pod = null; p.grunt = null; zglos('wystrzal', { x: p.x, y: p.y, z: p.z });
}

// Wysokości: podjazdy, zjazdy z krawędzi, lot i lądowanie na niższym meblu.
function skok(p, x, z, dt, zglos) {
  const sx = Math.sin(p.kat), sz = Math.cos(p.kat), wzniesienie = p.wLocie ? 0 : Math.tan(p.pochyl); // na podjeździe przód jest wyżej niż środek
  // Bok mebla albo podniesiony koniec deski działa jak ściana.
  const czola = (q) => [2.05, -2.05, 0].some((o) => sciana(q.x + sx * o, q.z + sz * o, q.y + Math.max(0, wzniesienie * o)));
  // Skok z unoszącego się mostu: autko wybija się z krawędzi swojego skrzydła i przelatuje nad drugim, zamiast zaczepić o jego czubek.
  const zMostu = () => { p.wLocie = true; p.odbicie = p.y; p.vy = Math.max(66, (p.wznosi ?? 0) * 1.5); p.y += 0.8; p.zMostu = 0.3; zglos('skokMost'); };
  p.zMostu = Math.max(0, (p.zMostu ?? 0) - dt);
  if (!p.wLocie && p.pod?.typ === 'most' && Math.hypot(p.vx, p.vz) > 22 && czola(p)) { zMostu(); return; }
  if (!p.zMostu && czola(p)) {
    const nx = p.x; p.x = x; zglos('uderzenie', { sila: Math.hypot(p.vx, p.vz) }); p.obrot *= 0.5;
    if (p.wLocie && !czola(p)) p.vx *= -0.3; // w locie ociera się o ścianę i leci dalej wzdłuż niej
    else if (p.wLocie && (p.x = nx, p.z = z, !czola(p))) p.vz *= -0.3;
    else { p.x = x; p.z = z; p.vx *= -0.3; p.vz *= -0.3; }
    if (!p.wLocie) return;
  }
  let srodek = podpora(p.x, p.z, p.y);
  // Skrzydło mostu podnosi się pod kołami: rozpędzone autko wybija się z niego i leci na drugą stronę.
  if (!p.wLocie && p.pod?.typ === 'most' && (!srodek || p.y - srodek.h > 0.7) && Math.hypot(p.vx, p.vz) > 22) { zMostu(); return; }
  if (p.wLocie) {
    p.vy -= CIAZENIE * dt; p.y += p.vy * dt;
    if (p.bezwlad) { p.bezwlad.t += dt; p.beczka = p.bezwlad.strona * 0.55 * Math.sin(Math.min(1, p.bezwlad.t / 0.5) * Math.PI); p.pochyl += (Math.max(0.2, Math.min(1, 0.3 + p.vy * 0.02)) - p.pochyl) * Math.min(1, 9 * dt); } // podrzucone przez falę, koziołkuje bez kontroli
    else p.pochyl += (Math.max(-0.35, Math.min(0.35, p.vy * 0.008)) - p.pochyl) * Math.min(1, 5 * dt);
    if (srodek && p.y <= srodek.h) { zglos('ladowanie', { sila: -p.vy }); p.y = srodek.h; p.pod = srodek.pow; if (p.bezwlad) { p.bezwlad = null; p.beczka = 0; } if (['sofa', 'poduszka'].includes(p.pod.typ) && p.vy < -28) { p.vy *= -0.42; p.odbicie = p.y; p.y += 0.05; zglos('sprezyna'); } else { p.wLocie = false; p.vy = 0; } } // siedzisko sofy odbija
    else if (!srodek && p.y < p.odbicie - 7) zacznijUpadek(p); // pod autkiem nie ma już żadnego mebla
    return;
  }
  if (!srodek) { zacznijUpadek(p); return; }
  if (p.y - srodek.h > 0.7) { p.wLocie = true; p.odbicie = p.y; p.vy = Math.max(0, (p.wznosi ?? 0) * 1.35); zglos('skok'); return; }
  // Koło wiszące nad krawędzią trzyma się wysokości środka.
  const kolo = (o) => { const k = podpora(p.x + sx * o, p.z + sz * o, p.y + Math.max(0, wzniesienie * o)); return k && srodek.h - k.h < PROG_KOLA ? k.h : srodek.h; };
  const przod = kolo(2.05), tyl = kolo(-2.05), h = (przod + tyl) / 2;
  const m = srodek.pow, spad = m.y1 === undefined ? 0 : (m.y1 - m.y) / m.b;
  p.wznosi = spad * (p.vx * Math.sin(m.kat ?? 0) + p.vz * Math.cos(m.kat ?? 0)); p.y = h; p.pod = m; // z podjazdu wylatuje w górę
  const nachylenie = Math.atan2(przod - tyl, 4.1);
  p.pochyl += (nachylenie - p.pochyl) * Math.min(1, 20 * dt);
  const g = CIAZENIE * 0.35 * Math.sin(p.pochyl) * dt; p.vx -= sx * g; p.vz -= sz * g; // pod górę wolniej
}
const PROG_KOLA = 1.3;

// Środek autka minął krawędź: najpierw przechył, potem swobodny lot na podłogę.
function zacznijUpadek(p) {
  const m = p.pod, { x, z } = p;
  p.upadek = { nx: Math.sin(p.kat), nz: Math.cos(p.kat), kx: x, kz: z, ky: p.y, podparte: false, polowa: 0, teta: 0, w: 1.8, lezy: 0 };
  p.hamuje = false; p.olej = 0;
  if (p.wLocie || !m) { const v = Math.hypot(p.vx, p.vz); if (v > 5) { p.upadek.nx = p.vx / v; p.upadek.nz = p.vz / v; } p.wLocie = false; return; }
  const { lx, lz } = lokalnie(m, x, z), c = Math.cos(m.kat ?? 0), s = Math.sin(m.kat ?? 0);
  const bokiem = Math.abs(lx) - m.a / 2 > Math.abs(lz) - m.b / 2, nx = bokiem ? Math.sign(lx) * c : Math.sign(lz) * s, nz = bokiem ? -Math.sign(lx) * s : Math.sign(lz) * c;
  const poza = bokiem ? Math.abs(lx) - m.a / 2 : Math.abs(lz) - m.b / 2, wzdluz = Math.abs(Math.sin(p.kat) * nx + Math.cos(p.kat) * nz);
  Object.assign(p.upadek, { nx, nz, kx: x - nx * poza, kz: z - nz * poza, podparte: true, polowa: wzdluz * 4 + (1 - wzdluz) * 1.95, w: 0.5 });
}

const wMisce = (p, t) => t && ((p.x - t.x) / t.rx) ** 2 + ((p.z - t.z) / t.rz) ** 2 < 1;
const SPLUKANIE = 2.4; // ile sekund woda kręci autkiem, zanim wróci na tor
function krokUpadku(p, dt, zglos, chmura) { // chmura = sekundy od uderzenia do powrotu na tor
  const u = p.upadek, t = TOR.toaleta;
  if (u.toaleta && u.lezy) { // wir wciąga autko na dno miski
    u.lezy += dt; const k = Math.min(1, u.lezy / 1.8), r = TOALETA.wir * (1 - k), a = 3 * u.lezy + 7 * u.lezy ** 2 + (u.a0 ?? 0);
    p.x = t.x + Math.sin(a) * r; p.z = t.z + Math.cos(a) * r * 0.75; p.kat = a + Math.PI / 2; p.y = t.woda + 0.4 - 12 * k ** 2.4; u.teta = 0.5 * k;
    return u.lezy > SPLUKANIE;
  }
  if (u.lot) { // wyrzut z kosza do toalety
    u.czas += dt; const q = Math.min(1, u.czas / u.lot), m = q * q * (3 - 2 * q), miedzy = (o, f) => u.z[o] + (u.do[o] - u.z[o]) * f;
    p.x = miedzy('x', q); p.z = miedzy('z', q); p.y = miedzy('y', q) + 4 * TOALETA.luk * q * (1 - q); p.kat = miedzy('kat', m); u.teta = 2 * Math.PI * m;
    if (q === 1) { u.lezy = dt; u.teta = 0; zglos('toaleta', { x: p.x, y: t.woda, z: p.z }); }
    return false;
  }
  if (u.podparte) {
    const d = (p.x - u.kx) * u.nx + (p.z - u.kz) * u.nz;
    u.w += (7 + 9 * Math.max(0, d)) * Math.cos(u.teta) * dt; u.teta += u.w * dt;
    const vn = p.vx * u.nx + p.vz * u.nz, dodaj = Math.max(5 - vn, 90 * Math.sin(u.teta) * dt); // zsuwa się coraz szybciej
    p.vx += u.nx * dodaj; p.vz += u.nz * dodaj;
    const y = u.ky - Math.max(0, d) * Math.sin(u.teta); p.vy = (y - p.y) / dt; p.y = y;
    if (d > u.polowa * Math.cos(u.teta) || u.teta > 1.4) { u.podparte = false; u.w = Math.max(1.8, Math.min(u.w, 4.5)); }
  } else if (!u.lezy) {
    p.vy -= CIAZENIE * dt; p.y += p.vy * dt; u.teta += u.w * dt;
    if (!u.toaleta && !u.kosz && p.vy < 0 && p.y > t?.woda && p.y < t.brzeg && wMisce(p, t)) u.toaleta = true; // spadł do miski sam
    const dno = u.toaleta ? t.woda : dnoPod(p.x, p.z);
    if (p.y <= dno + 1.2) {
      // Uderzenie: autko znika w chmurze dymu albo w plusku wody i zostaje w miejscu aż do powrotu.
      p.y = dno + 1.2; p.vx = p.vz = p.vy = p.obrot = 0; u.lezy = dt;
      if (u.toaleta) u.a0 = Math.atan2(p.x - t.x, p.z - t.z); zglos(u.toaleta ? 'toaleta' : u.kosz ? 'kosz' : dno === poziomPodlogi() ? 'podloga' : 'plusk', { x: p.x, y: dno, z: p.z });
    }
  } else u.lezy += dt;
  const x = p.x, z = p.z;
  p.x += p.vx * dt; p.z += p.vz * dt; p.kat += p.obrot * dt;
  if (!u.podparte && !u.kosz && !u.toaleta && !u.lezy) odsunOdMebli(p);
  if (!u.podparte && sciana(p.x, p.z, p.y)) { p.x = x; p.z = z; p.vx *= -0.25; p.vz *= -0.25; } // odbija się od mebla
  if (TOR.pokoj) { p.x = Math.max(2, Math.min(TOR.pokoj.x - 2, p.x)); p.z = Math.max(2, p.z); if (TOR.pokoj.zamkniety) p.z = Math.min(TOR.pokoj.z - 2, p.z); } // ściana kuchni jest twarda także w locie
  p.obrot *= 1 - dt;
  return u.lezy > chmura;
}
