// Moving toys of the playroom: node tests/playroom.js
import { ustawTor, TOR } from '../src/track.js';
import { kierowca } from './driver.js';
import { nowySwiat, krokSwiata } from '../src/world.js';
import { wagony, naTorze, torKolejki, tamy, torWyscigowy, MOST, POCIAGI, STRZALKI } from '../src/toys.js';

ustawTor('pokoj');
let ok = true; const sprawdz = (nazwa, w, opis = '') => { ok &&= !!w; console.log(`${w ? 'OK ' : 'FAIL'} ${nazwa} ${opis}`); }, GAZ = { gaz: 1, hamulec: 0, skret: 0, reczny: 0 }, NIC = { ...GAZ, gaz: 0 }, PRAWO = Math.PI / 2;
const swiat = (opcje) => { const s = nowySwiat(opcje); s.pomarancze = []; s.ilePomaranczy = 0; s.niespodzianki.pistolety.forEach((o, i) => { if (i) o.czas = 999; }); return s; }; // the guns by the bridge and the board fire only in their own test
const auto = (s, x, z, y, kat, v = 60) => { Object.assign(s.p, { x, z, y, kat, vx: Math.sin(kat) * v, vz: Math.cos(kat) * v, predkosc: v, nietykalny: 0, wLocie: false, obrot: 0, petla: null, pochyl: 0, poleNr: null, poPolu: 0 }); s.ominiety = 0; };
function jedz(s, sek, w = GAZ, co = () => {}) { const z = []; for (let i = 0; i < sek * 60; i++) { z.push(...krokSwiata(s, w, 1 / 60).map((e) => ({ ...e, t: i / 60 }))); co(s); } return z; }
const ma = (z, typ) => z.some((e) => e.typ === typ);

