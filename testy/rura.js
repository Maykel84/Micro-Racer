// Puszki: jazda prosto, pełna pętla w obie strony, wyjazd na kołach. node testy/rura.js
import { nowySwiat, krokSwiata } from '../src/swiat.js';
import { ustawTor, TOR } from '../src/tor.js';
ustawTor('kuchnia');
const DT = 1 / 60; let bledy = 0;
for (const t of TOR.tunele) for (const [nazwa, skret] of [['prosto', 0], ['krótki skręt', (k) => (k < 8 ? 1 : 0)], ['w lewo', 1], ['w prawo', -1]]) {
  const s = nowySwiat(), sx = Math.sin(t.kat), sz = Math.cos(t.kat), od = t.dl / 2 + 7, zd = []; s.plamy = []; s.rekwizyty = []; s.ilePomaranczy = 1; s.garnki = [];
  Object.assign(s.p, { x: t.x - sx * od, z: t.z - sz * od, y: t.y + 0.2, kat: t.kat, vx: sx * 78, vz: sz * 78, predkosc: 78 });
  let maks = 0, byl = false, po = 0, k = 0, skok = 0, d = { ...s.p };
  for (let i = 0; i < 260 && po < 30; i++) {
    const wRurze = !!s.p.rura; if (wRurze) byl = true; else if (byl) po++;
    zd.push(...krokSwiata(s, { gaz: 1, hamulec: 0, reczny: 0, skret: wRurze ? (typeof skret === 'function' ? skret(k++) : skret) : 0 }, DT));
    if (s.p.rura) maks = Math.max(maks, Math.abs(s.p.rura.fi)); skok = Math.max(skok, Math.hypot(s.p.x - d.x, s.p.z - d.z, s.p.y - d.y)); d = { ...s.p };
  }
  const petla = zd.some((e) => e.typ === 'petla'), upadek = !!s.p.upadek || zd.some((e) => ['podloga', 'plusk'].includes(e.typ));
  const ok = byl && po >= 30 && !upadek && Math.abs(s.p.beczka) < 0.3 && skok < 6 && (nazwa === 'prosto' ? maks < 0.3 : nazwa === 'krótki skręt' ? !petla : petla);
  if (!ok) bledy++;
  console.log(ok ? 'OK  ' : 'BŁĄD', `puszki ${t.x},${t.z} ${nazwa}`, `| obrót ${(maks * 57.3).toFixed(0)}°, pętla ${petla}, upadek ${upadek}, największy krok ${skok.toFixed(1)} cm`);
}
process.exit(bledy ? 1 : 0);
