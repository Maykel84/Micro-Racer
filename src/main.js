// Start gry i główna pętla.
import * as THREE from './trojka.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { utworzWykonczenie } from './grafika.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { zbudujKuchnie } from './kuchnia.js';
import { nowySwiat, krokSwiata, klasyfikacja, CZAS_STOPIENIA } from './swiat.js';
import { BRAMKI, TOR, TORY, ustawTor, podpora, dnoPod } from './tor.js';
import { SKLAD, POZIOMY } from './rywale.js';
import { JAZDA } from './pojazd.js';
import { zbudujRekwizyty } from './rekwizyty.js';
import { utworzDzwiek } from './dzwiek.js';
import { utworzPlatki } from './platki.js';
import { utworzObrotomierz } from './obrotomierz.js';
import { utworzEfekty } from './efekty.js';
import { utworzPylki } from './pylki.js';
import { swiatlo } from './swiatlo.js';
import { utworzSterowanie, ekranDotykowy, wPionie, telefon } from './sterowanie.js';
import { zbudujAutko, LAKIERY } from './modele.js';
import { utworzBrud } from './brud.js';
import { utworzKamere } from './kamera.js';
import { T, przetlumaczStrone, tlumaczPlotna, nieprzetlumaczone } from './jezyk.js';
import { utworzTytul } from './tytul.js';
import { noweZawody, nowaKolejnosc, workPlansz } from './zawody.js';

const $ = (id) => document.getElementById(id);
const plotno = $('gra');

// Wybory gracza zapamiętujemy w przeglądarce. Podgląd bez pamięci działa dalej, tylko nic nie pamięta.
const pamiec = { daj(co) { try { return localStorage.getItem(co); } catch { return null; } }, zapisz(co, ile) { try { localStorage.setItem(co, ile); } catch { /* podgląd bez pamięci */ } } };
const PLANSZE = Object.keys(TORY).filter((n) => TORY[n].okrazenia); // plansze z wyścigiem, bez rozgrzewki
const nazwaToru = () => Object.keys(TORY).find((n) => TORY[n] === TOR);

