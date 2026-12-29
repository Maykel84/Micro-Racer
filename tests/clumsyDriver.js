// Clumsy driver: reacts late and sometimes jerks the wheel. Counts where it falls. node tests/clumsyDriver.js [boldness] [delay in frames]
import { nowySwiat, krokSwiata } from '../src/world.js';
import { ustawTor } from '../src/track.js';
import { kierowca } from './driver.js';
ustawTor(process.env.TOR ?? 'kuchnia');
const jedz = kierowca(+(process.argv[2] ?? 0.9)), OPOZNIENIE = +(process.argv[3] ?? 5), s = nowySwiat(), kolejka = [], upadki = [];
s.plamy = s.plamy.filter((x) => x.typ !== 'olej');
let okr = [], i = 0;
while (s.okrazenie <= 3 && s.czas < 900) {
  kolejka.push(jedz(s.p, 1 / 60)); const w = { ...kolejka[Math.max(0, kolejka.length - 1 - OPOZNIENIE)] }; if (kolejka.length > 60) kolejka.shift();
  if (i++ % 240 > 222) w.skret = Math.sin(i) > 0 ? 1 : -1;
  const b = s.p.upadek, gdzie = `${s.p.x | 0},${s.p.z | 0},${s.p.y | 0}`;
  for (const z of krokSwiata(s, w, 1 / 60)) if (z.typ === 'okrazenie') okr.push(z.czas.toFixed(0));
  if (s.p.upadek && !b) upadki.push(gdzie);
}
console.log(`boldness ${process.argv[2] ?? 0.9}, delay ${OPOZNIENIE} | laps ${okr.join(' ')} s | falls ${upadki.length}: ${upadki.join(' ')}`);
process.exit(okr.length >= 3 ? 0 : 1);
