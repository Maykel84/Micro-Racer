// Car physics, no drawing. Units: centimetres, seconds, radians.
// kat = 0 means driving towards +z. A positive turn is a left turn.

export const JAZDA = {
  maksPredkosc: 92,
  maksWstecz: 28,
  przyspieszenie: 78,
  hamowanie: 170,
  opor: 22,            // slowing down after releasing the throttle
  przyczepnosc: 202,   // smaller = more slide
  zakret: 0.86,        // at high speed: what share of the grip a full turn takes
  poslizg: 1.05,       // how far steering exceeds the grip (1 = no slide)
  maksPoslizg: 0.6,    // angle at which the car stops turning any further
  maksSkret: 0.32,     // wheel angle at medium speed
  skretManewr: 0.6,    // and when manoeuvring, so that you can turn round between objects
  szybkoscSkretu: 3.4, // how fast the wheels turn
  szybkoscPowrotu: 6,  // and how fast they straighten
  rozstawOsi: 4.74,
  // Handbrake: straight ahead it locks the rear wheels and brakes at once. In a turn the rear lets go first and the car drifts, keeping most of its speed
  // (wDrifcie, strata: what the slide takes). Held longer than naDrift seconds it stops the car there too, also with the throttle pressed.
  reczny: { hamowanie: 105, wDrifcie: 6, naDrift: 0.7, narasta: 0.4, strata: 0.18, przyczepnosc: 0.4, poslizg: 2, maksPoslizg: 1.05 },
  // Oil: the car spins by itself. With space held the steering works harder and the spin dies down faster.
  // Soap is like driving on ice: about 75% of the oil slide, but only on the spill and a moment after it.
  mydlo: { czas: 0.35, naped: 0.48, znos: 1.2, bez: { skret: 3.6, tlumienie: 1, przyczepnosc: 0.17 }, zeSpacja: { skret: 9, tlumienie: 2.9, przyczepnosc: 0.36 } },
  olej: { czas: 3, szarpniecie: 3, bez: { skret: 2.2, tlumienie: 0.3, przyczepnosc: 0.06 }, zeSpacja: { skret: 11, tlumienie: 2.6, przyczepnosc: 0.24 } },
};

const ZWYKLA = { przyczepnosc: 1, opor: 0, drgania: 0 };
const ogranicz = (v, a, b) => Math.min(b, Math.max(a, v));
const doCelu = (v, cel, krok) => v + ogranicz(cel - v, -krok, krok);

export const nowyPojazd = ({ x, z, kat, y = 0 }) => ({
  x, z, kat, vx: 0, vz: 0, obrot: 0, kola: 0, predkosc: 0, poslizg: 0, hamuje: false, recznyOd: 0, blokada: 0, // seconds with the handbrake on and how firmly it holds the wheels (0-1)
  y, vy: 0, wLocie: false, pochyl: 0, // height above the worktop and slope on the jump
  rura: null, beczka: 0, // driving on the can wall and rotation around the driving axis
  olej: 0, mydlo: 0, nietykalny: 0, stopione: 0, odporny: 0, poOwocu: 0, pasta: 0, potracony: 0, // how many seconds it stands with melted wheels and how long the burner cannot hurt it afterwards
   wstrzas: 0, upadek: null,
});