async function start() {
  przetlumaczStrone(); tlumaczPlotna();
  const parametry = new URLSearchParams(location.search), wprost = TORY[parametry.get('tor')] ? parametry.get('tor') : null, naTest = parametry.has('test'); // ?tor=pokoj omija stronę tytułową
  const wybor = {
    tryb: ['zawody', 'szybki'].includes(pamiec.daj('tryb')) ? pamiec.daj('tryb') : 'zawody', imie: (pamiec.daj('imie') ?? '').slice(0, 12), plansza: 'losowa',
    auto: SKLAD.find((r) => r.auto === pamiec.daj('auto'))?.auto ?? SKLAD[0].auto, kolor: LAKIERY.find((l) => l.kolor === pamiec.daj('kolor'))?.kolor ?? null, poziom: POZIOMY[pamiec.daj('poziom')] ? pamiec.daj('poziom') : 'latwy',
  };
  wybor.kolor ??= SKLAD.find((r) => r.auto === wybor.auto).kolor;
  const losowe = workPlansz(PLANSZE), dawna = (pamiec.daj('kolejnosc') ?? '').split(','); let kolejka = nowaKolejnosc(PLANSZE, { dawna, ostatnia: dawna[0] }), zawody = null; // kolejka: plansze następnych zawodów, pierwsza jest już w tle
  if (wprost || !naTest) ustawTor(wprost ?? kolejka[0]);
  const renderer = new THREE.WebGLRenderer({ canvas: plotno, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.82;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;

  const scena = new THREE.Scene();
  const [kuchnia, ...auta] = await Promise.all([zbudujKuchnie(scena, renderer), ...SKLAD.map((r) => zbudujAutko(r.kolor, r.auto))]);
  const modele = auta.map((auto, i) => ({ auto, opis: SKLAD[i], cien: kuchnia.cien(0, 0, 5.6, SKLAD[i].auto === 'kompakt' ? 8 : 10.4), kolejka: i })); // pierwszy jest gracz, dalej rywale
  let autko;
  const kolejnosc = () => { modele.sort((a, b) => (b.opis.auto === wybor.auto) - (a.opis.auto === wybor.auto) || a.kolejka - b.kolejka); autko = modele[0].auto; };
  const losujRywali = () => { for (const m of modele) m.kolejka = Math.random(); kolejnosc(); }; // trzech rywali z całego garażu
  kolejnosc();
  for (const { auto, cien } of modele) scena.add(auto, cien);

  // Tor to jedna grupa: meble, przedmioty, przeszkody i płatki. Przy zmianie toru wymieniamy całą.
  const efekty = utworzEfekty(scena), pylki = utworzPylki(scena);
  let grupa, rekwizyty, platki;
  let wysoka = true; // grafika wysoka albo niska
  async function zbudujTor() {
    const nowa = await kuchnia.zbudujTor(); pylki.wlacz(wysoka && !!TOR.swiatlo);
    rekwizyty = zbudujRekwizyty(nowa, kuchnia.cien); platki = utworzPlatki(nowa);
    if (grupa) { scena.remove(grupa); grupa.traverse((m) => { if (m.isInstancedMesh) m.dispose(); m.geometry?.dispose(); }); }
    grupa = nowa; scena.add(grupa);
  }
  await zbudujTor();

  // Stan świata. "dawne" to poprzedni krok fizyki każdego autka, z którego wygładzamy ruch.
  // Na stronie tytułowej stoi samo autko gracza, a rywale pojawiają się dopiero na starcie.
  let tytul = null; const naTytule = () => !!tytul?.widac;
  const nowy = () => { const s = nowySwiat({ wyscig: !!TOR.okrazenia && !naTytule(), poziom: POZIOMY[wybor.poziom], rywale: modele.slice(1, 4).map((m) => ({ ...m.opis, kolor: m.barwa ?? m.opis.kolor })) }); s.imie = wybor.imie || T('Ty'); return s; }, zawodnicy = () => [swiat, ...swiat.rywale], zapamietaj = () => zawodnicy().map((z) => ({ ...z.p }));
  let swiat = nowy(), dawne = zapamietaj(), czeka = true; // pierwszy wyścig czeka na klawisz
  const zamknijMenu = () => { if (menuOtwarte()) przestawMenu(false); };
  const odNowa = () => { swiat = nowy(); komunikatDo = 0; czeka = false; $('wyniki').hidden = true; brud.wyczysc(); platki.odNowa(); dawne = zapamietaj(); ustawAuta(1, 0); rekwizyty.ustaw(swiat); kam.zaAutkiem(); };
  // Sterowanie: podpowiedzi zależą od tego, czym gracz teraz steruje.
  const PODPOWIEDZI = {
    klawiatura: ['Naciśnij dowolny klawisz, żeby zacząć', '<b>↑ ↓ ← →</b> lub <b>W A S D</b> jazda, <b>Spacja</b> hamulec ręczny, <b>R</b> od nowa'],
    pad: ['Naciśnij gaz na padzie, żeby zacząć', '<b>Lewa gałka</b> skręt, <b>RT</b> lub <b>A</b> gaz, <b>LT</b> lub <b>B</b> hamulec, <b>X</b> hamulec ręczny, <b>Start</b> od nowa'],
    dotyk: ['Dotknij ekranu, żeby zacząć', '<b>Lewy kciuk</b> skręca, <b>prawy</b> trzyma gaz i hamulce'],
  };
  const podpowiedz = (tryb) => { $('podpowiedz').innerHTML = $('t-sterowanie').innerHTML = T(PODPOWIEDZI[tryb][1]); };
  // Na telefonie pierwszy dotyk włącza pełny ekran i blokuje poziom. iPhone na to nie pozwala, wtedy zostaje prośba o obrócenie.
  let pelny = false; const pelnyEkran = () => { if (pelny || !telefon()) return; pelny = true; document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => { /* przeglądarka nie pozwala */ }); };
  const ster = utworzSterowanie({ $, naReset: () => { if (naTytule() || (zawody && swiat.meta)) return; zamknijMenu(); odNowa(); }, naTryb: podpowiedz, naDotyk: () => { czeka = false; pelnyEkran(); } });
  podpowiedz(ster.tryb);
  const dzwiek = utworzDzwiek(); dzwiek.graj(TOR.muzyka);
  for (const z of ['keydown', 'pointerdown']) addEventListener(z, dzwiek.obudz);
  document.addEventListener('visibilitychange', () => { const c = dzwiek.kontekst(); if (c) document.hidden ? c.suspend() : c.resume(); });

  const OS_Y = new THREE.Vector3(0, 1, 0), OS_X = new THREE.Vector3(1, 0, 0), OS_Z = new THREE.Vector3(0, 0, 1), os = new THREE.Vector3(), q = new THREE.Quaternion();
  function ustawAuta(a, dt) {
    const z = zawodnicy(), { position: w } = autko;
    modele.forEach(({ auto, cien }, i) => { if (z[i]) ustawModel(auto, cien, z[i].p, dawne[i], a, dt); else auto.visible = cien.visible = false; });
    kuchnia.oswietl(w.x, w.y, w.z);
  }
  function ustawModel(autko, cien, p, dawny, a, dt) {
    const m = THREE.MathUtils.lerp, u = p.upadek;
    if (Math.abs(dawny.pochyl - p.pochyl) > 3) a = 1; // koniec pętli: 360 stopni to znowu zero
    autko.position.set(m(dawny.x, p.x, a), 0.03 + m(dawny.y, p.y, a), m(dawny.z, p.z, a));
    autko.quaternion.setFromAxisAngle(OS_Y, m(dawny.kat, p.kat, a)).multiply(q.setFromAxisAngle(OS_X, -p.pochyl)).multiply(q.setFromAxisAngle(OS_Z, p.beczka));
    if (u) autko.quaternion.premultiply(q.setFromAxisAngle(os.set(u.nz, 0, -u.nx), u.teta)); // przechył przez krawędź
    autko.visible = !u?.lezy || (u.toaleta && u.lezy < 1.65); cien.visible = autko.visible && !p.rura; // po uderzeniu w podłogę zostaje sama chmura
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

  const brud = utworzBrud($('brud'));
  const obrotomierz = utworzObrotomierz($('licznik'), wybor.auto);

  // Okrążenie, czas i punkty kontrolne. Komunikat znika sam, a ominięty punkt przypomina się do skutku.
  // Czas jak na wyścigach: minuty:sekundy,setne. Strata poniżej minuty pokazuje same sekundy.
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

  // Tabela w lewym dolnym rogu, a po mecie okno z wynikami. Oba czytają tę samą klasyfikację.
  const kolorAuta = (z) => z.kolor ?? wybor.kolor, wiersz = (znacznik, klasa, pola) => `<${znacznik} class="${klasa}">${pola.join('')}</${znacznik}>`;
  const czysty = (t) => String(t).replace(/[&<>"]/g, (z) => `&#${z.charCodeAt(0)};`), nazwij = (z) => czysty(z === swiat ? z.imie : T(z.imie)), kropka = (z) => `<i style="background:${kolorAuta(z)}"></i>`; // imię wpisuje gracz
  let ostatniaTabela = '';
  function pokazKlasyfikacje(s, lista) {
    $('klasyfikacja').hidden = !s.wyscig || !!s.meta; $('wyniki').hidden = !s.meta;
    if (!s.wyscig) return;
    if (s.meta) { pokazWyniki(lista); return; }
    const okr = TOR.okrazenia, pole = (t) => `<span>${t}</span>`;
    const html = wiersz('li', 'opis', ['', '', T('Autko'), T('Okr.'), T('Ostatnie'), T('Strata')].map(pole)) + lista.map(({ z, miejsce, gracz, strata }) => wiersz('li', gracz ? 'gracz' : '', [
      pole(miejsce), kropka(z), pole(nazwij(z)), pole(`${Math.min(okr, Math.max(1, z.okrazenie))}/${okr}`), pole(z.ostatni ? zapisCzasu(z.ostatni) : '–'),
      pole(z.meta ? zapisCzasu(z.meta) : miejsce === 1 ? T('lider') : strata ? zapisStraty(strata) : '–')])).join('');
    if (html !== ostatniaTabela) $('klasyfikacja').innerHTML = ostatniaTabela = html;
  }
  // Po mecie: wynik wyścigu, a w zawodach także klasyfikacja ogólna. Po ostatniej planszy tabela pokazuje miejsca ze wszystkich.
  const wynikWyscigu = (lista) => lista.map(({ z, miejsce }) => ({ kto: z === swiat ? 'gracz' : z.auto, miejsce }));
  function pokazWyniki(lista) {
    const m = lista.find((x) => x.gracz).miejsce, zapisany = zawody && zawody.numer > nrWyscigu, ogolna = zawody?.ogolna(zapisany ? null : wynikWyscigu(lista)) ?? [], ostatni = zawody && nrWyscigu + 1 >= zawody.kolejnosc.length;
    const zawodnik = (kto) => (kto === 'gracz' ? swiat : swiat.rywale.find((r) => r.auto === kto)), ja = ogolna.find((x) => x.kto === 'gracz');
    const html = lista.map(({ z, miejsce, gracz }) => wiersz('tr', gracz ? 'gracz' : '', [`<td>${miejsce}.</td>`, `<td>${kropka(z)}${nazwij(z)}</td>`, `<td>${z.meta ? zapisCzasu(z.meta) : T('jeszcze jedzie')}</td>`, `<td>${z.najlepszy ? zapisCzasu(z.najlepszy) : ''}</td>`])).join('');
    const plansze = zawody?.kolejnosc.slice(0, nrWyscigu + 1) ?? [], glowka = ostatni ? wiersz('tr', '', ['<th></th>', `<th>${T('Autko')}</th>`, ...plansze.map((n) => `<th>${T(TORY[n].nazwa)}</th>`), `<th>${T('Razem')}</th>`]) : wiersz('tr', '', ['<th></th>', `<th>${T('Autko')}</th>`, `<th>${T('Ten wyścig')}</th>`, `<th>${T('Razem')}</th>`]);
    const tabela = ogolna.map((x) => { const z = zawodnik(x.kto); return wiersz('tr', x.kto === 'gracz' ? 'gracz' : '', [`<td>${x.pozycja}.</td>`, `<td>${kropka(z)}${nazwij(z)}</td>`, ...(ostatni ? x.miejsca.map((q) => `<td>${q}.</td>`) : [`<td>+${x.ostatnio}</td>`]), `<td><b>${x.punkty}</b></td>`]); }).join('');
    const calosc = html + glowka + tabela; if (calosc === ostatniaTabela) return;
    ostatniaTabela = calosc; $('wyniki-lista').innerHTML = html; $('ogolna').hidden = !zawody; $('ogolna-naglowek').innerHTML = glowka; $('ogolna-lista').innerHTML = tabela; $('wyniki').classList.toggle('final', !!ostatni);
    wpisz('wyniki-tytul', ostatni ? (ja.pozycja === 1 ? T('Wygrywasz zawody!') : T('Koniec zawodów! {0}. miejsce', ja.pozycja)) : m === 1 ? T('Wygrywasz wyścig!') : T('Meta! {0}. miejsce', m));
    wpisz('wyniki-naglowek', zawody ? T('Wyścig {0} z {1}: {2}', nrWyscigu + 1, zawody.kolejnosc.length, T(TOR.nazwa)) : T(TOR.nazwa));
    $('jeszcze-raz').hidden = !!zawody; wpisz('nastepny-tor', T(ostatni ? 'Nowe zawody' : zawody ? 'Następny wyścig' : 'Następny tor'));
  }

  // Fizyka liczy się zawsze 60 razy na sekundę, niezależnie od szybkości komputera.
  const KROK = 1 / 60;
  let zapas = 0;
  function rusz(dt, wejscie) {
    if (czeka && (wejscie.gaz || wejscie.hamulec || wejscie.skret || wejscie.reczny)) czeka = false;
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
        if (z.rywal) continue; // komunikaty i brud na ekranie dotyczą tylko gracza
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
        if (!p.grunt && Math.abs(p.poslizg) > 0.28 && Math.abs(p.predkosc) > 15) efekty.dym(p);
      }
    }
    const { p } = swiat;
    ustawAuta(zapas / KROK, dt); rekwizyty.ustaw(swiat); pokazWyscig(swiat); efekty.aktualizuj(dt); platki.aktualizuj(swiat, dt); swiatlo.swCzas.value += dt;
    kam.aktualizuj(p, dt, wejscie.gaz || wejscie.hamulec); pokazStan(p);
    obrotomierz.aktualizuj(p, wejscie, dt); dzwiek.aktualizuj(swiat, obrotomierz.stan().obroty, wejscie.gaz);
    if (wejscie.gaz || !czeka && swiat.czas > 6) $('podpowiedz').hidden = true;
  }

  // Obraz: wygładzone krawędzie i delikatna poświata na jasnych miejscach.
  const cel = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1) });
  const obraz = new EffectComposer(renderer, cel);
  obraz.addPass(new RenderPass(scena, kamera));
  const poswiata = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.1, 0.4, 2.2);
  const wykonczenie = utworzWykonczenie(kamera); // cienie w zakamarkach i rozmycie ruchu przed poświatą, kolory na końcu
  obraz.addPass(wykonczenie.glebia); obraz.addPass(poswiata); obraz.addPass(new OutputPass()); obraz.addPass(wykonczenie.kolory);
  const rysuj = (dt = 1 / 60) => { wykonczenie.glebia.auta = modele.map((m) => m.auto); wykonczenie.glebia.dt = dt; wykonczenie.kolory.plansza(nazwaToru()); pylki.aktualizuj(dt, kamera, renderer.domElement.height); obraz.render(); };

  let poprzednio = 0, pauza = false, ostrosc = 2, wolno = 0; // ostrosc spada sama, gdy komputer nie nadąża
  function rozmiar() {
    const gestosc = Math.min(devicePixelRatio, wysoka ? ostrosc : ekranDotykowy() ? Math.min(1.5, ostrosc) : 1), w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(gestosc); renderer.setSize(w, h, false);
    obraz.setPixelRatio(gestosc); obraz.setSize(w, h);
    kamera.aspect = w / h; kamera.updateProjectionMatrix();
  }
  addEventListener('resize', rozmiar); rozmiar();

  // Autko i lakier gracza. Rywale jeżdżą w swoich kolorach, a gdy gracz weźmie ich kolor, biorą jego dawny.
  function pomaluj() {
    const moj = modele[0].opis.kolor; autko.userData.przemaluj(wybor.kolor, wybor.imie);
    for (const m of modele.slice(1)) { m.barwa = SKLAD.find((r) => r.auto === m.opis.auto).kolor === wybor.kolor ? moj : SKLAD.find((r) => r.auto === m.opis.auto).kolor; m.auto.userData.przemaluj(m.barwa); }
  }
  let zmieniam = false, nrWyscigu = 0, jezykToru = document.documentElement.lang; pomaluj();
  // Wczytuje planszę, jeśli jest inna niż obecna albo ma napisy w innym języku, i ustawia wyścig od nowa.
  const przejdz = async (nazwa) => {
    if (zmieniam) return;
    zmieniam = true; const jezyk = document.documentElement.lang;
    try {
      if (nazwa !== nazwaToru() || jezyk !== jezykToru) { $('ladowanie').classList.remove('gotowe'); await new Promise((r) => setTimeout(r, 30)); ustawTor(nazwa); await zbudujTor(); jezykToru = jezyk; }
      if (!zawody) losujRywali(); // w zawodach rywale są stali
      odNowa(); dzwiek.graj(TOR.muzyka); rysuj(); rekwizyty.poRozgrzewce(); $('ladowanie').classList.add('gotowe');
    } catch (blad) { console.error(blad); $('ladowanie-tekst').textContent = T('Nie udało się wczytać toru. Odśwież stronę.'); }
    zmieniam = false; poprzednio = performance.now();
  };
  // Zawody: kolejna plansza z listy. Szybki wyścig: losowa plansza, a powtórka dopiero po pięciu.
  const zacznijZawody = () => { losujRywali(); zawody = noweZawody(kolejka); pamiec.zapisz('kolejnosc', kolejka.join()); nrWyscigu = 0; return przejdz(kolejka[0]); };
  const nastepnaKolejka = () => { kolejka = nowaKolejnosc(PLANSZE, { dawna: kolejka, ostatnia: nazwaToru() }); };
  async function zacznijGre() {
    if (zmieniam) return;
    tytul.ukryj(); kamera.clearViewOffset(); obrotomierz.zmien(wybor.auto); podpowiedz(ster.tryb); $('podpowiedz').hidden = false;
    if (wybor.tryb === 'zawody') await zacznijZawody(); else { zawody = null; const n = wybor.plansza === 'losowa' ? losowe.wez() : wybor.plansza; losowe.byla(n); await przejdz(n); }
    plotno.focus();
  }
  async function naStroneTytulowa() {
    if (zmieniam) return;
    zamknijMenu(); zawody = null; tytul.pokaz(); nastepnaKolejka();
    if (!TOR.okrazenia) await przejdz(kolejka[0]); else { kolejka = [nazwaToru(), ...kolejka.filter((n) => n !== nazwaToru())]; odNowa(); } // zostaje przy obecnej planszy, żeby nie czekać na wczytanie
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
  const podpisy = []; // przyciski, których tekst zależy od ustawień, po zmianie języka podpisujemy od nowa
  for (const [id, co, nazwa] of [['muzyka', 'muzyka', 'Muzyka'], ['efekty', 'efekty', 'Efekty']]) {
    const podpisz = () => { $(id).textContent = T(`${nazwa}: ${dzwiek.wlaczone[co] ? 'wł.' : 'wył.'}`); };
    podpisz(); podpisy.push(podpisz); $(id).onclick = () => { dzwiek.przelacz(co); podpisz(); };
  }
  $('jeszcze-raz').onclick = () => { odNowa(); plotno.focus(); };
  plotno.addEventListener('pointerdown', (e) => { czeka = false; if (e.pointerType === 'touch') pelnyEkran(); });
  $('za-autkiem').onclick = kam.zaAutkiem;
  const podpiszJakosc = () => { $('jakosc').textContent = T(`Grafika: ${wysoka ? 'wysoka' : 'niska'}`); }; podpisy.push(podpiszJakosc); podpiszJakosc();
  const ustawJakosc = (tak) => {
    wysoka = tak; ostrosc = 2; wolno = 0; poswiata.enabled = wysoka; wykonczenie.jakosc(wysoka); pylki.wlacz(wysoka && !!TOR.swiatlo);
    podpiszJakosc();
    const { shadow } = kuchnia.slonce;
    shadow.mapSize.setScalar(wysoka ? 4096 : 1024); shadow.map?.dispose(); shadow.map = null;
    rozmiar();
  };
  $('jakosc').onclick = () => ustawJakosc(!wysoka);
  if (ekranDotykowy()) ustawJakosc(false); // telefony i tablety zaczynają od lżejszej grafiki

  // Na ekranie dotykowym przyciski z panelu chowają się w menu, a otwarte menu zatrzymuje wyścig.
  const menuOtwarte = () => document.body.classList.contains('menu-otwarte');
  function przestawMenu(tak) { document.body.classList.toggle('menu-otwarte', tak); $('menu').textContent = T(tak ? 'Graj' : 'Menu'); $('menu').setAttribute('aria-expanded', tak); ster.pusc(); }
  $('menu').onclick = () => przestawMenu(!menuOtwarte());
  $('od-nowa').onclick = () => { if (zawody && swiat.meta) return; zamknijMenu(); odNowa(); };

  // Klik w przycisk nie może zabierać klawiszy: spacja ma być hamulcem, nie kliknięciem.
  $('panel').addEventListener('click', () => { if (!naTytule()) plotno.focus(); });
  // Strona tytułowa: autko gracza stoi na starcie, a kamera powoli je okrąża.
  tytul = utworzTytul($, {
    wybor, lakiery: LAKIERY, auta: SKLAD.map((r) => ({ id: r.auto, nazwa: r.imie })), poziomy: Object.entries(POZIOMY).map(([id, p]) => ({ id, nazwa: p.nazwa })), plansze: PLANSZE.map((id) => ({ id, nazwa: TORY[id].nazwa })), start: zacznijGre,
    zmiana(co) {
      if (co !== 'jezyk') pamiec.zapisz(co, wybor[co]);
      if (co === 'auto') { kolejnosc(); pomaluj(); odNowa(); czeka = true; }
      if (co === 'kolor') pomaluj();
      if (co === 'imie') { clearTimeout(tablicaZa); tablicaZa = setTimeout(() => autko.userData.przemaluj(wybor.kolor, wybor.imie), 200); } // tablica rejestracyjna, po chwili bez pisania
      if (co === 'jezyk') { for (const p of podpisy) p(); podpowiedz(ster.tryb); swiat.imie = wybor.imie || T('Ty'); }
    },
  });
  let obrot = 0, tablicaZa;
  function kameraTytulowa(dt) {
    obrot += dt; const { x, y, z } = autko.position, a = swiat.p.kat + 0.62 + 0.5 * Math.sin(obrot * 0.22), w = innerWidth, h = innerHeight, d = { autobus: 12.2, kompakt: 8.4 }[wybor.auto] ?? 9.8;
    kamera.position.set(x + Math.sin(a) * d, y + 3.3 + 0.6 * Math.sin(obrot * 0.31), z + Math.cos(a) * d); kamera.lookAt(x, y + (wybor.auto === 'autobus' ? 2 : 1.3), z);
    if (kamera.fov !== 42) kamera.fov = 42; kamera.setViewOffset(w, h, -w * 0.2, 0, w, h); // autko po prawej, obok menu
  }
  rysuj(); rekwizyty.poRozgrzewce();
  if (wprost || naTest) plotno.focus(); else { tytul.pokaz(); odNowa(); czeka = true; }
  pokazWyscig(swiat); $('wyscig').hidden = false;
  $('panel').hidden = $('dotyk').hidden = $('menu').hidden = $('podpowiedz').hidden = $('licznik').hidden = false; $('ladowanie').classList.add('gotowe');
  if (naTest) window.test = { ster, nieprzetlumaczone, tytul, wybor, przejdz, kameraTytulowa, get zawody() { return zawody; }, renderer, kam, get autko() { return autko; }, rusz, dzwiek, rysuj, wykonczenie, modele, stan: () => swiat.p, swiat: () => swiat, THREE };
  else {
    poprzednio = performance.now();
    renderer.setAnimationLoop((teraz) => {
      const dt = Math.max(0, (teraz - poprzednio) / 1000); poprzednio = teraz;
      const stoi = wPionie() || (menuOtwarte() && ster.tryb === 'dotyk'); if (stoi !== pauza) { pauza = stoi; const c = dzwiek.kontekst(); if (c) stoi ? c.suspend() : c.resume(); }
      if (zmieniam) return;
      if (naTytule()) { ster.czytaj(); ustawAuta(1, dt); efekty.aktualizuj(dt); kameraTytulowa(dt); rysuj(dt); return; }
      if (stoi) { rysuj(dt); return; }
      rusz(dt, ster.czytaj()); rysuj(dt);
      // Poniżej 45 klatek na sekundę przez dłuższą chwilę: mniej pikseli, te same efekty.
      if ((wysoka || ekranDotykowy()) && dt < 0.25 && !document.hidden) { wolno = Math.max(0, wolno + (dt > 1 / 45 ? dt : -dt * 1.5)); if (wolno > 3 && ostrosc > 1 && devicePixelRatio > 1) { ostrosc = Math.min(ostrosc, devicePixelRatio) - 0.35; ostrosc = Math.max(1, ostrosc); wolno = 0; rozmiar(); } }
    });
  }
}

start().catch((blad) => {
  console.error(blad);
  $('ladowanie-tekst').textContent = T('Nie udało się uruchomić gry. Sprawdź, czy działa lokalny serwer i czy przeglądarka obsługuje WebGL 2.');
});
