// Prosty kierowca testowy przejeżdża pętlę bez grafiki: node testy/jazda.js
import { nowyPojazd, krokPojazdu } from '../src/pojazd.js';
import { zderzenia } from '../src/przeszkody.js';
import { TRASA, START, SZEROKOSC_TORU, KOLIZJE, najblizszyPunkt, podpora, ustawTor } from '../src/tor.js';

ustawTor('rozgrzewka');
const DT = 1 / 60, n = TRASA.length;
const wTorze = KOLIZJE.filter((k) => !k.a && najblizszyPunkt(k.x, k.z).odleglosc < k.r + SZEROKOSC_TORU / 2 - 1);
console.log('przedmioty zachodzące na tor:', wTorze.length ? wTorze : 'brak');

const p = nowyPojazd(START);
let poprz = najblizszyPunkt(p.x, p.z).nr, postep = 0, t = 0, okr = 0, poczatek = 0;
let maksV = 0, maksPoslizg = 0, maksOdl = 0, uderzenia = 0, spadl = 0;
while (okr < 3 && t < 120) {
  const tu = najblizszyPunkt(p.x, p.z), cel = TRASA[(tu.nr + Math.round((7 + p.predkosc * 0.22) / 1.5)) % n];
  let blad = Math.atan2(cel.x - p.x, cel.z - p.z) - p.kat; blad = Math.atan2(Math.sin(blad), Math.cos(blad));
  krokPojazdu(p, { gaz: Math.abs(blad) < 0.6 ? 1 : 0, hamulec: 0, skret: Math.max(-1, Math.min(1, blad * 4)) }, DT);
  if (zderzenia(p) > 5) uderzenia++;
  if (!podpora(p.x, p.z, p.y)) { spadl++; break; }
  let d = tu.nr - poprz; if (d < -n / 2) d += n; if (d > n / 2) d -= n; postep += d; poprz = tu.nr;
  maksV = Math.max(maksV, p.predkosc); maksPoslizg = Math.max(maksPoslizg, Math.abs(p.poslizg)); maksOdl = Math.max(maksOdl, tu.odleglosc);
  t += DT;
  if (postep >= n) { postep -= n; okr++; console.log(`okrążenie ${okr}: ${(t - poczatek).toFixed(1)} s`); poczatek = t; }
}
console.log({ maksV: +maksV.toFixed(0), poslizgStopnie: +(maksPoslizg * 57.3).toFixed(0), maksOdlegloscOdSrodka: +maksOdl.toFixed(1), uderzenia, spadl });
process.exit(okr === 3 && !spadl && !uderzenia ? 0 : 1);
