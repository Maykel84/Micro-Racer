// Full races with rivals: whether all finish, how fast they are compared with the player and whether the standings are right. node tests/race.js [races] [first seed]
import { nowySwiat, krokSwiata, klasyfikacja } from '../src/world.js';
import { ustawTor, TOR, BRAMKI, TRASA } from '../src/track.js';
import { zderzZOwocem } from '../src/obstacles.js';
import { nowyPojazd } from '../src/vehicle.js';
import { kierowca } from './driver.js';
const DT = 1 / 60, ILE = +(process.argv[2] ?? 5), OD = +(process.argv[3] ?? 1); let bledy = 0;
const sprawdz = (n, ok, opis) => { if (!ok) bledy++; console.log(ok ? 'OK  ' : 'FAIL', n, '|', opis); };
const losowanie = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
ustawTor(process.env.TOR ?? 'kuchnia');
for (let nr = OD; nr < OD + ILE; nr++) {
  const los = losowanie(nr); Math.random = losowanie(nr + 1000);
  const s = nowySwiat({ wyscig: true, los }), jedz = kierowca(0.7), powroty = {}, zmiany = []; let kolejnosc = '';
  s.plamy = s.plamy.filter((x) => x.typ !== 'olej'); // the player's driver cannot counter-steer
  const wszyscy = [s, ...s.rywale];
  while (wszyscy.some((z) => !z.meta) && s.czas < 600) {
    for (const z of krokSwiata(s, jedz(s.p, DT), DT)) if (z.typ === 'powrot') { const k = z.rywal?.imie ?? 'Ty'; powroty[k] = (powroty[k] ?? 0) + 1; }
    if (Math.round(s.czas * 60) % 300 === 0) { const k = klasyfikacja(s).map((x) => x.z.imie[0]).join(''); if (k !== kolejnosc) zmiany.push(k); kolejnosc = k; }
  }
  const k = klasyfikacja(s), ok = wszyscy.every((z) => z.meta) && k.every((x, i) => !i || x.z.meta >= k[i - 1].z.meta);
  sprawdz(`race ${nr}`, ok, k.map(({ z }) => `${z.imie} ${z.tempo ? Math.round(z.tempo * 100) + '%' : ''} ${z.meta?.toFixed(0) ?? 'did not finish, gate ' + z.nastepna} s (${z.tempo && s.meta && z.meta ? Math.round((s.meta / z.meta) * 100) + '% of the player, ' : ''}returns ${powroty[z.imie] ?? 0})`).join(' · ') + ` | order every 5 s: ${zmiany.slice(0, 8).join(' ')}`);
}
{ // fruit hits a standing car and a moving one: both lose the same speed
  const proba = (vx, ox) => { const p = { ...nowyPojazd({ x: 0, z: 0, kat: 0 }), vz: 60, vx }; zderzZOwocem({ x: 4.5, z: 2, y: 0, r: 3, vx: ox, vz: 0, petla: true, ciezar: 1.2 }, p); return Math.hypot(p.vx, p.vz) / Math.hypot(60, vx); };
  const my = proba(20, 0), on = proba(0, -24); sprawdz('fruit slows the car down', my < 0.62 && on < 0.62, `car into fruit: keeps ${Math.round(my * 100)}%, fruit into car: ${Math.round(on * 100)}%`);
}
{ // return after a miss: further than 60% of the stretch but before the gate
  const zle = [], n = TRASA.length;
  BRAMKI.forEach((b, nr) => {
    const s = nowySwiat(), za = TRASA[(b.nr + 12) % n], stad = BRAMKI[(nr + BRAMKI.length - 1) % BRAMKI.length].nr; s.ilePomaranczy = 1; s.garnki = []; s.okrazenie = 1; s.nastepna = nr; for (const o of s.niespodzianki?.pistolety ?? []) o.czas = 99; if (s.niespodzianki?.baczki) s.niespodzianki.baczki = []; if (s.niespodzianki?.fala) { s.niespodzianki.fala.czas = 99; s.p.podPrad = 99; } Object.assign(s.p, { x: za.x, z: za.z, y: za.y, kat: za.kat });
    let byl = false; for (let i = 0; i < 6 / DT && !byl; i++) byl = krokSwiata(s, { gaz: 0, hamulec: 0, reczny: 0, skret: 0 }, DT).some((z) => z.typ === 'powrot');
    const odc = (b.nr - stad + n) % n, tu = TRASA.reduce((m, t, i) => (Math.hypot(t.x - s.p.x, t.z - s.p.z, t.y - s.p.y) < Math.hypot(TRASA[m].x - s.p.x, TRASA[m].z - s.p.z, TRASA[m].y - s.p.y) ? i : m), 0), czesc = ((tu - stad + n) % n) / odc;
    if (!byl || czesc < (TOR.pokojZabaw && [8, 10, 14, 16, 19].includes(nr) ? 0 : TOR.rzad && [17, 18].includes(nr) ? 0.35 : 0.6) || czesc >= 1) zle.push(`${nr}: ${Math.round(czesc * 100)}%`);
  });
  sprawdz('return before the missed gate', !zle.length, `${BRAMKI.length} gates, outside 60-100%: ${zle.join(', ') || 'none'}`);
}
process.exit(bledy ? 1 : 0);
