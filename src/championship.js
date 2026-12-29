// Championship: all tracks in random order, points after every race and overall standings. No drawing, so it can be tested.
export const PUNKTY = [10, 7, 5, 3]; // for places from first to fourth

export function potasuj(lista, los = Math.random) {
  const l = [...lista]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(los() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}

// An order of tracks different from the last one. A championship also does not start on the track where the game ended.
export function nowaKolejnosc(plansze, { dawna = [], ostatnia = null, los = Math.random } = {}) {
  for (let i = 0; i < 50; i++) { const k = potasuj(plansze, los); if (k.join() !== dawna.join() && (k[0] !== ostatnia || plansze.length < 2)) return k; }
  return [...plansze].reverse();
}

// Draws the next track for a quick race. Tracks return only after all of them have been driven.
export function workPlansz(plansze, los = Math.random) {
  let worek = [], ostatnia = null;
  return { wez() { if (!worek.length) worek = nowaKolejnosc(plansze, { ostatnia, los }); ostatnia = worek.shift(); return ostatnia; }, byla(nazwa) { ostatnia = nazwa; worek = worek.filter((n) => n !== nazwa); } };
}

export function noweZawody(kolejnosc) {
  const wyscigi = []; // for every race a list { kto, miejsce, czas } from first to last
  const zawody = {
    kolejnosc, wyscigi,
    get numer() { return wyscigi.length; }, // how many races are already recorded
    get plansza() { return kolejnosc[wyscigi.length] ?? null; },
    get koniec() { return wyscigi.length >= kolejnosc.length; },
    zapisz(wynik) { if (!zawody.koniec) wyscigi.push(wynik); },
    // Overall standings. "teraz" is the result of a race that has just ended but is not recorded yet.
    // With equal points the one with more wins is higher, then the one who was better in the last race.
    ogolna(teraz = null) {
      const razem = teraz ? [...wyscigi, teraz] : wyscigi, kto = new Map();
      for (const w of razem) for (const { kto: k, miejsce } of w) { const z = kto.get(k) ?? { kto: k, punkty: 0, wygrane: 0, miejsca: [] }; z.miejsca.push(miejsce); z.ostatnio = PUNKTY[miejsce - 1] ?? 0; z.punkty += z.ostatnio; z.wygrane += miejsce === 1 ? 1 : 0; kto.set(k, z); }
      return [...kto.values()].sort((a, b) => b.punkty - a.punkty || b.wygrane - a.wygrane || a.miejsca.at(-1) - b.miejsca.at(-1)).map((z, i) => ({ ...z, pozycja: i + 1 }));
    },
  };
  return zawody;
}
