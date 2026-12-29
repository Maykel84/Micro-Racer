// Compares difficulty levels. Instead of a person a clumsy driver drives: it reacts late and jerks (SKILLED=1: less so). node tests/levels.js [level] [races] [first number]
import { nowySwiat, krokSwiata, klasyfikacja } from '../src/world.js';
import { POZIOMY } from '../src/rivals.js';
import { ustawTor } from '../src/track.js';
import { kierowca } from './driver.js';
const srednia = (l) => (l.reduce((a, b) => a + b, 0) / l.length).toFixed(1);
const DT = 1 / 60, losowanie = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
ustawTor(process.env.TOR ?? 'kuchnia');
const nazwa = process.argv[2] ?? 'latwy', ILE = +(process.argv[3] ?? 3), OD = +(process.argv[4] ?? 1), wyniki = [], kontakty = [], roznice = [];
for (let nr = OD; nr < OD + ILE; nr++) {
  const los = losowanie(nr), szum = losowanie(nr + 500); Math.random = losowanie(nr + 1000);
  const wprawny = !!process.env.SKILLED, brawura = (wprawny ? 0.6 : 0.45) + 0.25 * szum(), opoznienie = (wprawny ? 1 : 3) + Math.floor(szum() * 4), s = nowySwiat({ wyscig: true, poziom: POZIOMY[nazwa], los }), jedz = kierowca(brawura), kolejka = [];
  let i = 0, spadl = 0, dotkniec = 0, wyprzedzen = 0, przed = null, szarpie = 0, strona = 1; s.plamy = s.plamy.filter((x) => x.typ !== 'olej');
  while (!s.meta && s.czas < 900) {
    kolejka.push(jedz(s.p, DT)); const w = { ...kolejka[Math.max(0, kolejka.length - 1 - opoznienie)] }; if (kolejka.length > 60) kolejka.shift();
    if (i++ % (wprawny ? 600 : 200) === 0) { szarpie = 8 + szum() * 16; strona = szum() < 0.5 ? 1 : -1; } if (szarpie-- > 0) w.skret = strona;
    const byl = s.p.upadek; for (const z of krokSwiata(s, w, DT)) if (z.typ === 'uderzenie' && z.auta && !z.rywal) dotkniec++; if (i % 60 === 0) { const m = klasyfikacja(s).findIndex((x) => x.gracz); if (przed !== null) wyprzedzen += Math.abs(m - przed); przed = m; } if (s.p.upadek && !byl) spadl++;
  }
  const k = klasyfikacja(s); wyniki.push(k.find((x) => x.gracz).miejsce); kontakty.push(dotkniec); roznice.push(wyprzedzen);
  console.log(`${nazwa} ${nr} | player ${s.meta?.toFixed(0) ?? 'did not finish'} s, falls ${spadl}, contacts ${dotkniec}, changes of place ${wyprzedzen}, place ${wyniki.at(-1)} | rivals: ${s.rywale.map((r) => `${(r.tempo * 100).toFixed(1)}% ${r.meta?.toFixed(0) ?? 'jedzie'}`).join(', ')}`);
}
console.log(`${nazwa}: wins ${wyniki.filter((m) => m === 1).length} of ${ILE}, mean place ${srednia(wyniki)}, contacts ${srednia(kontakty)}, changes of place ${srednia(roznice)}`);
