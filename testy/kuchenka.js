// Duży tor: palniki, krople z garnków, kakao, naturalne rozlewanie i plusk. node testy/kuchenka.js
import { nowySwiat, krokSwiata } from '../src/swiat.js';
import { ustawTor, TOR, TRASA, poziomRzeczy } from '../src/tor.js';
import { srodekPlamy, gruntPod } from '../src/przeszkody.js';
ustawTor('kuchnia');
const DT = 1 / 60, GAZ = { gaz: 1, hamulec: 0, skret: 0, reczny: 0 }; let bledy = 0;
const ok = (n, w, o) => { if (!w) bledy++; console.log(w ? 'OK  ' : 'BŁĄD', n, '|', o); };
const jedz = (p, sek, zostaw) => { const s = nowySwiat(), zd = []; s.ilePomaranczy = 1; if (!zostaw) { s.plamy = []; s.rekwizyty = []; } Object.assign(s.p, { obrot: 0 }, p, { vx: Math.sin(p.kat) * p.v, vz: Math.cos(p.kat) * p.v, predkosc: p.v }); for (let i = 0; i < sek * 60; i++) zd.push(...krokSwiata(s, GAZ, DT).map((e) => ({ ...e, t: i * DT }))); return { s, zd, t: (typ) => zd.find((e) => e.typ === typ)?.t }; };
for (const b of TOR.palniki) {
  const a = jedz({ x: b.x - 25, z: b.z, y: 0, kat: Math.PI / 2, v: 70 }, 4.5), stal = a.t('ostygly') - a.t('stopienie');
  ok('palnik zatrzymuje na 3 s i puszcza', Math.abs(stal - 3) < 0.05 && a.zd.filter((e) => e.typ === 'stopienie').length === 1 && a.s.p.x > b.x + 8, `postój ${stal.toFixed(2)} s`);
}
let trafien = 0, kropel = 0; for (let i = 0; i < 60; i++) { const a = jedz({ x: 395, z: 57, y: 0, kat: -Math.PI / 2, v: 70 }, 1.3); trafien += a.zd.filter((e) => e.typ === 'ochlapanie').length; kropel += a.zd.filter((e) => e.typ === 'kropla').length; }
ok('krople z garnków trafiają czasem', trafien > 15 && trafien < 180, `${(trafien / 60).toFixed(1)} trafienia na przejazd, obok ${(kropel / 60).toFixed(1)}`);
for (const r of TOR.rekwizyty.filter((x) => ['kakao', 'szklanka', 'kubek'].includes(x.typ))) {
  const t = TRASA.filter((p) => Math.abs(p.y - poziomRzeczy(r.x, r.z, r.y)) < 3).reduce((n, p) => (Math.hypot(p.x - r.x, p.z - r.z) < Math.hypot(n.x - r.x, n.z - r.z) ? p : n)), s = Math.sin(t.kat), c = Math.cos(t.kat);
  const a = jedz({ x: r.x - s * 14, z: r.z - c * 14, y: t.y, kat: t.kat, v: 65 }, 0.7, true), e = a.zd.find((z) => z.typ === 'rozlanie'), q = e?.plama;
  const od = q && Math.hypot(srodekPlamy(q, q.od + 0.05).x - q.zrodlo.x, srodekPlamy(q, q.od + 0.05).z - q.zrodlo.z), po = q && Math.hypot(q.x - q.zrodlo.x, q.z - q.zrodlo.z);
  ok(`${r.typ}: płyn płynie od naczynia`, q && od < po * 0.25 && (r.typ !== 'kakao' || a.zd.some((z) => z.typ === 'ochlapanie')), q ? `${od.toFixed(1)} cm, potem ${po.toFixed(1)} cm` : 'nie rozlało się');
}
const k = TOR.plamy.find((p) => p.typ === 'kakao'), w = jedz({ x: k.x - 20, z: k.z, y: TOR.powierzchnie.find((p) => p.typ === 'stol').y, kat: Math.PI / 2, v: 60 }, 0.4, true);
ok('wjazd w kakao brudzi ekran', w.zd.some((e) => e.typ === 'ochlapanie' && e.plyn === 'kakao'), 'ochlapanie');
const u = jedz({ x: 230, z: 35, y: 1, kat: 0.1, v: 5 }, 2); ok('zlew daje plusk', u.t('plusk') && !u.t('podloga') && u.t('powrot'), `plusk ${u.t('plusk')?.toFixed(2)} s, powrót ${u.t('powrot')?.toFixed(2)} s`);
process.exit(bledy ? 1 : 0);
