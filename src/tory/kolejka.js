// Tor kolejki elektrycznej: zamknięta łamana [x, z, wysokość, promień łuku] zamieniona na gładkie punkty { x, z, y, s }.
// Wysokość między wierzchołkami rośnie i opada łagodnie, więc tory mogą przechodzić nad sobą po wiaduktach.
export function ulozTor(w, r0 = 16) {
  const n = w.length, p = [], gladko = (t) => t * t * (3 - 2 * t);
  const rogi = w.map(([x, z, y = 0, r = r0], i) => { // miejsce, gdzie łuk zaczyna się i kończy
    const [ax, az] = w[(i + n - 1) % n], [bx, bz] = w[(i + 1) % n], la = Math.hypot(ax - x, az - z), lb = Math.hypot(bx - x, bz - z), a = [(ax - x) / la, (az - z) / la], b = [(bx - x) / lb, (bz - z) / lb];
    const kat = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))); if (Math.PI - kat < 0.02) return { y, luk: [[x, z]] };
    const d = r / Math.tan(kat / 2), sx = a[0] + b[0], sz = a[1] + b[1], sl = Math.hypot(sx, sz), c = r / Math.sin(kat / 2), ox = x + (sx / sl) * c, oz = z + (sz / sl) * c, od = Math.atan2(z + a[1] * d - oz, x + a[0] * d - ox); let zak = Math.atan2(z + b[1] * d - oz, x + b[0] * d - ox) - od; zak = Math.atan2(Math.sin(zak), Math.cos(zak));
    return { y, luk: Array.from({ length: 13 }, (_, k) => [ox + r * Math.cos(od + (zak * k) / 12), oz + r * Math.sin(od + (zak * k) / 12)]) };
  });
  rogi.forEach(({ y, luk }, i) => { for (const [x, z] of luk) p.push({ x, z, y }); const [x0, z0] = luk.at(-1), q = rogi[(i + 1) % n], [x1, z1] = q.luk[0], ile = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 4)); for (let k = 1; k < ile; k++) { const t = k / ile; p.push({ x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, y: y + (q.y - y) * gladko(t) }); } });
  p.push({ ...p[0] }); let s = 0; p.forEach((q, i) => { if (i) s += Math.hypot(q.x - p[i - 1].x, q.z - p[i - 1].z); q.s = s; }); return p;
}
// Filary wiaduktów: co około 34 cm, ale nigdy na niższym torze.
export function filaryTorow(tory) {
  const wynik = []; tory.forEach((t, nr) => { let nast = 0; for (const q of t) { if (q.y < 5 || q.s < nast) continue; if (tory.some((o, i) => o.some((k) => (i !== nr || Math.abs(k.s - q.s) > 30) && k.y < q.y - 3 && Math.hypot(k.x - q.x, k.z - q.z) < 7.5))) continue; nast = q.s + 34; wynik.push({ x: Math.round(q.x * 10) / 10, z: Math.round(q.z * 10) / 10, y: 0, r: 1.8, wys: q.y - 1.2, filarToru: true }); } }); return wynik;
}
