// Living room surprises: node tests/livingRoom.js
import { wysypKwiaty } from '../src/flowers.js';
import { ustawTor, TOR, REKWIZYTY } from '../src/track.js';
import { nowySwiat, krokSwiata } from '../src/world.js';

ustawTor('salon');
let ok = true; const sprawdz = (nazwa, w, opis = '') => { ok &&= !!w; console.log(`${w ? 'OK ' : 'FAIL'} ${nazwa} ${opis}`); }, GAZ = { gaz: 1, hamulec: 0, skret: 0, reczny: 0 }, NIC = { ...GAZ, gaz: 0 };
const auto = (s, x, z, y, kat, v = 60) => { Object.assign(s.p, { x, z, y, kat, vx: Math.sin(kat) * v, vz: Math.cos(kat) * v, predkosc: v, nietykalny: 0, wLocie: false, obrot: 0, przedtem: null }); s.ominiety = 0; };
function jedz(s, sek, w = GAZ, co = () => {}) { const z = []; for (let i = 0; i < sek * 60; i++) { z.push(...krokSwiata(s, w, 1 / 60).map((e) => ({ ...e, t: i / 60 }))); co(s); } return z; }
const ma = (z, typ) => z.some((e) => e.typ === typ), KOM = 80, RTV = 50, SOFA = 44, STOL = 45, PAR = 90;

