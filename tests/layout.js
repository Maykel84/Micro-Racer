// Checks the layout of a large track: nothing stands on the route, everything has furniture under it, and how much room there is above the car.
import { ustawTor, TOR, TRASA, KOLIZJE, PLAMY, REKWIZYTY, POWIERZCHNIE, podpora, lokalnie } from '../src/track.js';
ustawTor(process.argv[2] ?? 'kuchnia');
let bledy = 0; const zle = (...a) => { bledy++; console.log('FAIL', ...a); };
for (const k of KOLIZJE.filter((w) => w.r && w.r !== 1.5)) {
  let min = 99, g = null; for (const p of TRASA) if (Math.abs(p.y - k.y) < 10) { const d = Math.hypot(p.x - k.x, p.z - k.z) - k.r - p.pol; if (d < min) { min = d; g = p; } }
  if (k.celowo) { const bok = TRASA.filter((p) => Math.abs(p.y - k.y) < 10 && Math.hypot(p.x - k.x, p.z - k.z) < k.r + p.pol + 2).reduce((m, p) => Math.min(m, Math.hypot(p.x - k.x, p.z - k.z) - k.r + p.pol), 99); if (bok < 15) zle('too tight', k.x, k.z, bok.toFixed(1)); continue; } // slalom: 15 cm must remain beside it
  if (min < (k.y < -30 ? -9.5 : -2.5)) zle('on the track', k.x, k.z, 'y', k.y, 'r', k.r, 'too close by', (-min).toFixed(1));
  if (!podpora(k.x, k.z, k.y)) zle('wisi', k.x, k.z);
}
for (const q of [...PLAMY, ...REKWIZYTY]) { const d = Math.min(...TRASA.filter((p) => Math.abs(p.y - q.y) < 4).map((p) => Math.hypot(p.x - q.x, p.z - q.z) - p.pol)); if (d > 0 || !podpora(q.x, q.z, q.y)) zle('off the track', q.typ, q.x, q.z, q.y); }
let sufit = 999, gdzie; TRASA.forEach((p, i) => { if (p.puszka || p.lot) return; const s = podpora(p.x, p.z, p.y); if (!s || Math.abs(s.h - p.y) > 1.4) zle('dziura', i, p.x | 0, p.z | 0, p.y | 0);
  for (const w of POWIERZCHNIE) { const { lx, lz } = lokalnie(w, p.x, p.z); if (Math.abs(lx) > w.a / 2 + 4 || Math.abs(lz) > w.b / 2 + 4) continue; const h = (w.y1 === undefined ? w.y : w.y + (w.y1 - w.y) * (Math.max(-w.b / 2, Math.min(w.b / 2, lz)) / w.b + 0.5)) - (w.gr ?? 1) - p.y; if (h > 2 && h < sufit) { sufit = h; gdzie = [p.x | 0, p.z | 0, p.y | 0, w.typ]; } } });
console.log('lowest clearance', sufit.toFixed(1), 'cm at', gdzie?.join(','), '| errors', bledy);
process.exit(bledy ? 1 : 0);
