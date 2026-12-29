// Niespodzianki salonu: node testy/salon.js
import { wysypKwiaty } from '../src/kwiaty.js';
import { ustawTor, TOR, REKWIZYTY } from '../src/tor.js';
import { nowySwiat, krokSwiata } from '../src/swiat.js';

ustawTor('salon');
let ok = true; const sprawdz = (nazwa, w, opis = '') => { ok &&= !!w; console.log(`${w ? 'OK ' : 'ŹLE'} ${nazwa} ${opis}`); }, GAZ = { gaz: 1, hamulec: 0, skret: 0, reczny: 0 }, NIC = { ...GAZ, gaz: 0 };
const auto = (s, x, z, y, kat, v = 60) => { Object.assign(s.p, { x, z, y, kat, vx: Math.sin(kat) * v, vz: Math.cos(kat) * v, predkosc: v, nietykalny: 0, wLocie: false, obrot: 0, przedtem: null }); s.ominiety = 0; };
function jedz(s, sek, w = GAZ, co = () => {}) { const z = []; for (let i = 0; i < sek * 60; i++) { z.push(...krokSwiata(s, w, 1 / 60).map((e) => ({ ...e, t: i / 60 }))); co(s); } return z; }
const ma = (z, typ) => z.some((e) => e.typ === typ), KOM = 80, RTV = 50, SOFA = 44, STOL = 45, PAR = 90;

