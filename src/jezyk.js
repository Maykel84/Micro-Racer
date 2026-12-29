// Język gry. Tekst polski jest kluczem, a angielskie tłumaczenia leżą w src/angielski.js.
import { ANGIELSKI } from './angielski.js';

export const JEZYKI = { pl: 'Polski', en: 'English' };
let jezyk = null; try { jezyk = localStorage.getItem('jezyk'); } catch { /* podgląd bez pamięci */ }
if (!JEZYKI[jezyk]) jezyk = /^pl/i.test(globalThis.navigator?.language ?? 'pl') ? 'pl' : 'en';

export const nieprzetlumaczone = new Set(); // do sprawdzania, czego brakuje w słowniku
export const obecnyJezyk = () => jezyk;

// Zwraca tekst w wybranym języku. {0}, {1}... to miejsca na dalsze argumenty.
export function T(tekst, ...dane) {
  let s = tekst;
  if (jezyk === 'en' && typeof tekst === 'string') { s = ANGIELSKI[tekst] ?? tekst; if (!(tekst in ANGIELSKI) && /\p{L}{3}/u.test(tekst)) nieprzetlumaczone.add(tekst); }
  return dane.length ? s.replace(/\{(\d)\}/g, (_, i) => dane[i]) : s;
}

// Podpisuje elementy strony z atrybutem data-t (tekst) i data-ta (opis dla czytników ekranu).
export function przetlumaczStrone() {
  document.documentElement.lang = jezyk;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = T(e.dataset.t);
  for (const e of document.querySelectorAll('[data-ta]')) e.setAttribute('aria-label', T(e.dataset.ta));
}

export function ustawJezyk(nowy) {
  jezyk = nowy; try { localStorage.setItem('jezyk', nowy); } catch { /* podgląd bez pamięci */ }
  przetlumaczStrone();
}

// Napisy na przedmiotach (plakaty, tablice, ekrany) rysujemy na płótnie, więc tłumaczymy je w chwili rysowania.
export function tlumaczPlotna() {
  for (const co of ['fillText', 'strokeText']) { const rysuj = CanvasRenderingContext2D.prototype[co]; CanvasRenderingContext2D.prototype[co] = function (tekst, ...reszta) { return rysuj.call(this, T(tekst), ...reszta); }; }
}
