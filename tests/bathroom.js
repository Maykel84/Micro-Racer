// Bathroom obstacles: node tests/bathroom.js
import { ustawTor, REKWIZYTY, TOR } from '../src/track.js';
import { nowySwiat, krokSwiata, KLAPA } from '../src/world.js';
import { nowyPojazd, krokPojazdu } from '../src/vehicle.js';

ustawTor('lazienka');
let ok = true; const sprawdz = (nazwa, w, opis = '') => { ok &&= !!w; console.log(`${w ? 'OK ' : 'FAIL'} ${nazwa} ${opis}`); }, GAZ = { gaz: 1, hamulec: 0, skret: 0, reczny: 0 }, NIC = { ...GAZ, gaz: 0 };
const auto = (s, x, z, y, kat, v = 60) => Object.assign(s.p, { x, z, y, kat, vx: Math.sin(kat) * v, vz: Math.cos(kat) * v, predkosc: v, nietykalny: 0 });
function jedz(s, sek, w = GAZ, co = () => {}) { const z = []; for (let i = 0; i < sek * 60; i++) { z.push(...krokSwiata(s, w, 1 / 60).map((e) => ({ ...e, t: i / 60 }))); co(s); } return z; }

for (const typ of ['mydlo', 'papier', 'szampon', 'odzywka']) {
  const r = REKWIZYTY.find((q) => q.typ === typ && (q.y ?? 0) < 1), s = nowySwiat(); auto(s, r.x, r.z - 20, 0, 0);
  const ile = s.plamy.length, z = jedz(s, 1.2), nowe = s.plamy.slice(ile);
  sprawdz(`${typ}: a hit leaves a spill`, nowe.length > 0, nowe.map((p) => p.typ).join(','));
  if (typ === 'papier') { auto(s, 330, 330, 0, 0, 0); jedz(s, 4, NIC); const p = nowe.find((q) => q.rx > 6); auto(s, p.x - 34 * Math.cos(p.kat), p.z - 34 * Math.cos(p.kat), 0, 0, 80); Object.assign(s.p, { x: p.x - 20 * Math.sin(p.kat), z: p.z - 20 * Math.cos(p.kat), kat: p.kat, vx: 80 * Math.sin(p.kat), vz: 80 * Math.cos(p.kat) }); s.ominiety = 0; let v = 99; const r2 = jedz(s, 0.9, GAZ, () => { v = Math.min(v, s.p.predkosc); }); sprawdz('paper: driving over tears it and slows down', p.rozdarty && v < 70, `slowest ${v.toFixed(0)} cm/s`); }
}
const k = TOR.klapa, najazd = (s) => auto(s, k.x, k.z + k.b / 2 - 2, k.y, Math.PI, 70);
{ const s = nowySwiat({ los: () => 0.99 }); najazd(s); const z = jedz(s, 1.5); sprawdz('lid: the first one flies to the washbasin', z.some((e) => e.typ === 'wystrzal') && s.p.y > 70, `y ${s.p.y.toFixed(0)}`); }
for (const [po, typ] of [[0.1, 'wystrzal'], [0.5, 'kosz']]) { const s = nowySwiat({ los: () => 0.99 }); s.klapa = po; najazd(s); const z = jedz(s, 1.2); sprawdz(`lid: the next one after ${po} s`, z.some((e) => e.typ === typ), typ); }
{ const s = nowySwiat(); s.klapa = 0; const z = jedz(s, KLAPA.zamyka + 0.2, NIC).find((e) => e.typ === 'zamkniecie'); sprawdz('the lid closes after a second', z && Math.abs(z.t - KLAPA.zamyka) < 0.1 && s.klapa === null); }
{ const s = nowySwiat(), a = TOR.zlew.woda; jedz(s, 20, NIC); sprawdz('bathtub water rises', TOR.zlew.woda > a, `${a} -> ${TOR.zlew.woda.toFixed(1)}`); const x = nowySwiat(); auto(x, 52, 300, 58, 0, 0); sprawdz('falling into the bathtub makes a splash', jedz(x, 2, NIC).some((e) => e.typ === 'plusk')); }
{ const r = REKWIZYTY.find((q) => q.typ === 'papier'), s = nowySwiat(); auto(s, r.x, r.z - 16, 0, 0, 80); let v = 99; jedz(s, 0.6, NIC, () => { v = Math.min(v, s.p.predkosc); }); sprawdz('the roll stops the car', v < 12 && s.rekwizyty.find((q) => q.typ === 'papier').uderzony, `${v.toFixed(0)} cm/s`); }
{ const lot = (o) => { const s = nowySwiat({ los: () => 0.99 }); najazd(s); const w = Math.PI + o; Object.assign(s.p, { kat: w, vx: Math.sin(w) * 70, vz: Math.cos(w) * 70 }); let kat = null; for (const i of Array(120).keys()) { if (krokSwiata(s, GAZ, 1 / 60).some((e) => e.typ === 'wystrzal')) kat = Math.atan2(s.p.vx, s.p.vz); if (kat !== null) break; } const d = kat - Math.PI; return Math.atan2(Math.sin(d), Math.cos(d)); };
  const k = [-0.2, 0, 0.2].map(lot); sprawdz('the lid throws at the approach angle', k[0] < -0.1 && Math.abs(k[1]) < 0.02 && k[2] > 0.1, k.map((x) => (x * 57.3).toFixed(0) + '°').join(' ')); }
{ // the roll is always solid: hit in different places, at different speeds, several times in a row and at full throttle
  let najblizej = 99, przeszlo = 0, najszybciej = 0, zly = '', wstega = 0, droga = 0;
  for (const typ of REKWIZYTY.filter((q) => q.typ === 'papier')) for (const v of [30, 60, 95]) for (const bok of [-3, 0, 3]) {
    const s = nowySwiat(), r = s.rekwizyty.find((q) => q.x === typ.x && q.z === typ.z), x0 = r.x, z0 = r.z;
    for (let raz = 0; raz < 3; raz++) {
      const w = raz * 2.1; auto(s, r.x - Math.sin(w) * 14 + Math.cos(w) * bok, r.z - Math.cos(w) * 14 - Math.sin(w) * bok, 0, w, v); s.ominiety = 0;
      let bylo = false, za = 0; jedz(s, 0.5, GAZ, () => { if (za && !--za && !raz) { // in the next tries the roll is still escaping, so the car may drive right behind it
        const v2 = Math.hypot(s.p.vx, s.p.vz); najszybciej = Math.max(najszybciej, v2); if (v2 > 30) zly = `${typ.x} v${v} bok${bok} raz${raz}`; } const d = Math.min(...[2.05, -2.05].map((o) => Math.hypot(s.p.x + Math.sin(s.p.kat) * o - r.x, s.p.z + Math.cos(s.p.kat) * o - r.z))) - r.r - 1.95; if (s.p.nietykalny || s.p.upadek) return; najblizej = Math.min(najblizej, d); if (d < 1.2 && !bylo && r.vx ** 2 + r.vz ** 2 > 9) { bylo = true; za = 3; } });
      if (!bylo) przeszlo++;
    }
    wstega = Math.max(wstega, ...r.pasy.map((p) => p.rx * 2)); droga = Math.max(droga, Math.hypot(r.x - x0, r.z - z0));
  }
  sprawdz('the roll cannot be driven through', najblizej > -1.7 && !zly, `deepest ${najblizej.toFixed(2)} cm, speed after the hit up to ${najszybciej.toFixed(0)} cm/s, no contact ${przeszlo}/135 ${zly}`);
  sprawdz('the roll moves away and unrolls', droga > 20 && wstega > 20, `moved up to ${droga.toFixed(0)} cm, ribbon up to ${wstega.toFixed(0)} cm`);
}
for (const [i, q] of TOR.plamy.filter((x) => x.typ === 'pasta').entries()) { // toothpaste holds for a moment and always lets go
  const s = nowySwiat(); s.rekwizyty = []; auto(s, q.x, q.z, q.y, Math.PI / 2 * (i === 1 ? 2 : i ? 1 : 3), 50); let min = 99; const z = jedz(s, 1.4, GAZ, () => { min = Math.min(min, Math.abs(s.p.predkosc)); }), od = z.find((e) => e.typ === 'przyklejenie')?.t, do_ = z.find((e) => e.typ === 'oderwanie')?.t;
  sprawdz(`toothpaste ${i + 1} sticks and lets go`, min < 12 && do_ - od > 0.4 && do_ - od < 0.8 && z.filter((e) => e.typ === 'przyklejenie').length === 1, `slowest ${min.toFixed(0)} cm/s, held for ${(do_ - od).toFixed(2)} s`); }
{ const q = TOR.plamy.find((x) => x.typ === 'pasta'), s = nowySwiat(); auto(s, q.x, q.z, q.y, 0, 60); jedz(s, 0.1, NIC); const w = s.p.pasta; sprawdz('toothpaste coats the wheels', w > 3, `${w.toFixed(1)} s`); }
{ // rim of the bathtub at different speeds: slow bounces back, from 40 cm/s jumps and falls into the water, along it only scrapes
  const proba = (v, w) => { const s = nowySwiat(); auto(s, 18, 300, 56, w, v); const z = jedz(s, 1.6, NIC); return z.some((e) => e.typ === 'plusk') ? 'plusk' : z.some((e) => e.typ === 'skok') ? 'skok' : s.p.upadek ? 'upadek' : 'zostaje'; }, P = Math.PI / 2;
  const w = [[20, P], [38, P], [48, P], [60, P * 0.6], [90, P], [70, 0.1]].map(([v, k]) => proba(v, k)); sprawdz('rim of the bathtub', w.join() === 'zostaje,zostaje,plusk,plusk,plusk,zostaje', w.join(', '));
}
const TRAFIA = () => 0, WYRZUCA = () => 0.99;
{ // a crooked approach launches in the direction of approach, and random bad luck in the toilet always ends with a return before the ramp
  const proba = (los, o, x) => { const s = nowySwiat({ los }), w = Math.PI + o; najazd(s); Object.assign(s.p, { x: k.x + x, kat: w, vx: Math.sin(w) * 70, vz: Math.cos(w) * 70 }); s.okrazenie = 1; krokSwiata(s, NIC, 1 / 60); const d = Math.atan2(s.p.vx, s.p.vz) - Math.PI, kat = Math.atan2(Math.sin(d), Math.cos(d)); let skok = 0, x0 = s.p.x, y0 = s.p.y, z0 = s.p.z; const z = jedz(s, 6, NIC, () => { if (s.p.upadek?.toaleta) skok = Math.max(skok, Math.hypot(s.p.x - x0, s.p.y - y0, s.p.z - z0)); x0 = s.p.x; y0 = s.p.y; z0 = s.p.z; }); return { kat, skok, t: z.find((e) => e.typ === 'toaleta')?.t, p: z.find((e) => e.typ === 'powrot')?.t, gdzie: `${s.p.x | 0},${s.p.z | 0},${s.p.y | 0}`, lezy: !!s.p.upadek }; };
  const krzywe = [-0.9, -0.5, 0.35, 0.6].map((o) => ({ o, ...proba(WYRZUCA, o, 0) })); sprawdz('a crooked approach throws to its own side', krzywe.every((q) => Math.abs(q.kat - q.o) < 0.06 && !q.lezy), krzywe.map((q) => `${(q.o * 57.3).toFixed(0)}° -> ${(q.kat * 57.3).toFixed(0)}° end ${q.gdzie}`).join(' | '));
  const pech = [[0, 0], [0.4, 8], [-0.4, -8]].map(([o, x]) => proba(TRAFIA, o, x)); sprawdz('bad luck: toilet and return before the ramp', pech.every((q) => q.t > 1.4 && q.p > q.t && /^34[34],28[78],0$/.test(q.gdzie) && q.skok < 4), pech.map((q) => `flight ${q.t?.toFixed(2)} s, return ${q.p?.toFixed(2)} s to ${q.gdzie}, largest step ${q.skok.toFixed(1)} cm`).join(' | '));
  let ile = 0, seria = 0, naj = 0; const s = nowySwiat(), N = 3000; for (let i = 0; i < N; i++) { const { seria: byla } = s.p; najazd(s); Object.assign(s.p, { upadek: null, wLocie: false, seria: byla }); s.klapa = null; krokSwiata(s, NIC, 1 / 60); if (s.p.upadek?.toaleta) { ile++; naj = Math.max(naj, ++seria); } else seria = 0; }
  sprawdz('toilet draw', ile / N > 0.48 && ile / N < 0.56 && naj === 2, `${((100 * ile) / N).toFixed(0)}% of throws, most in a row ${naj}`);
}
{ // soap slides almost like oil: by how many degrees the car changes direction in a second of full steering
  const zakret = (stan, chwyt, reczny = 0) => { const p = nowyPojazd({ x: 0, z: 0, kat: 0 }); p.vz = 65; for (let i = 0; i < 60; i++) { Object.assign(p, stan); krokPojazdu(p, { gaz: 0.6, hamulec: 0, skret: 1, reczny }, 1 / 60, { przyczepnosc: chwyt, opor: 0, drgania: 0 }); } return Math.abs(Math.atan2(p.vx, p.vz)) * 57.3; };
  const sucho = zakret({}, 1), mydlo = zakret({ mydlo: 1 }, 0.28), olej = zakret({ olej: 1 }, 0.2), spacja = zakret({ mydlo: 1 }, 0.28, 1), ile = (sucho - mydlo) / (sucho - olej);
  sprawdz('soap like ice', ile > 0.68 && ile < 0.85 && spacja > mydlo, `turn: dry ${sucho.toFixed(0)}°, soap ${mydlo.toFixed(0)}° (with space ${spacja.toFixed(0)}°), oil ${olej.toFixed(0)}° | ${(100 * ile).toFixed(0)}% of the oil slide`);
}
for (const [i, r] of REKWIZYTY.filter((q) => ['szampon', 'odzywka', 'kubek'].includes(q.typ)).entries()) { // bottles and the mug: they take speed, and even lying down the car never drives into them
  let zostalo = 99, najglebiej = 0, dalej = 0;
  for (const kat of [0, 1.57, 3.14, 4.71]) { const s = nowySwiat(), q = s.rekwizyty.find((w) => w.x === r.x && w.z === r.z); auto(s, r.x - 14 * Math.sin(kat), r.z - 14 * Math.cos(kat), r.y, kat, 60); let po = null;
    jedz(s, 1.6, GAZ, () => { if (!q.uderzony) return; po ??= Math.hypot(s.p.vx, s.p.vz); const dl = r.typ === 'kubek' ? 5 : 10; if (s.czas - q.od < 0.35 || s.p.wLocie || Math.abs(s.p.y - q.y) > 2) return; for (const t of [0, 0.5, 1]) { const dx = q.x + Math.sin(q.kierunek) * dl * t - s.p.x, dz = q.z + Math.cos(q.kierunek) * dl * t - s.p.z, c = Math.cos(s.p.kat), n = Math.sin(s.p.kat); najglebiej = Math.max(najglebiej, Math.min(1.75 - Math.abs(dx * c - dz * n), 4.1 - Math.abs(dx * n + dz * c))); } });
    if (po !== null) zostalo = Math.min(zostalo, po); dalej = Math.max(dalej, Math.hypot(q.x - r.x, q.z - r.z)); }
  sprawdz(`${r.typ} ${i + 1} resists and can be pushed`, zostalo < 50 && zostalo > 25 && dalej > 8 && najglebiej < 0.3, `after the hit ${zostalo.toFixed(0)} of 60 cm/s, moved ${dalej.toFixed(0)} cm, its axis inside the car ${najglebiej.toFixed(1)} cm`);
}
{ // laundry stops the car softly
  let odbicie = 0, wolno = 0, prob = 0; for (const [, x, z, , r] of TOR.ubrania) for (const kat of [0, 1.57, 3.14, 4.71]) { const s = nowySwiat(); auto(s, x - (r + 12) * Math.sin(kat), z - (r + 12) * Math.cos(kat), 0, kat, 60); let trafil = false, cofa = 0, min = 99; const z2 = jedz(s, 0.9, NIC, () => { if (s.pranie.some(Boolean)) trafil = true; if (trafil) { cofa = Math.min(cofa, s.p.vx * Math.sin(kat) + s.p.vz * Math.cos(kat)); min = Math.min(min, s.p.predkosc); } }); if (!trafil || z2.some((e) => ['rozlanie', 'powrot', 'uderzenie'].includes(e.typ))) continue; prob++; odbicie = Math.min(odbicie, cofa); if (min < 25) wolno++; }
  sprawdz('laundry stops softly', prob > 15 && odbicie > -4 && wolno > prob * 0.6, `hits ${prob}, stopped or nearly ${wolno}, strongest bounce back ${(-odbicie).toFixed(1)} cm/s`);
}
process.exit(ok ? 0 : 1);
