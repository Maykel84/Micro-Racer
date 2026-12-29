// Title page: the name of the game, race modes, player's name, car, colour, level, laps, track and language.
// The chosen car stands in the free place in the middle of the right side, between its name and the colours.
import { T, JEZYKI, obecnyJezyk, ustawJezyk } from './language.js';

export const OKRAZENIA = [1, 2, 3, 4, 5, 7, 10];
const TRYBY = [['zawody', 'Zawody', 'Pięć plansz w losowej kolejności, punkty za każdy wyścig'], ['szybki', 'Szybki wyścig', 'Jedna plansza, którą wybierasz sam'], ['gracze', 'Z graczami', 'Wkrótce: wspólna jazda przez link']];
const IKONY = {
  zawody: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H3v1a4 4 0 0 0 4 4M17 6h4v1a4 4 0 0 1-4 4M12 14v4M8 20h8"/>',
  szybki: '<path d="M5 21V3h13l-3 4.5 3 4.5H5"/>',
  gracze: '<circle cx="8.5" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c2.5.8 4 2.7 4 5.5"/>',
};
const OPISY = { latwy: 'Rywale jadą wolniej, często się mylą i czekają', normalny: 'Rywale gonią, gdy są z tyłu', trudny: 'Wyprzedzony rywal walczy o pozycję i spycha' };

// wybor: { tryb, imie, auto, kolor, poziom, okrazenia, plansza }, changed in place. zmiana(co) is called after every choice.
export function utworzTytul($, { wybor, auta, lakiery, poziomy, plansze, zmiana, start }) {
  const przycisk = (tresc, opis, klik) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = tresc; if (opis) b.setAttribute('aria-label', opis); b.onclick = klik; return b; };
  // A switch with arrows. Clicking the name in the middle also moves to the next one.
  const przelaczniki = [];
  function przelacznik(id, nazwa, lista, pole) {
    const e = $(id), srodek = przycisk('', '', () => krok(1)); srodek.className = 'nazwa'; srodek.setAttribute('aria-live', 'polite');
    const krok = (o) => { const i = lista.findIndex((w) => w.id === wybor[pole]); wybor[pole] = lista[(i + o + lista.length) % lista.length].id; odswiez(); zmiana(pole); };
    const wstecz = przycisk('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', '', () => krok(-1)), dalej = przycisk('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>', '', () => krok(1));
    e.replaceChildren(wstecz, srodek, dalej); e.onkeydown = (z) => { if (z.key === 'ArrowLeft' || z.key === 'ArrowRight') { z.preventDefault(); krok(z.key === 'ArrowLeft' ? -1 : 1); } };
    przelaczniki.push(() => { e.setAttribute('aria-label', T(nazwa)); wstecz.setAttribute('aria-label', `${T(nazwa)}: ${T('poprzednie')}`); dalej.setAttribute('aria-label', `${T(nazwa)}: ${T('następne')}`); srodek.textContent = T(lista.find((w) => w.id === wybor[pole]).nazwa); });
  }
  przelacznik('t-auta', 'Autko', auta, 'auto');
  przelacznik('t-poziomy', 'Poziom', poziomy, 'poziom');
  przelacznik('t-okrazenia', 'Okrążenia', OKRAZENIA.map((n) => ({ id: n, nazwa: `${n}` })), 'okrazenia');
  przelacznik('t-plansze', 'Plansza', [{ id: 'losowa', nazwa: 'Losowa' }, ...plansze], 'plansza');

  function odswiez() {
    for (const p of przelaczniki) p();
    for (const [e, pole] of [['t-tryby', 'tryb'], ['t-kolory', 'kolor']]) for (const b of $(e).children) b.setAttribute('aria-pressed', b.dataset.w === wybor[pole]);
    $('t-plansza-pole').classList.toggle('nieczynne', wybor.tryb !== 'szybki'); for (const b of $('t-plansze').children) b.disabled = wybor.tryb !== 'szybki';
    if (wybor.tryb !== 'szybki') $('t-plansze').children[1].textContent = T('Wszystkie');
    $('t-poziom-opis').textContent = T(OPISY[wybor.poziom]);
    $('t-start').textContent = T({ zawody: 'Zacznij zawody', szybki: 'Jedź!' }[wybor.tryb]);
  }
  function rysuj() {
    $('t-imie').placeholder = T('Ty');
    $('t-tryby').replaceChildren(...TRYBY.map(([id, nazwa, opis]) => { const b = przycisk(`<svg viewBox="0 0 24 24" aria-hidden="true">${IKONY[id]}</svg><b></b><small></small>`, '', () => { wybor.tryb = id; odswiez(); zmiana('tryb'); }); b.children[1].textContent = T(nazwa); b.children[2].textContent = b.title = T(opis); b.dataset.w = id; b.disabled = id === 'gracze'; return b; }));
    $('t-kolory').replaceChildren(...lakiery.map((l) => { const b = przycisk('', T(l.nazwa), () => { wybor.kolor = l.kolor; odswiez(); zmiana('kolor'); }); b.style.setProperty('--lakier', l.kolor); b.title = T(l.nazwa); b.dataset.w = l.kolor; return b; }));
    $('t-jezyk').replaceChildren(...Object.keys(JEZYKI).map((id) => { const b = przycisk(id.toUpperCase(), JEZYKI[id], () => { ustawJezyk(id); rysuj(); zmiana('jezyk'); $('t-jezyk').querySelector(`[lang=${id}]`).focus(); }); b.title = JEZYKI[id]; b.lang = id; b.setAttribute('aria-pressed', obecnyJezyk() === id); return b; }));
    odswiez();
  }
  const imie = $('t-imie'); imie.value = wybor.imie; imie.oninput = () => { wybor.imie = imie.value.trim().slice(0, 12); zmiana('imie'); };
  $('tytul').onsubmit = (e) => { e.preventDefault(); imie.blur(); start(); };
  rysuj();
  return {
    pokaz() { document.body.classList.add('na-tytule'); $('tytul').hidden = false; rysuj(); $('t-start').focus({ preventScroll: true }); $('tytul').scrollTop = 0; },
    ukryj() { document.body.classList.remove('na-tytule'); $('tytul').hidden = true; },
    czeka(tak) { $('t-podglad').classList.toggle('czeka', tak); }, // the model of the car is still loading
    get widac() { return !$('tytul').hidden; },
  };
}
