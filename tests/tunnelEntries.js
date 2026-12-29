// Entries to the twin cans from different places, solid appliances and vegetables on the track. node tests/tunnelEntries.js
import { nowySwiat, krokSwiata } from '../src/world.js';
import { ustawTor, TOR, KOLIZJE } from '../src/track.js';
ustawTor('kuchnia');
const DT = 1 / 60, GAZ = { gaz: 1, hamulec: 0, reczny: 0, skret: 0 }; let bledy = 0;
const sprawdz = (n, ok, opis) => { if (!ok) bledy++; console.log(ok ? 'OK  ' : 'FAIL', n, '|', opis); };
function autko(x, z, y, kat, v = 75) { const s = nowySwiat(); s.ilePomaranczy = 1; s.plamy = []; s.rekwizyty = []; s.garnki = []; Object.assign(s.p, { x, z, y, kat, vx: Math.sin(kat) * v, vz: Math.cos(kat) * v, predkosc: v }); return s; }
for (const k of TOR.kliny) {
  let wjechal = 0, prob = 0, najwolniej = 99; const zle = [];
  for (let bok = -12; bok <= 12; bok += 1.5) for (const odchyl of [-0.12, 0, 0.12]) {
    const s = autko(k.x + Math.cos(k.kat) * bok - Math.sin(k.kat) * 7, k.z - Math.sin(k.kat) * bok - Math.cos(k.kat) * 7, k.y + 0.3, k.kat + odchyl); let w = false, v = 99; prob++;
    for (let i = 0; i < 60 && !w; i++) { krokSwiata(s, GAZ, DT); v = Math.min(v, s.p.predkosc); w = !!s.p.rura; if (s.p.upadek) break; }
    if (w) { wjechal++; najwolniej = Math.min(najwolniej, v); } else zle.push(`${bok}/${odchyl}`);
  }
  sprawdz(`entry ${k.x | 0},${k.z | 0}`, wjechal === prob, `${wjechal} of ${prob}, slowest ${najwolniej.toFixed(0)} cm/s ${zle.join(' ')}`);
}
for (const k of KOLIZJE.filter((w) => w.typ === 'blok')) {
  let najblizej = 99;
  for (let i = 0; i < 12; i++) { const a = i * 0.5236, s = autko(k.x + Math.cos(a) * 33, k.z + Math.sin(a) * 33, 0, Math.atan2(-Math.cos(a), -Math.sin(a))); if (s.p.x > 512 || s.p.x < 454) continue;
    for (let j = 0; j < 50; j++) { krokSwiata(s, GAZ, DT); if (s.p.upadek || s.p.y > 2) break; const dx = s.p.x - k.x, dz = s.p.z - k.z, c = Math.cos(k.kat), q = Math.sin(k.kat); najblizej = Math.min(najblizej, Math.max(Math.abs(dx * c - dz * q) - k.a / 2, Math.abs(dx * q + dz * c) - k.b / 2)); } }
  sprawdz('the microwave is solid', najblizej > 0, `middle of the car at closest ${najblizej.toFixed(1)} cm from the housing`);
}
{ // vegetables: they circle, do not fall and are still on their level after a minute
  const s = autko(80, 18, 0, 0, 0); s.ilePomaranczy = 0; s.p.nietykalny = 1e9; const start = new Map(), droga = new Map(); let spadlo = 0;
  for (let i = 0; i < 3600; i++) { s.p.vx = s.p.vz = 0; krokSwiata(s, { gaz: 0, hamulec: 0, reczny: 0, skret: 0 }, DT); for (const o of s.pomarancze) if (o.petla) { if (!start.has(o)) start.set(o, 0); droga.set(o, (droga.get(o) ?? 0) + Math.hypot(o.vx, o.vz) * DT); if (o.poza > 0.5 && o.poza < 0.52) spadlo++; } }
  sprawdz('vegetables circle', [...droga.values()].every((d) => d > 500) && spadlo === 0, [...droga].map(([o, d]) => `${o.typ} ${d | 0} cm`).join(', ') + `, fell ${spadlo}`);
}
process.exit(bledy ? 1 : 0);
