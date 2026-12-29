// Wrong-way warning on every track: node tests/wrongWay.js
import { ustawTor, TRASA } from '../src/track.js';
import { nowySwiat, krokSwiata } from '../src/world.js';

let ok = true; const GAZ = { gaz: 1, hamulec: 0, skret: 0, reczny: 0 };
for (const tor of ['kuchnia', 'lazienka', 'salon', 'silownia', 'pokoj', 'rozgrzewka']) {
  ustawTor(tor); let zle = 0, falszywe = 0, ile = 0;
  for (let i = 0; i < TRASA.length; i += Math.floor(TRASA.length / 40)) {
    const t = TRASA[i], plasko = [-20, -10, 10, 20, 40].every((k) => { const q = TRASA[(i + k + TRASA.length) % TRASA.length]; return !q.puszka && !q.lot && Math.abs(q.y - t.y) < 0.5 && Math.cos(q.kat - t.kat) > 0.9; }); if (!plasko || t.puszka) continue; // straight stretches only
    ile++;
    for (const tyl of [0, Math.PI]) {
      const s = nowySwiat(), kat = t.kat + tyl; Object.assign(s.p, { x: t.x, y: t.y, z: t.z, kat, vx: Math.sin(kat) * 40, vz: Math.cos(kat) * 40, predkosc: 40, nietykalny: 9, wLocie: false });
      let byl = false; for (let k = 0; k < 55; k++) byl ||= krokSwiata(s, { ...GAZ, gaz: k % 2 }, 1 / 60).some((z) => z.typ === 'podPrad');
      if (tyl) zle += byl; else falszywe += byl;
    }
  }
  const w = ile > 0 && zle >= Math.floor(ile * 0.8) && !falszywe; ok &&= w; console.log(`${w ? 'OK ' : 'FAIL'} ${tor}: wrong way detected ${zle} of ${ile}, false alarms ${falszywe}`);
}
process.exit(ok ? 0 : 1);
