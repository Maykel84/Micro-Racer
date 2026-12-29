// Przeszkody z łazienki: node testy/lazienka.js
import { ustawTor, REKWIZYTY, TOR } from '../src/tor.js';
import { nowySwiat, krokSwiata, KLAPA } from '../src/swiat.js';
import { nowyPojazd, krokPojazdu } from '../src/pojazd.js';

ustawTor('lazienka');
let ok = true; const sprawdz = (nazwa, w, opis = '') => { ok &&= !!w; console.log(`${w ? 'OK ' : 'ŹLE'} ${nazwa} ${opis}`); }, GAZ = { gaz: 1, hamulec: 0, skret: 0, reczny: 0 }, NIC = { ...GAZ, gaz: 0 };
const auto = (s, x, z, y, kat, v = 60) => Object.assign(s.p, { x, z, y, kat, vx: Math.sin(kat) * v, vz: Math.cos(kat) * v, predkosc: v, nietykalny: 0 });
function jedz(s, sek, w = GAZ, co = () => {}) { const z = []; for (let i = 0; i < sek * 60; i++) { z.push(...krokSwiata(s, w, 1 / 60).map((e) => ({ ...e, t: i / 60 }))); co(s); } return z; }

for (const typ of ['mydlo', 'papier', 'szampon', 'odzywka']) {
  const r = REKWIZYTY.find((q) => q.typ === typ && (q.y ?? 0) < 1), s = nowySwiat(); auto(s, r.x, r.z - 20, 0, 0);
  const ile = s.plamy.length, z = jedz(s, 1.2), nowe = s.plamy.slice(ile);
  sprawdz(`${typ}: uderzenie zostawia plamę`, nowe.length > 0, nowe.map((p) => p.typ).join(','));
  if (typ === 'papier') { auto(s, 330, 330, 0, 0, 0); jedz(s, 4, NIC); const p = nowe.find((q) => q.rx > 6); auto(s, p.x - 34 * Math.cos(p.kat), p.z - 34 * Math.cos(p.kat), 0, 0, 80); Object.assign(s.p, { x: p.x - 20 * Math.sin(p.kat), z: p.z - 20 * Math.cos(p.kat), kat: p.kat, vx: 80 * Math.sin(p.kat), vz: 80 * Math.cos(p.kat) }); s.ominiety = 0; let v = 99; const r2 = jedz(s, 0.9, GAZ, () => { v = Math.min(v, s.p.predkosc); }); sprawdz('papier: przejazd rozrywa i zwalnia', p.rozdarty && v < 70, `najwolniej ${v.toFixed(0)} cm/s`); }
}
const k = TOR.klapa, najazd = (s) => auto(s, k.x, k.z + k.b / 2 - 2, k.y, Math.PI, 70);
{ const s = nowySwiat({ los: () => 0.99 }); najazd(s); const z = jedz(s, 1.5); sprawdz('klapa: pierwszy wylatuje na umywalkę', z.some((e) => e.typ === 'wystrzal') && s.p.y > 70, `y ${s.p.y.toFixed(0)}`); }
for (const [po, typ] of [[0.1, 'wystrzal'], [0.5, 'kosz']]) { const s = nowySwiat({ los: () => 0.99 }); s.klapa = po; najazd(s); const z = jedz(s, 1.2); sprawdz(`klapa: następny po ${po} s`, z.some((e) => e.typ === typ), typ); }
{ const s = nowySwiat(); s.klapa = 0; const z = jedz(s, KLAPA.zamyka + 0.2, NIC).find((e) => e.typ === 'zamkniecie'); sprawdz('klapa zamyka się po sekundzie', z && Math.abs(z.t - KLAPA.zamyka) < 0.1 && s.klapa === null); }
{ const s = nowySwiat(), a = TOR.zlew.woda; jedz(s, 20, NIC); sprawdz('woda w wannie rośnie', TOR.zlew.woda > a, `${a} -> ${TOR.zlew.woda.toFixed(1)}`); const x = nowySwiat(); auto(x, 52, 300, 58, 0, 0); sprawdz('wpadnięcie do wanny to plusk', jedz(x, 2, NIC).some((e) => e.typ === 'plusk')); }
{ const r = REKWIZYTY.find((q) => q.typ === 'papier'), s = nowySwiat(); auto(s, r.x, r.z - 16, 0, 0, 80); let v = 99; jedz(s, 0.6, NIC, () => { v = Math.min(v, s.p.predkosc); }); sprawdz('rolka zatrzymuje autko', v < 12 && s.rekwizyty.find((q) => q.typ === 'papier').uderzony, `${v.toFixed(0)} cm/s`); }
{ const lot = (o) => { const s = nowySwiat({ los: () => 0.99 }); najazd(s); const w = Math.PI + o; Object.assign(s.p, { kat: w, vx: Math.sin(w) * 70, vz: Math.cos(w) * 70 }); let kat = null; for (const i of Array(120).keys()) { if (krokSwiata(s, GAZ, 1 / 60).some((e) => e.typ === 'wystrzal')) kat = Math.atan2(s.p.vx, s.p.vz); if (kat !== null) break; } const d = kat - Math.PI; return Math.atan2(Math.sin(d), Math.cos(d)); };
  const k = [-0.2, 0, 0.2].map(lot); sprawdz('klapa rzuca pod kątem najazdu', k[0] < -0.1 && Math.abs(k[1]) < 0.02 && k[2] > 0.1, k.map((x) => (x * 57.3).toFixed(0) + '°').join(' ')); }
{ // rolka jest twarda zawsze: w różne miejsca, z różną prędkością, kilka razy pod rząd i z gazem do dechy
  let najblizej = 99, przeszlo = 0, najszybciej = 0, zly = '', wstega = 0, droga = 0;
  for (const typ of REKWIZYTY.filter((q) => q.typ === 'papier')) for (const v of [30, 60, 95]) for (const bok of [-3, 0, 3]) {
    const s = nowySwiat(), r = s.rekwizyty.find((q) => q.x === typ.x && q.z === typ.z), x0 = r.x, z0 = r.z;
    for (let raz = 0; raz < 3; raz++) {
      const w = raz * 2.1; auto(s, r.x - Math.sin(w) * 14 + Math.cos(w) * bok, r.z - Math.cos(w) * 14 - Math.sin(w) * bok, 0, w, v); s.ominiety = 0;
      let bylo = false, za = 0; jedz(s, 0.5, GAZ, () => { if (za && !--za && !raz) { // przy następnych próbach rolka jeszcze ucieka, więc autko może jechać tuż za nią
        const v2 = Math.hypot(s.p.vx, s.p.vz); najszybciej = Math.max(najszybciej, v2); if (v2 > 30) zly = `${typ.x} v${v} bok${bok} raz${raz}`; } const d = Math.min(...[2.05, -2.05].map((o) => Math.hypot(s.p.x + Math.sin(s.p.kat) * o - r.x, s.p.z + Math.cos(s.p.kat) * o - r.z))) - r.r - 1.95; if (s.p.nietykalny || s.p.upadek) return; najblizej = Math.min(najblizej, d); if (d < 1.2 && !bylo && r.vx ** 2 + r.vz ** 2 > 9) { bylo = true; za = 3; } });
      if (!bylo) przeszlo++;
    }
    wstega = Math.max(wstega, ...r.pasy.map((p) => p.rx * 2)); droga = Math.max(droga, Math.hypot(r.x - x0, r.z - z0));
  }
  sprawdz('przez rolkę nie da się przejechać', najblizej > -1.7 && !zly, `najgłębiej ${najblizej.toFixed(2)} cm, prędkość po zderzeniu do ${najszybciej.toFixed(0)} cm/s, bez styku ${przeszlo}/135 ${zly}`);
  sprawdz('rolka odsuwa się i rozwija', droga > 20 && wstega > 20, `przesunięcie do ${droga.toFixed(0)} cm, wstęga do ${wstega.toFixed(0)} cm`);
}
for (const [i, q] of TOR.plamy.filter((x) => x.typ === 'pasta').entries()) { // pasta zatrzymuje na chwilę i zawsze puszcza
  const s = nowySwiat(); s.rekwizyty = []; auto(s, q.x, q.z, q.y, Math.PI / 2 * (i === 1 ? 2 : i ? 1 : 3), 50); let min = 99; const z = jedz(s, 1.4, GAZ, () => { min = Math.min(min, Math.abs(s.p.predkosc)); }), od = z.find((e) => e.typ === 'przyklejenie')?.t, do_ = z.find((e) => e.typ === 'oderwanie')?.t;
  sprawdz(`pasta ${i + 1} przykleja i puszcza`, min < 12 && do_ - od > 0.4 && do_ - od < 0.8 && z.filter((e) => e.typ === 'przyklejenie').length === 1, `najwolniej ${min.toFixed(0)} cm/s, trzymała ${(do_ - od).toFixed(2)} s`); }
{ const q = TOR.plamy.find((x) => x.typ === 'pasta'), s = nowySwiat(); auto(s, q.x, q.z, q.y, 0, 60); jedz(s, 0.1, NIC); const w = s.p.pasta; sprawdz('pasta oblepia koła', w > 3, `${w.toFixed(1)} s`); }
{ // rant wanny z różną prędkością: wolno się odbija, od 40 cm/s wyskakuje i wpada do wody, wzdłuż tylko ociera
  const proba = (v, w) => { const s = nowySwiat(); auto(s, 18, 300, 56, w, v); const z = jedz(s, 1.6, NIC); return z.some((e) => e.typ === 'plusk') ? 'plusk' : z.some((e) => e.typ === 'skok') ? 'skok' : s.p.upadek ? 'upadek' : 'zostaje'; }, P = Math.PI / 2;
  const w = [[20, P], [38, P], [48, P], [60, P * 0.6], [90, P], [70, 0.1]].map(([v, k]) => proba(v, k)); sprawdz('rant wanny', w.join() === 'zostaje,zostaje,plusk,plusk,plusk,zostaje', w.join(', '));
}
const TRAFIA = () => 0, WYRZUCA = () => 0.99;
{ // krzywy najazd wyrzuca w kierunku najazdu, a losowy pech do toalety zawsze kończy się powrotem przed podjazd
  const proba = (los, o, x) => { const s = nowySwiat({ los }), w = Math.PI + o; najazd(s); Object.assign(s.p, { x: k.x + x, kat: w, vx: Math.sin(w) * 70, vz: Math.cos(w) * 70 }); s.okrazenie = 1; krokSwiata(s, NIC, 1 / 60); const d = Math.atan2(s.p.vx, s.p.vz) - Math.PI, kat = Math.atan2(Math.sin(d), Math.cos(d)); let skok = 0, x0 = s.p.x, y0 = s.p.y, z0 = s.p.z; const z = jedz(s, 6, NIC, () => { if (s.p.upadek?.toaleta) skok = Math.max(skok, Math.hypot(s.p.x - x0, s.p.y - y0, s.p.z - z0)); x0 = s.p.x; y0 = s.p.y; z0 = s.p.z; }); return { kat, skok, t: z.find((e) => e.typ === 'toaleta')?.t, p: z.find((e) => e.typ === 'powrot')?.t, gdzie: `${s.p.x | 0},${s.p.z | 0},${s.p.y | 0}`, lezy: !!s.p.upadek }; };
  const krzywe = [-0.9, -0.5, 0.35, 0.6].map((o) => ({ o, ...proba(WYRZUCA, o, 0) })); sprawdz('krzywy najazd wyrzuca w swoją stronę', krzywe.every((q) => Math.abs(q.kat - q.o) < 0.06 && !q.lezy), krzywe.map((q) => `${(q.o * 57.3).toFixed(0)}° -> ${(q.kat * 57.3).toFixed(0)}° koniec ${q.gdzie}`).join(' | '));
  const pech = [[0, 0], [0.4, 8], [-0.4, -8]].map(([o, x]) => proba(TRAFIA, o, x)); sprawdz('pech: toaleta i powrót przed podjazd', pech.every((q) => q.t > 1.4 && q.p > q.t && /^34[34],28[78],0$/.test(q.gdzie) && q.skok < 4), pech.map((q) => `lot ${q.t?.toFixed(2)} s, powrót ${q.p?.toFixed(2)} s na ${q.gdzie}, największy krok ${q.skok.toFixed(1)} cm`).join(' | '));
  let ile = 0, seria = 0, naj = 0; const s = nowySwiat(), N = 3000; for (let i = 0; i < N; i++) { const { seria: byla } = s.p; najazd(s); Object.assign(s.p, { upadek: null, wLocie: false, seria: byla }); s.klapa = null; krokSwiata(s, NIC, 1 / 60); if (s.p.upadek?.toaleta) { ile++; naj = Math.max(naj, ++seria); } else seria = 0; }
  sprawdz('losowanie toalety', ile / N > 0.48 && ile / N < 0.56 && naj === 2, `${((100 * ile) / N).toFixed(0)}% rzutów, najwięcej z rzędu ${naj}`);
}
{ // mydło ślizga prawie jak olej: o ile stopni autko zmieni kierunek jazdy przez sekundę pełnego skrętu
  const zakret = (stan, chwyt, reczny = 0) => { const p = nowyPojazd({ x: 0, z: 0, kat: 0 }); p.vz = 65; for (let i = 0; i < 60; i++) { Object.assign(p, stan); krokPojazdu(p, { gaz: 0.6, hamulec: 0, skret: 1, reczny }, 1 / 60, { przyczepnosc: chwyt, opor: 0, drgania: 0 }); } return Math.abs(Math.atan2(p.vx, p.vz)) * 57.3; };
  const sucho = zakret({}, 1), mydlo = zakret({ mydlo: 1 }, 0.28), olej = zakret({ olej: 1 }, 0.2), spacja = zakret({ mydlo: 1 }, 0.28, 1), ile = (sucho - mydlo) / (sucho - olej);
  sprawdz('mydło jak lód', ile > 0.68 && ile < 0.85 && spacja > mydlo, `skręt: sucho ${sucho.toFixed(0)}°, mydło ${mydlo.toFixed(0)}° (ze spacją ${spacja.toFixed(0)}°), olej ${olej.toFixed(0)}° | ${(100 * ile).toFixed(0)}% poślizgu oleju`);
}
process.exit(ok ? 0 : 1);
