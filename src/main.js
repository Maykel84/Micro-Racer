// Start of the game and the main loop.
import { uniesienie, ROZSTAW } from './carGround.js';
import * as THREE from './three.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { utworzWykonczenie } from './graphics.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { zbudujKuchnie } from './kitchen.js';
import { nowySwiat, krokSwiata, klasyfikacja, CZAS_STOPIENIA } from './world.js';
import { BRAMKI, TOR, TORY, ustawTor, ustawOkrazenia, podpora, dnoPod } from './track.js';
import { SKLAD, POZIOMY, rozdajImiona } from './rivals.js';
import { JAZDA } from './vehicle.js';
import { zbudujRekwizyty } from './props.js';
import { utworzDzwiek } from './sound.js';
import { utworzPlatki } from './trackLitter.js';
import { utworzObrotomierz } from './dials.js';
import { utworzEfekty } from './effects.js';
import { utworzPylki } from './dust.js';
import { swiatlo } from './bakedLight.js';
import { utworzSterowanie, CZULOSCI, ekranDotykowy, wPionie, telefon } from './controls.js';
import { zbudujAutko, LAKIERY, AUTA } from './cars.js';
import { utworzBrud } from './screenSplashes.js';
import { utworzKamere } from './camera.js';
import { T, przetlumaczStrone, tlumaczPlotna, nieprzetlumaczone } from './language.js';
import { utworzTytul, OKRAZENIA } from './titlePage.js';
import { utworzLadowanie } from './loading.js';
import { utworzOkno } from './screenSize.js';
import { zmiescWLimicie, zmierz } from './memoryBudget.js';
import { LEKKO, OSZCZEDNIE, WERSJA, powrot, zapamietajWyscig, sprobujLzej, zaczynam, udaloSie, krok, zapiszBlad, zapomnijRaport, dawnyRaport, odchudz, utworzHoryzont } from './device.js';
import { noweZawody, nowaKolejnosc, workPlansz } from './championship.js';

const $ = (id) => document.getElementById(id);
const plotno = $('gra'), ladowanie = utworzLadowanie($);

// The player's choices are remembered in the browser. A preview without storage still works, it just remembers nothing.
const pamiec = { daj(co) { try { return localStorage.getItem(co); } catch { return null; } }, zapisz(co, ile) { try { localStorage.setItem(co, ile); } catch { /* preview without storage */ } } };
// On a small screen there is less time to react, so the whole game, rivals included, runs a little slower.
const MALY = telefon(), TEMPO = 0.8925, NAJMNIEJ = LEKKO ? 1.25 : 1; // NAJMNIEJ: the lowest sharpness (pixels per screen point)
const PLANSZE = Object.keys(TORY).filter((n) => TORY[n].okrazenia); // race tracks, without the warm-up
const nazwaToru = () => Object.keys(TORY).find((n) => TORY[n] === TOR);

// A lost connection says nothing about the phone, so the graphics stay as they were. Anything else opens the race again one step lighter.
function zawiodlo(blad, tekst) {
  if (blad.siec) { udaloSie(); ladowanie.blad('Brak połączenia z internetem. Dotknij ekranu, żeby spróbować jeszcze raz.'); $('ladowanie').onclick = () => location.reload(); return; }
  ladowanie.blad(sprobujLzej() ? 'Włączam lżejszą grafikę…' : tekst);
}

