// Driving in a can: the car sticks to the wall, and holding the turn makes a full upside-down loop.
import { lokalnie, dnoTunelu } from './track.js';
import { JAZDA } from './vehicle.js';

export const RURA = {
  skret: 46,      // how strongly steering pushes the car up the wall
  ciazenie: 17,   // how strongly it is pulled to the bottom
  tlumienie: 2.4,
  koniec: 24,     // this many cm before the exit the car returns to the bottom by itself
};
const DWA_PI = Math.PI * 2;
const doDna = (fi) => fi - Math.round(fi / DWA_PI) * DWA_PI; // angle from the nearest bottom, from -π to π

export function wjazdDoRury(p) {
  const t = p.pod, { lx, lz } = lokalnie(t, p.x, p.z), przod = Math.cos(p.kat - t.kat) >= 0 ? 1 : -1;
  if (Math.abs(lz) > t.b / 2 || Math.abs(lx) > t.r * 0.9) return;
  const v = p.vx * Math.sin(p.kat) + p.vz * Math.cos(p.kat);
  const fi = Math.asin((lx * przod) / t.r); p.rura = { t, przod, lz, v, fi, w: 0, petle: 0, wjazd: 0, prog: p.y - dnoTunelu(t, lz).h - t.r * (1 - Math.cos(fi)) }; // the entry grows from 0 to 1 and the step disappears, so that the car does not jump inside
}

export function krokRury(p, wejscie, dt, ciazenie, zglos) {
  const r = p.rura, { t } = r, { nach } = dnoTunelu(t, r.lz);
  if (wejscie.reczny && !(wejscie.hamulec && r.v > 0)) r.v -= Math.sign(r.v) * Math.min(Math.abs(r.v), JAZDA.reczny.hamowanie * dt);
  else if (wejscie.hamulec) r.v = r.v > 0 ? Math.max(0, r.v - JAZDA.hamowanie * dt) : Math.max(-JAZDA.maksWstecz, r.v - JAZDA.przyspieszenie * 0.6 * dt);
  else if (wejscie.gaz) r.v += JAZDA.przyspieszenie * (1 - (Math.max(0, r.v) / JAZDA.maksPredkosc) ** 2) * dt;
  else r.v -= Math.sign(r.v) * Math.min(Math.abs(r.v), JAZDA.opor * dt);
  r.v -= ciazenie * 0.35 * nach * r.przod * dt;
  r.lz += r.v * r.przod * dt;

  const doWylotu = t.b / 2 - r.lz * r.przod * Math.sign(r.v || 1), blisko = doWylotu < RURA.koniec;
  const rozped = Math.min(1, Math.abs(r.v) / 55);
  if (!blisko) r.w += wejscie.skret * RURA.skret * rozped * dt;
  r.w -= RURA.ciazenie * Math.sin(r.fi) * (blisko ? 0.5 : 1) * dt;
  r.w *= Math.exp(-(blisko ? 9 : RURA.tlumienie) * dt);
  r.w = Math.max(-10, Math.min(10, r.w)); r.fi += r.w * dt;
  if (blisko) { const reszta = doDna(r.fi); r.fi -= reszta * Math.min(1, 11 * dt); }
  const petle = Math.floor((Math.abs(r.fi) + 0.5) / DWA_PI); if (petle > r.petle) { r.petle = petle; zglos('petla', { ile: petle }); }

  const os = t.kat + (r.przod > 0 ? 0 : Math.PI), sx = Math.sin(os), sz = Math.cos(os);
  let bok = t.r * Math.sin(r.fi);
  const poza = Math.abs(r.lz) > t.b / 2, dno = dnoTunelu(t, r.lz).h, nad = t.r * (1 - Math.cos(r.fi));
  r.wjazd = Math.min(1, r.wjazd + 6 * dt); r.prog *= Math.exp(-12 * dt);
  if (poza) bok = Math.max(-4.4, Math.min(4.4, bok));
  p.x = t.x + Math.sin(t.kat) * r.lz + sz * bok; p.z = t.z + Math.cos(t.kat) * r.lz - sx * bok; p.y = dno + nad + r.prog;
  r.osX = p.x - sz * bok; r.osZ = p.z + sx * bok; r.dno = dno; // middle of the can, the camera follows it
  p.kat += Math.atan2(Math.sin(os - p.kat), Math.cos(os - p.kat)) * Math.min(1, 12 * dt);
  p.vx = sx * r.v; p.vz = sz * r.v; p.predkosc = r.v; p.obrot = 0; p.poslizg = 0; p.grunt = null; p.hamuje = wejscie.hamulec > 0 && r.v > 1;
  p.kola += (wejscie.skret * JAZDA.maksSkret - p.kola) * Math.min(1, 10 * dt); p.wstrzas = 0;
  p.beczka = doDna(r.fi) * r.wjazd; p.pochyl += (Math.atan(nach * r.przod) - p.pochyl) * Math.min(1, 12 * dt);
  p.wznosi = nach * r.przod * r.v;
  if (!poza) return;
  p.rura = null; // exit: from the bottom it drives on, higher up it flies and lands on its wheels
  if (nad > 0.7) { p.wLocie = true; p.odbicie = p.y; p.vy = 0; }
}
