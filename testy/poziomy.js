// Porównuje poziomy trudności. Zamiast człowieka jedzie niezdarny kierowca: reaguje z opóźnieniem i szarpie. node testy/poziomy.js [poziom] [ile wyścigów] [pierwszy numer]
import { nowySwiat, krokSwiata, klasyfikacja } from '../src/swiat.js';
import { POZIOMY } from '../src/rywale.js';
import { ustawTor } from '../src/tor.js';
import { kierowca } from './kierowca.js';
const DT = 1 / 60, losowanie = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
ustawTor(process.env.TOR ?? 'kuchnia');
const nazwa = process.argv[2] ?? 'latwy', ILE = +(process.argv[3] ?? 3), OD = +(process.argv[4] ?? 1), wyniki = [];
for (let nr = OD; nr < OD + ILE; nr++) {
  const los = losowanie(nr), szum = losowanie(nr + 500); Math.random = losowanie(nr + 1000);
  const brawura = 0.45 + 0.25 * szum(), opoznienie = 3 + Math.floor(szum() * 4), s = nowySwiat({ wyscig: true, poziom: POZIOMY[nazwa], los }), jedz = kierowca(brawura), kolejka = [];
  let i = 0, spadl = 0, szarpie = 0, strona = 1; s.plamy = s.plamy.filter((x) => x.typ !== 'olej');
  while (!s.meta && s.czas < 900) {
    kolejka.push(jedz(s.p, DT)); const w = { ...kolejka[Math.max(0, kolejka.length - 1 - opoznienie)] }; if (kolejka.length > 60) kolejka.shift();
    if (i++ % 200 === 0) { szarpie = 8 + szum() * 16; strona = szum() < 0.5 ? 1 : -1; } if (szarpie-- > 0) w.skret = strona;
    const byl = s.p.upadek; krokSwiata(s, w, DT); if (s.p.upadek && !byl) spadl++;
  }
  const k = klasyfikacja(s); wyniki.push(k.find((x) => x.gracz).miejsce);
  console.log(`${nazwa} ${nr} | gracz ${s.meta?.toFixed(0) ?? 'nie ukończył'} s, upadki ${spadl}, miejsce ${wyniki.at(-1)} | rywale: ${s.rywale.map((r) => `${(r.tempo * 100).toFixed(1)}% ${r.meta?.toFixed(0) ?? 'jedzie'}`).join(', ')}`);
}
console.log(`${nazwa}: wygrane ${wyniki.filter((m) => m === 1).length} z ${ILE}`);
