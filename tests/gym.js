// Moving gym gear: node tests/gym.js
import { ustawTor, TOR, naBandzie, najblizszyPunkt } from '../src/track.js';
import { noweWarzywo } from '../src/obstacles.js';
import { nowySwiat, krokSwiata } from '../src/world.js';
import { kierunekPasa, STOS } from '../src/gymEquipment.js';

ustawTor('silownia');
let ok = true; const sprawdz = (nazwa, w, opis = '') => { ok &&= !!w; console.log(`${w ? 'OK ' : 'FAIL'} ${nazwa} ${opis}`); }, GAZ = { gaz: 1, hamulec: 0, skret: 0, reczny: 0 }, NIC = { ...GAZ, gaz: 0 }, PRAWO = Math.PI / 2;
const swiat = (opcje) => { const s = nowySwiat(opcje); s.pomarancze = []; s.ilePomaranczy = 0; return s; };
const auto = (s, x, z, y, kat, v = 60) => { Object.assign(s.p, { x, z, y, kat, vx: Math.sin(kat) * v, vz: Math.cos(kat) * v, predkosc: v, nietykalny: 0, wLocie: false, obrot: 0, przedtem: null }); s.ominiety = 0; };
function jedz(s, sek, w = GAZ, co = () => {}) { const z = []; for (let i = 0; i < sek * 60; i++) { z.push(...krokSwiata(s, w, 1 / 60).map((e) => ({ ...e, t: i / 60 }))); co(s); } return z; }
const ma = (z, typ) => z.some((e) => e.typ === typ);