for (const mocny of [false, true]) { // soundbar: trembles first, then throws; the warning gives time to escape
  const s = nowySwiat({ los: () => 0.5 }); auto(s, 286, 38, RTV, Math.PI / 2, 0); Object.assign(s.niespodzianki.bas, { czas: 0, nr: 1 });
  jedz(s, 0.05, NIC); s.niespodzianki.bas.mocny = mocny; const z = jedz(s, 0.9, NIC), przed = s.p.z, z2 = jedz(s, 1.2, NIC);
  sprawdz(`soundbar ${mocny ? 'mocny' : 'weak'}: warning, then the blast`, !ma(z, 'bas') && ma(z2, 'bas') && (s.p.z - przed > 3 || ma(z2, 'krawedz') || s.p.upadek), `z ${przed.toFixed(0)} -> ${s.p.z.toFixed(0)}`);
}
{ const s = nowySwiat(); auto(s, 150, 40, KOM, Math.PI / 2, 60); const z = jedz(s, 1.4); sprawdz('keys play in order', z.filter((e) => e.typ === 'klawisz').length > 12, `${z.filter((e) => e.typ === 'klawisz').length} sounds`); }
{ const s = nowySwiat(); auto(s, 245, 40, RTV, Math.PI / 2, 60); const z = jedz(s, 1); sprawdz('a cable bumps the car', ma(z, 'kabel') && ma(z, 'ladowanie')); }
for (const r of REKWIZYTY.filter((q) => q.typ === 'wazon')) { // each of the three vases spills water and flowers, once
  const s = nowySwiat(); auto(s, r.x, r.z - 14, PAR, 0, 60); const ile = s.plamy.length, z = jedz(s, 0.8), nowe = s.plamy.slice(ile).map((p) => p.typ);
  sprawdz(`vase ${r.kolor}`, nowe.includes('woda') && s.kwiaty.length === 7, `${nowe.join(',')}, flowers ${s.kwiaty.length}`); auto(s, r.x, r.z - 14, PAR, 0, 60); sprawdz('  nothing the second time', !ma(jedz(s, 0.8), 'rozlanie'));
}
{ // flower: a slow car pushes and bends it, a fast one drives over and squashes it and slows down only a little
  const w = {}; for (const v of [18, 80]) { const s = nowySwiat(); s.rekwizyty = []; s.plamy = []; s.ilePomaranczy = 1; const f = wysypKwiaty({ x: 240, z: 88, y: 0, kierunek: Math.PI / 2, kolor: 0 })[3]; f.w.forEach((o, i) => Object.assign(o, { x: (v < 40 ? 237 : 234) + i * 2.7, z: 95, vx: 0, vz: 0 })); f.y = 0; f.vy = 0; s.kwiaty = [f]; const b = nowySwiat(); b.rekwizyty = []; b.plamy = []; b.ilePomaranczy = 1;
    for (const q of [s, b]) auto(q, 241, 82, 0, 0, v); let zgniot = 0, krzywy = 0; for (let i = 0; i < 50; i++) { for (const q of [s, b]) { const g = Math.hypot(q.p.vx, q.p.vz) < v ? GAZ : NIC; jedz(q, 1 / 60, g); } zgniot = Math.max(zgniot, f.zgniot); krzywy = Math.max(krzywy, 8.1 - Math.hypot(f.w[3].x - f.w[0].x, f.w[3].z - f.w[0].z)); } const dl = f.w.slice(1).map((o, i) => Math.hypot(o.x - f.w[i].x, o.z - f.w[i].z)); w[v] = { ruch: Math.max(...f.w.map((o) => Math.abs(o.z - 95))), krzywy, zgniot, zwolnil: 1 - (s.p.z - 82) / (b.p.z - 82), dl: Math.max(...dl.map((d) => Math.abs(d - 2.7))) }; }
  const opis = Object.entries(w).map(([v, q]) => `${v} cm/s: moved ${q.ruch.toFixed(1)} cm, bent by ${q.krzywy.toFixed(1)}, squashed ${q.zgniot.toFixed(1)}, car slower by ${(q.zwolnil * 100).toFixed(0)}%, stem ±${q.dl.toFixed(1)}`).join(' | ');
  sprawdz('a flower bends and moves aside', w[18].ruch > 2 && w[18].krzywy > 0.4 && w[80].ruch > 0.5 && w[80].zgniot > 0.5 && w[80].zwolnil < 0.2 && Math.max(w[18].dl, w[80].dl) < 1.2, opis);
}
{ const r = REKWIZYTY.find((q) => q.typ === 'ramka' && q.x === 86), s = nowySwiat(); auto(s, r.x, r.z + 14, KOM, Math.PI, 60); const z = jedz(s, 0.5); sprawdz('a frame falls and is slippery', ma(z, 'rozlanie') && s.plamy.some((p) => p.typ === 'szybka')); }
for (const [v, typ] of [[25, 'chwianie'], [75, 'upadekFigurki']]) { const r = REKWIZYTY.find((q) => q.typ === 'figurka'), s = nowySwiat(); auto(s, r.x - 11, r.z, KOM, Math.PI / 2, v); sprawdz(`flamingo at ${v} cm/s: ${typ}`, ma(jedz(s, 0.5, NIC), typ)); }
{ // a candle does not change the car: no scorching
  const w = TOR.swiece[0], s = nowySwiat(); auto(s, w.x, w.z - 14, STOL, 0, 40); const z = jedz(s, 0.7); sprawdz('a candle does not scorch the car', !ma(z, 'osmalenie') && !s.osmalony);
}
{ const s = nowySwiat(), bylo = new Set(); jedz(s, 20, NIC, () => s.plamy.forEach((p) => p.swieca !== undefined && bylo.add(p.typ))); sprawdz('wax sticks, then hardens', bylo.has('wosk') && bylo.has('woskTwardy')); }
{ // tail: warning, sweep and the cat's eye
  const s = nowySwiat(), o = s.niespodzianki.ogon; o.czas = 0; auto(s, 217, 380, SOFA, -Math.PI / 2, 0); jedz(s, 0.5, NIC); sprawdz('the tail twitches first', o.faza === 'drga'); const x = [s.p.x, s.p.z], z = jedz(s, 5, NIC); sprawdz('the tail moves the car, the cat watches', ma(z, 'zgarniecie') && Math.hypot(s.p.x - x[0], s.p.z - x[1]) > 3, `o ${Math.hypot(s.p.x - x[0], s.p.z - x[1]).toFixed(0)} cm`);
  let blizej = 0, utkwilo = 0; const start = [[215, 365], [205, 370], [230, 358], [222, 362]]; for (const [ax, az] of start) { const q = nowySwiat(); q.niespodzianki.ogon.czas = 0; q.niespodzianki.lapa.czas = q.niespodzianki.bas.czas = 99; auto(q, ax, az, SOFA, -Math.PI / 2, 0); let naj = 999, nahak = 0; jedz(q, 4.2, NIC, (w) => { naj = Math.max(-999, w.p.z); nahak = Math.max(nahak, ...w.niespodzianki.ogon.kulki.map((k) => k.x)); }); blizej += naj > az + 5; utkwilo += nahak > 285; }
  sprawdz('the tail sweeps cars towards the cat and does not reach the gate', blizej === start.length && !utkwilo, `${blizej} of ${start.length}`);
}
{ const s = nowySwiat(); auto(s, 340, 385, SOFA + 14, -Math.PI / 2, 40); s.p.wLocie = true; s.p.vy = -40; sprawdz('the sofa is springy', ma(jedz(s, 0.6, NIC), 'sprezyna')); }
{ // paw: warns and then hits a car passing the cat
  let traf = 0, zapowiedz = 0; for (let i = 0; i < 8; i++) { const s = nowySwiat({ los: () => 0.5 }); s.niespodzianki.bas.czas = 99; s.niespodzianki.lapa.czas = 0; s.niespodzianki.ogon.czas = 99; auto(s, 312, 390 - 2.6 * i, SOFA, -Math.PI / 2, 60); const z = jedz(s, 2, NIC); zapowiedz += ma(z, 'lapaWGorze'); traf += ma(z, 'lapa'); }
  sprawdz('the paw warns and sometimes hits', zapowiedz === 8 && traf > 1, `hits ${traf} of 8`);
  // the extended paw is solid: the car stops, and there is a way past
  const proba = (az) => { const s = nowySwiat(), l = s.niespodzianki.lapa; s.niespodzianki.bas.czas = s.niespodzianki.ogon.czas = 99; Object.assign(l, { faza: 'lezy', czas: 1.4, trafieni: [] }); auto(s, 285, az, SOFA, -Math.PI / 2, 60); jedz(s, 1.1); return s.p.x; };
  const srodek = proba(380), bokiem = proba(357); sprawdz('a lying paw blocks, but there is a way past', srodek > 250 && bokiem < 240, `middle x ${srodek.toFixed(0)}, side x ${bokiem.toFixed(0)}`);
  const s = nowySwiat(), l = s.niespodzianki.lapa; s.niespodzianki.bas.czas = s.niespodzianki.ogon.czas = 99; Object.assign(l, { faza: 'macha', czas: 0.45, trafieni: [] }); auto(s, 262, 381, SOFA, -Math.PI / 2, 0); const z = jedz(s, 1, NIC); sprawdz('the paw moves a standing car but does not drop it off the sofa', ma(z, 'lapa') && Math.hypot(s.p.x - 262, s.p.z - 381) > 8 && !s.p.upadek && s.p.y > 40, `na ${s.p.x | 0},${s.p.z | 0}`);
}
{ // a figurine 35% heavier than a vase: after the same hit it travels less and brakes the car more
  const w = {}; for (const typ of ['wazon', 'figurka']) { const s = nowySwiat(), r = s.rekwizyty.find((q) => q.typ === typ && (typ === 'wazon' || q.wzor)); Object.assign(r, { x: 240, z: 95, y: 0, uderzony: true, pada: 0, vx: 0, vz: 0 }); s.plamy = []; s.rekwizyty = [r]; s.ilePomaranczy = 1; auto(s, 240, 82, 0, 0, 60); jedz(s, 1.2, NIC); w[typ] = { droga: r.z - 95, v: s.p.z }; }
  sprawdz('the figurine can be pushed, harder than a vase', w.figurka.droga > 4 && w.figurka.droga < w.wazon.droga * 0.85, `figurine ${w.figurka.droga.toFixed(0)} cm, vase ${w.wazon.droga.toFixed(0)} cm`);
}
{ // fresh wax holds the wheels like toothpaste
  const s = nowySwiat(), k = s.plamy.find((p) => p.swieca === 0); k.od = -1; auto(s, k.x - 12, k.z, STOL, Math.PI / 2, 50); const z = jedz(s, 1.6); sprawdz('wax sticks and lets go', ma(z, 'przyklejenie') && ma(z, 'oderwanie'));
}
{ // the jump off the cushion and the book jump over the tunnel
  const s = nowySwiat(); auto(s, 366, 398, SOFA, -Math.PI / 2, 60); let h = 0; jedz(s, 1, GAZ, (q) => { h = Math.max(h, q.p.y - SOFA); }); sprawdz('the cushion launches the car', h > 9, `${h.toFixed(0)} cm`);
  const t = nowySwiat(); auto(t, 420, 122, 0, -Math.PI / 2, 60); let naj = 0; const z = jedz(t, 3, GAZ, (q) => { naj = Math.max(naj, q.p.y); }); sprawdz('jump over the tunnel', naj > 20 && ma(z, 'ladowanie') && t.p.x < 260, `${naj.toFixed(0)} cm, x ${t.p.x | 0}`);
  const d = nowySwiat(); auto(d, 300, 150, 0, Math.PI, 40); jedz(d, 1, GAZ); sprawdz('tunnel under the jump', d.p.z < 105 && d.p.y === 0, `z ${d.p.z | 0}`);
}
{ // every surface drives differently
  const pr = (x, z, y, kat) => { const s = nowySwiat(); s.plamy = []; s.rekwizyty = []; s.ilePomaranczy = 1; auto(s, x, z, y, kat, 85); jedz(s, 1.4); return Math.hypot(s.p.vx, s.p.vz); };
  const dywan = pr(110, 300, 0, Math.PI), parkiet = pr(452, 215, 0, Math.PI); sprawdz('the rug slows down and the parquet is fast', dywan < parkiet - 3, `${dywan.toFixed(0)} and ${parkiet.toFixed(0)} cm/s`);
}
{ // the robot does not get stuck for 5 minutes, also with knocked-over objects in its way
  const s = nowySwiat(); auto(s, 20, 20, KOM, 0, 0); let postoj = 0, naj = 0, stad = null, przesuniete = 0; const w = s.rekwizyty.filter((q) => q.typ === 'wazon'); jedz(s, 3, NIC); w.forEach((r, i) => Object.assign(r, { x: [160, 118, 200][i], z: [98, 140, 216][i], y: 0, uderzony: true, vx: 0, vz: 0 })); const bylo = w.map((r) => [r.x, r.z]);
  for (let i = 0; i < 300; i++) { s.p.nietykalny = 9; jedz(s, 1, NIC); const o = s.pomarancze.find((q) => q.typ === 'odkurzacz'); if (stad && Math.hypot(o.x - stad[0], o.z - stad[1]) < 3) postoj++; else postoj = 0; naj = Math.max(naj, postoj); stad = [o.x, o.z]; }
  przesuniete = w.filter((r, i) => Math.hypot(r.x - bylo[i][0], r.z - bylo[i][1]) > 5).length; sprawdz('the robot does not get stuck and moves fallen things', naj < 4 && przesuniete > 0, `longest stop ${naj} s, moved aside ${przesuniete}`);
}
process.exit(ok ? 0 : 1);
