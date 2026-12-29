// Title page: game mode, name, car, colour, level, track and language. The car in the background shows the choice at once.
import { T, JEZYKI, obecnyJezyk, ustawJezyk } from './language.js';

const TRYBY = [['zawody', 'Zawody', 'Pięć plansz w losowej kolejności'], ['szybki', 'Szybki wyścig', 'Jedna plansza, 3 okrążenia'], ['gracze', 'Z graczami', 'Wkrótce']];
const OPISY = { latwy: 'Rywale często się mylą i czekają na Ciebie', normalny: 'Rywale jadą do 90% Twojej prędkości', trudny: 'Rywale jadą szybciej i spychają z toru' };

// wybor: { tryb, imie, auto, kolor, poziom, plansza }, changed in place. zmiana(co) is called after every choice.
export function utworzTytul($, { wybor, auta, lakiery, poziomy, plansze, zmiana, start }) {
  const grupa = (id, lista, pole, tresc) => {
    const e = $(id); e.replaceChildren();
    for (const w of lista) { const b = document.createElement('button'); b.type = 'button'; tresc(b, w); b.dataset.w = w.id; b.disabled = !!w.nieczynny; b.setAttribute('aria-pressed', wybor[pole] === w.id); b.onclick = () => { wybor[pole] = w.id; for (const x of e.children) x.setAttribute('aria-pressed', x === b); odswiez(); zmiana(pole); }; e.append(b); }
  };
  const napis = (b, w) => { b.textContent = T(w.nazwa); };
  function odswiez() {
    $('t-plansza-pole').hidden = wybor.tryb !== 'szybki';
    $('t-poziom-opis').textContent = T(OPISY[wybor.poziom]);
    $('t-start').textContent = T({ zawody: 'Zacznij zawody', szybki: 'Jedź!' }[wybor.tryb]);
  }
  function rysuj() {
    $('t-imie').placeholder = T('Ty');
    grupa('t-tryby', TRYBY.map(([id, nazwa, opis]) => ({ id, nazwa, opis, nieczynny: id === 'gracze' })), 'tryb', (b, w) => { const n = document.createElement('b'), o = document.createElement('small'); n.textContent = T(w.nazwa); o.textContent = T(w.opis); b.append(n, o); });
    grupa('t-auta', auta, 'auto', napis);
    grupa('t-kolory', lakiery.map((l) => ({ id: l.kolor, nazwa: l.nazwa })), 'kolor', (b, w) => { b.style.background = w.id; b.title = T(w.nazwa); b.setAttribute('aria-label', T(w.nazwa)); });
    grupa('t-poziomy', poziomy, 'poziom', napis);
    grupa('t-plansze', [{ id: 'losowa', nazwa: 'Losowa' }, ...plansze], 'plansza', napis);
    const j = $('t-jezyk'); j.replaceChildren(); for (const id of Object.keys(JEZYKI)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = id.toUpperCase(); b.title = JEZYKI[id]; b.lang = id; b.setAttribute('aria-label', JEZYKI[id]); b.setAttribute('aria-pressed', obecnyJezyk() === id); b.onclick = () => { ustawJezyk(id); rysuj(); zmiana('jezyk'); $('t-jezyk').querySelector(`[lang=${id}]`).focus(); }; j.append(b); }
    odswiez();
  }
  const imie = $('t-imie'); imie.value = wybor.imie; imie.oninput = () => { wybor.imie = imie.value.trim().slice(0, 12); zmiana('imie'); };
  $('tytul').onsubmit = (e) => { e.preventDefault(); imie.blur(); start(); };
  rysuj();
  return {
    pokaz() { document.body.classList.add('na-tytule'); $('tytul').hidden = false; rysuj(); $('t-start').focus({ preventScroll: true }); $('tytul').scrollTop = 0; },
    ukryj() { document.body.classList.remove('na-tytule'); $('tytul').hidden = true; },
    get widac() { return !$('tytul').hidden; },
  };
}