for (const mocny of [false, true]) { // soundbar: najpierw drży, potem rzuca; zapowiedź daje czas na ucieczkę
  const s = nowySwiat({ los: () => 0.5 }); auto(s, 286, 38, RTV, Math.PI / 2, 0); Object.assign(s.niespodzianki.bas, { czas: 0, nr: 1 });
  jedz(s, 0.05, NIC); s.niespodzianki.bas.mocny = mocny; const z = jedz(s, 0.9, NIC), przed = s.p.z, z2 = jedz(s, 1.2, NIC);
  sprawdz(`soundbar ${mocny ? 'mocny' : 'słaby'}: zapowiedź, potem podmuch`, !ma(z, 'bas') && ma(z2, 'bas') && (s.p.z - przed > 3 || ma(z2, 'krawedz') || s.p.upadek), `z ${przed.toFixed(0)} -> ${s.p.z.toFixed(0)}`);
}
{ const s = nowySwiat(); auto(s, 150, 40, KOM, Math.PI / 2, 60); const z = jedz(s, 1.4); sprawdz('klawisze grają po kolei', z.filter((e) => e.typ === 'klawisz').length > 12, `${z.filter((e) => e.typ === 'klawisz').length} dźwięków`); }
{ const s = nowySwiat(); auto(s, 245, 40, RTV, Math.PI / 2, 60); const z = jedz(s, 1); sprawdz('kabel podbija autko', ma(z, 'kabel') && ma(z, 'ladowanie')); }
for (const r of REKWIZYTY.filter((q) => q.typ === 'wazon')) { // każdy z trzech wazonów wylewa wodę i kwiaty, raz
  const s = nowySwiat(); auto(s, r.x, r.z - 14, PAR, 0, 60); const ile = s.plamy.length, z = jedz(s, 0.8), nowe = s.plamy.slice(ile).map((p) => p.typ);
  sprawdz(`wazon ${r.kolor}`, nowe.includes('woda') && s.kwiaty.length === 7, `${nowe.join(',')}, kwiatów ${s.kwiaty.length}`); auto(s, r.x, r.z - 14, PAR, 0, 60); sprawdz('  drugi raz już nic', !ma(jedz(s, 0.8), 'rozlanie'));
}
{ // kwiat: wolne autko go odsuwa i wygina, szybkie przejeżdża po nim i przygniata, a samo zwalnia tylko trochę
  const w = {}; for (const v of [18, 80]) { const s = nowySwiat(); s.rekwizyty = []; s.plamy = []; s.ilePomaranczy = 1; const f = wysypKwiaty({ x: 240, z: 88, y: 0, kierunek: Math.PI / 2, kolor: 0 })[3]; f.w.forEach((o, i) => Object.assign(o, { x: (v < 40 ? 237 : 234) + i * 2.7, z: 95, vx: 0, vz: 0 })); f.y = 0; f.vy = 0; s.kwiaty = [f]; const b = nowySwiat(); b.rekwizyty = []; b.plamy = []; b.ilePomaranczy = 1;
    for (const q of [s, b]) auto(q, 241, 82, 0, 0, v); let zgniot = 0, krzywy = 0; for (let i = 0; i < 50; i++) { for (const q of [s, b]) { const g = Math.hypot(q.p.vx, q.p.vz) < v ? GAZ : NIC; jedz(q, 1 / 60, g); } zgniot = Math.max(zgniot, f.zgniot); krzywy = Math.max(krzywy, 8.1 - Math.hypot(f.w[3].x - f.w[0].x, f.w[3].z - f.w[0].z)); } const dl = f.w.slice(1).map((o, i) => Math.hypot(o.x - f.w[i].x, o.z - f.w[i].z)); w[v] = { ruch: Math.max(...f.w.map((o) => Math.abs(o.z - 95))), krzywy, zgniot, zwolnil: 1 - (s.p.z - 82) / (b.p.z - 82), dl: Math.max(...dl.map((d) => Math.abs(d - 2.7))) }; }
  const opis = Object.entries(w).map(([v, q]) => `${v} cm/s: przesunięty ${q.ruch.toFixed(1)} cm, zgięty o ${q.krzywy.toFixed(1)}, zgnieciony ${q.zgniot.toFixed(1)}, autko wolniejsze o ${(q.zwolnil * 100).toFixed(0)}%, łodyga ±${q.dl.toFixed(1)}`).join(' | ');
  sprawdz('kwiat ugina się i odsuwa', w[18].ruch > 2 && w[18].krzywy > 0.4 && w[80].ruch > 0.5 && w[80].zgniot > 0.5 && w[80].zwolnil < 0.2 && Math.max(w[18].dl, w[80].dl) < 1.2, opis);
}
{ const r = REKWIZYTY.find((q) => q.typ === 'ramka' && q.x === 86), s = nowySwiat(); auto(s, r.x, r.z + 14, KOM, Math.PI, 60); const z = jedz(s, 0.5); sprawdz('ramka pada i jest śliska', ma(z, 'rozlanie') && s.plamy.some((p) => p.typ === 'szybka')); }
for (const [v, typ] of [[25, 'chwianie'], [75, 'upadekFigurki']]) { const r = REKWIZYTY.find((q) => q.typ === 'figurka'), s = nowySwiat(); auto(s, r.x - 11, r.z, KOM, Math.PI / 2, v); sprawdz(`flaming przy ${v} cm/s: ${typ}`, ma(jedz(s, 0.5, NIC), typ)); }
{ // świeca nie zmienia autka: żadnego osmalenia
  const w = TOR.swiece[0], s = nowySwiat(); auto(s, w.x, w.z - 14, STOL, 0, 40); const z = jedz(s, 0.7); sprawdz('świeca nie osmala autka', !ma(z, 'osmalenie') && !s.osmalony);
}
{ const s = nowySwiat(), bylo = new Set(); jedz(s, 20, NIC, () => s.plamy.forEach((p) => p.swieca !== undefined && bylo.add(p.typ))); sprawdz('wosk klei, a potem twardnieje', bylo.has('wosk') && bylo.has('woskTwardy')); }
{ // ogon: zapowiedź, zamiatanie i oko kota
  const s = nowySwiat(), o = s.niespodzianki.ogon; o.czas = 0; auto(s, 217, 380, SOFA, -Math.PI / 2, 0); jedz(s, 0.5, NIC); sprawdz('ogon najpierw drga', o.faza === 'drga'); const x = [s.p.x, s.p.z], z = jedz(s, 5, NIC); sprawdz('ogon przestawia autko, kot patrzy', ma(z, 'zgarniecie') && Math.hypot(s.p.x - x[0], s.p.z - x[1]) > 3, `o ${Math.hypot(s.p.x - x[0], s.p.z - x[1]).toFixed(0)} cm`);
  let blizej = 0, utkwilo = 0; const start = [[215, 365], [205, 370], [230, 358], [222, 362]]; for (const [ax, az] of start) { const q = nowySwiat(); q.niespodzianki.ogon.czas = 0; q.niespodzianki.lapa.czas = q.niespodzianki.bas.czas = 99; auto(q, ax, az, SOFA, -Math.PI / 2, 0); let naj = 999, nahak = 0; jedz(q, 4.2, NIC, (w) => { naj = Math.max(-999, w.p.z); nahak = Math.max(nahak, ...w.niespodzianki.ogon.kulki.map((k) => k.x)); }); blizej += naj > az + 5; utkwilo += nahak > 285; }
  sprawdz('ogon zgarnia autka w stronę kota i nie sięga bramki', blizej === start.length && !utkwilo, `${blizej} z ${start.length}`);
}
{ const s = nowySwiat(); auto(s, 340, 385, SOFA + 14, -Math.PI / 2, 40); s.p.wLocie = true; s.p.vy = -40; sprawdz('sofa sprężynuje', ma(jedz(s, 0.6, NIC), 'sprezyna')); }
{ // łapa: ostrzega, a potem trąca autko, które jedzie obok kota
  let traf = 0, zapowiedz = 0; for (let i = 0; i < 8; i++) { const s = nowySwiat({ los: () => 0.5 }); s.niespodzianki.bas.czas = 99; s.niespodzianki.lapa.czas = 0; s.niespodzianki.ogon.czas = 99; auto(s, 312, 390 - 2.6 * i, SOFA, -Math.PI / 2, 60); const z = jedz(s, 2, NIC); zapowiedz += ma(z, 'lapaWGorze'); traf += ma(z, 'lapa'); }
  sprawdz('łapa ostrzega i czasem trafia', zapowiedz === 8 && traf > 1, `trafienia ${traf} z 8`);
  // wysunięta łapa jest twarda: autko staje, a obok zostaje przejazd
  const proba = (az) => { const s = nowySwiat(), l = s.niespodzianki.lapa; s.niespodzianki.bas.czas = s.niespodzianki.ogon.czas = 99; Object.assign(l, { faza: 'lezy', czas: 1.4, trafieni: [] }); auto(s, 285, az, SOFA, -Math.PI / 2, 60); jedz(s, 1.1); return s.p.x; };
  const srodek = proba(380), bokiem = proba(357); sprawdz('leżąca łapa blokuje, a bokiem da się przejechać', srodek > 250 && bokiem < 240, `środkiem x ${srodek.toFixed(0)}, bokiem x ${bokiem.toFixed(0)}`);
  const s = nowySwiat(), l = s.niespodzianki.lapa; s.niespodzianki.bas.czas = s.niespodzianki.ogon.czas = 99; Object.assign(l, { faza: 'macha', czas: 0.45, trafieni: [] }); auto(s, 262, 381, SOFA, -Math.PI / 2, 0); const z = jedz(s, 1, NIC); sprawdz('łapa przesuwa stojące autko, ale nie zrzuca go z sofy', ma(z, 'lapa') && Math.hypot(s.p.x - 262, s.p.z - 381) > 8 && !s.p.upadek && s.p.y > 40, `na ${s.p.x | 0},${s.p.z | 0}`);
}
{ // figurka o 35% cięższa od wazonu: przy tym samym uderzeniu jedzie krócej i bardziej hamuje autko
  const w = {}; for (const typ of ['wazon', 'figurka']) { const s = nowySwiat(), r = s.rekwizyty.find((q) => q.typ === typ && (typ === 'wazon' || q.wzor)); Object.assign(r, { x: 240, z: 95, y: 0, uderzony: true, pada: 0, vx: 0, vz: 0 }); s.plamy = []; s.rekwizyty = [r]; s.ilePomaranczy = 1; auto(s, 240, 82, 0, 0, 60); jedz(s, 1.2, NIC); w[typ] = { droga: r.z - 95, v: s.p.z }; }
  sprawdz('figurka daje się przesunąć, ciężej niż wazon', w.figurka.droga > 4 && w.figurka.droga < w.wazon.droga * 0.85, `figurka ${w.figurka.droga.toFixed(0)} cm, wazon ${w.wazon.droga.toFixed(0)} cm`);
}
{ // świeży wosk trzyma koła jak pasta
  const s = nowySwiat(), k = s.plamy.find((p) => p.swieca === 0); k.od = -1; auto(s, k.x - 12, k.z, STOL, Math.PI / 2, 50); const z = jedz(s, 1.6); sprawdz('wosk przykleja i puszcza', ma(z, 'przyklejenie') && ma(z, 'oderwanie'));
}
{ // skok z poduszki i skocznia z książek nad tunelem
  const s = nowySwiat(); auto(s, 366, 398, SOFA, -Math.PI / 2, 60); let h = 0; jedz(s, 1, GAZ, (q) => { h = Math.max(h, q.p.y - SOFA); }); sprawdz('poduszka wybija', h > 9, `${h.toFixed(0)} cm`);
  const t = nowySwiat(); auto(t, 420, 122, 0, -Math.PI / 2, 60); let naj = 0; const z = jedz(t, 3, GAZ, (q) => { naj = Math.max(naj, q.p.y); }); sprawdz('skocznia nad tunelem', naj > 20 && ma(z, 'ladowanie') && t.p.x < 260, `${naj.toFixed(0)} cm, x ${t.p.x | 0}`);
  const d = nowySwiat(); auto(d, 300, 150, 0, Math.PI, 40); jedz(d, 1, GAZ); sprawdz('tunel pod skocznią', d.p.z < 105 && d.p.y === 0, `z ${d.p.z | 0}`);
}
{ // każda nawierzchnia jeździ inaczej
  const pr = (x, z, y, kat) => { const s = nowySwiat(); s.plamy = []; s.rekwizyty = []; s.ilePomaranczy = 1; auto(s, x, z, y, kat, 85); jedz(s, 1.4); return Math.hypot(s.p.vx, s.p.vz); };
  const dywan = pr(110, 300, 0, Math.PI), parkiet = pr(452, 215, 0, Math.PI); sprawdz('dywan zwalnia, a parkiet jest szybki', dywan < parkiet - 3, `${dywan.toFixed(0)} i ${parkiet.toFixed(0)} cm/s`);
}
{ // robot przez 5 minut nigdzie nie utyka, także z przewróconymi przedmiotami na drodze
  const s = nowySwiat(); auto(s, 20, 20, KOM, 0, 0); let postoj = 0, naj = 0, stad = null, przesuniete = 0; const w = s.rekwizyty.filter((q) => q.typ === 'wazon'); jedz(s, 3, NIC); w.forEach((r, i) => Object.assign(r, { x: [160, 118, 200][i], z: [98, 140, 216][i], y: 0, uderzony: true, vx: 0, vz: 0 })); const bylo = w.map((r) => [r.x, r.z]);
  for (let i = 0; i < 300; i++) { s.p.nietykalny = 9; jedz(s, 1, NIC); const o = s.pomarancze.find((q) => q.typ === 'odkurzacz'); if (stad && Math.hypot(o.x - stad[0], o.z - stad[1]) < 3) postoj++; else postoj = 0; naj = Math.max(naj, postoj); stad = [o.x, o.z]; }
  przesuniete = w.filter((r, i) => Math.hypot(r.x - bylo[i][0], r.z - bylo[i][1]) > 5).length; sprawdz('robot nie utyka i odsuwa przewrócone rzeczy', naj < 4 && przesuniete > 0, `najdłuższy postój ${naj} s, odsunięte ${przesuniete}`);
}
process.exit(ok ? 0 : 1);
