// The physics follows the ground under the two axles. The drawn car also has a nose, a tail and a belly, so where a slope begins
// they would sink into it. This works out how much to lift the front and the rear of the drawn car. It changes nothing in the driving.
import { TOR, POWIERZCHNIE, lokalnie, podpora } from './track.js';
import { torKolejki } from './toys.js';

const OS = 2.4, NOS = 4.05, NAJWIECEJ = 1.4; // axle and bumper distance from the middle; anything higher is a wall, not a slope
const gladko = (t) => { const q = Math.max(0, Math.min(1, t)); return q * q * (3 - 2 * q); };

// Rails lying on the floor, sorted into squares, so that only the nearest ones are checked.
const KRATKA = 6, siatki = new WeakMap();
function szynyObok(x, z) {
  let s = siatki.get(TOR);
  if (!s) {
    siatki.set(TOR, s = new Map());
    TOR.kolej.forEach((_, nr) => { for (const p of torKolejki(nr).p) if (p.y < 0.9) { const k = `${Math.round(p.x / KRATKA)},${Math.round(p.z / KRATKA)}`; if (!s.has(k)) s.set(k, []); s.get(k).push(p); } });
  }
  let d = 99; const a = Math.round(x / KRATKA), b = Math.round(z / KRATKA);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of s.get(`${a + i},${b + j}`) ?? []) d = Math.min(d, Math.hypot(p.x - x, p.z - z));
  return d;
}

// Low things you drive over that are not part of the ground: rails, cables, the hob, a towel, the seat of the rowing machine.
function niskie(x, z, y, s) {
  let h = 0;
  if (TOR.kolej && y < 1.2) h = 1.02 * gladko((5.2 - szynyObok(x, z)) / 1.8);
  for (const [x0, z0, x1, z1, yk] of TOR.kable ?? []) {
    if (Math.abs(y - yk) > 1.5) continue;
    const ax = x1 - x0, az = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * ax + (z - z0) * az) / (ax * ax + az * az)));
    h = Math.max(h, 0.8 * gladko((2 - Math.hypot(x0 + ax * t - x, z0 + az * t - z)) / 1.6));
  }
  const k = TOR.kuchenka; if (k && Math.abs(y) < 0.5 && z > 2 && z < 68) h = Math.max(h, 0.24 * gladko(Math.min(x - k.x0, k.x1 - x) / 2));
  const r = TOR.plamy?.find((p) => p.typ === 'recznik'); if (r && Math.abs(y - r.y) < 1) h = Math.max(h, 0.48 * gladko((r.rz + 1 - Math.abs(z - r.z)) / 2) * gladko((22 - Math.abs(x - r.x)) / 2));
  for (const t of POWIERZCHNIE) { // the round edge of a pipe: a car that enters it beside the middle climbs onto the rim
    if (t.typ !== 'tunel') continue; const { lx, lz } = lokalnie(t, x, z), przed = Math.abs(lz) - t.b / 2, bok = Math.abs(lx) + 1.9;
    if (przed < 5 && przed > -6 && bok < t.r && Math.abs(y - t.y) < 6) h = Math.max(h, (t.r - Math.sqrt(t.r * t.r - bok * bok) - 0.25) * gladko((5 - przed) / 4));
  }
  const f = TOR.siodelko, o = s.niespodzianki?.siodelko; if (f && o && Math.abs(y - f.y) < 1.5) h = Math.max(h, 0.8 * gladko((f.a / 2 + 1.8 - Math.abs(x - f.x)) / 1) * gladko((f.b / 2 + 1 - Math.abs(z - o.z)) / 2));
  return h;
}

// Lift in cm at the front and rear axle.
export function uniesienie(p, s) {
  if (p.rura || p.petla || p.upadek || p.rekaw) return [0, 0];
  const sx = Math.sin(p.kat), sz = Math.cos(p.kat), spad = Math.tan(p.pochyl);
  const brak = (o) => {
    const x = p.x + sx * o, z = p.z + sz * o, y = p.y + spad * o, h = podpora(x, z, Math.max(y, p.y) + 0.6)?.h ?? -99, b = Math.max(h, y) + niskie(x, z, h > -90 ? h : y, s) - y;
    return b > 0 && b < NAJWIECEJ + 0.8 ? Math.min(b, NAJWIECEJ) : 0;
  };
  let przod = brak(OS), tyl = brak(-OS);
  const srodek = brak(0) - 0.35 - (przod + tyl) / 2; if (srodek > 0) { przod += srodek; tyl += srodek; } // the belly is a little above the ground
  const r = NOS / OS, w = (a, b) => (a * (1 + r) + b * (1 - r)) / 2; // lift of the bumper when the axles are lifted by a and b
  const nos = brak(NOS) - 0.05 - w(przod, tyl); if (nos > 0) przod += (nos * 2) / (1 + r);
  const ogon = brak(-NOS) - 0.05 - w(tyl, przod); if (ogon > 0) tyl += (ogon * 2) / (1 + r);
  return [przod, tyl];
}
export const ROZSTAW = OS * 2;
