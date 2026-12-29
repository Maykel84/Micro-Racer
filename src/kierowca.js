// Kierowca sterowany przez komputer: patrzy na trasę przed sobą i zwalnia przed zakrętami.
// brawura 1 = jedzie na granicy przyczepności. tempo = część największej prędkości autka, zakrety = część bezpiecznej prędkości na łukach.
import { TRASA, najblizszyPunkt, celPrzyPuszkach } from './tor.js';
import { JAZDA } from './pojazd.js';

const kat = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function kierowca(brawura = 0.8, tempo = 1, zakrety = tempo) {
  let stoi = 0, cofa = 0, nr = null, zgubiony = 0;
  // dokad = punkt, do którego jedzie zamiast po trasie. zwolnij = chwilowy mnożnik prędkości. pas = o ile cm w bok od środka toru jedzie. blad = pomyłka, którą właśnie popełnia.
  return (p, dt, { pas = 0, blad = null, zwolnij = 1, dokad = null } = {}) => {
    const n = TRASA.length, wprzod = (a, b) => (b - a + n) % n;
    let tu = najblizszyPunkt(p.x, p.z, p.y).nr;
    if (nr !== null && Math.min(wprzod(nr, tu), wprzod(tu, nr)) > 40 && !p.upadek && stoi < 0.3 && !p.nietykalny && zgubiony < 2.5) { tu = nr; zgubiony += dt; } // nie przeskakuje na sąsiednią nitkę, chyba że zgubił swoją na dłużej
    else zgubiony = 0;
    nr = tu;
    const v = Math.max(0, p.predkosc), t = TRASA[(tu + Math.round((6 + v * 0.17) / 1.5)) % n];
    const cel = dokad ?? celPrzyPuszkach(pas && !t.puszka ? { ...t, x: t.x + Math.cos(t.kat) * pas, z: t.z - Math.sin(t.kat) * pas } : t, p);
    const e = kat(Math.atan2(cel.x - p.x, cel.z - p.z) - p.kat);
    let limit = JAZDA.maksPredkosc * 2; // z jaką prędkością wolno tu jechać, żeby zdążyć zwolnić
    for (let k = 0; k < 50; k += 2) {
      const d = Math.abs(kat(TRASA[(tu + k + 8) % n].kat - TRASA[(tu + k) % n].kat)) / 12;
      limit = Math.min(limit, Math.sqrt((170 * brawura) / Math.max(d, 0.001) + 2 * 90 * k * 1.5));
    }
    if (tempo < 1) limit = Math.min((blad === 'zaSzybko' ? JAZDA.maksPredkosc : limit * zakrety) * Math.min(1, zwolnij), JAZDA.maksPredkosc * Math.min(1, tempo * zwolnij));
    if (Math.abs(e) > 1.1) limit = Math.min(limit, Math.abs(e) > 1.8 ? 22 : 34); // cel jest z boku albo z tyłu: zwalnia i zawraca, zamiast krążyć
    stoi = !p.upadek && Math.abs(p.predkosc) < 6 ? stoi + dt : 0;
    if (stoi > 0.8) { cofa = 0.7; stoi = 0; }
    if ((cofa -= dt) > 0) return { gaz: 0, hamulec: 1, skret: 0, reczny: 0 };
    let skret = Math.max(-1, Math.min(1, e * 3.2));
    if (blad === 'gapiSie') skret = 0;
    if (blad === 'wLewo') skret = 0.7; else if (blad === 'wPrawo') skret = -0.7;
    return { gaz: v < limit && blad !== 'zwalnia' ? 1 : 0, hamulec: v > limit + 6 ? 1 : 0, reczny: 0, skret };
  };
}