export function krokPojazdu(p, wejscie, dt, grunt = ZWYKLA, u = JAZDA) {
  if (p.wLocie) { // in the air the wheels do nothing
    p.x += p.vx * dt; p.z += p.vz * dt; p.kat += p.obrot * dt; p.hamuje = false; p.recznyOd = p.blokada = 0;
    return;
  }
  const sx = Math.sin(p.kat), sz = Math.cos(p.kat);
  let przod = p.vx * sx + p.vz * sz;   // forward speed
  let bok = p.vx * sz - p.vz * sx;     // sideways speed (positive = to the left)
  const lod = !(p.olej > 0) && p.mydlo > 0, slizga = lod ? u.mydlo : u.olej, olej = (lod || p.olej > 0) && (wejscie.reczny ? slizga.zeSpacja : slizga.bez);
  const reczny = !olej && wejscie.reczny && u.reczny;
  const drift = reczny && (Math.abs(wejscie.skret) > 0.12 || Math.abs(p.poslizg) > 0.12);
  p.recznyOd = reczny ? p.recznyOd + dt : 0;
  p.blokada = !reczny ? 0 : drift ? ogranicz((p.recznyOd - reczny.naDrift) / reczny.narasta, 0, 1) : 1;
  const chwyt = u.przyczepnosc * (grunt.trzyma ?? 1) * (lod ? 1 : grunt.przyczepnosc) * (olej ? olej.przyczepnosc : 1) * (p.potracony > 0 ? 0.3 : 1); // after a collision the tyres let go for a moment
  p.potracony = Math.max(0, p.potracony - dt);
  const naped = olej ? (lod ? u.mydlo.naped : 0.3) : Math.min(1, 0.35 + grunt.przyczepnosc * 0.65); // on a slippery surface the wheels spin

  // Throttle, brake, reverse.
  p.hamuje = (wejscie.hamulec > 0 && przod > 1) || !!reczny;
  if (p.blokada > 0 && !(wejscie.hamulec && przod > 1)) przod = doCelu(przod, 0, u.opor * naped * dt); // locked wheels do not drive
  else if (wejscie.hamulec && przod > 1) przod = Math.max(0, przod - u.hamowanie * naped * dt);
  else if (wejscie.hamulec) przod = Math.max(-u.maksWstecz, przod - u.przyspieszenie * 0.6 * naped * dt);
  else if (wejscie.gaz) przod = przod < 0 ? przod + u.hamowanie * naped * dt : przod + u.przyspieszenie * naped * (1 - (przod / (u.maksPredkosc * (grunt.szybko ?? 1))) ** 2) * dt;
  else przod = doCelu(przod, 0, u.opor * (drift ? 0.3 : 1) * naped * dt);
  if (reczny) przod = doCelu(przod, 0, (reczny.wDrifcie + (reczny.hamowanie - reczny.wDrifcie) * p.blokada) * naped * dt);
  const gesto = Math.exp(-grunt.opor * dt); // water and gravel slow it down
  przod *= gesto; bok *= gesto;

  // The faster, the less the wheels turn. So a short key press makes a small move, not a full bend at once.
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
    // Turning. At high speed it is limited by grip, with a small margin for sliding.
    let cel = (przod * Math.tan(p.kola)) / u.rozstawOsi;
    const limit = (chwyt * (reczny || u).poslizg) / Math.max(v, 1);
    cel = ogranicz(cel, -limit, limit);
    // The larger the slide, the weaker any further turn. Counter-steering works fully.
    if (cel * p.poslizg < 0) cel *= Math.max(0, 1 - Math.abs(p.poslizg) / (reczny || u).maksPoslizg);
    cel += grunt.drgania * Math.min(1, v / 40) * Math.sin(p.x * 1.7) * Math.cos(p.z * 2.3);
    p.obrot += (cel - p.obrot) * Math.min(1, (p.potracony > 0 ? 4 : 14) * dt * Math.max(0.35, grunt.przyczepnosc));
  }
  p.kat += p.obrot * dt;

  // Tyres brake sideways movement. A slide also takes some speed.
  const bylo = Math.abs(bok), tarcie = chwyt * (reczny ? reczny.przyczepnosc + 0.35 * p.blokada : 1) * dt;
  bok = doCelu(bok, 0, tarcie);
  if (bylo > tarcie && !olej) przod -= Math.sign(przod) * Math.min(Math.abs(przod), bylo * (reczny ? reczny.strata : 0.55) * dt);

  p.vx = sx * przod + sz * bok; p.vz = sz * przod - sx * bok;
  p.x += p.vx * dt; p.z += p.vz * dt;
  p.predkosc = przod;
  p.wstrzas = grunt.drgania * Math.min(1, v / 50);
}
