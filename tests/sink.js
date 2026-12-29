// Kitchen sink: you cannot fall out on the wall side, and sliding off the board into the middle ends with a splash. node tests/sink.js
import { nowySwiat, krokSwiata } from '../src/world.js';
import { ustawTor } from '../src/track.js';
ustawTor('kuchnia'); let zle = 0; const ile = { sciana: 0, brzeg: 0, woda: 0, prob: 0 };
for (const [z0, kat0, doWody] of [[16.5, Math.PI / 2, 1], [53.5, -Math.PI / 2, -1]]) for (let x = 200; x <= 280; x += 8) for (const strona of [1, -1]) for (const skos of [0.15, 0.4, 0.8, 1.3]) for (const v of [15, 45, 85]) {
  const wz = strona * Math.cos(skos), kierunek = strona === doWody, kat = Math.atan2(Math.sin(kat0) * Math.sin(Math.PI / 2 - skos), Math.sin(skos) * strona), s = nowySwiat(); s.rekwizyty = []; s.plamy = []; s.garnki = []; s.ilePomaranczy = 1; s.warzywa = [];
  Object.assign(s.p, { x, y: 1, z: z0, kat, vx: Math.sin(kat) * v, vz: Math.cos(kat) * v, predkosc: v }); ile.prob++;
  let plusk = false, podloga = false, zaSciana = false;
  for (let i = 0; i < 150 && !plusk && !podloga; i++) { for (const e of krokSwiata(s, { gaz: 0.6, hamulec: 0, skret: 0, reczny: 0 }, 1 / 60)) { if (e.typ === 'plusk') plusk = true; if (e.typ === 'podloga') podloga = true; } const { p } = s; if (p.z - 4.15 * Math.abs(Math.cos(p.kat)) * Math.cos(p.upadek?.teta ?? 0) < -0.6) zaSciana = true; if (s.p.nietykalny) break; if (Math.abs(p.x - 240) > 55) break; }
  if (zaSciana) { zle++; console.log('FAIL behind the wall', x, z0, skos, v); }
  if (kierunek) { if (plusk) ile.woda++; else if (skos > 0.3 && (podloga || Math.abs(s.p.x - 240) < 44)) { zle++; console.log('FAIL no splash', x, z0, skos, v, s.p.x | 0, s.p.z | 0, s.p.y | 0, podloga); } }
}
console.log(ile, 'errors', zle); process.exit(zle ? 1 : 0);
