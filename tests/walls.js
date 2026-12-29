// A car at speed aims at the kitchen walls at different angles on every level. It must not get through.
import { nowySwiat, krokSwiata } from '../src/world.js';
import { ustawTor, TOR, TRASA } from '../src/track.js';
ustawTor('kuchnia');
const W = TOR.pokoj.x; let prob = 0, zle = 0, styki = 0;
for (let i = 0; i < TRASA.length; i += 12) {
  const t = TRASA[i]; if (Math.min(t.x, W - t.x, t.z) > 60) continue;
  for (let k = 0; k < 12; k++) {
    const kat = (k * Math.PI) / 6, s = nowySwiat(); s.ilePomaranczy = 1; prob++;
    Object.assign(s.p, { x: t.x, y: t.y, z: t.z, kat, vx: Math.sin(kat) * 90, vz: Math.cos(kat) * 90, predkosc: 90 });
    let styk = false;
    for (let j = 0; j < 100; j++) {
      krokSwiata(s, { gaz: 1, hamulec: 0, skret: 0, reczny: 0 }, 1 / 60); if (s.czas > 1.6 && s.p.nietykalny) break;
      const { x, z } = s.p; if (Math.min(x, W - x, z) < 4.5) styk = true;
      if (x < 1 || x > W - 1 || z < 1) { zle++; console.log('FAIL through the wall', t.x | 0, t.y | 0, t.z | 0, 'angle', k * 30); break; }
    }
    if (styk) styki++;
  }
}
console.log(`tries ${prob}, reached the wall ${styki}, went through the wall ${zle}`);
// Driving along the tiled wall, also with the wheel pressed slightly towards it: the car should scrape and drive on.
{
  const zleTarcie = [];
  for (const [nazwa, x, z, kat, y] of [['back wall to the right', 30, 5, Math.PI / 2, 0], ['back wall to the left', 180, 5, -Math.PI / 2, 0], ['prawa', 515, 330, Math.PI, 36], ['back wall, cabinets', 480, 5, -Math.PI / 2, 72]]) for (const docisk of [0, 0.25, 0.5]) {
    const s = nowySwiat(), doSciany = nazwa === 'prawa' ? 1 : 0; s.ilePomaranczy = 1; s.plamy = []; s.rekwizyty = []; s.garnki = [];
    const c = Math.cos(kat), znak = nazwa === 'prawa' ? Math.sign(c) : Math.sin(kat) > 0 ? 1 : -1; // steering towards the wall
    Object.assign(s.p, { x, y, z, kat: kat + 0.2 * znak, vx: Math.sin(kat) * 70, vz: Math.cos(kat) * 70, predkosc: 70 });
    let min = 99, droga = 0; for (let j = 0; j < (doSciany ? 18 : 90); j++) { const a = s.p.x, b = s.p.z; krokSwiata(s, { gaz: 1, hamulec: 0, skret: docisk * znak, reczny: 0 }, 1 / 60); droga += Math.hypot(s.p.x - a, s.p.z - b); if (j > 20 || doSciany) min = Math.min(min, Math.hypot(s.p.vx, s.p.vz)); }
    if (min < 45) zleTarcie.push(`${nazwa} pressure ${docisk}: slowest ${min.toFixed(0)}, distance ${droga.toFixed(0)}`);
  }
  console.log(`scraping along the wall: ${zleTarcie.length ? 'FAIL ' + zleTarcie.join(' | ') : 'the car drives on'}`); zle += zleTarcie.length;
}
process.exit(zle ? 1 : 0);
