// Zderzenia autek: nie nachodzą na siebie, przepychają się i odlatują. node testy/zderzenia.js
import { nowyPojazd, krokPojazdu } from '../src/pojazd.js';
import { zderzAuta, styk } from '../src/rywale.js';
import { nowySwiat, krokSwiata } from '../src/swiat.js';
import { POZIOMY } from '../src/rywale.js';
import { ustawTor } from '../src/tor.js';
import { kierowca } from './kierowca.js';
let bledy = 0; const ok = (tak, nazwa, dane = '') => { if (!tak) bledy++; console.log(`${tak ? 'OK  ' : 'ŹLE '} ${nazwa} | ${dane}`); }, DT = 1 / 60, GAZ = { gaz: 1, hamulec: 0, skret: 0, reczny: 0 }, STOP = { gaz: 0, hamulec: 0, skret: 0, reczny: 0 };
const auto = (x, z, kat, v) => Object.assign(nowyPojazd({ x, z, kat }), { vx: Math.sin(kat) * v, vz: Math.cos(kat) * v, predkosc: v });
function proba(a, b, czas, wa, wb) { let sila = 0, naj = 0; for (let t = 0; t < czas; t += DT) { for (const [p, w] of [[a, wa], [b, wb]]) { krokPojazdu(p, w, DT); if (p.wLocie) { p.vy -= 260 * DT; p.y += p.vy * DT; if (p.y <= 0) { p.y = 0; p.wLocie = false; } } } for (const i of [0, 1]) { const z = zderzAuta(a, b); if (!i) sila = Math.max(sila, z?.sila ?? 0); } naj = Math.max(naj, styk(a, b)?.wejscie ?? 0); } return { sila, naj }; }
{ const a = auto(0, 0, 0, 80), b = auto(0.6, 14, 0, 20), w = proba(a, b, 0.6, STOP, STOP); ok(w.naj < 0.1 && b.predkosc > 40 && a.predkosc < 60, 'wjazd w tył wybija rywala do przodu', `zachodzenie ${w.naj.toFixed(2)} cm, tylne ${a.predkosc.toFixed(0)}, przednie ${b.predkosc.toFixed(0)} cm/s`); }
{ const a = auto(0, 0, 0, 40), b = auto(4.2, 0, 0, 40), x = b.x, w = proba(a, b, 1, { ...GAZ, skret: 0.5 }, GAZ); ok(w.naj < 0.1 && b.x > x + 1.5, 'jadąc obok, można zepchnąć rywala', `przesunięty o ${(b.x - x).toFixed(1)} cm`); }
{ const a = auto(0, 0, 0, 70), b = auto(-14, 16, Math.PI / 2, 60), w = proba(a, b, 0.7, STOP, STOP); ok(w.naj < 0.1 && w.sila > 30 && Math.hypot(a.x - b.x, a.z - b.z) > 9, 'uderzenie w bok rozrzuca autka', `siła ${w.sila.toFixed(0)}, odległość ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(0)} cm`); }
{ const a = auto(0, 0, 0, 0), b = auto(0.5, 1, 0.2, 0); a.nietykalny = 3; let najw = 0, dx = a.x; for (let i = 0; i < 40; i++) { zderzAuta(a, b); najw = Math.max(najw, Math.abs(a.x - dx)); dx = a.x; } ok(!styk(a, b) && najw < 0.5, 'po powrocie autka rozsuwają się łagodnie', `największy krok ${najw.toFixed(2)} cm`); }
for (const tor of ['kuchnia', 'lazienka', 'salon', 'silownia', 'pokoj']) {
  ustawTor(tor); let naj = 0, klatki = 0, razem = 0, uderzen = 0, spadl = 0;
  for (let nr = 0; nr < 2; nr++) { const s = nowySwiat({ wyscig: true, poziom: POZIOMY.normalny }), j = kierowca(0.65); for (let i = 0; i < 60 * 50; i++) { for (const z of krokSwiata(s, s.p.upadek ? STOP : j(s.p, DT), DT)) { if (z.auta) uderzen++; if (z.typ === 'upadek') spadl++; } const p = [s, ...s.rywale].map((r) => r.p); for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) { if (p[a].upadek || p[b].upadek || p[a].petla || p[b].petla || p[a].rura || p[b].rura || p[a].nietykalny || p[b].nietykalny || Math.abs(p[a].y - p[b].y) > 3) continue; const w = styk(p[a], p[b])?.wejscie ?? 0; if (w > 0) razem++; if (w > 0.4) klatki++; naj = Math.max(naj, w); } } }
  ok(klatki < 30, `${tor}: autka się nie przenikają`, `najgłębiej ${naj.toFixed(2)} cm, klatek ponad 0,4 cm: ${klatki}, zderzeń ${uderzen}, upadków ${spadl}`);
}
process.exit(bledy ? 1 : 0);
