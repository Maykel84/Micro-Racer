// The waiting screen: the game's name, a progress bar and a tip. The bar only moves forward.
import { DefaultLoadingManager } from 'three';
import { T } from './language.js';
import { krok, raport, zaDlugo } from './device.js';

const PORADY = [
  'Krótko wciśnij hamulec ręczny w zakręcie, a autko wejdzie w poślizg. Trzymany dłużej zatrzyma je w miejscu',
  'Wypadnięcie z toru kosztuje mniej niż czekanie na ominiętą bramkę',
  'Kaczki zawsze mają pierwszeństwo',
  'Olej jest śliski przez 3 sekundy. Kontruj, zamiast hamować',
  'Rywala łatwiej przepchnąć bokiem niż uderzyć z tyłu',
  'Kot tylko udaje, że śpi',
  'W tunelu trzymaj skręt, a przejedziesz po suficie',
  'Klapa kosza czasem wyrzuca wprost do toalety. To nie Twoja wina',
];

export function utworzLadowanie($) {
  let jest = 0, od = 0, doIlu = 0.7, porada = Math.floor(Math.random() * PORADY.length);
  const ustaw = (x) => { jest = Math.max(jest, Math.min(1, x)); $('ladowanie-pasek').style.transform = `scaleX(${jest})`; $('ladowanie-tor').setAttribute('aria-valuenow', Math.round(jest * 100)); };
  DefaultLoadingManager.onProgress = (_, ile, razem) => ustaw(od + (doIlu - od) * (ile / Math.max(razem, 24)));
  const napisz = (tekst) => { $('ladowanie-tekst').textContent = tekst; };
  // On a phone a loading that takes too long shows what it is doing.
  setInterval(() => { const l = $('ladowanie'); if (zaDlugo() && (l.classList.contains('blad') || !l.classList.contains('gotowe'))) $('ladowanie-opis').textContent = raport(); }, 2000);
  return {
    // Shows the screen again, for a new track or race.
    pokaz(tekst, opis = '') { jest = 0; od = 0.04; doIlu = 0.6; ustaw(od); napisz(tekst); $('ladowanie-opis').textContent = opis; porada = (porada + 1) % PORADY.length; $('ladowanie-porada').textContent = T(PORADY[porada]); $('ladowanie').classList.remove('gotowe'); },
    // A stage of the work: files loaded from now on fill the bar from here up to "cel". The browser gets a moment to draw it.
    etap(tekst, x, cel = x) { krok(`${Math.round(x * 100)}%`); od = Math.max(jest, x); doIlu = Math.max(od, cel); ustaw(x); napisz(T(tekst)); return new Promise((r) => { setTimeout(r, 20); }); },
    porada() { $('ladowanie-porada').textContent = T(PORADY[porada]); },
    ukryj() { ustaw(1); $('ladowanie').classList.add('gotowe'); },
    blad(tekst) { $('ladowanie-opis').textContent = raport(); napisz(T(tekst)); $('ladowanie').classList.add('blad'); },
  };
}
