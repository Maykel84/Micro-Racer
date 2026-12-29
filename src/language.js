// Game language. The Polish text is the key, the English translations are in src/english.js.
import { ANGIELSKI } from './english.js';

export const JEZYKI = { pl: 'Polski', en: 'English' };
let jezyk = null; try { jezyk = localStorage.getItem('jezyk'); } catch { /* preview without storage */ }
if (!JEZYKI[jezyk]) jezyk = /^pl/i.test(globalThis.navigator?.language ?? 'pl') ? 'pl' : 'en';

export const nieprzetlumaczone = new Set(); // for checking what is missing from the dictionary
export const obecnyJezyk = () => jezyk;

// Returns the text in the chosen language. {0}, {1}... are slots for further arguments.
export function T(tekst, ...dane) {
  let s = tekst;
  if (jezyk === 'en' && typeof tekst === 'string') { s = ANGIELSKI[tekst] ?? tekst; if (!(tekst in ANGIELSKI) && /\p{L}{3}/u.test(tekst)) nieprzetlumaczone.add(tekst); }
  return dane.length ? s.replace(/\{(\d)\}/g, (_, i) => dane[i]) : s;
}

// Labels page elements that have data-t (text) and data-ta (description for screen readers).
export function przetlumaczStrone() {
  document.documentElement.lang = jezyk;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = T(e.dataset.t);
  for (const e of document.querySelectorAll('[data-ta]')) e.setAttribute('aria-label', T(e.dataset.ta));
}

export function ustawJezyk(nowy) {
  jezyk = nowy; try { localStorage.setItem('jezyk', nowy); } catch { /* preview without storage */ }
  przetlumaczStrone();
}

// Writing on objects (posters, boards, screens) is drawn on a canvas, so it is translated when it is drawn.
export function tlumaczPlotna() {
  for (const co of ['fillText', 'strokeText']) { const rysuj = CanvasRenderingContext2D.prototype[co]; CanvasRenderingContext2D.prototype[co] = function (tekst, ...reszta) { return rysuj.call(this, T(tekst), ...reszta); }; }
}
