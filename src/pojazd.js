// Fizyka autka, bez rysowania. Jednostki: centymetry, sekundy, radiany.
// kat = 0 oznacza jazdę w stronę +z. Dodatni skręt to skręt w lewo.

export const JAZDA = {
  maksPredkosc: 92,
  maksWstecz: 28,
  przyspieszenie: 78,
  hamowanie: 170,
  opor: 22,            // zwalnianie po puszczeniu gazu
  przyczepnosc: 202,   // mniejsza = więcej poślizgu
  zakret: 0.86,        // przy dużej prędkości: jaką część przyczepności bierze pełny skręt
  poslizg: 1.05,       // jak mocno skręt przekracza przyczepność (1 = bez poślizgu)
  maksPoslizg: 0.6,    // kąt, przy którym autko przestaje się dalej obracać
  maksSkret: 0.32,     // wychylenie kół przy średniej prędkości
  skretManewr: 0.6,    // i przy manewrowaniu, żeby dało się zawrócić między przedmiotami
  szybkoscSkretu: 3.4, // jak szybko koła się wychylają
  szybkoscPowrotu: 6,  // i jak szybko się prostują
  rozstawOsi: 4.74,
  // Hamulec ręczny: tył traci przyczepność i autko wchodzi w drift.
  reczny: { hamowanie: 34, przyczepnosc: 0.42, poslizg: 2.1, maksPoslizg: 1.2 },
  // Olej: autkiem kręci samo. Ze spacją kierownica działa mocniej i obrót szybciej gaśnie.
  // Mydło to jazda jak po lodzie: około 75% poślizgu z oleju, ale tylko na plamie i chwilę za nią.
  mydlo: { czas: 0.35, naped: 0.48, znos: 1.2, bez: { skret: 3.6, tlumienie: 1, przyczepnosc: 0.17 }, zeSpacja: { skret: 9, tlumienie: 2.9, przyczepnosc: 0.36 } },
  olej: { czas: 3, szarpniecie: 3, bez: { skret: 2.2, tlumienie: 0.3, przyczepnosc: 0.06 }, zeSpacja: { skret: 11, tlumienie: 2.6, przyczepnosc: 0.24 } },
};

const ZWYKLA = { przyczepnosc: 1, opor: 0, drgania: 0 };
const ogranicz = (v, a, b) => Math.min(b, Math.max(a, v));
const doCelu = (v, cel, krok) => v + ogranicz(cel - v, -krok, krok);

export const nowyPojazd = ({ x, z, kat, y = 0 }) => ({
  x, z, kat, vx: 0, vz: 0, obrot: 0, kola: 0, predkosc: 0, poslizg: 0, hamuje: false,
  y, vy: 0, wLocie: false, pochyl: 0, // wysokość nad blatem i pochylenie na wyskoczni
  rura: null, beczka: 0, // jazda po ściance puszki i obrót wokół osi jazdy
  olej: 0, mydlo: 0, nietykalny: 0, stopione: 0, odporny: 0, poOwocu: 0, pasta: 0, potracony: 0, // ile sekund stoi ze stopionymi kołami i jak długo palnik mu potem nic nie zrobi
   wstrzas: 0, upadek: null,
});