for (const nr of [0, 1, 2]) { // the train whistles earlier and pushes away a car standing on the rails
  const s = swiat(), c = torKolejki(nr).przejazdy[0]; auto(s, c.x, c.z, 0, c.kat, 0); const o = s.niespodzianki.pociagi[nr]; o.s = c.droga - 200; const z = jedz(s, 4, NIC), g = z.find((e) => e.typ === 'gwizdek')?.t, u = z.find((e) => e.typ === 'pociag')?.t, odsun = Math.hypot(s.p.x - c.x, s.p.z - c.z);
  sprawdz(`train ${nr + 1} has right of way`, u - g > 0.6 && odsun > 5, `whistle ${(u - g).toFixed(1)} s earlier, car moved by ${odsun.toFixed(0)} cm`);
}
{ // between the wagons of the long train there is a gap for a jump, and all rails cross only at different heights
  let trafiony = 0, czysto = 0; for (let f = 0; f < 0.7; f += 0.025) { const s = swiat(), c = torKolejki(0).przejazdy[0]; auto(s, c.x - 40, c.z, 0, c.kat, 85); s.niespodzianki.pociagi[0].s = c.droga + 20 + f * POCIAGI[0].tempo; const z = jedz(s, 1.2, GAZ); if (!ma(z, 'hop')) trafiony += 100; if (ma(z, 'pociag')) trafiony++; else czysto++; }
  sprawdz('jump between the wagons', czysto >= 9 && trafiony >= 5 && trafiony < 100 , `clean ${czysto}, into a wagon ${trafiony}`);
}
{ // where rails cross, one is higher by more than the height of a wagon
  let naj = 99, ile = 0; TOR.kolej.forEach((a, i) => TOR.kolej.forEach((b, j) => { if (j > i) { let w = false; for (const p of a.tor) for (const q of b.tor) if (Math.hypot(p.x - q.x, p.z - q.z) < 3) { naj = Math.min(naj, Math.abs(p.y - q.y)); w = true; } ile += w; } })); sprawdz('the rails interlace', ile === 3 && naj > 11.5 && TOR.kolej.every((_, nr) => torKolejki(nr).przejazdy.length === 2), `smallest clearance ${naj.toFixed(1)} cm`);
}
{ // bridge: at speed it can be jumped in every phase, and most of the time it is down
  let spadki = 0, proby = 0, skoki = 0; for (const v of [50, 70, 88]) for (let f = 0; f < 7.2; f += 0.2) { const s = swiat({ los: () => 0.5 }); auto(s, 700, 420, 0, 0, 0); jedz(s, f, NIC); auto(s, 475, 310, 36, -PRAWO, v); const z = jedz(s, 3, GAZ); proby++; spadki += ma(z, 'podloga') || !!s.p.upadek; skoki += ma(z, 'skokMost'); }
  sprawdz('drawbridge', spadki <= proby * 0.05 && skoki > 5 && MOST.ostrzega >= 0.7, `${proby} passes, jumps ${skoki}, falls ${spadki}`);
}
{ const s = swiat(); auto(s, 298, 310, 36, -PRAWO, 70); const z = jedz(s, 2, GAZ), r = s.niespodzianki.kulki.filter((k) => k.ruszona).length; sprawdz('marbles on the chute', ma(z, 'kulki') && r >= 4 && s.p.x < 175, `moved ${r}, end x ${s.p.x.toFixed(0)}`); }
{ // the robot and tops keep moving over the whole stretch, but do not block the desk
  const s = swiat(); auto(s, 700, 420, 0, 0, 0); const o = s.niespodzianki.robot, xs = [], bx = []; jedz(s, 15, NIC, () => { xs.push(o.x); bx.push(...s.niespodzianki.baczki.map((k) => k.x)); }); const zakres = (l) => Math.max(...l) - Math.min(...l);
  let przejechal = 0, uderzen = 0; for (let i = 0; i < 12; i++) { const q = swiat(); auto(q, 256, 890, 70, PRAWO, 60); jedz(q, 0.4 * i, NIC); auto(q, 256, 890, 70, PRAWO, 60); const j = kierowca(0.7); for (let k = 0; k < 60 * 9 && q.p.x < 425; k++) for (const e of krokSwiata(q, j(q.p, 1 / 60), 1 / 60)) uderzen += e.typ === 'baczek'; przejechal += q.p.x >= 425; }
  sprawdz('robot and spinning tops', zakres(xs) > 70 && zakres(bx) > 130 && przejechal >= 10 && uderzen >= 6, `robot ${zakres(xs).toFixed(0)} cm, tops ${zakres(bx).toFixed(0)} cm, passes ${przejechal} of 12, bumps ${uderzen}`);
}
{ // board fields: bad ones work only on the half with a sticker
  const proba = (typ, bok = 1, nr = 1) => { const s = swiat(); s.niespodzianki.pola = s.niespodzianki.pola.map(() => ({ typ: 'zwykle' })); s.niespodzianki.pola[nr] = { typ, strona: ['skok', 'ruch', 'kostka'].includes(typ) ? undefined : 1 }; const q = TOR.pola.lista[nr]; auto(s, q.x - 24, q.z - 8 * bok, 36, PRAWO, 60); let maks = 0, wstecz = 0, wys = 0; const z = jedz(s, 0.8, GAZ, () => { maks = Math.max(maks, s.p.vx); wstecz = Math.min(wstecz, s.p.vx); wys = Math.max(wys, s.p.y); }); return { x: s.p.x, maks, wstecz, wys, z }; };
  const r = proba('ruch'), t = proba('stoj'), c = proba('cofnij'), w = proba('mandat'), h = proba('tama'), k = proba('skok', 1, 0), obok = ['stoj', 'cofnij', 'mandat', 'tama'].map((typ) => proba(typ, -1).x), rzuty = new Set(Array.from({ length: 40 }, () => proba('kostka', 1, 2).z.find((e) => e.typ === 'pole')?.oczka));
  sprawdz('board fields', r.maks > 115 && t.x < 525 && c.wstecz < -40 && w.x < r.x - 20 && ma(h.z, 'tama') && k.wys > 42 && rzuty.size >= 5 && obok.every((x) => x > 538), `motion ${r.maks.toFixed(0)} cm/s, stopped at x ${t.x.toFixed(0)}, pushed back ${c.wstecz.toFixed(0)}, jump up to ${k.wys.toFixed(0)} cm, rolls ${rzuty.size}, other half x ${obok.map((x) => x.toFixed(0)).join(' ')}`);
  let zle = 0; const uklady = new Set(Array.from({ length: 60 }, () => { const p = swiat().niespodzianki.pola; for (let i = 1; i < p.length; i++) if (p[i - 1].strona && p[i].strona) zle++; if (p.some((k) => k.typ === 'zwykle')) zle++; return p.map((k) => k.typ[0] + (k.strona ?? '')).join(''); })); sprawdz('bad fields are not next to each other', !zle && uklady.size > 30, `different layouts ${uklady.size} of 60`);
}
{ // play dough: the first hard hit bends it, the next lays it down, then it flattens and can be driven over
  const s = swiat(), c = s.niespodzianki.ciasto[2]; let faza = [], przeszlo = false; for (let i = 0; i < 9; i++) { auto(s, c.x, c.z + 22, 36, Math.PI, 75); const z = jedz(s, i < 4 ? 0.5 : 1.4, GAZ); for (const e of z) if (e.typ === 'ciasto') faza.push(e.stan); if (s.p.z < c.z - 6) przeszlo = i; }
  sprawdz('ciastolina', faza[0] === 'gnie' || faza[0] === 'lezy', faza.join(' ')); sprawdz('  flat in the end and passable', faza.includes('placek') && przeszlo !== false, `passed on try ${przeszlo}. razem`);
}
{ // the figures stay as they were left, also on the next lap, and every pass makes them worse
  const s = swiat(), c = s.niespodzianki.ciasto[2], uderz = () => { auto(s, c.x, c.z + 22, 36, Math.PI, 75); jedz(s, 0.5); auto(s, 100, 300, 0, 0, 0); jedz(s, 1, NIC); }; uderz(); const stan = () => [c.gnie, c.plask, c.rozjechane, c.wgniecenia.length].map((x) => +x.toFixed(2)).join('/'), a = stan(); s.okrazenie = 2; auto(s, 700, 420, 0, 0, 0); jedz(s, 6, NIC); const b = stan(), ten = s.niespodzianki.ciasto[2] === c; for (let i = 0; i < 6; i++) uderz();
  sprawdz('play dough keeps its shape', a === b && ten && c.plask === 1 && c.rozjechane > 0, `after a hit ${a}, a lap later ${b}, after 6 more ${stan()}`);
}
{ // sandbox: slower driving, but nobody stays in the sand, even after stopping
  let najgorzej = 0; for (const [dx, v] of [[0, 80], [12, 60], [-14, 0], [6, 0], [-4, 20]]) { const s = swiat(); auto(s, 100 + dx, 560, 36, 0, v); if (!v) jedz(s, 2.5, NIC); let t = 0; for (; t < 12 && s.p.z < 676; t += 1 / 60) jedz(s, 1 / 60, GAZ); najgorzej = Math.max(najgorzej, t); }
  sprawdz('piaskownica', najgorzej > 2 && najgorzej < 7, `slowest pass ${najgorzej.toFixed(1)} s`);
}
{ // a soldier starts the dominoes, and a lying domino can be pushed
  const s = swiat(); auto(s, 530, 460, 0, -PRAWO, 45); const z = jedz(s, 0.6, GAZ); auto(s, 700, 420, 0, 0, 0); z.push(...jedz(s, 3, NIC)); const d = s.niespodzianki.domino, [x, , ] = TOR.domino[11]; auto(s, x + 14, 463, 0, -PRAWO, 45); jedz(s, 0.5, GAZ); const ruszone = d.luzem.filter((k, i) => k?.ruszona).length;
  sprawdz('soldiers and dominoes', ma(z, 'zolnierz') && ma(z, 'dominoRusza') && d.stoi.every((t) => t !== null) && ruszone, `fell ${d.stoi.filter((t) => t !== null).length} of ${TOR.domino.length}, pushed ${ruszone}`);
}
{ // loops: at any speed the car lands in the pool and drives out by itself, and flights from both loops cross over the pool
  const w = [], czasy = [[], []]; let plusk = 0, wTrasie = 0; for (const nr of [0, 1]) for (const v of [15, 60, 95]) for (const dz of [-3, 0, 3]) {
    const s = swiat(); auto(s, 446, TOR.petle[nr].z + dz, 0, -PRAWO, v); let naj = 0, lad = null, wBasenie = false; const z = [], j = kierowca(0.7);
    for (let i = 0; i < 60 * 14 && s.p.z > 338; i++) { z.push(...krokSwiata(s, s.p.petla || !wBasenie ? GAZ : j(s.p, 1 / 60), 1 / 60)); if (s.p.petla) { naj = Math.max(naj, s.p.y); czasy[nr][w.length % 9] = (czasy[nr][w.length % 9] ?? 0) + 1 / 60; } wBasenie ||= !!s.p.wBasenie; if (wBasenie) plusk = Math.max(plusk, ...s.niespodzianki.basen.map((k) => k.y)); }
    wTrasie = Math.max(wTrasie, s.niespodzianki.basen.filter((k) => k.z < TOR.basen.z0).length); const dobrze = z.find((e) => e.typ === 'wyrzutnia')?.nr === nr && ma(z, 'petla') && ma(z, 'wyskok') && naj > 34 && wBasenie && !s.p.upadek && s.p.z <= 340; w.push(dobrze); if (!dobrze) console.log('   ', nr, v, dz, z.filter((e) => ['wyrzutnia', 'petla', 'wyskok', 'basen'].includes(e.typ)).map((e) => e.typ).join(), s.p.x | 0, s.p.y | 0, s.p.z | 0);
  }
  sprawdz('two loops to the pool', w.every(Boolean), `${w.filter(Boolean).length} of ${w.length}, ride ${czasy.map((c) => c[0].toFixed(1)).join(' and ')} s`); sprawdz('balls splash', plusk > 14 && plusk < 60 && wTrasie < 60, `highest ${plusk.toFixed(0)} cm, rolled onto the route ${wTrasie}`);
}
{ // both loops throw forward at a different angle, and the flights cross over the pool
  const lot = (nr) => { const s = swiat(), w = []; s.niespodzianki.pistolety.forEach((o) => { o.czas = 999; }); auto(s, 446, TOR.petle[nr].z, 0, -PRAWO, 60); let byl = false; for (let i = 0; i < 600; i++) { const z = krokSwiata(s, GAZ, 1 / 60); byl ||= ma(z, 'wyskok'); if (byl && !s.p.wLocie) break; if (byl) w.push({ x: s.p.x, y: s.p.y, z: s.p.z, vx: s.p.vx, vz: s.p.vz, t: i / 60 }); } return w; }, [a, b] = [lot(0), lot(1)];
  let naj = { d: 1e9 }; for (const p of a) for (const q of b) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < naj.d) naj = { d, y: Math.abs(p.y - q.y), t: Math.abs(p.t - q.t), z: p.z }; }
  sprawdz('the flights cross', TOR.petle[0].wjazd === TOR.petle[1].wjazd && naj.d < 3 && naj.y < 3 && naj.t < 0.3 && naj.z < 460 && [a, b].every(([p]) => -p.vz > 3 * Math.abs(p.vx)) && a[0].vx * b[0].vx < 0, `gap ${naj.d.toFixed(1)} cm, height ${naj.y.toFixed(1)} cm, time ${naj.t.toFixed(2)} s`);
}
{ // the train bounces the car anywhere on the track, also right after a return, and never drives through it
  let prob = 0, trafione = 0, wSrodku = 0; for (const nr of [0, 1, 2]) for (let d = 5; d < torKolejki(nr).dl; d += 41) for (const nietykalny of [0, 3]) {
    const q = naTorze(nr, d); if (q.y > 1) continue; const s = swiat(), o = s.niespodzianki.pociagi; o.forEach((x, i) => { x.s = i === nr ? d - 60 : -1e4; }); auto(s, q.x, q.z, 0, q.kat + PRAWO, 0); s.p.nietykalny = nietykalny; prob++; let zle = 0, byl = false;
    for (let i = 0; i < 180 && !s.p.upadek; i++) { byl ||= ma(krokSwiata(s, NIC, 1 / 60), 'pociag'); if (wagony(s.niespodzianki, nr).some((w) => { const dx = s.p.x - w.x, dz = s.p.z - w.z, c = Math.cos(w.kat), n = Math.sin(w.kat); return Math.abs(s.p.y - w.y) < 4 && Math.abs(dx * c - dz * n) < 2.8 && Math.abs(dx * n + dz * c) < 5.7; })) zle++; } if (byl) trafione++; if (zle) wSrodku++;
  }
  sprawdz('the train bounces the car everywhere', !wSrodku && trafione > prob * 0.8, `tries ${prob}, bounces ${trafione}, overlaps ${wSrodku}`);
}
{ // at rest the balls do not enter each other or the sides, and they stop moving
  const s = swiat(); auto(s, 700, 420, 0, 0, 0); s.niespodzianki.basenRuch = 1; jedz(s, 4, NIC); const l = s.niespodzianki.basen, b = TOR.basen; let naj = 0; l.forEach((k, i) => l.slice(i + 1).forEach((j) => { naj = Math.max(naj, 5 - Math.hypot(k.x - j.x, k.y - j.y, k.z - j.z)); })); sprawdz('balls lie still', naj < 1.2 && l.every((k) => k.z >= b.z0 && k.z <= b.z1) && Math.max(...l.map((k) => Math.hypot(k.vx, k.vy, k.vz))) < 8, `${l.length} balls, deepest overlap ${naj.toFixed(2)} cm, highest ${Math.max(...l.map((k) => k.y)).toFixed(1)} cm`);
}
{ // a dart does not fly through a bank, furniture or a wagon
  const s = swiat(); s.niespodzianki.pistolety[0].czas = 999; auto(s, 700, 420, 0, 0, 0); let przez = 0, ile = 0; const KRAWEDZ = 3.5;
  for (const b of TOR.barierki.slice(0, TOR.bandy)) for (let i = 1; i < b.length; i++) { const [xa, za] = b[i - 1], [xb, zb] = b[i], d = Math.hypot(xb - xa, zb - za); if (d < 8) continue; const nx = -(zb - za) / d, nz = (xb - xa) / d, x = (xa + xb) / 2, z = (za + zb) / 2; for (const q of [1, -1]) { const k = { x: x + nx * q * 9, y: 3, z: z + nz * q * 9, vx: -nx * q * STRZALKI.predkosc, vy: 0, vz: -nz * q * STRZALKI.predkosc, kat: 0, leci: true, tocz: 0, obr: 0 }; s.niespodzianki.strzalki = [k]; let min = 99; for (let t = 0; t < 8; t++) { krokSwiata(s, NIC, 1 / 60); min = Math.min(min, ((k.x - x) * nx + (k.z - z) * nz) * q); } ile++; przez += min < -KRAWEDZ; } }
  sprawdz('darts do not fly through banks', ile > 60 && przez === 0, `tries ${ile}, through ${przez}`);
}
{ // bridge: you can drive in during the first half of the rise, not later; the gate behind the bridge counts after a jump
  const proba = (faza, czas) => { const s = swiat({ los: () => 0.5 }); const m = s.niespodzianki.most; m.faza = faza; m.czas = czas; auto(s, 445, 310, 36, -PRAWO, 85); const z = jedz(s, 0.7, GAZ); return { z, x: s.p.x }; };
  const wczesnie = proba('wGore', MOST.wGore * 0.98), pozno = proba('wGore', MOST.wGore * 0.4), stoi = proba('stoi', MOST.stoi * 0.9);
  sprawdz('entry to the bridge', wczesnie.x < 425 && pozno.x > 428 && stoi.x > 428 && ma(stoi.z, 'mostWGorze'), `early x ${wczesnie.x.toFixed(0)}, from half x ${pozno.x.toFixed(0)}, standing x ${stoi.x.toFixed(0)}`);
  let skoki = 0, zaliczone = 0; for (let t = 0; t < 1; t += 0.05) { const s = swiat({ los: () => 0.5 }), m = s.niespodzianki.most; m.faza = 'wGore'; m.czas = MOST.wGore * (1 - t * 0.5); auto(s, 424, 310, 36, -PRAWO, 88); const j = kierowca(0.9); let skok = false, za = false; s.nastepna = 9; for (let i = 0; i < 260; i++) { const e = krokSwiata(s, j(s.p, 1 / 60), 1 / 60); skok ||= ma(e, 'skokMost'); za ||= e.some((q) => q.typ === 'punkt' && q.nr === 9); } if (skok) { skoki++; zaliczone += za; } }
  sprawdz('gate after a jump from the bridge', skoki >= 5 && zaliczone === skoki, `passed ${zaliczone} of ${skoki} jumps`);
}
{ // the stretch from the castle to the desk: ducks, sand and glove hinder, but it can be driven
  const przejazd = (x, z, y, kat, koniec, sek, typ) => { let doszlo = 0, zdarzen = 0; for (let i = 0; i < 24; i++) { const s = swiat(), j = kierowca(0.6 + 0.05 * (i % 7)); s.niespodzianki.pistolety[0].czas = 999; for (let q = 0; q < i * 5; q++) s.los(); s.niespodzianki.parada.czas = (i % 6) * 0.4; s.niespodzianki.pajacyk.czas = (i % 8) * 0.1; auto(s, x, z, y, kat, 60); let byl = false; for (let t = 0; t < sek * 60 && !koniec(s.p); t++) byl = ma(krokSwiata(s, j(s.p, 1 / 60), 1 / 60), typ) || byl; doszlo += koniec(s.p) && !s.p.upadek; zdarzen += byl; } return [doszlo, zdarzen]; };
  const k = przejazd(150, 311, 0, -PRAWO, (p) => p.z > 420 && p.z < 520, 9, 'kwak'), t = przejazd(100, 520, 36, 0, (p) => p.z > 700, 12, 'piasek'), r = przejazd(100, 780, 70, 0, (p) => p.x > 230 && p.y > 60, 9, 'cios');
  sprawdz('duck family', k[0] >= 22 && k[1] >= 3, `passed ${k[0]} of 24, hit the ducks ${k[1]}`); sprawdz('driving through sand', t[0] >= 22 && t[1] >= 20, `passed ${t[0]} of 24`); sprawdz('glove from the box', r[0] >= 21 && r[1] >= 6 && r[1] <= 21, `passed ${r[0]} of 24, punched ${r[1]}`);
}
{ // one dart moves the car slightly, and the guns by the bridge and the board sometimes knock it off
  const przesuniecie = (lot) => { const s = swiat(); s.niespodzianki.pistolety[0].czas = 999; auto(s, 560, 570, 0, 0, 55); if (lot) Object.assign(s.p, { wLocie: true, y: 25, vy: 60, odbicie: 25 }); s.niespodzianki.strzalki.push({ x: 552, y: s.p.y + 2, z: 572, vx: 340, vy: 0, vz: 0, kat: PRAWO, leci: true, tocz: 0, obr: 0 }); jedz(s, 0.5, NIC); return s.p.x - 560; };
  const a = przesuniecie(false), b = przesuniecie(true); sprawdz('a dart moves the car', a > 2 && a < 6 && b > 4 && b < 9, `on the ground ${a.toFixed(1)} cm, in flight ${b.toFixed(1)} cm`);
  const spada = (nr, x, z, y, kat, strzela) => { let ile = 0; TOR.pistolety[nr].szansa = [1, 1]; // here the gun lets nobody pass
    for (let i = 0; i < 30; i++) { const s = swiat(), j = kierowca(0.6 + 0.05 * (i % 7)); s.niespodzianki.baczki = []; s.niespodzianki.most.czas = 9; for (let q = 0; q < i * 7; q++) s.los(); s.niespodzianki.pistolety[0].czas = 999; s.niespodzianki.pistolety[nr].czas = strzela ? 0 : 999; auto(s, x, z, y, kat, 55); let bok = 0; for (let t = 0; t < 300 && !s.p.upadek && Math.abs(s.p.x - x) < 215; t++) { krokSwiata(s, j(s.p, 1 / 60), 1 / 60); bok = Math.max(bok, Math.abs(s.p.z - z)); } ile += !!s.p.upadek || bok > (nr === 1 ? 24 : 18); } return ile; };
  const w = [[1, 540, 310, 24, -PRAWO], [2, 330, 890, 70, PRAWO]].map((o) => [spada(...o, true), spada(...o, false)]); sprawdz('the guns knock the car off', w.every(([tak, nie]) => tak >= 3 && tak <= 28 && nie <= 1), `bridge ${w[0][0]} of 30 (without darts ${w[0][1]}), board ${w[1][0]} of 30 (without darts ${w[1][1]})`);
}
{ // a top changes the driving direction, but only a little
  const katy = []; for (const dz of [-2, 2]) { const s = swiat(), n = s.niespodzianki, b = TOR.baczki; auto(s, 300, 890, b.y, PRAWO, 45); n.robot.x = 400; n.baczki = [{ x: 308, z: 890 + dz, kier: 0, v: 0, skret: 0, czas: 9 }]; jedz(s, 0.45, NIC); katy.push(s.p.kat - PRAWO); } sprawdz('a top changes the direction', katy[0] * katy[1] < 0 && katy.every((k) => Math.abs(k) > 0.1 && Math.abs(k) < 0.7), katy.map((k) => `${Math.round(k * 57.3)}°`).join(' and '));
}
{ const s = swiat(); let mocno = 0; for (const g of TOR.gniotki) { const q = swiat(); auto(q, g.x, g.z + 16, g.y ?? 0, Math.PI, 60); const z = jedz(q, 0.35, NIC); mocno += ma(z, 'gniotek') && q.p.vz > 30; } sprawdz('squishies bounce the car', mocno === TOR.gniotki.length, `${mocno} of ${s.niespodzianki.gniotki.length}`); }
{ // wall: a car at speed breaks through, the bricks stay on the route and on the next lap a different one stands
  const s = swiat(); auto(s, 240, 242, 0, -PRAWO, 80); const z = jedz(s, 1.5, GAZ), n = s.niespodzianki, lezy = n.mur.filter((k) => !k.stoi).length; auto(s, 700, 420, 0, 0, 0); s.okrazenPrzezKogos = 1; jedz(s, 0.5, NIC); sprawdz('brick wall', ma(z, 'mur') && lezy >= 4 && n.uklad !== 'caly' && n.mur.every((k) => k.stoi), `knocked over ${lezy}, then layout ${n.uklad}`);
}
{ // gun: a long, fast burst hits a moving car too, and the darts stay on the route and pop out from under the wheels
  let trafione = 0, celne = 0, strzaly = 0, lezy = 0; for (let i = 0; i < 12; i++) { const s = swiat(), jd = kierowca(0.7); const [x, z, k, v] = i % 2 ? [645, 45, PRAWO, 60] : [350, 242, -PRAWO, 60]; auto(s, x, z, 0, k, v); Object.assign(s.niespodzianki.pistolety[0], { faza: 'czeka', czas: 0.01 }); let bylo = 0; for (let t = 0; t < 60 * 2.6; t++) for (const e of krokSwiata(s, jd(s.p, 1 / 60), 1 / 60)) { strzaly += e.typ === 'strzal'; if (e.typ === 'trafienie' || (e.typ === 'strzalkaOdbita' && e.x !== undefined)) { celne++; bylo = 1; } } trafione += bylo; lezy = Math.max(lezy, s.niespodzianki.strzalki.filter((k) => !k.leci).length); }
  const s = swiat(); auto(s, 620, 242, 0, -PRAWO, 60); s.niespodzianki.strzalki.push({ x: 606, y: 0.68, z: 243, vx: 0, vy: 0, vz: 0, kat: 0.3, tocz: 0, obr: 0, leci: false }); let wys = 0; jedz(s, 0.8, GAZ, () => { wys = Math.max(wys, s.niespodzianki.strzalki[0].y); });
  sprawdz('foam dart gun', trafione >= 10 && celne >= strzaly * 0.1 && lezy >= 14 && wys > 2 && s.niespodzianki.strzalki[0].x < 600, `bursts on target ${trafione} of 12, hits ${celne} of ${strzaly} darts, on the route ${lezy}, pop out from the wheels ${wys.toFixed(1)} cm`);
}
sprawdz('gentler on easy', POCIAGI.every((p) => p.latwo < p.tempo) && STRZALKI.przerwaLatwo[0] > STRZALKI.przerwa[1] && STRZALKI.seriaLatwo < STRZALKI.seria && MOST.lezyLatwo > MOST.lezy);
process.exit(ok ? 0 : 1);
