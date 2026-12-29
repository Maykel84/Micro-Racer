// Kierowca testowy przejeżdża duży tor z przeszkodami: node testy/kuchnia.js [ile okrążeń] [brawura]
import { nowySwiat, krokSwiata } from '../src/swiat.js';
import { ustawTor, TRASA } from '../src/tor.js';
import { kierowca } from './kierowca.js';

ustawTor(process.env.TOR ?? 'kuchnia');
const DT = 1 / 60, ILE = +(process.argv[2] ?? 3), jedz = kierowca(+(process.argv[3] ?? 0.8));
const s = nowySwiat(); s.plamy = s.plamy.filter((x) => x.typ !== 'olej'); // nie umie kontrować
const zd = [], upadki = []; let najwyzej = -99, najnizej = 99;
while (s.okrazenie <= ILE && s.czas < 150 * ILE) {
  const bylUpadek = s.p.upadek, y = s.p.y;
  for (const z of krokSwiata(s, jedz(s.p, DT), DT)) zd.push({ ...z, x: s.p.x | 0, z: s.p.z | 0, y: s.p.y | 0, t: s.czas });
  if (s.p.upadek && !bylUpadek) upadki.push(`${s.p.x | 0},${s.p.z | 0} na ${y | 0} v${s.p.predkosc | 0}`);
  if (!s.p.upadek) { najwyzej = Math.max(najwyzej, s.p.y); najnizej = Math.min(najnizej, s.p.y); }
}
const okr = zd.filter((e) => e.typ === 'okrazenie');
let dl = 0; TRASA.forEach((p, i) => { const q = TRASA[(i + 1) % TRASA.length]; dl += Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z); });
console.log('trasa', (dl / 100).toFixed(1), 'm | okrążenia:', okr.map((e) => e.czas.toFixed(1) + ' s').join(', ') || 'brak', '| wysokość od', najnizej.toFixed(1), 'do', najwyzej.toFixed(1));
console.log('skoki:', zd.filter((e) => e.typ === 'skok').map((e) => `${e.x},${e.z}`).slice(0, 8).join(' '), '| upadki:', upadki.slice(0, 12).join(' | ') || 'brak');
console.log('mocne uderzenia:', zd.filter((e) => e.typ === 'uderzenie' && e.sila > 25).map((e) => `${e.x},${e.z},${e.y}:${e.sila | 0}`).slice(0, 14).join(' ') || 'brak', '| pominięte bramki:', zd.filter((e) => e.typ === 'pominiety').length);
process.exit(okr.length >= ILE ? 0 : 1);
