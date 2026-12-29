// After falling to a lower level you can drive back to the track, and a missed gate returns the car before it after 5 seconds. node tests/returns.js
import { nowySwiat, krokSwiata } from '../src/world.js';
import { ustawTor, TOR, TRASA, BRAMKI, KOLIZJE, POWIERZCHNIE, podpora, sciana, naPoziomie, lokalnie } from '../src/track.js';
import { POZIOMY } from '../src/rivals.js';
import { kierowca } from './driver.js';
const DT = 1 / 60, CZAS_POWROTU = POZIOMY.normalny.powrot; let bledy = 0;
const sprawdz = (n, ok, opis) => { if (!ok) bledy++; console.log(ok ? 'OK  ' : 'FAIL', n, '|', opis); };
ustawTor(process.env.TOR ?? 'kuchnia');
// We flood a grid: from every place where a car can land there must be a way to the track 6 cm wide. You cannot land under slanting cans.
const ZAGRODZONE = { pokoj: [[60, 83, 798, 928], [80, 118, 856, 928], [117, 172, 798, 874], [60, 190, 906, 928], [168, 422, 906, 928], [168, 422, 852, 874], [298, 357, 285, 293], [298, 357, 326, 335], [423, 482, 285, 293], [423, 482, 326, 335], [418, 724, 906, 918], [706, 724, 638, 918], [576, 724, 608, 650], [640, 724, 638, 700], [640, 724, 856, 918], [612, 662, 898, 918], [654, 662, 690, 870]], silownia: [[138, 240, 513, 682], [596, 684, 600, 682]], lazienka: [[26, 104, 224, 382]], salon: [[160, 174, 160, 178], [160, 174, 260, 276], [120, 146, 55, 61], [507, 550, 340, 356], [205, 226, 12, 58], [150, 184, 344, 374], [311, 333, 136, 152]] }[process.env.TOR] ?? []; // places behind rails that a car cannot reach
const K = 2, R = 3, pola = new Map(), klucz = (x, z, y) => `${x},${z},${Math.round(y / 4)}`;
const wolne = (x, z, y) => !KOLIZJE.some((k) => { if (k.typ === 'klin' || !naPoziomie(k, y, x, z)) return false; if (k.r) return Math.hypot(x - k.x, z - k.z) < k.r + R; const { lx, lz } = lokalnie(k, x, z); return Math.hypot(Math.max(0, Math.abs(lx) - k.a / 2), Math.max(0, Math.abs(lz) - k.b / 2)) < R; });
for (let x = 1; x < Math.max(520, TOR.pokoj.x); x += K) for (let z = 1; z < Math.max(404, TOR.pokoj.z); z += K) {
  const zagrodzone = ZAGRODZONE.some(([a, b, c, d]) => x > a && x < b && z > c && z < d); if (zagrodzone && !TOR.pokojZabaw) continue; // in the playroom there is plain floor under the shelf
  const poziomy = new Set();
  for (const p of POWIERZCHNIE) { const { lx, lz } = lokalnie(p, x, z); if (Math.abs(lx) > p.a / 2 || Math.abs(lz) > p.b / 2) continue; const h = podpora(x, z, (p.y1 === undefined ? p.y : p.y + (p.y1 - p.y) * (lz / p.b + 0.5)) + 0.01)?.h; if (h !== undefined) poziomy.add(Math.round(h * 100) / 100); }
  for (const h of poziomy) if (!(zagrodzone && h > 5) && !sciana(x, z, h) && wolne(x, z, h)) pola.set(klucz(x, z, h), { x, z, h, byl: false });
}
const podPuszka = ({ x, z, h }) => POWIERZCHNIE.some((p) => { if (p.typ !== 'tunel') return false; const { lx, lz } = lokalnie(p, x, z); return Math.abs(lx) < p.r + 5 && Math.abs(lz) < p.b / 2 + 3 && h < Math.max(p.y, p.y1) - 2; });
const pulapki = [];
for (const start of pola.values()) {
  if (start.byl) continue;
  const stos = [start], grupa = []; start.byl = true;
  while (stos.length) { const a = stos.pop(); grupa.push(a); for (const [dx, dz] of [[K, 0], [-K, 0], [0, K], [0, -K]]) for (const dh of [0, -1, 1]) { const b = pola.get(`${a.x + dx},${a.z + dz},${Math.round(a.h / 4) + dh}`); if (b && !b.byl && Math.abs(b.h - a.h) < 2.2) { b.byl = true; stos.push(b); } } }
  const naTor = grupa.some((c) => TRASA.some((t) => Math.abs(t.y - c.h) < 2 && Math.hypot(t.x - c.x, t.z - c.z) < 3));
  if (!naTor && grupa.length > 5 && !grupa.every(podPuszka)) pulapki.push(`${grupa.length * K * K} cm2 at ${grupa[0].x},${grupa[0].z},${grupa[0].h | 0}`);
}
sprawdz('no places without a way out', !pulapki.length, `${pola.size * K * K} cm2 of furniture, traps: ${pulapki.join(' | ') || 'brak'}`);
// Missing every gate.
for (const tor of ['kuchnia', 'lazienka', 'salon', 'silownia', 'pokoj', 'rozgrzewka']) {
  ustawTor(tor); const zle = [];
  BRAMKI.forEach((b, nr) => {
    const s = nowySwiat(), za = TRASA[(b.nr + 12) % TRASA.length], jedz = kierowca(0.5); s.ilePomaranczy = 1; s.plamy = []; s.rekwizyty = []; s.garnki = []; s.okrazenie = 1; s.nastepna = nr; if (s.niespodzianki?.bas) s.niespodzianki.bas.czas = s.niespodzianki.ogon.czas = 99; if (s.niespodzianki?.baczki) { s.niespodzianki.baczki = []; s.niespodzianki.robot.zly = 99; for (const o of s.niespodzianki.pistolety) o.czas = 99; } // without random gusts
    Object.assign(s.p, { x: za.x, z: za.z, y: za.y, kat: za.kat }); if (s.niespodzianki?.fala) { s.niespodzianki.fala.czas = 99; s.p.podPrad = 99; } let powrot = 0, miniete = 0;
    for (let i = 0; i < 15 / DT && (s.nastepna === nr); i++) { const stoj = !powrot; for (const z of krokSwiata(s, stoj ? { gaz: 0, hamulec: 0, reczny: 0, skret: 0 } : jedz(s.p, DT), DT)) { if (z.typ === 'powrot') { powrot = s.czas; if (s.p.pod?.typ === 'tunel' || !podpora(s.p.x, s.p.z, s.p.y)) zle.push(`${nr} bad place`); } if (z.typ === 'pominiety') miniete++; } }
    if (Math.abs(powrot - CZAS_POWROTU) > 0.2 || miniete !== 1 || s.nastepna === nr) zle.push(`${nr}: return ${powrot.toFixed(1)}, misses ${miniete}`);
  });
  sprawdz(`missed gate, ${tor}`, !zle.length, `${BRAMKI.length} gates ${zle.join(' | ')}`);
}
{ // a stuck car returns by itself, one standing without throttle does not
  ustawTor('kuchnia'); const proba = (gaz) => { const s = nowySwiat(); s.ilePomaranczy = 1; let ile = 0; for (let i = 0; i < 5 / DT; i++) { s.p.x = 60; s.p.z = 18; s.p.vx = s.p.vz = 0; ile += krokSwiata(s, { gaz, hamulec: 0, reczny: 0, skret: 0 }, DT).filter((z) => z.typ === 'powrot').length; } return ile; };
  sprawdz('a stuck car returns to the track', proba(1) === 1 && proba(0) === 0, `with throttle ${proba(1)}, without throttle ${proba(0)}`);
}
{ // driving down a can the wrong way to the chairs also ends with a return to the route
  ustawTor('kuchnia'); const s = nowySwiat(); s.ilePomaranczy = 1; s.okrazenie = 1; s.nastepna = 2; Object.assign(s.p, { x: 432, z: 270, y: -38, kat: 0 }); let kiedy = null;
  for (let i = 0; i < 9 / DT && !kiedy; i++) if (krokSwiata(s, { gaz: 0, hamulec: 0, reczny: 0, skret: 0 }, DT).some((z) => z.typ === 'powrot')) kiedy = s.czas;
  sprawdz('lost route', kiedy && kiedy < CZAS_POWROTU + 1.2 && Math.abs(s.p.y) < 1, `return after ${kiedy?.toFixed(1)} s to ${s.p.x | 0},${s.p.z | 0}`);
}
process.exit(bledy ? 1 : 0);
