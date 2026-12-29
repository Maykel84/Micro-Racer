// Rozpędzone autko celuje w ściany kuchni pod różnymi kątami, na każdym piętrze. Nie może przejechać na drugą stronę.
import { nowySwiat, krokSwiata } from '../src/swiat.js';
import { ustawTor, TOR, TRASA } from '../src/tor.js';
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
      if (x < 1 || x > W - 1 || z < 1) { zle++; console.log('ŹLE przez ścianę', t.x | 0, t.y | 0, t.z | 0, 'kąt', k * 30); break; }
    }
    if (styk) styki++;
  }
}
console.log(`prób ${prob}, dojechało do ściany ${styki}, przejechało przez ścianę ${zle}`);
// Jazda wzdłuż ściany z kafelkami, także z lekko dociśniętą kierownicą: autko ma trzeć i jechać dalej.
{
  const zleTarcie = [];
  for (const [nazwa, x, z, kat, y] of [['tylna w prawo', 30, 5, Math.PI / 2, 0], ['tylna w lewo', 180, 5, -Math.PI / 2, 0], ['prawa', 515, 330, Math.PI, 36], ['tylna, szafki', 480, 5, -Math.PI / 2, 72]]) for (const docisk of [0, 0.25, 0.5]) {
    const s = nowySwiat(), doSciany = nazwa === 'prawa' ? 1 : 0; s.ilePomaranczy = 1; s.plamy = []; s.rekwizyty = []; s.garnki = [];
    const c = Math.cos(kat), znak = nazwa === 'prawa' ? Math.sign(c) : Math.sin(kat) > 0 ? 1 : -1; // skręt w stronę ściany
    Object.assign(s.p, { x, y, z, kat: kat + 0.2 * znak, vx: Math.sin(kat) * 70, vz: Math.cos(kat) * 70, predkosc: 70 });
    let min = 99, droga = 0; for (let j = 0; j < (doSciany ? 18 : 90); j++) { const a = s.p.x, b = s.p.z; krokSwiata(s, { gaz: 1, hamulec: 0, skret: docisk * znak, reczny: 0 }, 1 / 60); droga += Math.hypot(s.p.x - a, s.p.z - b); if (j > 20 || doSciany) min = Math.min(min, Math.hypot(s.p.vx, s.p.vz)); }
    if (min < 45) zleTarcie.push(`${nazwa} docisk ${docisk}: najwolniej ${min.toFixed(0)}, przejechane ${droga.toFixed(0)}`);
  }
  console.log(`tarcie o ścianę: ${zleTarcie.length ? 'ŹLE ' + zleTarcie.join(' | ') : 'autko jedzie dalej'}`); zle += zleTarcie.length;
}
process.exit(zle ? 1 : 0);