async function start() {
  przetlumaczStrone(); tlumaczPlotna(); ladowanie.porada();
  const parametry = new URLSearchParams(location.search), wprost = [parametry.get('tor'), powrot?.tor].find((n) => TORY[n]) ?? null, naTest = parametry.has('test'); // ?tor=pokoj skips the title page, and so does a race that failed to load a moment ago
  const wybor = {
    tryb: ['zawody', 'szybki'].includes(pamiec.daj('tryb')) ? pamiec.daj('tryb') : 'zawody', imie: (pamiec.daj('imie') ?? '').slice(0, 12), plansza: 'losowa',
    auto: SKLAD.find((r) => r.auto === pamiec.daj('auto'))?.auto ?? SKLAD[0].auto, kolor: LAKIERY.find((l) => l.kolor === pamiec.daj('kolor'))?.kolor ?? null, poziom: POZIOMY[pamiec.daj('poziom')] ? pamiec.daj('poziom') : 'latwy',
    okrazenia: OKRAZENIA.includes(+pamiec.daj('okrazenia')) ? +pamiec.daj('okrazenia') : 3,
  };
  wybor.kolor ??= SKLAD.find((r) => r.auto === wybor.auto).kolor; ustawOkrazenia(wybor.okrazenia);
  const losowe = workPlansz(PLANSZE), dawna = (pamiec.daj('kolejnosc') ?? '').split(','); let kolejka = nowaKolejnosc(PLANSZE, { dawna, ostatnia: dawna[0] }), zawody = null; // kolejka: tracks of the next championship, the first is already in the background
  if (wprost || !naTest) ustawTor(wprost ?? kolejka[0]);
  const renderer = new THREE.WebGLRenderer({ canvas: plotno, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.82;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;

  const scena = new THREE.Scene();
  zaczynam(); krok('start', nazwaToru()); plotno.addEventListener('webglcontextlost', (e) => { e.preventDefault(); zgubiony = true; zapiszBlad('webgl context lost'); $('ladowanie').classList.remove('gotowe'); zaczynam(); ladowanie.blad(sprobujLzej() ? 'Włączam lżejszą grafikę…' : 'Telefonowi zabrakło pamięci. Odśwież stronę, a gra włączy lżejszą grafikę.'); });
  let zgubiony = false;
  await ladowanie.etap('Wjeżdżamy do pokoju…', 0.05, 0.7);
  // Only the player's car is needed at first. The others load in the background, while the player is choosing.
  const modele = SKLAD.map((opis, i) => ({ opis, nr: i, auto: null, cien: null, kolejka: i, barwa: opis.kolor })); // the player first, then the rivals
  const imieRywala = rozdajImiona(SKLAD.length), kierowca = (m) => (m === modele[0] ? wybor.imie : imieRywala(m.nr, wybor.imie));
  let autko;
  // On a phone, cars that do not race leave the memory. Otherwise it would fill up a little with every new race.
  const zwolnijAuta = (ile) => { if (LEKKO && !naTest) for (const m of modele.slice(ile)) if (m.auto) {
    m.auto.userData.zwolnij(); m.auto.traverse((o) => { if (!o.geometry?.userData.wspolny) o.geometry?.dispose(); zbedne.push(...[o.material ?? []].flat()); }); scena.remove(m.auto); if (m.cien) { scena.remove(m.cien); m.cien.geometry.dispose(); m.cien.material.dispose(); }
    m.auto = m.cien = m.wczytywany = null; } };
  const zaladuj = (m) => { const imie = kierowca(m), wzor = `${m.barwa} ${imie}`; return m.wczytywany ??= zbudujAutko(m.barwa, m.opis.auto, imie).then((auto) => { odchudz(auto); m.auto = auto; m.malowany = wzor; auto.visible = false; }).catch((e) => { m.wczytywany = null; throw e; }); }; // the model appears in the scene once its shadow is ready
  const kolejnosc = () => { modele.sort((a, b) => (b.opis.auto === wybor.auto) - (a.opis.auto === wybor.auto) || a.kolejka - b.kolejka); autko = modele[0].auto; };
  const losujRywali = () => { for (const m of modele) m.kolejka = Math.random(); kolejnosc(); }; // three rivals from the whole garage
  if (powrot) losujRywali(); else kolejnosc();
  rozdajBarwy();
  // Every car has its own colour: the player's choice comes first, the rivals take their own or the nearest free one.
  function rozdajBarwy() {
    const zajete = new Set([wybor.kolor]); modele[0].barwa = wybor.kolor;
    for (const m of modele.slice(1)) { m.barwa = zajete.has(m.opis.kolor) ? null : m.opis.kolor; if (m.barwa) zajete.add(m.barwa); }
    for (const m of modele) if (!m.barwa) { m.barwa = LAKIERY.find((l) => !zajete.has(l.kolor) && !SKLAD.some((r) => r.kolor === l.kolor))?.kolor ?? LAKIERY.find((l) => !zajete.has(l.kolor)).kolor; zajete.add(m.barwa); }
  }
  const [kuchnia] = await Promise.all([zbudujKuchnie(scena, renderer), ...(naTest ? modele : modele.slice(0, wprost ? 4 : 1)).map(zaladuj)]);
  const wstaw = (m) => { if (m.auto && !m.cien) { m.cien = kuchnia.cien(0, 0, 5.6, AUTA[m.opis.auto].cien); m.cien.visible = false; scena.add(m.auto, m.cien); } };
  modele.forEach(wstaw); kolejnosc();

  // A track is one group: furniture, objects, obstacles and litter. Changing the track replaces all of it.
  const efekty = utworzEfekty(scena), pylki = utworzPylki(scena);
  let grupa, rekwizyty, platki; const horyzont = utworzHoryzont();
  let wysoka = true; // high or low graphics
  const zPylkami = () => (LEKKO ? !OSZCZEDNIE : wysoka) && !!TOR.swiatlo;
  let zbedne = []; // materials of the previous track, released once the new one is ready, so that shared shaders stay
  async function zbudujTor() {
    if (LEKKO) { sprzatnij(); await new Promise((r) => { setTimeout(r, 60); }); } // a phone has no room for two tracks at once
    const nowa = await kuchnia.zbudujTor(); pylki.wlacz(zPylkami());
    rekwizyty = zbudujRekwizyty(nowa, kuchnia.cien); platki = utworzPlatki(nowa);
    sprzatnij(); grupa = nowa; scena.add(grupa); odchudz(grupa); const ile = zmiescWLimicie(scena); if (ile) krok(`smaller pictures: ${ile}`); horyzont.nowaPlansza(grupa);
  }
  function sprzatnij() {
    if (grupa) { scena.remove(grupa); grupa.traverse((m) => { if (m.isInstancedMesh) m.dispose(); m.geometry?.dispose(); for (const x of [m.material ?? []].flat()) for (const t of Object.values(x)) if (t?.isTexture) t.dispose(); zbedne.push(...[m.material ?? []].flat()); }); } // a texture that is still needed goes back to the graphics card by itself
    grupa = null;
  }
  function zwolnijMaterialy() { const uzywane = new Set(); scena.traverse((m) => { for (const x of [m.material ?? []].flat()) uzywane.add(x); }); for (const m of new Set(zbedne)) if (!uzywane.has(m)) m.dispose(); zbedne = []; }
  await ladowanie.etap('Ustawiamy przeszkody…', 0.72);
  await zbudujTor();
  await ladowanie.etap('Polerujemy lakier…', 0.84);

  // World state. "dawne" is the previous physics step of every car, used to smooth the movement.
  // On the title page only the player's car is shown, the rivals appear at the start.
  let tytul = null; const naTytule = () => !!tytul?.widac;
  const nowy = () => { const s = nowySwiat({ wyscig: !!TOR.okrazenia && !naTytule(), poziom: POZIOMY[wybor.poziom], rywale: modele.slice(1, 4).map((m) => ({ ...m.opis, imie: kierowca(m), kolor: m.barwa })) }); s.imie = wybor.imie || T('Ty'); return s; }, zawodnicy = () => [swiat, ...swiat.rywale], zapamietaj = () => zawodnicy().map((z) => ({ ...z.p }));
  let swiat = nowy(), dawne = zapamietaj(), czeka = true; // the first race waits for a key
  const zamknijMenu = () => { if (menuOtwarte()) przestawMenu(false); };
  const odNowa = () => { swiat = nowy(); komunikatDo = 0; czeka = false; $('wyniki').hidden = true; brud.wyczysc(); platki.odNowa(); dawne = zapamietaj(); ustawAuta(1, 0); rekwizyty.ustaw(swiat); kam.zaAutkiem(); };
  // Controls: hints depend on what the player is using at the moment.
  const PODPOWIEDZI = {
    klawiatura: ['Naciśnij dowolny klawisz, żeby zacząć', '<b>↑ ↓ ← →</b> lub <b>W A S D</b> jazda, <b>Spacja</b> hamulec ręczny, <b>R</b> od nowa'],
    pad: ['Naciśnij gaz na padzie, żeby zacząć', '<b>Lewa gałka</b> skręt, <b>RT</b> lub <b>A</b> gaz, <b>LT</b> lub <b>B</b> hamulec, <b>X</b> hamulec ręczny, <b>Start</b> od nowa'],
    dotyk: ['Dotknij ekranu, żeby zacząć', '<b>Lewy kciuk</b> skręca, <b>prawy</b> trzyma gaz i hamulce'],
  };
  const podpowiedz = (tryb) => { $('podpowiedz').innerHTML = $('t-sterowanie').innerHTML = T(PODPOWIEDZI[tryb][1]); };
  // On a phone the first touch turns on full screen and locks landscape. The iPhone does not allow it, so the request to rotate stays.
  let pelny = false; const pelnyEkran = () => { if (pelny || !telefon()) return; pelny = true; document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => { /* the browser does not allow it */ }); };
  const ster = utworzSterowanie({ $, naReset: () => { if (naTytule() || (zawody && swiat.meta)) return; zamknijMenu(); odNowa(); }, naTryb: podpowiedz, naDotyk: () => { czeka = false; pelnyEkran(); } });
  podpowiedz(ster.tryb);
  const dzwiek = utworzDzwiek(); dzwiek.graj(TOR.muzyka); // the title page changes this to its own tune
  for (const z of ['keydown', 'pointerdown']) addEventListener(z, dzwiek.obudz);
  document.addEventListener('visibilitychange', () => { const c = dzwiek.kontekst(); if (c) document.hidden ? c.suspend() : c.resume(); });

  const OS_Y = new THREE.Vector3(0, 1, 0), OS_X = new THREE.Vector3(1, 0, 0), OS_Z = new THREE.Vector3(0, 0, 1), os = new THREE.Vector3(), q = new THREE.Quaternion();
  function ustawAuta(a, dt) {
    const z = zawodnicy(), { position: w } = autko;
    modele.forEach(({ auto, cien }, i) => { if (!cien) return; if (z[i]) ustawModel(auto, cien, z[i].p, dawne[i], a, dt); else auto.visible = cien.visible = false; });
    kuchnia.oswietl(w.x, w.y, w.z);
  }
  function ustawModel(autko, cien, p, dawny, a, dt) {
    const m = THREE.MathUtils.lerp, u = p.upadek;
    if (Math.abs(dawny.pochyl - p.pochyl) > 3) a = 1; // end of the loop: 360 degrees is zero again
    const w = (autko.userData.wyzej ??= [0, 0]); uniesienie(p, swiat).forEach((cel, i) => { w[i] = dt ? w[i] + (cel - w[i]) * Math.min(1, dt * (cel > w[i] ? 45 : 16)) : cel; }); // the nose and wheels ride over the start of a slope, a rail or a cable
    autko.position.set(m(dawny.x, p.x, a), 0.03 + m(dawny.y, p.y, a) + (w[0] + w[1]) / 2, m(dawny.z, p.z, a));
    autko.quaternion.setFromAxisAngle(OS_Y, m(dawny.kat, p.kat, a)).multiply(q.setFromAxisAngle(OS_X, -p.pochyl - Math.atan((w[0] - w[1]) / ROZSTAW))).multiply(q.setFromAxisAngle(OS_Z, p.beczka));
    if (u) autko.quaternion.premultiply(q.setFromAxisAngle(os.set(u.nz, 0, -u.nx), u.teta)); // tilt over the edge
    autko.visible = !u?.lezy || (u.toaleta && u.lezy < 1.65); cien.visible = autko.visible && !p.rura; // after hitting the floor only the cloud remains
    const pod = podpora(p.x, p.z, p.y), ziemia = pod ? pod.h : dnoPod(p.x, p.z), nad = Math.max(0, autko.position.y - ziemia);
    cien.position.set(autko.position.x, (nad < 1 ? autko.position.y : ziemia) + 0.02, autko.position.z);
    cien.quaternion.setFromAxisAngle(OS_Y, p.kat); if (nad < 1) cien.quaternion.multiply(q.setFromAxisAngle(OS_X, -p.pochyl));
    cien.scale.setScalar(1 / (1 + nad * (u ? 0.03 : 0.12)));
    autko.userData.ustaw(p, dt);
  }
  ustawAuta(1, 0); rekwizyty.ustaw(swiat);
  const kam = utworzKamere(plotno, () => autko, () => swiat.p), { kamera } = kam;

  function pokazStan(p) {
    const topi = p.stopione > 0, plaski = !topi && p.plaski > 0, olej = !topi && !plaski && p.olej > 0, oslona = !topi && !plaski && !olej && p.nietykalny > 0;
    $('stan').hidden = !topi && !plaski && !olej && !oslona;
    if ($('stan').hidden) return;
    $('stan').className = oslona ? 'oslona' : '';
    $('stan-tekst').textContent = T(topi ? 'Gorący palnik! Koła się stopiły' : plaski ? 'Naleśnik! Jedziesz wolniej' : olej ? (ster.tryb === 'klawiatura' ? 'Olej! Trzymaj Spację i kontruj' : 'Olej! Trzymaj ręczny i kontruj') : 'Nietykalny');
    $('stan-pasek').style.transform = `scaleX(${topi ? p.stopione / CZAS_STOPIENIA : plaski ? p.plaski / 3 : olej ? p.olej / JAZDA.olej.czas : p.nietykalny / 3})`;
  }

  // Touch: after stopping, the brake waits a moment and then becomes reverse. The button says which one it is.
  let staloOd = 0;
  // The thumb is less precise than keys: at full speed the wheels turn by a quarter less.
  const lagodnyDotyk = (p, wejscie) => ({ ...wejscie, skret: wejscie.skret * (1 - ster.czulosc.mniej * Math.max(0, Math.min(1, (Math.abs(p.predkosc) - 35) / 40))) });
  function wstecznyDotykiem(p, wejscie, dt) {
    staloOd = p.predkosc > 2 ? 0 : staloOd + dt; const cofa = staloOd >= 0.3;
    wpisz('p-stop', cofa ? 'R' : T('Stop')); wpisz('predkosc-cm', `${Math.round(Math.abs(p.predkosc))}`); $('predkosc-r').hidden = p.predkosc > -2;
    if (wejscie.reczny && !wejscie.hamulec && p.predkosc > 15 && Math.abs(wejscie.skret) > 0.12) return { ...wejscie, gaz: 1 }; // one thumb cannot hold the gas and the handbrake, so a drift keeps the gas on
    return wejscie.hamulec && !cofa && p.predkosc <= 2 ? { ...wejscie, hamulec: 0 } : wejscie;
  }
  const brud = utworzBrud($('brud'), () => !wysoka);
  const obrotomierz = utworzObrotomierz($('licznik'), wybor.auto);

  // Lap, time and checkpoints. A message disappears by itself, a missed checkpoint keeps reminding.
  // Time as in racing: minutes:seconds.hundredths. A gap under a minute shows seconds only.
  const zapisCzasu = (t) => { const c = Math.round(t * 100); return `${Math.floor(c / 6000)}:${String(Math.floor(c / 100) % 60).padStart(2, '0')},${String(c % 100).padStart(2, '0')}`; };
  const zapisStraty = (t) => `+${t < 59.995 ? t.toFixed(2).replace('.', ',') : zapisCzasu(t)}`;
  const ilePunktow = () => BRAMKI.length - 1;
  let komunikat = '', komunikatDo = 0;
  const powiedz = (tekst, ile = 1.6) => { komunikat = T(tekst); komunikatDo = swiat.czas + ile; };
  const wpisz = (id, tekst) => { if ($(id).textContent !== tekst) $(id).textContent = tekst; };
  function pokazWyscig(s) {
    const ile = TOR.okrazenia, lista = s.wyscig ? klasyfikacja(s) : [], miejsce = lista.find((x) => x.gracz)?.miejsce;
    wpisz('w-okrazenie', s.wyscig ? T('{0}. miejsce, okrążenie {1}/{2}', miejsce, Math.min(ile, Math.max(1, s.okrazenie)), ile) : s.okrazenie ? T('Okrążenie {0}', s.okrazenie) : T('Jedź do linii startu'));
    wpisz('w-czas', zapisCzasu(s.wyscig ? s.meta ?? (s.doStartu ? 0 : s.czas - s.start) : s.okrazenie ? s.czas - s.czasStartu : 0));
    wpisz('w-punkty', T('Punkty {0}/{1}', s.okrazenie ? (s.nastepna || BRAMKI.length) - 1 : 0, ilePunktow()));
    wpisz('w-najlepszy', s.najlepszy === null ? '' : T('Najlepsze {0}', zapisCzasu(s.najlepszy)));
    pokazKlasyfikacje(s, lista);
    const znak = naTytule() ? '' : czeka ? T(PODPOWIEDZI[ster.tryb][0]) : s.doStartu > 0 ? `${Math.ceil(s.doStartu)}` : s.wyscig && s.czas - s.start < 0.8 ? 'START!' : '';
    $('odliczanie').hidden = !znak; $('odliczanie').className = czeka ? 'tekst' : ''; wpisz('odliczanie', znak);
    const tekst = s.meta || naTytule() ? '' : s.podPrad && !s.ominiety ? T('Zły kierunek! Zawróć ↩') : s.ominiety ? (s.ominiety > ilePunktow() ? T('Ominięto metę. Zawróć albo poczekaj, powrót za {0} s', Math.ceil(s.doPowrotu)) : T('Ominięto punkt {0}. Zawróć albo poczekaj, powrót za {1} s', s.ominiety, Math.ceil(s.doPowrotu))) : s.obok ? T(s.obok > 0 ? 'Bramka po prawej →' : '← Bramka po lewej') : s.czas < komunikatDo ? komunikat : '';
    $('komunikat').hidden = !tekst; $('komunikat').className = s.podPrad && !s.ominiety ? 'uwaga pod-prad' : s.ominiety || s.obok ? 'uwaga' : ''; wpisz('komunikat', tekst);
  }

  // Table in the bottom left corner, and a results window after the finish. Both read the same standings.
  const kolorAuta = (z) => z.kolor ?? wybor.kolor, wiersz = (znacznik, klasa, pola) => `<${znacznik} class="${klasa}">${pola.join('')}</${znacznik}>`;
  const czysty = (t) => String(t).replace(/[&<>"]/g, (z) => `&#${z.charCodeAt(0)};`), nazwij = (z) => czysty(z.imie), kropka = (z) => `<i style="background:${kolorAuta(z)}"></i>`; // the player types the name
  let ostatniaTabela = '', wczytuje = -1;
  function pokazKlasyfikacje(s, lista) {
    $('klasyfikacja').hidden = !s.wyscig || !!s.meta; $('wyniki').hidden = !s.meta;
    if (!s.wyscig) return;
    if (s.meta) { if (zawody && wczytuje !== nrWyscigu) { wczytuje = nrWyscigu; const n = zawody.kolejnosc[nrWyscigu + 1]; if (n && !LEKKO) kuchnia.przygotuj(TORY[n]).catch(() => {}); } pokazWyniki(lista); return; } // the next track loads while the results are on the screen. A phone has no room for two tracks
    const okr = TOR.okrazenia, pole = (t) => `<span>${t}</span>`;
    const html = wiersz('li', 'opis', ['', '', T('Kierowca'), T('Okr.'), T('Ostatnie'), T('Strata')].map(pole)) + lista.map(({ z, miejsce, gracz, strata }) => wiersz('li', gracz ? 'gracz' : '', [
      pole(miejsce), kropka(z), pole(nazwij(z)), pole(`${Math.min(okr, Math.max(1, z.okrazenie))}/${okr}`), pole(z.ostatni ? zapisCzasu(z.ostatni) : '–'),
      pole(z.meta ? zapisCzasu(z.meta) : miejsce === 1 ? T('lider') : strata ? zapisStraty(strata) : '–')])).join('');
    if (html !== ostatniaTabela) $('klasyfikacja').innerHTML = ostatniaTabela = html;
  }
  // After the finish: the race result, and in a championship also the overall standings. After the last track the table shows places from all of them.
  const wynikWyscigu = (lista) => lista.map(({ z, miejsce }) => ({ kto: z === swiat ? 'gracz' : z.auto, miejsce }));
  function pokazWyniki(lista) {
    const m = lista.find((x) => x.gracz).miejsce, zapisany = zawody && zawody.numer > nrWyscigu, ogolna = zawody?.ogolna(zapisany ? null : wynikWyscigu(lista)) ?? [], ostatni = zawody && nrWyscigu + 1 >= zawody.kolejnosc.length;
    const zawodnik = (kto) => (kto === 'gracz' ? swiat : swiat.rywale.find((r) => r.auto === kto)), ja = ogolna.find((x) => x.kto === 'gracz');
    const html = lista.map(({ z, miejsce, gracz }) => wiersz('tr', gracz ? 'gracz' : '', [`<td>${miejsce}.</td>`, `<td>${kropka(z)}${nazwij(z)}</td>`, `<td>${z.meta ? zapisCzasu(z.meta) : T('jeszcze jedzie')}</td>`, `<td>${z.najlepszy ? zapisCzasu(z.najlepszy) : ''}</td>`])).join('');
    const plansze = zawody?.kolejnosc.slice(0, nrWyscigu + 1) ?? [], glowka = ostatni ? wiersz('tr', '', ['<th></th>', `<th>${T('Kierowca')}</th>`, ...plansze.map((n) => `<th>${T(TORY[n].nazwa)}</th>`), `<th>${T('Razem')}</th>`]) : wiersz('tr', '', ['<th></th>', `<th>${T('Kierowca')}</th>`, `<th>${T('Ten wyścig')}</th>`, `<th>${T('Razem')}</th>`]);
    const tabela = ogolna.map((x) => { const z = zawodnik(x.kto); return wiersz('tr', x.kto === 'gracz' ? 'gracz' : '', [`<td>${x.pozycja}.</td>`, `<td>${kropka(z)}${nazwij(z)}</td>`, ...(ostatni ? x.miejsca.map((q) => `<td>${q}.</td>`) : [`<td>+${x.ostatnio}</td>`]), `<td><b>${x.punkty}</b></td>`]); }).join('');
    const calosc = html + glowka + tabela; if (calosc === ostatniaTabela) return;
    ostatniaTabela = calosc; $('wyniki-lista').innerHTML = html; $('ogolna').hidden = !zawody; $('ogolna-naglowek').innerHTML = glowka; $('ogolna-lista').innerHTML = tabela; $('wyniki').classList.toggle('final', !!ostatni);
    wpisz('wyniki-tytul', ostatni ? (ja.pozycja === 1 ? T('Wygrywasz zawody!') : T('Koniec zawodów! {0}. miejsce', ja.pozycja)) : m === 1 ? T('Wygrywasz wyścig!') : T('Meta! {0}. miejsce', m));
    wpisz('wyniki-naglowek', zawody ? T('Wyścig {0} z {1}: {2}', nrWyscigu + 1, zawody.kolejnosc.length, T(TOR.nazwa)) : T(TOR.nazwa));
    $('jeszcze-raz').hidden = !!zawody; wpisz('nastepny-tor', T(ostatni ? 'Nowe zawody' : zawody ? 'Następny wyścig' : 'Następny tor'));
  }

  // Physics always runs 60 times a second, regardless of the computer's speed.
  const KROK = 1 / 60;
  let zapas = 0;
  function rusz(dt, wejscie) {
    if (MALY) dt *= TEMPO;
    if (czeka && (wejscie.gaz || wejscie.hamulec || wejscie.skret || wejscie.reczny)) czeka = false;
    if (ster.tryb === 'dotyk') wejscie = lagodnyDotyk(swiat.p, wstecznyDotykiem(swiat.p, wejscie, dt));
    dt = Math.min(dt, 0.1); zapas = czeka ? 0 : zapas + dt;
    while (zapas >= KROK) {
      zapas -= KROK; dawne = zapamietaj();
      for (const z of krokSwiata(swiat, wejscie, KROK)) {
        if (['bas', 'zapowiedz', 'stosDrzy', 'stosSpadl', 'gwizdek', 'mostDzwoni', 'kostkaDomina', 'strzal', 'laser', 'stukBaczkow', 'korbka', 'pajacyk', 'kaczkiIda'].includes(z.typ)) z.daleko = Math.hypot(z.x - swiat.p.x, z.y - swiat.p.y, z.z - swiat.p.z);
        dzwiek.zdarzenie(z);
        if (z.typ === 'uderzenie' && z.auta && z.sila > 22) efekty.zderzenie(z);
        if (z.typ === 'uderzenie' && TOR.swiatlo && z.sila > 18) { const m = z.x === undefined ? z.autko ?? (z.rywal ? z.rywal.p : swiat.p) : z; if (m) pylki.iskrz(m.x, m.y + 1, m.z, z.sila); }
        if (z.typ === 'bas') efekty.bas(z);
        if (z.typ === 'lapa') efekty.lapa(z);
        if (z.typ === 'kwiat') efekty.platki(z);
        if (z.typ === 'podloga') efekty.podloga(z.x, z.y + 0.2, z.z, 0, 0);
        if (z.typ === 'wystrzal') efekty.wystrzal(z);
        if (z.typ === 'rozdarcie') efekty.strzepy(z.plama);
        if (z.typ === 'toaleta') efekty.plusk(z.x, z.y, z.z);
        if (z.typ === 'kosz') efekty.podloga(z.x, z.y + 6, z.z, 0, 0);
        if (z.typ === 'plusk') efekty.plusk(z.x, z.y, z.z);
        if (z.typ === 'powrot') dawne = zapamietaj();
        if (z.typ === 'rozlanie' || z.typ === 'kruszenie') efekty.rozbryzg(z.plama, z.rekwizyt);
        if (z.typ === 'ladowanie' && z.sila > 15) efekty.ladowanie((z.rywal ?? swiat).p);
        if (z.rywal) continue; // messages and dirt on the screen concern only the player
        rekwizyty.komentarz(z.typ === 'rozlanie' ? z.rekwizyt.typ : z.typ === 'uderzenie' && z.sila < 45 ? '' : z.typ);
        if (z.typ === 'uderzenie' && z.auta && z.sila > 26) { powiedz(z.sila > 55 ? 'ŁUP! Mocne zderzenie' : 'Stłuczka!', 0.9); kam.wstrzasnij(Math.min(0.9, z.sila / 70)); }
        if (z.typ === 'zapowiedz' && z.blisko) powiedz('Głośnik drży! Trzymaj się z dala', 1.1);
        if (z.typ === 'kot') powiedz('Kot otworzył oko...', 1.6);
        if (z.typ === 'chwianie') powiedz('Figurka się chwieje!', 1);
        if (z.typ === 'upadekFigurki') powiedz('Figurka przewrócona! Objedź ją albo przepchnij', 1.8);
        if (z.typ === 'lapaWGorze') powiedz('Kot szykuje łapę!', 1.1);
        if (z.typ === 'zgarniecie') powiedz('Kot zgarnia Cię ogonem!', 1.6);
        if (z.typ === 'lapaBlokuje') powiedz('Łapa na trasie! Objedź ją', 1.3);
        if (z.typ === 'lapa') { powiedz('PAC! Kot trafił!', 1.6); kam.wstrzasnij(1); }
        if (z.typ === 'zmianaPasow') powiedz('Pasy bieżni zamieniły się miejscami!', 1.8);
        if (z.typ === 'skakanka') powiedz('Skakanka! Przejedź, kiedy lina jest w górze', 1.6);
        if (z.typ === 'stosDrzy' && z.blisko) powiedz('Ciężary spadają! Uważaj na paski', 1);
        if (z.typ === 'zgniecenie') { powiedz('Naleśnik! Zaraz się wyprostujesz', 2); kam.wstrzasnij(1); }
        if (z.typ === 'falaLiny') powiedz('Fala na linach!', 1);
        if (z.typ === 'pas') powiedz(z.v > 0 ? 'Z prądem!' : 'Pod prąd!', 0.8);
        if (z.typ === 'worek') { powiedz('Worek się rozbujał!', 1.2); if (z.sila > 45) kam.wstrzasnij(0.5); }
        if (z.typ === 'pilkaLekarska') { powiedz(T('BUM! {0} kg kontra 48 g', z.kg), 1.5); kam.wstrzasnij(z.kg / 8); }
        if (z.typ === 'rekawicaCeluje') powiedz('Rękawica celuje! Zwolnij albo skręć', 1);
        if (z.typ === 'unik') powiedz('Unik!', 0.8);
        if (z.typ === 'piasek') powiedz('Ruchome piaski! Nie zwalniaj', 1.5);
        if (z.typ === 'ciasto') powiedz({ gnie: 'Ciastolina się wygięła!', lezy: 'Plask! Leży w poprzek trasy', placek: 'Rozjechana na placek!', klei: 'Klei się do kół!' }[z.stan], 1.2);
        if (z.typ === 'trampolina') powiedz('Hop!', 0.8);
        if (z.typ === 'kaczkiIda' && z.blisko) powiedz('Kaczki przechodzą! Przepuść je', 1.4);
        if (z.typ === 'kwak') powiedz(z.mala ? 'Kwik! Kaczątko goni mamę' : 'KWA! Kaczki mają pierwszeństwo', 1.2);
        if (z.typ === 'cios') { powiedz('BACH! Niespodzianka z pudełka', 1.3); kam.wstrzasnij(0.6); }
        if (z.typ === 'mostWGorze') powiedz('Most w górze! Poczekaj, aż opadnie', 1.3);
        if (z.typ === 'podwiezienie') powiedz('Siodełko Cię podwozi!', 1.2);
        if (z.typ === 'gwizdek' && z.blisko) powiedz(z.skok ? 'Kolejka! Skacz między wagonami' : 'Ekspres! Zdążysz czy poczekasz?', 1.3);
        if (z.typ === 'pociag') { powiedz('Pociąg ma pierwszeństwo!', 1.6); kam.wstrzasnij(0.8); }
        if (z.typ === 'mostDzwoni' && z.blisko) powiedz('Most zaraz się podniesie!', 1.4);
        if (z.typ === 'skokMost') powiedz('Skok przez most!', 1.2);
        if (z.typ === 'zmianaPokoju') powiedz('Pokój się zmienił! Nowe pola i nowy mur', 1.8);
        if (z.typ === 'laser') powiedz('Laser Cię namierza! Odbij w bok', 1);
        if (z.typ === 'trafienie') { powiedz(z.lot ? 'Trafiony w locie!' : 'Trafienie pianką!', 1.3); kam.wstrzasnij(0.5); }
        if (z.typ === 'pole') powiedz(z.oczka ? T('Wypadło {0}! {1}', z.oczka, T(z.oczka === 1 ? 'Bączek!' : z.oczka < 4 ? 'Zwalniasz' : z.oczka < 6 ? 'Przyspieszasz' : 'TURBO!')) : { skok: 'Hop przez pole!', ruch: 'Z prądem rzeki!', stoj: 'Ugrzązłeś w mule!', cofnij: 'Wir! Płyniesz z powrotem', mandat: 'Szuwary! Przedzierasz się' }[z.co], 1.3);
        if (z.typ === 'mur') { powiedz('Łubudu!', 1); if (z.sila > 45) kam.wstrzasnij(0.5); }
        if (z.typ === 'hop') powiedz('Hop między wagony!', 0.9);
        if (z.typ === 'baczek') powiedz('Bączek zmienił Ci kierunek!', 1);
        if (z.typ === 'robot') powiedz('Robot się zdenerwował!', 1);
        if (z.typ === 'gniotek') { powiedz('BOING!', 0.9); if (z.sila > 45) kam.wstrzasnij(0.4); }
        if (z.typ === 'tama') powiedz('Tama bobrów! Objedź ją', 1.2);
        if (z.typ === 'wyskok') powiedz('LECIMY DO BASENU!', 1.2);
        if (z.typ === 'wyrzutnia') powiedz(z.nr ? 'NIEBIESKA PĘTLA! Trzymaj się' : 'POMARAŃCZOWA PĘTLA! Trzymaj się', 1.3);
        if (z.typ === 'punkt') powiedz(T('Punkt {0} z {1}', z.nr, ilePunktow()), 1);
        if (z.typ === 'toaleta') powiedz('Pech! Klapa wrzuciła Cię do toalety', 2.4);
        if (z.typ === 'kosz') powiedz('Wpadasz do kosza! Poczekaj, aż klapa się zamknie', 2.4);
        if (z.typ === 'okrazenie') powiedz(T(z.rekord && z.nr > 1 ? 'Okrążenie {0}: {1}, najlepsze!' : 'Okrążenie {0}: {1}', z.nr, zapisCzasu(z.czas)), 2.6);
        if (z.typ === 'petla') powiedz(z.ile > 1 ? T('Pętla x{0}!', z.ile) : 'Pętla!', 1.2);
        if (z.typ === 'ochlapanie') { brud.chlap(z.plyn, z.ile); efekty.ochlapanie(z); }
        if (z.typ === 'kropla') { efekty.kropla(z); rekwizyty.kropla(z); }
      }
      for (const { p } of zawodnicy()) {
        if (p.stopione > 0) efekty.topienie(p, 0.35);
        if (p.upadek || p.wLocie) continue;
        if (p.grunt) efekty.spodKol(p, p.grunt); else if (p.olej > 0) efekty.spodKol(p, 'olej');
        if (!p.grunt && (Math.abs(p.poslizg) > 0.28 || p.blokada > 0.5) && Math.abs(p.predkosc) > 15) efekty.dym(p);
      }
    }
    const { p } = swiat;
    ustawAuta(zapas / KROK, dt); rekwizyty.ustaw(swiat); pokazWyscig(swiat); efekty.aktualizuj(dt); platki.aktualizuj(swiat, dt); swiatlo.swCzas.value += dt;
    kam.aktualizuj(p, dt, wejscie.gaz || wejscie.hamulec); pokazStan(p);
    obrotomierz.aktualizuj(p, wejscie, dt); dzwiek.aktualizuj(swiat, obrotomierz.stan().obroty, wejscie.gaz);
    if (wejscie.gaz || !czeka && swiat.czas > 6) $('podpowiedz').hidden = true;
  }

  // Image: smoothed edges and a gentle glow on bright spots.
  const cel = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: LEKKO ? 2 : 4, depthTexture: new THREE.DepthTexture(1, 1) });
  const obraz = new EffectComposer(renderer, cel);
  // The scene is always drawn into the second image, so only that one needs depth and smoothing. The first one would double the memory for nothing.
  obraz.renderTarget1.samples = 0; obraz.renderTarget1.depthBuffer = false; obraz.renderTarget1.depthTexture = null;
  obraz.addPass(new RenderPass(scena, kamera));
  const poswiata = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.1, 0.4, 2.2);
  const wykonczenie = utworzWykonczenie(kamera); // corner shadows and motion blur before the glow, colours at the end
  obraz.addPass(wykonczenie.glebia); obraz.addPass(poswiata); obraz.addPass(new OutputPass()); obraz.addPass(wykonczenie.kolory);
  let nrKlatki = 0; renderer.shadowMap.autoUpdate = !LEKKO;
  const rysuj = (dt = 1 / 60) => { wykonczenie.glebia.auta = modele.filter((m) => m.cien).map((m) => m.auto); wykonczenie.glebia.dt = dt; wykonczenie.kolory.plansza(nazwaToru()); pylki.aktualizuj(dt, kamera, renderer.domElement.height); if (LEKKO) renderer.shadowMap.needsUpdate = (nrKlatki++ & 1) === 0; horyzont.aktualizuj(kamera); if (OSZCZEDNIE) { renderer.render(scena, kamera); return; } obraz.writeBuffer = obraz.renderTarget1; obraz.readBuffer = obraz.renderTarget2; obraz.render(); }; // on phones shadows are redrawn every other frame

  let poprzednio = 0, pauza = false, ostrosc = Math.min(2, Math.max(NAJMNIEJ, +pamiec.daj(LEKKO ? 'ostrosc-tel' : 'ostrosc') || 2)), wolno = 0; // ostrosc drops by itself when the computer cannot keep up, and is remembered
  function rozmiar() {
    const gestosc = Math.min(devicePixelRatio, LEKKO ? Math.min(OSZCZEDNIE ? 1.25 : 2, ostrosc) : wysoka ? ostrosc : 1), { w, h } = okno;
    renderer.setPixelRatio(gestosc); renderer.setSize(w, h, false);
    if (!OSZCZEDNIE) { obraz.setPixelRatio(gestosc); obraz.setSize(w, h); } if (!wysoka) { poswiata.setSize(1, 1); wykonczenie.glebia.setSize(2, 2); } // effects that are off take no memory
    kamera.aspect = w / h; kamera.updateProjectionMatrix();
  }
  const okno = utworzOkno(() => rozmiar()); rozmiar();

  // Paints the cars that have changed colour or owner since the last time.
  function pomaluj() {
    rozdajBarwy();
    for (const m of modele) { const imie = kierowca(m), wzor = `${m.barwa} ${imie}`; if (m.auto && m.malowany !== wzor) { m.malowany = wzor; m.auto.userData.przemaluj(m.barwa, imie); } }
  }
  // The graphics card gets everything before the start: shaders, textures and shapes, also those that appear later (splashes, sparks, fallen vases).
  // Without this the first metres of a race would stutter.
  // The lightest version draws straight to the screen, without the images needed for the glow and corner shadows.
  const probny = OSZCZEDNIE ? null : new THREE.WebGLRenderTarget(64, 36, { type: THREE.HalfFloatType, samples: LEKKO ? 2 : 4 });
  async function rozgrzej(co = scena) {
    renderer.setRenderTarget(probny); const kompiluj = renderer.compileAsync(co, kamera, scena); renderer.setRenderTarget(null); await kompiluj;
    const ukryte = [], cale = []; co.traverse((o) => { if (o.isLight) return; if (!o.visible) { ukryte.push(o); o.visible = true; } if (o.frustumCulled) { cale.push(o); o.frustumCulled = false; } });
    renderer.shadowMap.needsUpdate = true;
    if (LEKKO) await porcjami(co); else { renderer.setRenderTarget(probny); renderer.render(scena, kamera); renderer.setRenderTarget(null); }
    for (const o of ukryte) o.visible = false; for (const o of cale) o.frustumCulled = true;
  }
  // A phone gets the shapes and textures in small portions, with a pause after each. One huge frame could make the browser close the page.
  async function porcjami(co) {
    const lista = [], maski = []; co.traverse((o) => { if (o.isMesh || o.isSprite || o.isLine || o.isPoints) { lista.push(o); maski.push(o.layers.mask); o.layers.mask = 0; } });
    for (let i = 0; i < lista.length; i += 90) {
      for (let k = i; k < Math.min(i + 90, lista.length); k++) lista[k].layers.mask = maski[k] || 1;
      renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(probny); renderer.render(scena, kamera); renderer.setRenderTarget(null); renderer.getContext().flush();
      for (let k = i; k < Math.min(i + 90, lista.length); k++) lista[k].layers.mask = 0;
      krok(`gpu ${Math.min(i + 90, lista.length)}/${lista.length}`); await new Promise((r) => { setTimeout(r, 12); });
    }
    lista.forEach((o, i) => { o.layers.mask = maski[i]; });
  }
  // Some phones give up only after a few seconds of driving, so the report stays open for the first minute.
  let pilnuje = 0;
  function pierwszeSekundy() {
    clearInterval(pilnuje); if (!LEKKO) return; let ile = 0;
    pilnuje = setInterval(() => { if (zgubiony) return clearInterval(pilnuje); ile += 3; if (ile < 60) krok(`race ${ile} s, ${renderer.info.render.calls} calls`); else { clearInterval(pilnuje); udaloSie(); zapomnijRaport(); } }, 3000); krok('race 0 s');
  }
  function pokazRaport() {
    $('wersja').textContent = `v${WERSJA}`; const tekst = dawnyRaport(); if (!tekst) return;
    $('raport-tekst').textContent = tekst; $('raport').hidden = false; $('raport-ok').onclick = () => { $('raport').hidden = true; };
  }
  // Draws the real view behind the waiting screen until the frames come evenly. A slow computer gets fewer pixels now, not in the middle of a race.
  async function wyrownaj(najdluzej = 2500) {
    const klatka = () => new Promise((r) => { const za = setTimeout(r, 400); requestAnimationFrame(() => { clearTimeout(za); r(); }); }), od = performance.now(); let rowno = 0, czasy = [], przed = od;
    while (performance.now() - od < najdluzej && rowno < 12) {
      rysuj(); await klatka(); const t = performance.now(), dt = t - przed; przed = t; czasy.push(dt); rowno = dt < 26 ? rowno + 1 : 0;
      if (czasy.length === 24) { const typowy = czasy.slice(4).sort((a, b) => a - b)[10]; if (typowy > 24 && !document.hidden) zmniejszOstrosc(typowy); }
    }
  }
  function zmniejszOstrosc(klatkaMs) { const teraz = Math.min(ostrosc, devicePixelRatio, 2), najmniej = NAJMNIEJ; if (teraz <= najmniej) return; ostrosc = Math.max(najmniej, Math.min(teraz - 0.25, teraz * Math.sqrt(17 / klatkaMs))); pamiec.zapisz(LEKKO ? 'ostrosc-tel' : 'ostrosc', ostrosc.toFixed(2)); wolno = 0; rozmiar(); }
  let zmieniam = false, nrWyscigu = 0, jezykToru = document.documentElement.lang; pomaluj();
  // Loads a track if it differs from the current one or has writing in another language, and sets up a new race.
  const przejdz = async (nazwa) => {
    if (zmieniam) return;
    zmieniam = true; zapamietajWyscig(nazwa); zaczynam(); krok('change', nazwa); dzwiek.pozaWyscigiem(); const jezyk = document.documentElement.lang, inny = nazwa !== nazwaToru() || jezyk !== jezykToru;
    try {
      ladowanie.pokaz(T(TORY[nazwa].nazwa), zawody ? T('Wyścig {0} z {1}', nrWyscigu + 1, zawody.kolejnosc.length) : naTytule() ? '' : T('Okrążenia: {0}', TORY[nazwa].okrazenia ?? 1));
      await new Promise((r) => { setTimeout(r, 30); });
      if (!zawody) losujRywali(); // in a championship the rivals stay the same
      zwolnijAuta(naTytule() ? 1 : 4); ustawTor(nazwa); await Promise.all([...(naTytule() ? [modele[0]] : modele.slice(0, 4)).map(zaladuj), inny && kuchnia.przygotuj()]); modele.forEach(wstaw); kolejnosc(); pomaluj();
      if (inny) { await ladowanie.etap(T(TORY[nazwa].nazwa), 0.65); await zbudujTor(); jezykToru = jezyk; }
      odNowa(); czeka = true; dzwiek.graj(naTytule() ? 'menu' : TOR.muzyka); await ladowanie.etap(T(TORY[nazwa].nazwa), 0.85); await rozgrzej(); zwolnijMaterialy(); rekwizyty.poRozgrzewce(); await ladowanie.etap(T(TORY[nazwa].nazwa), 0.95);
      if (!naTest) await wyrownaj(); czeka = false; if (!zgubiony) { ladowanie.ukryj(); pierwszeSekundy(); }
    } catch (blad) { console.error(blad); zapiszBlad(blad); zawiodlo(blad, 'Nie udało się wczytać toru. Odśwież stronę.'); }
    zmieniam = false; poprzednio = performance.now();
  };
  // Championship: the next track from the list. Quick race: a random track, repeated only after five.
  const zacznijZawody = () => { losujRywali(); zawody = noweZawody(kolejka); pamiec.zapisz('kolejnosc', kolejka.join()); nrWyscigu = 0; wczytuje = -1; return przejdz(kolejka[0]); };
  const nastepnaKolejka = () => { kolejka = nowaKolejnosc(PLANSZE, { dawna: kolejka, ostatnia: nazwaToru() }); };
  async function zacznijGre() {
    if (zmieniam) return;
    if (naTytule()) { ladowanie.pokaz('', ''); tytul.ukryj(); } kamera.clearViewOffset(); obrotomierz.zmien(wybor.auto); podpowiedz(ster.tryb); $('podpowiedz').hidden = false;
    if (wybor.tryb === 'zawody') await zacznijZawody(); else { zawody = null; const n = wybor.plansza === 'losowa' ? losowe.wez() : wybor.plansza; losowe.byla(n); await przejdz(n); }
    plotno.focus();
  }
  async function naStroneTytulowa() {
    if (zmieniam) return;
    zamknijMenu(); zawody = null; tytul.pokaz(); dzwiek.graj('menu'); nastepnaKolejka();
    if (!TOR.okrazenia) await przejdz(kolejka[0]); else { kolejka = [nazwaToru(), ...kolejka.filter((n) => n !== nazwaToru())]; odNowa(); } // stays on the current track to avoid waiting for loading
    czeka = true;
  }
  $('nastepny-tor').onclick = async () => {
    if (zmieniam) return;
    if (!zawody) await przejdz(losowe.wez());
    else {
      zawody.zapisz(wynikWyscigu(klasyfikacja(swiat)));
      if (zawody.koniec) { nastepnaKolejka(); await zacznijZawody(); } else { nrWyscigu = zawody.numer; await przejdz(zawody.plansza); }
    }
    plotno.focus();
  };
  $('do-tytulu').onclick = $('tytulowa').onclick = naStroneTytulowa;
  const podpisy = []; // buttons whose text depends on settings are labelled again after a language change
  for (const [id, co, nazwa] of [['muzyka', 'muzyka', 'Muzyka'], ['efekty', 'efekty', 'Efekty']]) {
    const podpisz = () => { $(id).textContent = T(`${nazwa}: ${dzwiek.wlaczone[co] ? 'wł.' : 'wył.'}`); };
    podpisz(); podpisy.push(podpisz); $(id).onclick = () => { dzwiek.przelacz(co); podpisz(); };
  }
  $('jeszcze-raz').onclick = () => { odNowa(); plotno.focus(); };
  plotno.addEventListener('pointerdown', (e) => { czeka = false; if (e.pointerType === 'touch') pelnyEkran(); });
  $('za-autkiem').onclick = kam.zaAutkiem;
  const podpiszJakosc = () => { $('jakosc').textContent = T(`Grafika: ${wysoka ? 'wysoka' : 'niska'}`); }; podpisy.push(podpiszJakosc); podpiszJakosc();
  const ustawJakosc = (tak) => {
    wysoka = tak; wolno = 0; poswiata.enabled = wysoka; wykonczenie.jakosc(wysoka); pylki.wlacz(zPylkami());
    podpiszJakosc();
    const { shadow } = kuchnia.slonce;
    shadow.mapSize.setScalar(LEKKO ? (OSZCZEDNIE ? 512 : wysoka ? 2048 : 1024) : wysoka ? 4096 : 1024); shadow.map?.dispose(); shadow.map = null;
    rozmiar();
  };
  $('jakosc').onclick = () => { if (!wysoka) ostrosc = 2; ustawJakosc(!wysoka); };

  // On a touch screen the panel buttons hide in a menu, and an open menu pauses the race.
  const menuOtwarte = () => document.body.classList.contains('menu-otwarte');
  function przestawMenu(tak) { document.body.classList.toggle('menu-otwarte', tak); $('menu').textContent = T(tak ? 'Graj' : 'Menu'); $('menu').setAttribute('aria-expanded', tak); ster.pusc(); }
  $('menu').onclick = () => przestawMenu(!menuOtwarte());
  $('od-nowa').onclick = () => { if (zawody && swiat.meta) return; zamknijMenu(); odNowa(); };

  // On a phone only the most important things stay on the screen. The menu brings the rest back.
  let skromnie = pamiec.daj('skromnie') !== 'nie';
  const podpiszEkran = () => { document.body.classList.toggle('skromnie', skromnie); $('elementy').textContent = T(skromnie ? 'Ekran: tylko najważniejsze' : 'Ekran: wszystko'); }; podpisy.push(podpiszEkran); podpiszEkran();
  $('elementy').onclick = () => { skromnie = !skromnie; pamiec.zapisz('skromnie', skromnie ? 'tak' : 'nie'); podpiszEkran(); };

  // How strongly the thumb steers.
  let czulosc = CZULOSCI[pamiec.daj('czulosc')] ? pamiec.daj('czulosc') : 'sredni';
  const podpiszCzulosc = () => { ster.ustawCzulosc(czulosc); $('czulosc').textContent = T({ lagodny: 'Skręt: łagodny', sredni: 'Skręt: średni', mocny: 'Skręt: mocny' }[czulosc]); }; podpisy.push(podpiszCzulosc); podpiszCzulosc();
  $('czulosc').onclick = () => { const l = Object.keys(CZULOSCI); czulosc = l[(l.indexOf(czulosc) + 1) % l.length]; pamiec.zapisz('czulosc', czulosc); podpiszCzulosc(); };

  // Clicking a button must not take the keys: space is the handbrake, not a click.
  $('panel').addEventListener('click', () => { if (!naTytule()) plotno.focus(); });
  // Title page: the player's car stands at the start and the camera slowly circles it.
  tytul = utworzTytul($, {
    wybor, lakiery: LAKIERY, auta: SKLAD.map((r) => ({ id: r.auto, nazwa: r.imie })), poziomy: Object.entries(POZIOMY).map(([id, p]) => ({ id, nazwa: p.nazwa })), plansze: PLANSZE.map((id) => ({ id, nazwa: TORY[id].nazwa })), start: zacznijGre, barwyRywali: () => modele.slice(1).map((m) => m.barwa),
    zmiana(co) {
      if (co !== 'jezyk') pamiec.zapisz(co, wybor[co]);
      if (co === 'okrazenia') ustawOkrazenia(wybor.okrazenia);
      if (co === 'auto') { const m = modele.find((x) => x.opis.auto === wybor.auto); tytul.czeka(!m.auto); zaladuj(m).then(() => { if (m.opis.auto !== wybor.auto || !naTytule()) return; wstaw(m); kolejnosc(); pomaluj(); odNowa(); czeka = true; tytul.czeka(false); }); }
      if (co === 'kolor') pomaluj();
      if (co === 'imie') { clearTimeout(tablicaZa); tablicaZa = setTimeout(pomaluj, 200); } // licence plate, a moment after typing stops
      if (co === 'jezyk') { for (const p of podpisy) p(); podpowiedz(ster.tryb); swiat.imie = wybor.imie || T('Ty'); }
    },
  });
  let obrot = 0, tablicaZa;
  function kameraTytulowa(dt) {
    obrot += dt; const { x, y, z } = autko.position, a = swiat.p.kat + 0.62 + 0.5 * Math.sin(obrot * 0.22), { w, h } = okno, ramka = $('t-podglad').getBoundingClientRect(), wys = AUTA[wybor.auto].podglad;
    if (kamera.fov !== 42) kamera.fov = 42;
    const naCm = h / (2 * Math.tan(0.3665)), d = THREE.MathUtils.clamp(Math.max(naCm * 8.2 / Math.max(120, ramka.width), naCm * (wys + 1.1) / Math.max(90, ramka.height)) + 2, 8, 26); // the whole car fits in the free place between the switches
    kamera.position.set(x + Math.sin(a) * d, y + d * (0.3 + 0.05 * Math.sin(obrot * 0.31)), z + Math.cos(a) * d); kamera.lookAt(x, y + wys * 0.45, z);
    kamera.setViewOffset(w, h, w / 2 - (ramka.left + ramka.width / 2), h / 2 - (ramka.top + ramka.height / 2), w, h);
  }
  pomaluj(); kolejnosc(); if (LEKKO) ustawJakosc(false); // phones and tablets start with lighter graphics
  await rozgrzej(); rysuj(); rekwizyty.poRozgrzewce(); await ladowanie.etap('Gotowe do jazdy!', 0.96);
  if (wprost || naTest) plotno.focus(); else { tytul.pokaz(); odNowa(); czeka = true; }
  pokazWyscig(swiat); $('wyscig').hidden = false;
  $('panel').hidden = $('dotyk').hidden = $('menu').hidden = $('podpowiedz').hidden = $('licznik').hidden = false;
  if (!naTest) await wyrownaj(1200); ladowanie.ukryj(); pierwszeSekundy(); pokazRaport();
  if (naTest) window.test = { ster, nieprzetlumaczone, tytul, wybor, przejdz, kameraTytulowa, get zawody() { return zawody; }, renderer, kam, get autko() { return autko; }, rusz, dzwiek, rysuj, wykonczenie, modele, scena, pamiec: () => zmierz(scena), stan: () => swiat.p, swiat: () => swiat, THREE };
  else {
    // The remaining cars, one at a time, so that the title page stays smooth.
    (async () => { for (const m of LEKKO ? [] : [...modele]) { await new Promise((r) => { setTimeout(r, 250); }); if (!m.auto) await zaladuj(m); if (naTytule() && !zmieniam) { wstaw(m); await rozgrzej(m.auto); } } })().catch((blad) => console.error(blad));
    poprzednio = performance.now();
    renderer.setAnimationLoop((teraz) => {
      const dt = Math.max(0, (teraz - poprzednio) / 1000); poprzednio = teraz;
      const stoi = (wPionie() && !naTytule()) || (menuOtwarte() && ster.tryb === 'dotyk'); if (stoi !== pauza) { pauza = stoi; const c = dzwiek.kontekst(); if (c) stoi ? c.suspend() : c.resume(); }
      if (zmieniam || zgubiony) return;
      if (naTytule()) { dzwiek.pozaWyscigiem(); ster.czytaj(); ustawAuta(1, dt); efekty.aktualizuj(dt); kameraTytulowa(dt); rysuj(dt); return; }
      if (stoi) { rysuj(dt); return; }
      rusz(dt, ster.czytaj()); rysuj(dt);
      // Below 45 frames per second for a while: fewer pixels, the same effects.
      if ((wysoka || ekranDotykowy()) && dt < 0.25 && !document.hidden) { wolno = Math.max(0, wolno + (dt > 1 / 45 ? dt : -dt * 1.5)); if (wolno > 4) zmniejszOstrosc(30); }
    });
  }
}

start().catch((blad) => {
  console.error(blad); zapiszBlad(blad);
  zawiodlo(blad, 'Nie udało się uruchomić gry. Sprawdź, czy działa lokalny serwer i czy przeglądarka obsługuje WebGL 2.');
});
