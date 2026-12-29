// Flowers that fell out of a vase. Each is a flexible stem of four points: the car pushes and bends it, and driving over the head squashes it.
import { KOLIZJE, naPoziomie, podpora, dnoPod } from './track.js';
import { styk } from './obstacles.js';

export const KWIAT = { ile: 7, wezlow: 4, odcinek: 2.7, glowka: 1.5, lodyga: 0.35, tarcie: 7, sprezysty: 0.018, plastyczny: 4, opor: 0.9, przygnieciony: 0.45 };

// The bouquet flies out of vase r in the direction in which it fell.
export function wysypKwiaty(r) {
  return Array.from({ length: KWIAT.ile }, (_, i) => {
    const rozrzut = (i / (KWIAT.ile - 1) - 0.5) * 1.1, kat = r.kierunek + rozrzut, v = 35 + 65 * ((i * 7) % 5) / 4, w = [];
    for (let k = 0; k < KWIAT.wezlow; k++) { const d = 5 + k * KWIAT.odcinek, x = r.x + Math.sin(kat) * d, z = r.z + Math.cos(kat) * d; w.push({ x, z, vx: Math.sin(kat) * v, vz: Math.cos(kat) * v, dotyka: false }); } // the last point is the head
    return { w, y: r.y + 4, vy: 20, zgiecia: [0, 0], zgniot: 0, kolor: (i + (r.kolor ?? 0)) % 5, nr: i, spi: false };
  });
}

const zgiecie = (a, b, c) => { const k = Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z); return Math.atan2(Math.sin(k), Math.cos(k)); };

// ciala: car wheels, balls of yarn and the robot. Returns the car that has just driven over a head, or null.
export function krokKwiatu(f, ciala, dt) {
  const { w } = f, srodek = w[1]; let najechal = null, dotyk = false;
  const blisko = ciala.filter((c) => Math.abs((c.p?.y ?? c.y) - f.y) < 4 && Math.hypot(c.x - srodek.x, c.z - srodek.z) < c.r + 10);
  if (f.spi && !blisko.length) { f.zgniot += (Math.min(f.zgniot, KWIAT.przygnieciony) - f.zgniot) * 0.1; return null; }
  let nad = false;
  w.forEach((o, i) => {
    const r = i === w.length - 1 ? KWIAT.glowka : KWIAT.lodyga; let dotyka = false;
    for (const c of blisko) {
      const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz) || 1, wejscie = c.r + r - d; if (wejscie <= 0) continue;
      dotyka = dotyk = true; const v = Math.hypot(c.vx, c.vz), pod = wejscie > r + 0.3; // deeper means it is already under the wheels
      const lekko = Math.min(1, 26 / (v + 1)), ile = pod ? 0.04 : 0.45 * lekko; // a slow car pushes, a fast one drives over
      o.x += (dx / d) * wejscie * ile; o.z += (dz / d) * wejscie * ile;
      const niesie = pod ? 0.04 : 0.24 * lekko; o.vx += (c.vx - o.vx) * niesie; o.vz += (c.vz - o.vz) * niesie; // the car drags the flower along, but a fast one drives over it
      if (c.p) { const op = Math.exp(-KWIAT.opor * dt * (r > 1 ? 1 : 0.4)); c.p.vx *= op; c.p.vz *= op; }
      if (r > 1 && pod) { nad = true; if (!o.dotyka && c.p && v > 15) najechal = c.p; }
    }
    if (r > 1) o.dotyka = nad; else o.dotyka = dotyka;
  });
  f.zgniot += ((nad ? 1 : Math.min(f.zgniot, KWIAT.przygnieciony)) - f.zgniot) * Math.min(1, (nad ? 30 : 3) * dt);
  const t = Math.exp(-KWIAT.tarcie * dt); let ruch = 0;
  for (const o of w) { const x = o.x, z = o.z; o.sx = x; o.sz = z; o.x += o.vx * dt; o.z += o.vz * dt; o.vx *= t; o.vz *= t; }
  // The stem keeps its length and straightens a little. Bent hard, it remembers its new shape.
  for (let k = 0; k < 4; k++) {
    for (let i = 1; i < w.length - 1; i++) {
      const j = i - 1, z = zgiecie(w[j], w[i], w[i + 1]), brak = f.zgiecia[j] - z, roznica = Math.atan2(Math.sin(brak), Math.cos(brak));
      if (!k && Math.abs(roznica) > 0.35) f.zgiecia[j] = Math.max(-1.3, Math.min(1.3, f.zgiecia[j] - roznica * Math.min(1, KWIAT.plastyczny * dt)));
      const kat = roznica * KWIAT.sprezysty, b = w[i], c = w[i + 1], co = Math.cos(kat), si = Math.sin(kat), dx = c.x - b.x, dz = c.z - b.z; c.x = b.x + dx * co + dz * si; c.z = b.z - dx * si + dz * co;
    }
    for (let i = 1; i < w.length; i++) { const a = w[i - 1], b = w[i], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, e = ((d - KWIAT.odcinek) / d) * 0.5; a.x += dx * e; a.z += dz * e; b.x -= dx * e; b.z -= dz * e; }
  }
  for (const [i, o] of w.entries()) {
    const kulka = { x: o.x, z: o.z, y: f.y, r: i === w.length - 1 ? 1 : 0.3 };
    for (const k of KOLIZJE) { if (k.typ === 'mebel' || (k.r ? Math.abs(k.x - o.x) > k.r + 2 : Math.abs(k.x - o.x) + Math.abs(k.z - o.z) > k.a + k.b + 3) || !naPoziomie(k, f.y + 0.5, o.x, o.z)) continue; const s = styk(kulka, k, kulka.r); if (s.wejscie > 0) { o.x += s.nx * s.wejscie; o.z += s.nz * s.wejscie; kulka.x = o.x; kulka.z = o.z; } }
    const q = 0.75; o.vx += ((o.x - o.sx) / dt - o.vx) * q * 0.5; o.vz += ((o.z - o.sz) / dt - o.vz) * q * 0.5; const v = Math.hypot(o.vx, o.vz); if (v > 110) { o.vx *= 110 / v; o.vz *= 110 / v; } ruch = Math.max(ruch, v);
  }
  const h = podpora(srodek.x, srodek.z, f.y + 0.5)?.h ?? dnoPod(srodek.x, srodek.z); // pushed off the furniture, it falls lower
  if (f.y > h + 0.05) { f.vy -= 180 * dt; f.y = Math.max(h, f.y + f.vy * dt); } else { f.y = h; f.vy = 0; }
  f.spi = !dotyk && ruch < 1.5 && f.y === h && !nad;
  return najechal;
}
