// Checks every effect on the track one by one: node tests/effects.js
import { nowyPojazd, krokPojazdu } from '../src/vehicle.js';
import { nowySwiat, krokSwiata, MAKS_POMARANCZY } from '../src/world.js';
import { TOR, KOLIZJE, REKWIZYTY, PLAMY, najblizszyPunkt, SZEROKOSC_TORU, BRAMKI, TRASA, DROGI_POMARANCZY, PODLOGA, ustawTor } from '../src/track.js';

ustawTor('rozgrzewka');
const POW = TOR.powierzchnie.find((p) => p.typ === 'szpatulka'), WYSKOCZNIA = { ...POW, sz: POW.a };
const DT = 1 / 60, GAZ = { gaz: 1, hamulec: 0, skret: 0, reczny: 0 }, NIC = { gaz: 0, hamulec: 0, skret: 0, reczny: 0 };
let bledy = 0;
const sprawdz = (nazwa, ok, opis) => { if (!ok) bledy++; console.log(ok ? 'OK  ' : 'FAIL', nazwa, '|', opis); };
function przejazd({ x, z, kat = 0, v = 80, sek = 1, wejscie = GAZ, plamy, puste }) {
  const s = nowySwiat(), zd = [], slad = [];
  if (plamy) s.plamy = plamy; if (puste) { s.ilePomaranczy = 3; s.rekwizyty = []; }
  Object.assign(s.p, { x, z, kat, vx: Math.sin(kat) * v, vz: Math.cos(kat) * v, predkosc: v });
  for (let i = 0; i < sek / DT; i++) { zd.push(...krokSwiata(s, typeof wejscie === 'function' ? wejscie(s.p, i * DT) : wejscie, DT).map((e) => ({ ...e, t: i * DT }))); slad.push({ ...s.p, u: s.p.upadek && { ...s.p.upadek } }); }
  return { s, zd, slad, p: s.p, typy: zd.map((e) => e.typ) };
}
const st = (r) => (r * 57.3).toFixed(0) + '°', maks = (a, f) => Math.max(...a.map(f));
const wolne = { x: 260, z: 140, kat: Math.PI / 2, puste: true };
const plama = (typ) => [{ typ, x: 260, z: 140, rx: 400, rz: 400, moc: 1 }];

