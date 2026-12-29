// Zawody: wszystkie plansze w losowej kolejności, punkty po każdym wyścigu i klasyfikacja ogólna. Bez rysowania, więc da się to testować.
export const PUNKTY = [10, 7, 5, 3]; // za miejsca od pierwszego do czwartego

export function potasuj(lista, los = Math.random) {
  const l = [...lista]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(los() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}

// Kolejność plansz inna niż poprzednio. Zawody nie zaczynają się też od planszy, na której skończyła się gra.
export function nowaKolejnosc(plansze, { dawna = [], ostatnia = null, los = Math.random } = {}) {
  for (let i = 0; i < 50; i++) { const k = potasuj(plansze, los); if (k.join() !== dawna.join() && (k[0] !== ostatnia || plansze.length < 2)) return k; }
  return [...plansze].reverse();
}

// Losuje kolejną planszę do szybkiego wyścigu. Plansze wracają dopiero, gdy przejedzie się wszystkie.
export function workPlansz(plansze, los = Math.random) {
  let worek = [], ostatnia = null;
  return { wez() { if (!worek.length) worek = nowaKolejnosc(plansze, { ostatnia, los }); ostatnia = worek.shift(); return ostatnia; }, byla(nazwa) { ostatnia = nazwa; worek = worek.filter((n) => n !== nazwa); } };
}

export function noweZawody(kolejnosc) {
  const wyscigi = []; // dla każdego wyścigu lista { kto, miejsce, czas } od pierwszego do ostatniego
  const zawody = {
    kolejnosc, wyscigi,
    get numer() { return wyscigi.length; }, // ile wyścigów już zapisano
    get plansza() { return kolejnosc[wyscigi.length] ?? null; },
    get koniec() { return wyscigi.length >= kolejnosc.length; },
    zapisz(wynik) { if (!zawody.koniec) wyscigi.push(wynik); },
    // Klasyfikacja ogólna. "teraz" to wynik wyścigu, który właśnie się skończył, ale nie jest jeszcze zapisany.
    // Przy równej liczbie punktów wyżej jest ten, kto więcej razy wygrał, a potem ten, kto był lepszy w ostatnim wyścigu.
    ogolna(teraz = null) {
      const razem = teraz ? [...wyscigi, teraz] : wyscigi, kto = new Map();
      for (const w of razem) for (const { kto: k, miejsce } of w) { const z = kto.get(k) ?? { kto: k, punkty: 0, wygrane: 0, miejsca: [] }; z.miejsca.push(miejsce); z.ostatnio = PUNKTY[miejsce - 1] ?? 0; z.punkty += z.ostatnio; z.wygrane += miejsce === 1 ? 1 : 0; kto.set(k, z); }
      return [...kto.values()].sort((a, b) => b.punkty - a.punkty || b.wygrane - a.wygrane || a.miejsca.at(-1) - b.miejsca.at(-1)).map((z, i) => ({ ...z, pozycja: i + 1 }));
    },
  };
  return zawody;
}