{ // treadmill: one belt carries, the other brakes, and they swap after a lap of the leader
  const droga = (z, okr = 0) => { const s = swiat(); s.okrazenPrzezKogos = okr; auto(s, 350, z, 14, PRAWO, 60); jedz(s, 1); return { x: s.p.x, kier: kierunekPasa(s.niespodzianki, z) }; };
  const a = droga(70), b = droga(50), c = droga(50, 1); sprawdz('treadmill belts', a.x > b.x + 25 && a.kier > 0 && b.kier < 0 && c.kier > 0, `with the belt ${a.x.toFixed(0)}, against ${b.x.toFixed(0)}, after the swap ${c.x.toFixed(0)}`);
}
{ // the skipping rope trips the car only when it is low
  const proba = (kat) => { const s = swiat(); s.niespodzianki.skakanka.kat = kat; auto(s, 236, 60, 0, PRAWO, 70); return ma(jedz(s, 0.15), 'skakanka'); }; sprawdz('skakanka', proba(6.1) && !proba(Math.PI * 0.9), 'the rope hits when low and lets you pass when high');
}
{ // stack: trembles, drops, crushes, and then the car regains its shape by itself and can drive
  const s = swiat({ los: () => 0.5 }), t = TOR.stosy[0]; auto(s, t.x, t.z, t.y, PRAWO, 0); s.niespodzianki.stosy.forEach((o, i) => Object.assign(o, { czas: i ? 99 : 0, tempo: 1 })); const z = jedz(s, 1.2, NIC), kiedy = (typ) => z.find((e) => e.typ === typ)?.t ?? 99, plaski = s.p.plaski, dalej = jedz(s, 5);
  sprawdz('weight stack', kiedy('zgniecenie') - kiedy('stosDrzy') > 0.6 && plaski > 2 && ma(dalej, 'ostygly') && s.p.x > t.x + 30, `warning ${(kiedy('zgniecenie') - kiedy('stosDrzy')).toFixed(2)} s, then x ${s.p.x.toFixed(0)}`);
  for (const o of TOR.stosy) { const q = swiat(), wolne = o.z > 650 ? 641 : 659; for (const w of q.niespodzianki.stosy) Object.assign(w, { faza: 'lezy', czas: 99, h: 0 }); auto(q, o.x - 25, wolne, o.y, PRAWO, 60); jedz(q, 0.8); sprawdz(`  way round the stack at ${o.x}`, q.p.x > o.x + 15, `x ${q.p.x.toFixed(0)}`); }
}
{ const s = swiat(); auto(s, 160, 360, 24, 0, 70); Object.assign(s.niespodzianki.fala, { z: 420, czas: 0 }); let naj = 0, cofa = 0; const z = jedz(s, 1, GAZ, () => { cofa = Math.min(cofa, s.p.vz); naj = Math.max(naj, s.p.wLocie ? s.p.y - (s.p.z - 285) * 70 / 230 : 0); }); sprawdz('the rope wave throws the car up', ma(z, 'falaLiny') && !s.p.upadek && naj > 4 && cofa < -15 && !s.p.beczka, `highest ${naj.toFixed(1)} cm above the ropes, backwards ${-cofa.toFixed(0)} cm/s`); }
{ // the gym ball bounces harder than a wall, starts to jump and then calms down
  const s = swiat(), p = TOR.pilka; auto(s, p.x - 30, p.z, 0, PRAWO, 90); let wys = 0; const z = jedz(s, 1.5, NIC, () => { wys = Math.max(wys, s.niespodzianki.pilka.y); }); sprawdz('the ball is like a trampoline', ma(z, 'trampolina') && s.p.vx < 5 && wys > 5, `ball jump ${wys.toFixed(0)} cm`); auto(s, 250, 60, 0, PRAWO, 0); jedz(s, 25, NIC); const o = s.niespodzianki.pilka; sprawdz('  returns to its place', Math.hypot(o.x - p.x, o.z - p.z) < 25, `${o.x.toFixed(0)},${o.z.toFixed(0)}`);
}
{ const s = swiat(), w = TOR.worek; Object.assign(s.niespodzianki.worek, { x: w.x, z: w.z, vx: 0, vz: 0 }); auto(s, w.x, w.z - 20, 0, 0, 70); let wych = 0; const z = jedz(s, 1.2, NIC, () => { wych = Math.max(wych, Math.hypot(s.niespodzianki.worek.x - w.x, s.niespodzianki.worek.z - w.z)); }); sprawdz('the bag hits back', ma(z, 'worek') && wych > 8 && wych <= 30.1, `swing ${wych.toFixed(0)} cm`); }
{ const proba = (faza) => { const s = swiat(); s.niespodzianki.siodelko.t = faza * 4.6; jedz(s, 1 / 60, NIC); auto(s, 45, s.niespodzianki.siodelko.z + 5, 16, Math.PI, 50); const z = jedz(s, 0.3); return [z, -s.p.vz]; }, [a, va] = proba(0.25), [b, vb] = proba(0.75); sprawdz('rower seat', ma(a, 'podwiezienie') && ma(b, 'siodelkoWraca') && va > vb + 30, `forward ${va.toFixed(0)}, back ${vb.toFixed(0)} cm/s`); }
{ // row of treadmills: every belt pulls its own way, and from the housing you jump to the next one
  const zmiany = TOR.rzad.map((r) => { const s = swiat(); auto(s, (r.x0 + r.x1) / 2, 485, r.y, -PRAWO, 0); const x = s.p.x; jedz(s, 0.4, NIC); return Math.round((x - s.p.x) / 0.4); });
  sprawdz('belts in the row', zmiany.every((w, i) => Math.sign(w) === Math.sign(TOR.rzad[i].v)) && new Set(TOR.rzad.map((r) => r.v)).size === TOR.rzad.length, `carries ${zmiany.join(', ')} cm/s`);
  for (const v of [40, 100]) { const s = swiat(); auto(s, 525, 485, 0, -PRAWO, v); const z = jedz(s, 5, GAZ), skoki = z.filter((e) => e.typ === 'skok').length; sprawdz(`  ride from ${v} cm/s`, s.p.x < 215 && skoki >= TOR.rzad.length && !ma(z, 'upadek'), `jumps ${skoki}, x ${s.p.x.toFixed(0)}`); }
}
{ // medicine ball: real masses, so the car flies off and the ball rolls on
  const proba = (kg) => { const s = swiat(), o = noweWarzywo({ typ: 'lekarska', postac: `lekarska${kg}`, droga: [[345, 240], [345, 430]] }, 1); Object.assign(o, { x: 345, z: 300, y: 0, vx: 0, vz: 30, wPowietrzu: false, cel: 1 }); s.pomarancze = [o]; s.ilePomaranczy = 1; auto(s, 345, 314, 0, PRAWO, 0); const z = jedz(s, 0.4, NIC); return { trafil: ma(z, 'pilkaLekarska'), auto: Math.hypot(s.p.vx, s.p.vz), droga: s.p.z - 314, pilka: Math.hypot(o.vx, o.vz) }; };
  const a = proba(5), b = proba(8); sprawdz('medicine balls', a.trafil && b.trafil && a.droga > 5 && b.droga > 5 && a.pilka > 25 && b.pilka > 25, `car moved by ${a.droga.toFixed(0)} and ${b.droga.toFixed(0)} cm, balls go on at ${a.pilka.toFixed(0)} and ${b.pilka.toFixed(0)} cm/s`);
}
{ // the bag hangs above the middle of the track, still at first, and when hit it still swings after a lap
  const w = TOR.worek, s = swiat(), tu = najblizszyPunkt(w.x, w.z, 0), wych = () => Math.hypot(s.niespodzianki.worek.x - w.x, s.niespodzianki.worek.z - w.z); jedz(s, 5, NIC); const przed = wych(); auto(s, w.x, w.z - 16, 0, 0, 90); jedz(s, 0.5, NIC); auto(s, 250, 60, 0, PRAWO, 0); jedz(s, 50, NIC); let po = 0; jedz(s, 4, NIC, () => { po = Math.max(po, wych()); });
  sprawdz('bag above the track', tu.odleglosc < 2 && przed < 0.5 && po > 6, `from the middle ${tu.odleglosc.toFixed(1)} cm, after 50 s still ${po.toFixed(0)} cm`);
}
{ const s = swiat(); auto(s, 250, 60, 0, PRAWO, 0); const ile = jedz(s, 30, NIC).filter((e) => e.typ === 'falaRusza').length; sprawdz('frequent rope waves', ile >= 8, `${ile} in 30 s`); }
{ // banked bend: a surface without steps
  let prog = 0; for (const p of TOR.powierzchnie.filter((q) => q.banda)) { const b = p.banda; for (let a = 0; a <= b.kat; a += 0.02) for (let r = b.r0 + 0.5; r < b.r1 - 1; r += 1) { const h = (q, w) => naBandzie(b, b.x + Math.cos(b.od + w) * q, b.z + Math.sin(b.od + w) * q).h || 0; prog = Math.max(prog, Math.abs(h(r + 1, a) - h(r, a)), Math.abs(h(r, Math.min(b.kat, a + 0.011)) - h(r, a))); } } sprawdz('plates without steps', prog < 0.95, `largest step ${prog.toFixed(2)} cm per 1 cm`);
}
{ const s = swiat(); auto(s, 250, 60, 0, PRAWO, 0); const ile = jedz(s, 30, NIC).filter((e) => e.typ === 'stosSpadl').length / TOR.stosy.length; sprawdz('weights drop often', ile >= 7.5, `each ${ile.toFixed(1)} times in 30 s`); }
{ // rhythm of the weights: different heights, intervals and pace, but always with a warning
  const s = swiat(), o = s.niespodzianki.stosy[0], wys = [], kiedy = [], zapowiedz = []; let faza = o.faza, drzy = 0; auto(s, 250, 60, 0, PRAWO, 0);
  for (let i = 0; i < 90 * 60; i++) { krokSwiata(s, NIC, 1 / 60); if (o.faza !== faza) { if (o.faza === 'drzy') drzy = i; if (o.faza === 'spada') { zapowiedz.push((i - drzy) / 60); wys.push(o.wys); kiedy.push(i / 60); } faza = o.faza; } }
  const odstepy = kiedy.slice(1).map((t, i) => t - kiedy[i]), zakres = (l) => `${Math.min(...l).toFixed(1)}-${Math.max(...l).toFixed(1)}`; sprawdz('weights without a rhythm', Math.max(...odstepy) - Math.min(...odstepy) > 1 && Math.max(...wys) - Math.min(...wys) > 12 && Math.min(...zapowiedz) > 0.45, `every ${zakres(odstepy)} s, from ${zakres(wys)} cm, warning ${zakres(zapowiedz)} s, ${kiedy.length} times in 90 s`);
}
{ // no two weights or balls move in step
  const s = nowySwiat(), ile = TOR.stosy.map(() => 0), fazy = [], tempa = [new Set(), new Set()]; let razem = 0, spadki = 0; auto(s, 250, 60, 0, PRAWO, 0);
  for (let i = 0; i < 90 * 60; i++) { let teraz = 0; krokSwiata(s, NIC, 1 / 60); s.niespodzianki.stosy.forEach((o, k) => { if (o.faza === 'spada' && fazy[k] !== 'spada') { ile[k]++; spadki++; teraz++; } fazy[k] = o.faza; }); if (teraz > 1) razem++; s.pomarancze.filter((o) => o.kg).forEach((o, k) => tempa[k].add(Math.round(o.tempo))); }
  sprawdz('nothing moves in step', Math.max(...ile) > 2 * Math.min(...ile) && razem < spadki * 0.1 && tempa.every((t) => t.size >= 4), `drops in 90 s: ${ile.join(', ')}; at once ${razem}; ball speeds ${tempa.map((t) => [...t].join('/')).join(' and ')} cm/s`);
}
sprawdz('weights less frequent on easy', STOS.wisiLatwo[0] > STOS.wisi[0]);
process.exit(ok ? 0 : 1);
