// The current track: computes the route, gates, collisions and heights from the data in the tracks/ folder.
// ustawTor() replaces all the values below at once, and the rest of the game always sees the current track.
import rozgrzewka from './tracks/warmUp.js';
import kuchnia from './tracks/kitchen.js';
import lazienka from './tracks/bathroom.js';
import salon from './tracks/livingRoom.js';
import silownia from './tracks/gym.js';
import pokoj from './tracks/playroom.js';

export const TORY = { kuchnia, lazienka, salon, silownia, pokoj, rozgrzewka };
export const PODLOGA = -88;
const Z_WYSOKA = 25; // from a greater height the bathroom floor is no longer a support but a place to fall
const PROG = 1.3; // the car climbs this many cm without an impact

export let TOR, POWIERZCHNIE, TRASA, SZEROKOSC_TORU, START, BRAMKI, KOLIZJE, PLAMY, REKWIZYTY, DROGI_POMARANCZY;

// Whether an obstacle reaches height y at this spot. A sloping rail or can is above the ground, so you can drive under it.
export function naPoziomie(k, y, x, z) {
  if (!k.pochyla) return y > k.y - 2 && y < k.y + (k.wys ?? 5);
  if (y < k.y - 2 || y > k.y + k.wys) return false;
  const { lz } = lokalnie(k, x, z), [a, b] = k.pochyla, h = a + (b - a) * Math.max(0, Math.min(1, lz / k.b + 0.5));
  if (k.typ === 'mebel') return y > h - (k.grubo ?? 4.2) && y < h - 1.2; // side of a ramp: you can drive under the higher part
  return y > h - 2.5 && y < h + k.ile;
}

// Position of a point relative to a rectangle: lx across, lz along.
export function lokalnie(p, x, z) {
  const dx = x - p.x, dz = z - p.z, c = Math.cos(p.kat ?? 0), s = Math.sin(p.kat ?? 0);
  return { lx: dx * c - dz * s, lz: dx * s + dz * c };
}

const luk = (p, lx) => (p.r ? p.r - Math.sqrt(p.r ** 2 - lx ** 2) : 0); // how much higher the can wall is than its bottom
// Surface height at a point. A slope rises along its length and a tunnel has a round bottom.
// A banked bend exists only between the radii r0 and r1, outside them it gives NaN, meaning no support.
export const naBandzie = ({ x, z, r0, r1, wys: pelna, od, kat }, px, pz) => {
  const d = Math.hypot(px - x, pz - z), t = (d - r0) / (r1 - r0), a = (Math.atan2(pz - z, px - x) - od + 4 * Math.PI) % (2 * Math.PI), k = Math.max(0, Math.min(1, a / 0.45, (kat - a) / 0.45)), wys = pelna * k * k * (3 - 2 * k); // at the ends of the arc the banking fades gently
  return { d, h: t < 0 || t > 1 ? NaN : wys * t * t, spad: (2 * wys * t) / (r1 - r0) };
};
// The bottom of a can or pipe at distance lz from the middle, and its slope. A pipe with the field "gladko" flattens at both ends in an arc of that length, so entry and exit have no step.
export function dnoTunelu(p, lz) {
  const spad = p.y1 - p.y, u = Math.max(0, Math.min(p.b, lz + p.b / 2)); if (!p.gladko) return { h: p.y + (spad * u) / p.b, nach: spad / p.b };
  const F = p.gladko, n = spad / (p.b - F), k = p.b - u, brzeg = 0.35 * Math.min(1, Math.min(u, k) / 14); // 0.35 is the wall thickness
  return u < F ? { h: p.y + (n * u * u) / (2 * F) + brzeg, nach: (n * u) / F } : k < F ? { h: p.y1 - (n * k * k) / (2 * F) + brzeg, nach: (n * k) / F } : { h: p.y + n * (u - F / 2) + brzeg, nach: n };
}
const wysokoscNa = (p, lx, lz) => p.typ === 'tunel' ? dnoTunelu(p, lz).h + luk(p, lx) : p.banda ? p.y + naBandzie(p.banda, p.x + lx, p.z + lz).h : (p.y1 === undefined ? p.y : p.y + (p.y1 - p.y) * (lz / p.b + 0.5)) + luk(p, lx);