export function krokPojazdu(p, wejscie, dt, grunt = ZWYKLA, u = JAZDA) {
  if (p.wLocie) { // w powietrzu koła nic nie dają
    p.x += p.vx * dt; p.z += p.vz * dt; p.kat += p.obrot * dt; p.hamuje = false;
    return;
  }
  const sx = Math.sin(p.kat), sz = Math.cos(p.kat);
  let przod = p.vx * sx + p.vz * sz;   // prędkość do przodu
  let bok = p.vx * sz - p.vz * sx;     // prędkość w bok (dodatnia = w lewo)
  const lod = !(p.olej > 0) && p.mydlo > 0, slizga = lod ? u.mydlo : u.olej, olej = (lod || p.olej > 0) && (wejscie.reczny ? slizga.zeSpacja : slizga.bez);
  const reczny = !olej && wejscie.reczny && Math.abs(przod) > 6 && u.reczny;
  const chwyt = u.przyczepnosc * (grunt.trzyma ?? 1) * (lod ? 1 : grunt.przyczepnosc) * (olej ? olej.przyczepnosc : 1) * (p.potracony > 0 ? 0.3 : 1); // po zderzeniu opony na chwilę puszczają
  p.potracony = Math.max(0, p.potracony - dt);
  const naped = olej ? (lod ? u.mydlo.naped : 0.3) : Math.min(1, 0.35 + grunt.przyczepnosc * 0.65); // na śliskim koła buksują

  // Gaz, hamulec, wsteczny.
  p.hamuje = (wejscie.hamulec > 0 && przod > 1) || !!reczny;
  if (wejscie.hamulec && przod > 1) przod = Math.max(0, przod - u.hamowanie * naped * dt);
  else if (wejscie.hamulec) przod = Math.max(-u.maksWstecz, przod - u.przyspieszenie * 0.6 * naped * dt);
  else if (wejscie.gaz) przod = przod < 0 ? przod + u.hamowanie * naped * dt : przod + u.przyspieszenie * naped * (1 - (przod / (u.maksPredkosc * (grunt.szybko ?? 1))) ** 2) * dt;
  else przod = doCelu(przod, 0, u.opor * naped * dt);
  if (reczny) przod = doCelu(przod, 0, reczny.hamowanie * dt);
  const gesto = Math.exp(-grunt.opor * dt); // woda i żwir spowalniają
  przod *= gesto; bok *= gesto;

  // Im szybciej, tym mniej skręcają koła. Dzięki temu krótkie dotknięcie klawisza daje mały ruch, a nie od razu pełny zakręt.
  const v = Math.hypot(przod, bok);
  const manewr = u.maksSkret + (u.skretManewr - u.maksSkret) * ogranicz((42 - v) / 28, 0, 1);
  const maks = reczny || olej ? u.maksSkret : Math.min(manewr, Math.atan((u.przyczepnosc * (grunt.trzyma ?? 1) * u.zakret * u.rozstawOsi) / Math.max(v, 1) ** 2));
  const celKol = wejscie.skret * maks * (grunt.sztywno ?? 1), prostuje = celKol * p.kola <= 0 || Math.abs(celKol) < Math.abs(p.kola);
  p.kola = doCelu(p.kola, celKol, (prostuje ? u.szybkoscPowrotu : u.szybkoscSkretu) * maks * dt);
  p.poslizg = v > 8 ? Math.atan2(bok, Math.abs(przod)) : 0;

  if (olej) {
    p.obrot += (wejscie.skret * olej.skret * Math.min(1, v / 25) + (lod ? u.mydlo.znos : 2.2) * Math.sin(p.x * 0.09 + p.z * 0.07)) * dt;
    p.obrot *= Math.exp(-olej.tlumienie * dt);
  } else {
    // Skręt. Przy dużej prędkości ogranicza go przyczepność, z małym zapasem na poślizg.
    let cel = (przod * Math.tan(p.kola)) / u.rozstawOsi;
    const limit = (chwyt * (reczny || u).poslizg) / Math.max(v, 1);
    cel = ogranicz(cel, -limit, limit);
    // Im większy poślizg, tym słabszy dalszy obrót. Kontra działa w pełni.
    if (cel * p.poslizg < 0) cel *= Math.max(0, 1 - Math.abs(p.poslizg) / (reczny || u).maksPoslizg);
    cel += grunt.drgania * Math.min(1, v / 40) * Math.sin(p.x * 1.7) * Math.cos(p.z * 2.3);
    p.obrot += (cel - p.obrot) * Math.min(1, (p.potracony > 0 ? 4 : 14) * dt * Math.max(0.35, grunt.przyczepnosc));
  }
  p.kat += p.obrot * dt;

  // Opony hamują ruch w bok. Poślizg zabiera też trochę prędkości.
  const bylo = Math.abs(bok), tarcie = chwyt * (reczny ? reczny.przyczepnosc : 1) * dt;
  bok = doCelu(bok, 0, tarcie);
  if (bylo > tarcie && !olej) przod -= Math.sign(przod) * Math.min(Math.abs(przod), bylo * 0.55 * dt);

  p.vx = sx * przod + sz * bok; p.vz = sz * przod - sx * bok;
  p.x += p.vx * dt; p.z += p.vz * dt;
  p.predkosc = przod;
  p.wstrzas = grunt.drgania * Math.min(1, v / 50);
}