// Steering and handbrake
const skret = { ...GAZ, skret: 1 };
const a = przejazd({ ...wolne, sek: 0.7, wejscie: skret, plamy: [] }), b = przejazd({ ...wolne, sek: 0.7, wejscie: { ...skret, reczny: 1 }, plamy: [] });
sprawdz('handbrake makes the car drift', maks(b.slad, (p) => Math.abs(p.poslizg)) > 2 * maks(a.slad, (p) => Math.abs(p.poslizg)), `normal ${st(maks(a.slad, (p) => Math.abs(p.poslizg)))}, handbrake ${st(maks(b.slad, (p) => Math.abs(p.poslizg)))}`);
// Surfaces: sideways distance in a bend and speed
const wyniki = {};
for (const typ of ['sucho', 'okruchy', 'sol', 'woda', 'mleko', 'maka']) {
  const r = przejazd({ ...wolne, sek: 0.8, wejscie: skret, plamy: typ === 'sucho' ? [] : plama(typ) });
  wyniki[typ] = { obrot: r.p.kat - wolne.kat, v: r.p.predkosc };
}
console.log('     after 0.8 s of turning:', Object.entries(wyniki).map(([k, w]) => `${k} ${st(w.obrot)} v=${w.v.toFixed(0)}`).join(', '));
sprawdz('crumbs a little, water a lot', wyniki.sucho.obrot > wyniki.okruchy.obrot && wyniki.okruchy.obrot > wyniki.woda.obrot && wyniki.woda.v < wyniki.sucho.v - 10, 'order of lost grip');
sprawdz('flour slows down but barely slips', wyniki.maka.v < wyniki.sucho.v - 20 && wyniki.maka.obrot > wyniki.sol.obrot, `v=${wyniki.maka.v.toFixed(0)}`);
// Oil: 3 s, spins without counter-steering, can be held with space
const olejowa = { ...wolne, x: 60, sek: 2.9, v: 70, plamy: [{ typ: 'olej', x: 66, z: 140, rx: 6, rz: 6, moc: 1 }] };
const kurs = (p) => { let e = Math.PI / 2 - p.kat; return Math.atan2(Math.sin(e), Math.cos(e)); };
// The handbrake held longer stops the car on the spot, straight ahead and out of a drift, also with the throttle pressed.
{
  const stoi = (we, sek) => { const p = nowyPojazd({ x: 0, z: 0, kat: 0 }); p.vz = 85; let t = 0; while (t < sek && Math.hypot(p.vx, p.vz) > 1) { krokPojazdu(p, { gaz: 1, hamulec: 0, skret: 0, reczny: 1, ...we }, DT); t += DT; } const kiedy = t; for (let i = 0; i < 60; i++) krokPojazdu(p, { gaz: 1, hamulec: 0, skret: 0, reczny: 1, ...we }, DT); return Math.hypot(p.vx, p.vz) < 1 ? kiedy : 99; };
  const prosto = stoi({}, 3), zDriftu = stoi({ skret: 1 }, 3); sprawdz('held handbrake stops the car', prosto < 0.9 && zDriftu > 0.8 && zDriftu < 1.7, `straight ${prosto.toFixed(2)} s, from a drift ${zDriftu.toFixed(2)} s`);
}
const kontra = (reczny) => (p) => ({ gaz: 1, hamulec: 0, reczny: p.olej > 0 ? reczny : 0, skret: Math.abs(kurs(p) - p.obrot * 0.25) < 0.05 ? 0 : Math.sign(kurs(p) - p.obrot * 0.25) });
const odch = (r) => maks(r.slad.filter((p) => !p.upadek), (p) => Math.abs(kurs(p)));
const bez = przejazd({ ...olejowa, wejscie: GAZ }), zKontra = przejazd({ ...olejowa, wejscie: kontra(1) }), samaKontra = przejazd({ ...olejowa, wejscie: kontra(0) });
sprawdz('olej', bez.typy.includes('olej') && odch(zKontra) < odch(bez) && odch(zKontra) < odch(samaKontra), `deviation: no reaction ${st(odch(bez))}, counter-steering only ${st(odch(samaKontra))}, space and counter-steering ${st(odch(zKontra))}`);
// Jump
const w = WYSKOCZNIA, skokR = przejazd({ x: w.x - 30, z: w.z, kat: w.kat, v: 85, sek: 1.6, puste: true, plamy: [] });
const lot = skokR.slad.filter((p) => p.wLocie);
sprawdz('wyskocznia', skokR.typy.includes('skok') && skokR.typy.includes('ladowanie'), `flight ${(lot.length * DT).toFixed(2)} s, ${lot.length ? (lot.at(-1).x - lot[0].x).toFixed(0) : 0} cm, highest ${maks(skokR.slad, (p) => p.y).toFixed(1)} cm`);
const podSpodem = przejazd({ x: w.x + 25, z: w.z, kat: -w.kat, v: 60, sek: 1, puste: true, plamy: [] });
sprawdz('the jump blocks from behind', podSpodem.slad.every((p) => p.y < 0.1) && podSpodem.p.x > w.x, `x=${podSpodem.p.x.toFixed(0)}`);
// Props
for (const r of REKWIZYTY) {
  const j = przejazd({ x: r.x - 16, z: r.z, kat: Math.PI / 2, v: 60, sek: 0.8 });
  sprawdz(r.typ, (j.typy.includes('rozlanie') || j.typy.includes('kruszenie')) && j.s.plamy.length > PLAMY.length, j.zd.filter((e) => e.plama).map((e) => e.plama.typ).join());
}
// Biscuit: every pass crushes it finer, but it is still far from oil
{
  const s = nowySwiat(), r = s.rekwizyty.find((x) => x.typ === 'herbatnik'), chwyty = [];
  for (let i = 0; i < 6; i++) {
    Object.assign(s.p, { x: r.x - 18, z: r.z, kat: Math.PI / 2, vx: 70, vz: 0, obrot: 0, upadek: null });
    for (let k = 0; k < 30; k++) krokSwiata(s, GAZ, DT);
    chwyty.push(r.plama.chwyt);
  }
  sprawdz('biscuit crushed finer each time', chwyty.join() === '0.62,0.54,0.47,0.4,0.4,0.4', chwyty.join(' '));
}
// Orange: its own path, crossing the track and falling off
DROGI_POMARANCZY.forEach((d, i) => {
  const s = nowySwiat(); Object.assign(s.p, { x: 20, z: 270 });
  s.rekwizyty = []; let wjazdy = 0, byl = true, t = 0, o;
  for (let k = 0; k < i; k++) DROGI_POMARANCZY.push(DROGI_POMARANCZY.shift()); // this path first
  do { krokSwiata(s, NIC, DT); t += DT; o = s.pomarancze[0]; if (o && o.y < 1 && !o.poza) { const na = najblizszyPunkt(o.x, o.z).odleglosc < SZEROKOSC_TORU / 2; if (na && !byl) wjazdy++; byl = na; } } while ((o || t < 3) && t < 120);
  for (let k = 0; k < i; k++) DROGI_POMARANCZY.unshift(DROGI_POMARANCZY.pop());
  sprawdz(`orange, path ${i + 1}`, wjazdy >= 3 && t < 120, `track crossings ${wjazdy}, falls after ${t.toFixed(0)} s`);
});
// A hit changes the orange's path, and it pushes the car away
{
  const s = nowySwiat(); s.rekwizyty = []; s.plamy = [];
  while (!s.pomarancze[0] || s.pomarancze[0].wPowietrzu) krokSwiata(s, NIC, DT);
  for (let k = 0; k < 90; k++) krokSwiata(s, NIC, DT);
  const o = s.pomarancze[0], bez = { vx: o.vx, vz: o.vz }; Object.assign(s.p, { x: o.x - 7, z: o.z + 3, kat: Math.PI / 2, vx: 75, vz: 0 });
  for (let k = 0; k < 20; k++) krokSwiata(s, GAZ, DT);
  sprawdz('a hit orange changes its path', o.wolna && Math.hypot(o.vx - bez.vx, o.vz - bez.vz) > 15 && s.p.vx < 55, `car ${s.p.vx.toFixed(0)}, orange ${bez.vx.toFixed(0)},${bez.vz.toFixed(0)} to ${o.vx.toFixed(0)},${o.vz.toFixed(0)}`);
}
// Checkpoints: the driver keeps to the middle of the track
const kierowca = (s) => { const p = s.p;
  s.stoi = Math.abs(p.predkosc) < 6 ? (s.stoi ?? 0) + DT : 0; if (s.stoi > 0.6) s.cofa = s.czas + 0.7; if (s.czas < s.cofa) return { ...NIC, hamulec: 1 }; // stuck, so it reverses
  const tu = najblizszyPunkt(p.x, p.z), c = TRASA[(tu.nr + Math.round((7 + p.predkosc * 0.22) / 1.5)) % TRASA.length]; let e = Math.atan2(c.x - p.x, c.z - p.z) - p.kat; e = Math.atan2(Math.sin(e), Math.cos(e)); return { ...GAZ, gaz: Math.abs(e) < 0.6 ? 1 : 0, skret: Math.max(-1, Math.min(1, e * 4)) }; };
{
  const s = nowySwiat(), zd = []; let najwiecej = 0; s.plamy = s.plamy.filter((x) => x.typ !== 'olej'); // the test driver cannot counter-steer
  while (s.czas < 90) { zd.push(...krokSwiata(s, kierowca(s), DT)); najwiecej = Math.max(najwiecej, s.pomarancze.length); }
  const okr = zd.filter((e) => e.typ === 'okrazenie');
  sprawdz('laps with obstacles', okr.length >= 4 && zd.filter((e) => e.typ === 'punkt').length >= okr.length * 4, `${okr.length} in 90 s: ${okr.map((e) => e.czas.toFixed(1)).join(', ')}; falls ${zd.filter((e) => e.typ === 'powrot').length}, most oranges at once ${najwiecej}`);
  sprawdz('new orange after a lap', s.ilePomaranczy > 1 && s.ilePomaranczy <= okr.length + 1 && najwiecej <= MAKS_POMARANCZY, `total ${s.ilePomaranczy}`);
}
{
  const s = nowySwiat(), zd = []; s.rekwizyty = []; s.plamy = []; s.ilePomaranczy = 3;
  let skrot = false;
  while (s.czas < 40 && !zd.some((e) => e.typ === 'pominiety' || e.typ === 'okrazenie')) {
    if (s.nastepna === 2 && !skrot) { skrot = true; const b = BRAMKI[2]; Object.assign(s.p, { x: b.x + 25, z: b.z + 8, kat: b.kat, vx: 60 * Math.sin(b.kat), vz: 60 * Math.cos(b.kat) }); }
    zd.push(...krokSwiata(s, kierowca(s), DT));
  }
  const omin = zd.at(-1).typ === 'pominiety' && s.ominiety === 2; let okr = 0;
  while (s.czas < 60 && s.nastepna === 2) okr += krokSwiata(s, kierowca(s), DT).filter((e) => e.typ === 'okrazenie').length;
  sprawdz('a missed checkpoint does not complete a lap', omin && !okr && s.nastepna === 3 && !s.ominiety, 'the lap counts only after making it up');
}
// Passing beside a gate: first a warning, right after the gate a message
for (const strona of [1, -1]) {
  const s = nowySwiat(), b = BRAMKI[3], bok = 23 * strona; s.rekwizyty = []; s.plamy = []; s.ilePomaranczy = 3; s.okrazenie = 1; s.nastepna = 3;
  const sx = Math.sin(b.kat), sz = Math.cos(b.kat); let ostrzezenie = null, komunikat = null;
  Object.assign(s.p, { x: b.x - sx * 60 + Math.cos(b.kat) * bok, z: b.z - sz * 60 - Math.sin(b.kat) * bok, kat: b.kat, vx: sx * 80, vz: sz * 80 });
  for (let i = 0; i < 90 && komunikat === null; i++) {
    const zd = krokSwiata(s, GAZ, DT), d = (s.p.x - b.x) * sx + (s.p.z - b.z) * sz;
    if (s.obok === strona && ostrzezenie === null) ostrzezenie = d;
    if (zd.some((e) => e.typ === 'pominiety')) komunikat = d;
  }
  sprawdz(`passing beside a gate (${strona > 0 ? 'on the left' : 'on the right'})`, ostrzezenie < -10 && komunikat !== null && komunikat < 25, `warning ${ostrzezenie?.toFixed(0)} cm, message ${komunikat?.toFixed(0)} cm`);
}
// Fall: fast, slow and sideways
for (const [n, d] of Object.entries({ szybko: { v: 85, kat: 0 }, powoli: { v: 9, kat: 0 }, bokiem: { v: 60, kat: 1.2 } })) {
  const u = przejazd({ x: 350, z: 272, ...d, sek: 6, wejscie: (p) => (p.nietykalny ? NIC : GAZ), puste: true, plamy: [] });
  const t = (typ) => u.zd.find((e) => e.typ === typ)?.t, start = u.slad.findIndex((p) => p.upadek) * DT;
  sprawdz(`fall ${n}`, t('podloga') && t('powrot') - t('podloga') < 1.3 && u.slad.filter((p) => p.u?.lezy).every((p, i, a) => p.x === a[0].x && p.z === a[0].z) && u.slad.every((p) => p.y >= PODLOGA && Number.isFinite(p.x + p.kat)), `start ${start.toFixed(2)} s, floor ${t('podloga')?.toFixed(2)} s, return ${t('powrot')?.toFixed(2)} s, untouchable ${(u.slad.filter((p) => p.nietykalny > 0).length * DT).toFixed(1)} s`);
}
// Layout: half of the track beside the oil and the jump stays free
for (const q of [...PLAMY.filter((x) => x.typ === 'olej').map((x) => ({ n: 'olej', x: x.x, z: x.z, pol: x.rz })), { n: 'wyskocznia', x: w.x, z: w.z, pol: w.sz / 2 }]) {
  const o = najblizszyPunkt(q.x, q.z).odleglosc, wolneMiejsce = SZEROKOSC_TORU / 2 + o - q.pol;
  sprawdz(`can be avoided: ${q.n}`, wolneMiejsce > 10, `${wolneMiejsce.toFixed(0)} cm`);
}
for (const r of REKWIZYTY) if (KOLIZJE.some((k) => k.r && Math.hypot(k.x - r.x, k.z - r.z) < k.r + r.r)) sprawdz('nachodzi', false, r.typ);
process.exit(bledy ? 1 : 0);