// The highest surface under a point, no higher than y + step. Returns { h, pow } or null (nothing).
export function podpora(x, z, y = Infinity) {
  let naj = null;
  for (const p of POWIERZCHNIE) {
    const { lx, lz } = lokalnie(p, x, z);
    if (Math.abs(lx) > p.a / 2 || Math.abs(lz) > p.b / 2) continue;
    const h = wysokoscNa(p, lx, lz);
    if (p.typ === 'posadzka' && y < 900 && y > h + Z_WYSOKA) continue;
    if (h - luk(p, lx) <= y + PROG && (!naj || h > naj.h)) naj = { h, pow: p };
  }
  return naj;
}

// Whether the side of furniture or the raised end of a board stands here at height y.
export function sciana(x, z, y) {
  for (const p of POWIERZCHNIE) {
    const { lx, lz } = lokalnie(p, x, z);
    if (Math.abs(lx) > p.a / 2 || Math.abs(lz) > p.b / 2) continue;
    const h = wysokoscNa(p, lx, lz) - luk(p, lx); // a can may also be entered over the side of its bottom
    if (h > y + PROG && h - (podpora(x, z, y)?.h ?? -999) < 1.6) continue; // here a ramp reaches the edge
    if (h > y + PROG && y > h - (p.gr ?? (p.blok && !p.cienki ? 100 : 4.5))) return true;
  }
  return false;
}

// The surface closest to the given height. On a multi-level track it says which level a point is on.
function najblizszyPoziom(x, z, y) {
  let naj = null;
  for (const p of POWIERZCHNIE) {
    const { lx, lz } = lokalnie(p, x, z);
    if (Math.abs(lx) > p.a / 2 || Math.abs(lz) > p.b / 2) continue;
    const h = wysokoscNa(p, lx, lz); if (Number.isNaN(h)) continue;
    if (!naj || Math.abs(h - y) < Math.abs(naj.h - y) - 0.01) naj = { h, pow: p };
  }
  return naj;
}

export const poziomPodlogi = () => TOR.podloga ?? PODLOGA;
export function dnoPod(x, z) { // what you fall onto: the floor or the water in the sink or bathtub
  const l = TOR.zlew;
  return l && x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1 ? l.woda ?? l.dno : poziomPodlogi();
}

// The can beside a point. The route runs in the middle between two cans, so the point itself is in neither.
function puszkaPrzy(x, z, y) {
  for (const p of POWIERZCHNIE) if (p.typ === 'tunel') {
    const { lx, lz } = lokalnie(p, x, z), h = dnoTunelu(p, lz).h;
    if (Math.abs(lx) < p.r + 2 && Math.abs(lz) <= p.b / 2 && Math.abs(h - y) < 12) return { p, h };
  }
  return null;
}
// Where to drive to hit the nearer of two cans and not the wedge between them. For computer-controlled drivers.
export function celPrzyPuszkach(cel, auto) {
  let naj = null;
  for (const p of POWIERZCHNIE) if (p.typ === 'tunel' && Math.abs(cel.y - (p.y + p.y1) / 2) < Math.abs(p.y1 - p.y) / 2 + 6) {
    const { lx, lz } = lokalnie(p, cel.x, cel.z); if (Math.abs(lx) > p.r + 4 || lz < -p.b / 2 - 16 || lz > p.b / 2 + 45) continue;
    const d = Math.abs(lokalnie(p, auto.x, auto.z).lx); const ile = Math.min(1, (p.b / 2 + 45 - lz) / 45); // after the can it returns gently to the middle of the track
    if (!naj || d < naj.d) naj = { d, x: cel.x - Math.cos(p.kat) * lx * ile, z: cel.z + Math.sin(p.kat) * lx * ile };
  }
  return naj ?? cel;
}

// A smooth closed curve through the centre points [x, z, width, height], sampled about every 1.5 cm.
function policzTrase({ srodek, szerokosc, loty = [] }) {
  const n = srodek.length, wynik = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((o) => srodek[(i + o + n) % n]);
    const ile = Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 1.5);
    for (let k = 0; k < ile; k++) {
      const t = k / ile, t2 = t * t, t3 = t2 * t;
      const f = (o) => 0.5 * (2 * b[o] + (c[o] - a[o]) * t + (2 * a[o] - 5 * b[o] + 4 * c[o] - d[o]) * t2 + (3 * b[o] - a[o] - 3 * c[o] + d[o]) * t3);
      const x = f(0), z = f(1), y = (b[3] ?? 0) + ((c[3] ?? 0) - (b[3] ?? 0)) * t;
      const puszka = puszkaPrzy(x, z, y), lot = loty.some((l) => x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1);
      wynik.push({ x, z, pol: ((b[2] ?? szerokosc) + ((c[2] ?? szerokosc) - (b[2] ?? szerokosc)) * t) / 2, puszka: !!puszka, lot, y: lot ? y : puszka ? puszka.h : najblizszyPoziom(x, z, y)?.h ?? y });
    }
  }
  wynik.forEach((p, i) => { const q = wynik[(i + 1) % wynik.length]; p.kat = Math.atan2(q.x - p.x, q.z - p.z); });
  return wynik;
}

// A height difference counts double, so as not to confuse the track one level up with the one under the wheels.
export function najblizszyPunkt(x, z, y = 0) {
  let nr = 0, min = Infinity;
  for (let i = 0; i < TRASA.length; i++) { const p = TRASA[i], d = (p.x - x) ** 2 + (p.z - z) ** 2 + 4 * (p.y - y) ** 2; if (d < min) { min = d; nr = i; } }
  return { nr, odleglosc: Math.hypot(TRASA[nr].x - x, TRASA[nr].z - z), ...TRASA[nr] };
}

// The height something stands at. Without a given level it is the worktop or what is under it.
export const poziomRzeczy = (x, z, y = 0) => podpora(x, z, y + 1)?.h ?? y;

export function ustawTor(nazwa) {
  TOR = TORY[nazwa];
  SZEROKOSC_TORU = TOR.szerokosc;
  for (const p of TOR.powierzchnie) if (p.ruchomy) Object.assign(p, p.spoczynek); // the bridge starts lowered
  if (TOR.przewody) TOR.kable = TOR.przewody.flatMap(({ punkty }) => punkty.slice(1).flatMap(([x, z, y], i) => (punkty[i][2] === y ? [[punkty[i][0], punkty[i][1], x, z, y]] : []))); // the stretches of cable that lie flat
  // A tunnel is a narrow floor and two walls of the roll.
  const tunele = TOR.tunele ?? [];
  POWIERZCHNIE = [...TOR.powierzchnie, ...tunele.map((t) => ({ typ: 'tunel', x: t.x, z: t.z, kat: t.kat, a: 12, b: t.dl, y: t.y + (t.gladko ? 0 : 0.35), y1: t.y1 + (t.gladko ? 0 : 0.35), r: t.r, gladko: t.gladko }))];
  TRASA = policzTrase(TOR);
  const naTorze = (x, z, h) => { const { nr, x: bx, z: bz, kat, y, pol } = najblizszyPunkt(x, z, h); return { nr, x: bx, z: bz, kat, y, pol: pol + 2 }; };
  START = naTorze(TOR.start.x, TOR.start.z, TOR.start.y);
  // Checkpoints. Number 0 is the start and finish line, the rest must be passed in order. pol = distance of a post from the middle.
  BRAMKI = TOR.bramki.map((b) => naTorze(...b));
  const naBlacie = (o) => ({ ...o, y: poziomRzeczy(o.x, o.z, o.y) });
  PLAMY = TOR.plamy.map(naBlacie); REKWIZYTY = TOR.rekwizyty.map(naBlacie); DROGI_POMARANCZY = [...TOR.drogiPomaranczy];
  KOLIZJE = [
    ...(TOR.puszki ?? []).map(([x, z, , y]) => naBlacie({ x, z, r: 4.4, y })),
    ...[...TOR.kolizje, ...(TOR.rzeczy ?? []).filter((r) => r[6] || r[9]).map((r) => ({ x: r[2], z: r[3], y: r[8], ...(r[9] ? { typ: 'blok', kat: r[4], ...r[9] } : { r: r[6] }) }))].map(naBlacie),
    ...BRAMKI.flatMap((b) => [1, -1].map((s) => ({ x: b.x + Math.cos(b.kat) * b.pol * s, z: b.z - Math.sin(b.kat) * b.pol * s, r: 1.5, y: b.y }))),
    ...(TOR.kliny ?? []).map((k) => ({ typ: 'klin', a: 4, ...k })),
    ...(TOR.barierki ?? []).flatMap((b) => b.slice(1).map(([x, z, y], i) => { // every stretch of rail is a thin wall
      const [x0, z0, y0] = b[i];
      return { typ: 'barierka', x: (x + x0) / 2, z: (z + z0) / 2, a: 1.9, b: Math.hypot(x - x0, z - z0) + 1.8, kat: Math.atan2(x - x0, z - z0), y: Math.min(y, y0), wys: b[i][3] ?? 12 + Math.abs(y - y0) - (y === y0 ? 7 : 0), pochyla: y === y0 ? null : [y0, y], ile: 12 };
    })),
    ...tunele.flatMap((t) => [1, -1].flatMap((s) => Array.from({ length: t.ile }, (_, i) => { // walls of the cans, each at its own height
      const dl = t.dl / t.ile, od = -t.dl / 2 + (i + 0.5) * dl, y0 = dnoTunelu({ ...t, b: t.dl }, od - dl / 2).h, y1 = dnoTunelu({ ...t, b: t.dl }, od + dl / 2).h, bok = (t.r - 0.2) * s;
      return { typ: 'barierka', x: t.x + Math.sin(t.kat) * od + Math.cos(t.kat) * bok, z: t.z + Math.cos(t.kat) * od - Math.sin(t.kat) * bok, a: 1.2, b: dl, kat: t.kat, y: Math.min(y0, y1), wys: 12 + Math.abs(y1 - y0), pochyla: y0 === y1 ? null : [y0, y1], ile: 12 };
    }))),
    // sides of furniture: the car leans on them with its bumper and side, not its middle. The top 3 cm are free because ramps reach there
    ...TOR.powierzchnie.filter((p) => p.typ !== 'posadzka' && !p.banda && !p.ruchomy).map((p) => {
      if (p.y1 !== undefined) return { typ: 'mebel', nazwa: p.typ, x: p.x, z: p.z, a: p.a, b: p.b, kat: p.kat ?? 0, y: Math.min(p.y, p.y1) - 4, wys: Math.abs(p.y1 - p.y) + 4, pochyla: [p.y, p.y1], grubo: p.grubo };
      const gr = p.gr ?? (p.blok && !p.cienki ? 100 : 4.5); return { typ: 'mebel', nazwa: p.typ, x: p.x, z: p.z, a: p.a, b: p.b, kat: p.kat ?? 0, y: p.y - gr, wys: gr - 1.2 }; }),
    ...(TOR.filary ?? []).map(([x, z, wys, , y, r]) => ({ x, z, r: r ?? 2.5, y: y ?? 0, wys: wys - 4 })),
    ...(TOR.sciany ?? []).map(({ x, z, a, b }) => ({ typ: 'barierka', x, z, y: PODLOGA, wys: 300, ...(a > b ? { a: b, b: a, kat: Math.PI / 2 } : { a, b, kat: 0 }) })), // kitchen walls. b runs along the wall, so the car straightens parallel to it
  ];
}
ustawTor('kuchnia');

// The player chooses the number of laps on the title page. The same number applies to every race track.
export function ustawOkrazenia(ile) { for (const t of Object.values(TORY)) if (t.okrazenia) t.okrazenia = ile; }
