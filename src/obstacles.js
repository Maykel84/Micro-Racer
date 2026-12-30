// Obstacles and surfaces, no drawing. Every surface is an effect on grip.
import { TOR, poziomPodlogi, KOLIZJE, naPoziomie, podpora, poziomRzeczy, sciana, dnoPod, najblizszyPunkt } from './track.js';

// przyczepnosc: 1 = dry. opor: how much it slows down. drgania: how much it shakes and pulls.
export const NAWIERZCHNIE = {
  okruchy: { przyczepnosc: 0.7, opor: 0.12, drgania: 0.9 },
  cukier: { przyczepnosc: 0.6, opor: 0.1, drgania: 0.7 },
  maka: { przyczepnosc: 0.8, opor: 1.7, drgania: 0 },     // deep flour brakes
  ciastko: { przyczepnosc: 0.62, opor: 0.1, drgania: 1 },  // the finer, the more slippery
  sol: { przyczepnosc: 0.5, opor: 0.75, drgania: 2.4 },   // like gravel
  woda: { przyczepnosc: 0.32, opor: 1.3, drgania: 0 },
  mleko: { przyczepnosc: 0.3, opor: 1.5, drgania: 0 },
  kakao: { przyczepnosc: 0.34, opor: 1.6, drgania: 0 },
  olej: { przyczepnosc: 0.2, opor: 0, drgania: 0 },
  szampon: { przyczepnosc: 0.24, opor: 0.5, drgania: 0 },
  mydliny: { przyczepnosc: 0.28, opor: 0, drgania: 0 },   // soap: the ice-like slide is computed by JAZDA.mydlo in vehicle.js
  zel: { przyczepnosc: 1, opor: 3.4, drgania: 0 },        // gel and conditioner stick to the wheels
  odzywka: { przyczepnosc: 0.9, opor: 3, drgania: 0 },
  recznik: { przyczepnosc: 1, opor: 2, drgania: 0.5 },
  pasta: { przyczepnosc: 0.8, opor: 2.9, drgania: 0 },     // thick toothpaste
  papier: { przyczepnosc: 0.85, opor: 2.3, drgania: 0.3 },
  liscie: { przyczepnosc: 0.66, opor: 0.9, drgania: 0.6 },   // wet leaves
  fredzle: { przyczepnosc: 0.9, opor: 0.8, drgania: 4 },     // blanket tassels tug at the wheels
  puzzle: { przyczepnosc: 0.58, opor: 0.7, drgania: 2 },     // like gravel, but every pass clears a path in it
  szybka: { przyczepnosc: 0.34, opor: 0, drgania: 0 },       // glass of a fallen frame
  wosk: { przyczepnosc: 0.95, opor: 3.2, drgania: 0 },       // fresh wax sticks
  magnezja: { przyczepnosc: 0.72, opor: 0.15, drgania: 0 },  // loose white hand chalk
  woskTwardy: { przyczepnosc: 0.3, opor: 0, drgania: 0 },    // and hardened wax is slippery
};

// A spill grows for a moment after spilling.
export const rozmiarPlamy = (plama, czas) => (plama.od === undefined ? 1 : 1 - Math.exp(-(plama.zrodlo ? 2 : 3) * Math.max(0, czas - plama.od)));
// The liquid flows out of a knocked-over vessel: the spill starts at it and slides forward instead of growing from the middle.
export function srodekPlamy(plama, czas) {
  if (!plama.zrodlo) return plama;
  const k = rozmiarPlamy(plama, czas), { x, z } = plama.zrodlo;
  return { x: x + (plama.x - x) * k, z: z + (plama.z - z) * k };
}

export function gruntPod(p, plamy, czas, slisko = 1) {
  const g = { przyczepnosc: slisko, opor: 0, drgania: 0, typ: null };
  for (const plama of plamy) {
    if (Math.abs(p.y - plama.y) > 1.6) continue; // another level
    const c = Math.cos(plama.kat ?? 0), s = Math.sin(plama.kat ?? 0), skala = rozmiarPlamy(plama, czas);
    const sr = srodekPlamy(plama, czas), dx = p.x - sr.x, dz = p.z - sr.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
    if (!skala) continue;
    const d = (lx / plama.rx) ** 2 + (lz / plama.rz) ** 2;
    if (d > skala * skala) continue;
    const n = NAWIERZCHNIE[plama.typ], moc = plama.moc * Math.min(1, 2.2 * (1 - Math.sqrt(d) / skala)); // soft edge
    const chwyt = 1 - (1 - (plama.chwyt ?? n.przyczepnosc)) * moc;
    if (chwyt < g.przyczepnosc) { g.przyczepnosc = chwyt; g.typ = plama.typ; }
    g.opor = Math.max(g.opor, n.opor * moc); g.drgania = Math.max(g.drgania, n.drgania * moc);
  }
  return g;
}

// A car is two circles: front and rear.
export const CIAZENIE = 180; // cm/s2, shared by jumps and by darts aimed at a jumping car
export const PROMIEN = 1.95;
const OSIE = [2.05, -2.05];
const LUZ_NA_BOKU = 0.8; // above it the car hits furniture head-on, below it scrapes along it
export const kolaAutka = (p) => OSIE.map((os) => ({ y: p.y, x: p.x + Math.sin(p.kat) * os, z: p.z + Math.cos(p.kat) * os }));

// Pushes the car out of an obstacle and bounces it. (nx, nz) points from the obstacle to the car.
export function odbij(p, k, nx, nz, wejscie, vx = 0, vz = 0, sprezyna = 1.3) {
  const rx = k.x - p.x, rz = k.z - p.z;
  p.x += nx * wejscie; p.z += nz * wejscie;
  const vn = (p.vx - vx) * nx + (p.vz - vz) * nz;
  if (vn >= 0) return 0;
  p.vx -= sprezyna * vn * nx; p.vz -= sprezyna * vn * nz;
  p.obrot += Math.max(-3, Math.min(3, (rz * nx - rx * nz) * -vn * 0.03));
  return -vn;
}

// Contact of a circle of radius r with an obstacle: push direction and depth.
export function styk(c, k, r) {
  const dx = c.x - k.x, dz = c.z - k.z;
  if (k.r) { const d = Math.hypot(dx, dz) || 1; return { wejscie: k.r + r - d, nx: dx / d, nz: dz / d }; }
  const co = Math.cos(k.kat), s = Math.sin(k.kat);
  const lx = dx * co - dz * s, lz = dx * s + dz * co, px = k.a / 2, pz = k.b / 2;
  let ox = lx - Math.max(-px, Math.min(px, lx)), oz = lz - Math.max(-pz, Math.min(pz, lz)), wejscie;
  const d = Math.hypot(ox, oz);
  if (d > 0) { wejscie = r - d; ox /= d; oz /= d; }
  else if (px - Math.abs(lx) < pz - Math.abs(lz)) { wejscie = r + px - Math.abs(lx); ox = Math.sign(lx) || 1; oz = 0; }
  else { wejscie = r + pz - Math.abs(lz); ox = 0; oz = Math.sign(lz) || 1; }
  return { wejscie, nx: ox * co + oz * s, nz: -ox * s + oz * co };
}


// A rail does not throw the car back: it guides it along and straightens it a little.
function otrzyj(p, k, nx, nz, wejscie) {
  const vn = p.vx * nx + p.vz * nz;
  p.x += nx * wejscie; p.z += nz * wejscie;
  if (vn < 0) { p.vx -= 1.1 * vn * nx; p.vz -= 1.1 * vn * nz; }
  const sx = Math.sin(p.kat), sz = Math.cos(p.kat), wzdluz = Math.sign(sx * Math.sin(k.kat) + sz * Math.cos(k.kat)) || 1;
  let e = k.kat + (wzdluz > 0 ? 0 : Math.PI) - p.kat; e = Math.atan2(Math.sin(e), Math.cos(e));
  const doBarierki = (sx * nx + sz * nz) * Math.sign(p.predkosc || 1) < 0; // only when the front points at the rail
  if (doBarierki && Math.abs(p.predkosc) > 3) { p.kat += e * 0.12; p.obrot *= 0.7; }
  return Math.max(0, -vn);
}

// The wedge between the cans pushes the car aside into one of them. It does not brake.
function rozdziel(p, k, os) {
  const { lx, lz } = { lx: (os.x - k.x) * Math.cos(k.kat) - (os.z - k.z) * Math.sin(k.kat), lz: (os.x - k.x) * Math.sin(k.kat) + (os.z - k.z) * Math.cos(k.kat) };
  if (Math.abs(lz) > k.b / 2) return;
  // The side is chosen by the middle of the car, so that the wedge never ends up between its wheels.
  const polowa = 4.3 * Math.min(1, 1.08 * (lz / k.b + 0.5)), s = Math.sign((p.x - k.x) * Math.cos(k.kat) - (p.z - k.z) * Math.sin(k.kat)) || 1, brak = Math.min(1.2, polowa - lx * s); if (brak <= 0) return;
  const nx = Math.cos(k.kat) * s, nz = -Math.sin(k.kat) * s, vn = p.vx * nx + p.vz * nz;
  p.x += nx * brak; p.z += nz * brak; if (vn < 0) { p.vx -= vn * nx; p.vz -= vn * nz; }
}

// A falling car slides down the side of the furniture instead of entering it.
export function odsunOdMebli(p) {
  for (const k of KOLIZJE) if (k.typ === 'mebel' && naPoziomie(k, p.y, p.x, p.z)) { const s = styk(p, k, 2.6); if (s.wejscie > 0) { const o = Math.min(s.wejscie, 0.8); p.x += s.nx * o; p.z += s.nz * o; } }
}

// Collisions with fixed objects. Returns the force of the impact.
export function zderzenia(p) {
  let uderzenie = 0;
  for (const i of [0, 1]) for (const k of KOLIZJE) {
    if (!naPoziomie(k, p.y, p.x, p.z)) continue;
    if (k.typ === 'mebel' && !k.pochyla && p.pod?.y1 !== undefined && p.y > k.y + k.wys - 1.8) continue; // here a ramp reaches the edge of the furniture
    const os = kolaAutka(p)[i];
    if (k.typ === 'klin') { rozdziel(p, k, os); continue; }
    const { wejscie, nx, nz } = styk(os, k, PROMIEN);
    if (wejscie <= 0) continue;
    const wzdluz = k.typ === 'mebel' && Math.abs(Math.sin(p.kat) * nx + Math.cos(p.kat) * nz) < LUZ_NA_BOKU;
    if (wzdluz) uderzenie = Math.max(uderzenie, otrzyj(p, { kat: Math.atan2(nx, nz) + Math.PI / 2 }, nx, nz, wejscie));
    else if (k.typ === 'barierka') uderzenie = Math.max(uderzenie, otrzyj(p, k, nx, nz, wejscie));
    else if (k.miekkie) { // fabric: it stops the car like a cushion, without throwing it back or making a bang
      const u = odbij(p, os, nx, nz, wejscie, 0, 0, 1); p.vx *= 0.93; p.vz *= 0.93; p.obrot *= 0.7;
      if (u > 5) p.wTkanine = { nr: k.miekkie - 1, sila: u, kat: Math.atan2(-nx, -nz) };
    } else uderzenie = Math.max(uderzenie, odbij(p, os, nx, nz, wejscie));
  }
  return uderzenie;
}

// An orange rolls like a stone: heavy, it bounces the car and only changes its own direction.
const TEMPO = 34, CIEZAR = 0.4;
export const nowaPomarancza = (droga, nr) => {
  const [x, z, h] = droga[0], y = poziomRzeczy(x, z, h);
  return { nr, wiek: 0, typ: nr % 2 ? 'mandarynka' : 'pomarancza', r: nr % 2 ? 3.2 : 4, tempo: TEMPO, droga, cel: 1, x, z, y: y + 26, vx: 0, vz: 0, vy: 0, wolna: false, wPowietrzu: true, poza: 0, naCel: 0, koniec: false };
};

// A vegetable rolls round its own path and returns to it after a hit. A cucumber is long, so it counts as three balls in a row.
const WARZYWA = { pomidor: { r: 3, ciezar: 1.2 }, cytryna: { r: 2.5, ciezar: 1.25 },  odkurzacz: { r: 8.5, ciezar: 0.12, tempo: 13 }, ogorek: { r: 2, ciezar: 1.1, kule: [0, 4.6, -4.6] }, kaczka: { r: 3.4, ciezar: 1.2 } };
export const noweWarzywo = ({ typ, droga, postac, los }, nr) => ({ ...nowaPomarancza(droga, nr), tempo: 24, ...WARZYWA[typ], ...LEKARSKIE[postac], typ, postac, los, petla: true, os: 0, odUderzenia: 0 });
// A medicine ball weighs 5 or 8 kg and the car 48 g. The collision uses real masses: the car bounces off and the ball rolls on.
const MASA_AUTKA = 0.048, LEKARSKIE = { lekarska5: { kg: 5, r: 8, zasieg: 6.1, tempo: 36 }, lekarska8: { kg: 8, r: 10, zasieg: 7, tempo: 27 } }, SPREZYSTOSC = 0.55, ROZRZUT = [0.55, 1.7]; // on every stretch the ball draws a speed: this many times the pace from the table
const noweTempo = (o) => LEKARSKIE[o.postac].tempo * (ROZRZUT[0] + (ROZRZUT[1] - ROZRZUT[0]) * (o.los ?? Math.random)());
const kule = (o) => (o.kule ?? [0]).map((d) => ({ x: o.x + Math.sin(o.os ?? 0) * d, z: o.z + Math.cos(o.os ?? 0) * d }));

export function krokPomaranczy(o, dt, p, ciazenie) {
  const pod = podpora(o.x, o.z, o.y);
  o.poza = pod ? 0 : o.poza + dt; o.koniec = o.poza > 3.5 || (!o.petla && (o.wiek += dt) > (TOR.czasKuli ?? Infinity));
  if (o.wPowietrzu || !pod || o.y - pod.h > 0.6) { // falls onto the table or off it
    o.wPowietrzu = true; o.vy -= ciazenie * dt; o.y += o.vy * dt;
    const x = o.x, z = o.z; o.x += o.vx * dt; o.z += o.vz * dt;
    if (sciana(o.x, o.z, o.y)) { o.x = x; o.z = z; o.vx *= -0.4; o.vz *= -0.4; }
    const dno = pod ? pod.h : dnoPod(o.x, o.z);
    if (o.y <= dno) { if (!pod && TOR.napelnianie && dno > poziomPodlogi() && !o.wpadla) { o.wpadla = true; o.plusk = true; o.vx *= 0.2; o.vz *= 0.2; } o.y = dno; o.vy *= -0.4; if (o.vy < 12) { o.vy = 0; o.wPowietrzu = !pod; } }
    return 0;
  }
  o.y = pod.h;
  if (o.petla) {
    if (o.wolna && (o.odUderzenia += dt) > 2.5) { o.wolna = false; o.odUderzenia = 0; }
    o.cel %= o.droga.length;
    if (o.kule && Math.hypot(o.vx, o.vz) > 5) { let e = Math.atan2(o.vx, o.vz) + Math.PI / 2 - o.os; e -= Math.round(e / Math.PI) * Math.PI; o.os += e * Math.min(1, 2.5 * dt); } // rolls sideways
  }
  if (o.typ === 'odkurzacz') { // checks every second whether it has moved. When stuck, it backs up and heads for another point
    o.zegar = (o.zegar ?? 0) + dt; o.cofa = Math.max(0, (o.cofa ?? 0) - dt); o.stad ??= { x: o.x, z: o.z };
    if (o.zegar > 1) { if (Math.hypot(o.x - o.stad.x, o.z - o.stad.z) < 5 && !o.cofa) { o.cofa = 0.9; o.wolna = false; o.uciekaj = Math.atan2(-o.vx, -o.vz) + 0.8 * Math.sin(o.x + o.z); o.cel = (o.cel + (o.proby = (o.proby ?? 0) + 1)) % o.droga.length; o.naCel = 0; } o.zegar = 0; o.stad = { x: o.x, z: o.z }; }
  }
  if (o.cofa > 0) { o.vx = Math.sin(o.uciekaj) * o.tempo; o.vz = Math.cos(o.uciekaj) * o.tempo; }
  else if (!o.wolna && o.cel < o.droga.length) { // its own path, turns gently
    const [cx, cz] = o.droga[o.cel], dx = cx - o.x, dz = cz - o.z, d = Math.hypot(dx, dz) || 1, t = Math.min(1, 2.6 * dt);
    o.vx += ((dx / d) * o.tempo - o.vx) * t; o.vz += ((dz / d) * o.tempo - o.vz) * t;
    o.naCel += dt; if (d < 9 || o.naCel > 12) { o.cel++; o.naCel = 0; if (o.kg) o.tempo = noweTempo(o); }
  } else { // after a hit or at the end of its path it rolls straight
    const v = Math.hypot(o.vx, o.vz) || 1, t = 1 + (o.tempo / v - 1) * Math.min(1, 0.8 * dt); o.vx *= t; o.vz *= t;
  }
  const x0 = o.x, z0 = o.z;
  o.x += o.vx * dt; o.z += o.vz * dt;
  if (sciana(o.x, o.z, o.y)) { o.x = x0; o.z = z0; o.vx *= -0.8; o.vz *= -0.8; o.cel++; }

  for (const k of KOLIZJE) for (let i = 0; i < (o.kule?.length ?? 1); i++) {
    if (!naPoziomie(k, o.y, o.x, o.z)) continue;
    const { nx, nz, wejscie } = styk(kule(o)[i], k, o.r); if (wejscie <= 0) continue;
    o.x += nx * wejscie; o.z += nz * wejscie;
    const vn = o.vx * nx + o.vz * nz; if (vn < 0) { o.vx -= 1.8 * vn * nx; o.vz -= 1.8 * vn * nz; }
  }
  return p ? zderzZOwocem(o, p) : 0;
}

// Fruit or vegetables always slow you down, no matter who hit whom.
const PO_OWOCU = 0.55, PRZERWA = 0.8; // how much speed is left and how often in seconds it can repeat
export function zderzZOwocem(o, p) {
  if (o.wPowietrzu || p.rura || Math.abs(p.y - o.y) > 4) return 0;
  let sila = 0;
  for (const i of [0, 1]) for (const c of kule(o)) {
    const os = kolaAutka(p)[i], dx = os.x - c.x, dz = os.z - c.z, d = Math.hypot(dx, dz) || 1, wejscie = (o.zasieg ?? o.r) + PROMIEN - d;
    if (wejscie <= 0) continue;
    if (o.kg) { // the heavier the ball, the less momentum it loses
      const m = o.kg / (o.kg + MASA_AUTKA), u = odbij(p, os, dx / d, dz / d, wejscie, o.vx, o.vz, (1 + SPREZYSTOSC) * m), k = (1 + SPREZYSTOSC) * (1 - m);
      o.vx -= (dx / d) * u * k; o.vz -= (dz / d) * u * k; sila = Math.max(sila, u);
      if (u > 14 && !p.wLocie) { Object.assign(p, { wLocie: true, odbicie: p.y, y: p.y + 0.3, vy: 12 + 3 * o.kg }); p.obrot += (i ? -1 : 1) * 0.35 * o.kg; } // the mass lifts the car off the ground, a heavier one higher
      continue;
    }
    const u = odbij(p, os, dx / d, dz / d, wejscie, o.vx, o.vz, o.petla ? 0.4 : 1.35); // a light vegetable brakes the car less
    const masa = o.ciezar ?? CIEZAR; o.vx -= (dx / d) * u * masa; o.vz -= (dz / d) * u * masa;
    if (u > 14) { o.wolna = true; o.odUderzenia = 0; } // a strong hit changes its path
    sila = Math.max(sila, u);
    if (!p.poOwocu) { p.vx *= PO_OWOCU; p.vz *= PO_OWOCU; p.poOwocu = PRZERWA; }
  }
  return sila;
}

// Two oranges bounce off each other.
export function zderzPomarancze(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, w = a.r + b.r - d;
  if (w <= 0 || Math.abs(a.y - b.y) > a.r) return;
  const nx = dx / d, nz = dz / d, u = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
  a.x -= nx * w / 2; a.z -= nz * w / 2; b.x += nx * w / 2; b.z += nz * w / 2;
  if (u > 0) { a.vx -= nx * u; a.vz -= nz * u; b.vx += nx * u; b.vz += nz * u; a.wolna = b.wolna = true; }
}

// What spills or scatters after a hit. dalej = how far from the point of impact.
const ROZLANIE = {
  szklanka: { typ: 'mleko', rx: 15, rz: 8, dalej: 19, moc: 1 },
  kubek: { typ: 'woda', rx: 14, rz: 7.5, dalej: 17, moc: 1 },
  kakao: { typ: 'kakao', rx: 14, rz: 7.5, dalej: 17, moc: 1 },
  szampon: { typ: 'szampon', rx: 14, rz: 7.5, dalej: 17, moc: 1 },
  odzywka: { typ: 'odzywka', rx: 12, rz: 7, dalej: 15, moc: 1 },
  wazon: { typ: 'woda', rx: 13, rz: 7.5, dalej: 15, moc: 1 },
  solniczka: { typ: 'sol', rx: 8, rz: 5, dalej: 6.5, moc: 1 },
};

// Every further pass crushes the biscuit finer. Oil has a grip of about 0.01, so it stays much worse.
export const CIASTKO = [
  { chwyt: 0.62, rx: 6, rz: 5.2 }, { chwyt: 0.54, rx: 7, rz: 6 }, { chwyt: 0.47, rx: 8, rz: 6.8 }, { chwyt: 0.4, rx: 9, rz: 7.6 },
];

export const nowyRekwizyt = (r) => ({ ...r, vy: 0, uderzony: false, vx: 0, vz: 0, kierunek: 0, od: 0, przejazdy: 0, naNim: false });

// Moves a spill so that it does not stick out over the edge of the furniture.
function naMeblu(r, x, z, zapas) {
  const m = podpora(r.x, r.z, r.y)?.pow; if (!m || m.kat) return { x, z };
  const w = (v, srodek, bok) => { const luz = Math.max(0, bok / 2 - zapas); return Math.max(srodek - luz, Math.min(srodek + luz, v)); };
  return { x: w(x, m.x, m.a), z: w(z, m.z, m.b) };
}

// Bottles, glasses, mugs and vases: [mass, length]. A standing one takes speed from the car, a lying one still blocks over its whole length and has to be pushed away.
const NACZYNIA = { szampon: [1.25, 12.5], odzywka: [1.25, 12.5], szklanka: [0.8, 9.6], kubek: [0.8, 6.6], kakao: [0.9, 6.6], solniczka: [0.7, 6.6], wazon: [1, 11] }, PADA = 0.32;
const czesciNaczynia = (r, dl, czas) => { const lezy = Math.min(1, (czas - r.od) / PADA) ** 2, kx = Math.sin(r.kierunek), kz = Math.cos(r.kierunek), koniec = dl - r.r * 0.8; return [0, 0.5, 1].map((t) => ({ x: r.x + kx * koniec * t * lezy, z: r.z + kz * koniec * t * lezy, r: r.r * 0.9 })); };

// ciala: car wheels (with field p) and oranges. Returns a spill or crush event.
export function krokRekwizytu(r, ciala, czas, dt) {
  if (r.typ === 'herbatnik') return krokCiastka(r, ciala, czas);
  if (r.typ === 'mydlo') return krokMydla(r, ciala, czas, dt);
  if (r.typ === 'papier') return krokPapieru(r, ciala, czas, dt);
  if (r.typ === 'ramka') return krokRamki(r, ciala, czas);
  if (r.typ === 'figurka') return krokFigurki(r, ciala, czas, dt);
  if (r.uderzony) { // a knocked-over object slides and can be pushed
    const pod = podpora(r.x, r.z, r.y), x = r.x, z = r.z;
    r.x += r.vx * dt; r.z += r.vz * dt;
    if (sciana(r.x, r.z, r.y)) { r.x = x; r.z = z; r.vx = r.vz = 0; }
    if (pod && r.y - pod.h < 0.6) { r.y = pod.h; r.vy = 0; } else { r.vy -= 180 * dt; r.y = Math.max(dnoPod(r.x, r.z), r.y + r.vy * dt); }
    const t = Math.exp(-3.2 * dt); r.vx *= t; r.vz *= t;
  }
  const [masa, dlugosc] = NACZYNIA[r.typ] ?? [1, 6.6]; r.masa = masa;
  for (const c of ciala) {
    if (Math.abs(c.y - r.y) > 4) continue;
    if (r.uderzony) {
      for (const k of czesciNaczynia(r, dlugosc, czas)) {
        const dx = c.x - k.x, dz = c.z - k.z, d = Math.hypot(dx, dz) || 1, w = k.r + c.r - d; if (w <= 0) continue;
        const nx = dx / d, nz = dz / d, zbliza = -(c.vx * nx + c.vz * nz);
        r.kierunek += Math.max(-0.06, Math.min(0.06, ((k.x - r.x) * nz - (k.z - r.z) * nx) * 0.006)) * Math.min(1, Math.abs(zbliza) / 20); // pushed at the end, it turns
        if (c.p && w > 0.4) { c.p.x += nx * (w - 0.4) * 0.7; c.p.z += nz * (w - 0.4) * 0.7; } // the car never sinks into it
        pchnij(r, c, nx, nz, w);
      }
      continue;
    }
    const dx = c.x - r.x, dz = c.z - r.z, d = Math.hypot(dx, dz) || 1, wejscie = r.r + c.r - d;
    if (wejscie <= 0) continue;
    const v = Math.hypot(c.vx, c.vz);
    if (c.p && v < 14) { odbij(c.p, c, dx / d, dz / d, wejscie); continue; }
    r.uderzony = true; r.od = czas;
    const sx = -dx / d * 0.5 + c.vx / v * 0.5, sz = -dz / d * 0.5 + c.vz / v * 0.5, dl = Math.hypot(sx, sz) || 1;
    r.kierunek = Math.atan2(sx / dl, sz / dl);
    const zostaje = 1 / (1 + RZECZ * 1.6 * masa); r.vx = (sx / dl) * v * 0.72; r.vz = (sz / dl) * v * 0.72;
    if (c.p) { c.p.vx *= zostaje; c.p.vz *= zostaje; c.p.x += (dx / d) * Math.min(1, wejscie); c.p.z += (dz / d) * Math.min(1, wejscie); }
    const co = ROZLANIE[r.typ];
    const plama = { ...co, y: r.y, ...naMeblu(r, r.x + (sx / dl) * co.dalej, r.z + (sz / dl) * co.dalej, co.rx), kat: r.kierunek - Math.PI / 2, od: czas + (r.typ === 'solniczka' ? 0.12 : 0.22), nowa: true };
    if (r.typ !== 'solniczka') plama.zrodlo = { x: r.x + (sx / dl) * 5, z: r.z + (sz / dl) * 5 }; // the liquid flows from here
    r.plama = plama;
    return { typ: 'rozlanie', autko: c.p, plama };
  }
  return null;
}

// Pots: every now and then a drop jumps out. Some fly to where the car is about to be.
export function krokGarnkow(garnki, krople, p, czas, dt, ciazenie) {
  const zdarzenia = [], los = () => Math.random();
  for (const g of garnki) {
    if (Math.hypot(p.x - g.x, p.z - g.z) > 130 || los() > dt * 4.5) continue;
    const t = 0.42 + los() * 0.2, celuje = los() < 0.5 && !p.upadek && Math.abs(p.y - g.y) < 6, kat = los() * 6.28, d = g.r + 2 + los() * 14;
    let x = g.x + Math.sin(kat) * d, z = g.z + Math.cos(kat) * d;
    if (celuje) { x = p.x + p.vx * t + (los() - 0.5) * 9; z = p.z + p.vz * t + (los() - 0.5) * 9; }
    const dl = Math.hypot(x - g.x, z - g.z) || 1; if (dl > 34) continue; // it will not fly further
    const sx = g.x + ((x - g.x) / dl) * g.r * 0.5, sz = g.z + ((z - g.z) / dl) * g.r * 0.5, sy = g.y + g.h;
    krople.push({ plyn: g.plyn, x: sx, y: sy, z: sz, vx: (x - sx) / t, vz: (z - sz) / t, vy: (g.y - sy + 0.5 * ciazenie * t * t) / t, r: 0.35 + los() * 0.4 });
  }
  for (const g of TOR.kapie ?? []) if (Math.hypot(p.x - g.x, p.z - g.z) < 150 && los() < dt * 1.3) krople.push({ plyn: 'woda', x: g.x + (los() - 0.5) * 14, y: g.y, z: g.z + (los() - 0.5) * 14, vx: 0, vy: 0, vz: 0, r: 0.4 + los() * 0.4 });
  for (const k of krople) {
    k.vy -= ciazenie * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt;
    const dx = k.x - p.x, dz = k.z - p.z, s = Math.sin(p.kat), c = Math.cos(p.kat);
    if (!p.upadek && k.y < p.y + 3 && k.y > p.y - 1 && Math.abs(dx * c - dz * s) < 2.3 && Math.abs(dx * s + dz * c) < 4.4) { k.koniec = true; zdarzenia.push({ typ: 'ochlapanie', plyn: k.plyn, ile: 2, x: k.x, y: k.y, z: k.z }); continue; }
    const pod = podpora(k.x, k.z, k.y + 1);
    if (pod && k.y <= pod.h) { k.koniec = true; zdarzenia.push({ typ: 'kropla', plyn: k.plyn, x: k.x, y: pod.h, z: k.z, r: k.r }); } else if (k.y < -90) k.koniec = true;
  }
  return zdarzenia;
}

// A bar of soap slides far and leaves a slippery trail. It can be hit many times.
const SLAD = { co: 5.5, najwiecej: 16 };
function krokMydla(r, ciala, czas, dt) {
  for (const c of ciala) {
    if (Math.abs(c.y - r.y) > 3) continue;
    const dx = r.x - c.x, dz = r.z - c.z, d = Math.hypot(dx, dz) || 1, wejscie = r.r + c.r - d; if (wejscie <= 0) continue;
    r.x += (dx / d) * wejscie; r.z += (dz / d) * wejscie;
    const v = (c.vx - r.vx) * dx / d + (c.vz - r.vz) * dz / d; if (v <= 0) continue;
    r.vx += (dx / d) * v * 1.35; r.vz += (dz / d) * v * 1.35; r.uderzony = true; r.sladX ??= r.x; r.sladZ ??= r.z;
  }
  const v = Math.hypot(r.vx, r.vz); if (v < 1 && !r.vy) return null;
  const x = r.x, z = r.z, pod = podpora(r.x, r.z, r.y); r.x += r.vx * dt; r.z += r.vz * dt; r.kierunek += r.vx * 0.03 * dt;
  if (sciana(r.x, r.z, r.y)) { r.x = x; r.z = z; r.vx *= -0.6; r.vz *= -0.6; }
  for (const k of KOLIZJE) if (naPoziomie(k, r.y, r.x, r.z)) { const s = styk(r, k, r.r); if (s.wejscie > 0) { r.x += s.nx * s.wejscie; r.z += s.nz * s.wejscie; const vn = r.vx * s.nx + r.vz * s.nz; if (vn < 0) { r.vx -= 1.6 * vn * s.nx; r.vz -= 1.6 * vn * s.nz; } } }
  if (pod && r.y - pod.h < 0.6) { r.y = pod.h; r.vy = 0; } else { r.vy -= 180 * dt; r.y += r.vy * dt; const dno = dnoPod(r.x, r.z); if (r.y < dno) { r.y = dno; r.vy = 0; } return null; }
  const t = Math.exp(-1.1 * dt); r.vx *= t; r.vz *= t;
  if (Math.hypot(r.x - r.sladX, r.z - r.sladZ) < SLAD.co || r.przejazdy >= SLAD.najwiecej) return null;
  const kat = Math.atan2(r.x - r.sladX, r.z - r.sladZ) - Math.PI / 2; r.sladX = r.x; r.sladZ = r.z; r.przejazdy++;
  return { typ: 'slad', nowa: true, plama: { typ: 'mydliny', x: r.x, z: r.z, y: r.y, rx: 4.6, rz: 3.2, kat, moc: 1, od: czas, nowa: true } };
}

// A paper roll is heavy: you cannot drive through it, not even when it has fallen over. When hit, it stops the car,
// while it rolls on and leaves a ribbon behind. With every metre of paper it gets thinner, until only the tube is left.
const ROLKA = { zapas: 170, r: 5, tuba: 2.7, zatrzymuje: 14, zostaje: 0.08, pchana: 16 };
function krokPapieru(r, ciala, czas, dt) {
  r.zapas ??= ROLKA.zapas; r.pasy ??= []; r.toczenie ??= 0;
  let zdarzenie = null;
  for (const c of ciala) {
    if (Math.abs(c.y - r.y) > 5) continue;
    const dx = c.x - r.x, dz = c.z - r.z, d = Math.hypot(dx, dz) || 1, wejscie = r.r + c.r - d; if (wejscie <= 0) continue;
    const nx = dx / d, nz = dz / d, zbliza = (r.vx - c.vx) * nx + (r.vz - c.vz) * nz; // the speed at which they collide
    if (!c.p) { c.x += nx * wejscie; c.z += nz * wejscie; if (zbliza > 0) { c.vx += 1.3 * zbliza * nx; c.vz += 1.3 * zbliza * nz; r.vx -= 0.3 * zbliza * nx; r.vz -= 0.3 * zbliza * nz; } }
    else {
      const mocno = zbliza > ROLKA.zatrzymuje, v = Math.hypot(c.p.vx, c.p.vz);
      odbij(c.p, c, nx, nz, Math.min(wejscie, 2.5), r.vx, r.vz, 1);
      if (mocno) { // the roll escapes ahead of the car and a little sideways, to the nearer edge of the track
        const t = najblizszyPunkt(r.x, r.z, r.y), bx = Math.cos(t.kat), bz = -Math.sin(t.kat), bok = Math.sign((r.x - t.x) * bx + (r.z - t.z) * bz) || 1, pcha = Math.min(58, 14 + v * 0.52);
        const kx = -nx + bx * bok * 0.6, kz = -nz + bz * bok * 0.6, dl = Math.hypot(kx, kz) || 1; r.vx = (kx / dl) * pcha; r.vz = (kz / dl) * pcha;
        c.p.vx *= ROLKA.zostaje; c.p.vz *= ROLKA.zostaje; c.p.obrot *= 0.3;
        zdarzenie = r.uderzony ? { typ: 'uderzenie', sila: zbliza, autko: c.p } : { typ: 'rozlanie', autko: c.p, plama: { typ: 'papier', x: r.x, z: r.z, y: r.y } };
      } else if (zbliza > 0 && -(r.vx * nx + r.vz * nz) < ROLKA.pchana) { r.vx -= nx * zbliza; r.vz -= nz * zbliza; } // slow pushing: the roll slides, but slowly
    }
    if (!r.uderzony && Math.hypot(r.vx, r.vz) > 3) { r.uderzony = true; r.od = czas; r.os = Math.atan2(r.vx, r.vz); }
  }
  const v = Math.hypot(r.vx, r.vz);
  if (v > 1.5) {
    const x = r.x, z = r.z, t = Math.exp(-0.85 * dt); r.x += r.vx * dt; r.z += r.vz * dt; r.vx *= t; r.vz *= t;
    if (sciana(r.x, r.z, r.y)) { r.x = x; r.z = z; r.vx *= -0.4; r.vz *= -0.4; }
    for (const k of KOLIZJE) if (naPoziomie(k, r.y, r.x, r.z)) { const s = styk(r, k, r.r); if (s.wejscie > 0) { r.x += s.nx * s.wejscie; r.z += s.nz * s.wejscie; const vn = r.vx * s.nx + r.vz * s.nz; if (vn < 0) { r.vx -= 1.4 * vn * s.nx; r.vz -= 1.4 * vn * s.nz; } } }
    r.y = podpora(r.x, r.z, r.y)?.h ?? dnoPod(r.x, r.z); r.kierunek = Math.atan2(r.vx, r.vz);
    const e = Math.atan2(Math.sin(r.kierunek - r.os), Math.cos(r.kierunek - r.os)), skos = Math.abs(e) > Math.PI / 2 ? e - Math.sign(e) * Math.PI : e; // the roll's axis turns the shortest way
    r.os += skos * Math.min(1, 10 * dt); r.toczenie += (Math.hypot(r.x - x, r.z - z) / r.r) * (Math.abs(e) > Math.PI / 2 ? -1 : 1);
    zdarzenie ??= rozwin(r, x, z);
  } else r.vx = r.vz = 0;
  return zdarzenie ?? rozdarcie(r, ciala, czas);
}

// The ribbon grows with the roll's path. After a change of direction the next one begins.
function rozwin(r, x, z) {
  if (r.zapas <= 0) return null;
  const w = r.pasy.at(-1), skret = w && Math.abs(Math.atan2(Math.sin(r.kierunek - w.kierunek), Math.cos(r.kierunek - w.kierunek)));
  if (w && w.rx < 2.5 && skret > 0.3) { w.stad = { x, z }; w.rx = 0.1; w.kierunek = r.kierunek; } // a ribbon that has barely begun simply turns
  else if (!w || w.rozdarty || skret > 0.3) {
    if (r.pasy.length >= 10) return null;
    const plama = { typ: 'papier', x, z, y: r.y, rx: 0.1, rz: 5.2, kat: r.kierunek - Math.PI / 2, kierunek: r.kierunek, stad: { x, z }, moc: 1, nowa: true };
    r.pasy.push(plama); return { typ: 'slad', nowa: true, plama };
  }
  const dl = Math.hypot(r.x - w.stad.x, r.z - w.stad.z); if (dl <= 2 * w.rx) return null;
  r.zapas -= dl - 2 * w.rx; r.r = ROLKA.tuba + (ROLKA.r - ROLKA.tuba) * Math.sqrt(Math.max(0, r.zapas) / ROLKA.zapas);
  w.kierunek = Math.atan2(r.x - w.stad.x, r.z - w.stad.z); w.kat = w.kierunek - Math.PI / 2; w.rx = dl / 2; w.x = (w.stad.x + r.x) / 2; w.z = (w.stad.z + r.z) / 2;
  return null;
}

// A picture frame falls on its back and lies on the track: the glass is slippery.
function krokRamki(r, ciala, czas) {
  if (r.uderzony) return null;
  for (const c of ciala) {
    if (Math.abs(c.y - r.y) > 4) continue;
    const dx = c.x - r.x, dz = c.z - r.z, d = Math.hypot(dx, dz) || 1, wejscie = r.r + c.r - d, v = Math.hypot(c.vx, c.vz); if (wejscie <= 0) continue;
    if (c.p && v < 14) { odbij(c.p, c, dx / d, dz / d, wejscie); continue; }
    if (c.p) { c.p.vx *= 0.85; c.p.vz *= 0.85; }
    r.uderzony = true; r.od = czas; r.kierunek = Math.atan2(-dx / d * 0.5 + c.vx / (v || 1) * 0.5, -dz / d * 0.5 + c.vz / (v || 1) * 0.5);
    const { x, z } = naMeblu(r, r.x + Math.sin(r.kierunek) * 5.5, r.z + Math.cos(r.kierunek) * 5.5, 5.5);
    return { typ: 'rozlanie', autko: c.p, plama: { typ: 'szybka', x, z, y: r.y, rx: 5, rz: 6, kat: r.kierunek, moc: 1, od: czas + 0.25, nowa: true } };
  }
  return null;
}

// A pushed object: the car gives it part of its momentum. Mass 1 is a vase, the figurine has 1.35, so it starts slower, stops sooner and brakes the car more.
const RZECZ = 0.3; // how many cars an object of mass 1 weighs
export function pchnij(r, c, nx, nz, wejscie) {
  const v = c.p ?? c, m = c.p ? RZECZ * r.masa : 0; // the robot and balls of yarn push without resistance
  const zbliza = (r.vx - v.vx) * nx + (r.vz - v.vz) * nz, ile = Math.min(wejscie, 2);
  r.x -= (nx * ile) / r.masa; r.z -= (nz * ile) / r.masa; if (c.p) { c.p.x += nx * ile * (1 - 1 / r.masa); c.p.z += nz * ile * (1 - 1 / r.masa); }
  if (zbliza <= 0) return 0;
  const u = zbliza / (1 + m); r.vx -= nx * u; r.vz -= nz * u; if (c.p) { c.p.vx += nx * u * m; c.p.vz += nz * u * m; }
  return zbliza;
}
function sunie(r, dt) { // movement on furniture, falling off the edge and friction
  const pod = podpora(r.x, r.z, r.y), x = r.x, z = r.z; r.x += r.vx * dt; r.z += r.vz * dt;
  if (sciana(r.x, r.z, r.y)) { r.x = x; r.z = z; r.vx = r.vz = 0; }
  for (const k of KOLIZJE) if (k.typ !== 'mebel' && naPoziomie(k, r.y, r.x, r.z)) { const s = styk(r, k, r.r); if (s.wejscie > 0) { r.x += s.nx * s.wejscie; r.z += s.nz * s.wejscie; const vn = r.vx * s.nx + r.vz * s.nz; if (vn < 0) { r.vx -= vn * s.nx; r.vz -= vn * s.nz; } } }
  if (pod && r.y - pod.h < 0.6) { r.y = pod.h; r.vy = 0; } else { r.vy -= 180 * dt; r.y = Math.max(dnoPod(r.x, r.z), r.y + r.vy * dt); if (!r.uderzony) r.uderzony = true; }
  const t = Math.exp(-3.2 * r.masa * dt); r.vx *= t; r.vz *= t; if (Math.hypot(r.vx, r.vz) < 0.5) r.vx = r.vz = 0;
}

// Porcelain flamingo: touched lightly it only wobbles, hit hard it falls across the track and stays. There is always a way past.
export const FIGURKA = { prog: 34, kulki: [2, 6.5, 11] };
function krokFigurki(r, ciala, czas, dt) {
  if (r.uderzony || r.vx || r.vz) sunie(r, dt);
  const kulki = r.uderzony ? FIGURKA.kulki.map((o) => ({ x: r.x + Math.sin(r.pada) * o, z: r.z + Math.cos(r.pada) * o, r: r.wzor === 'slon' ? 3.2 : 2 })) : r.wzor === 'slon' ? [r, { x: r.x + Math.sin(r.pada) * 4.2, z: r.z + Math.cos(r.pada) * 4.2, r: 2.2 }] : [r]; let zdarzenie = null;
  for (const c of ciala) for (const k of kulki) {
    if (Math.abs(c.y - r.y) > 5) continue;
    const dx = c.x - k.x, dz = c.z - k.z, d = Math.hypot(dx, dz) || 1, wejscie = k.r + c.r - d; if (wejscie <= 0) continue;
    const zbliza = -(c.vx * dx + c.vz * dz) / d;
    if (r.uderzony && c.p) r.pada += Math.max(-0.05, Math.min(0.05, ((k.x - r.x) * (-dz / d) - (k.z - r.z) * (-dx / d)) * 0.004)) * -Math.min(1, Math.abs(zbliza) / 20); // pushed at the end, it turns
    pchnij(r, c, dx / d, dz / d, wejscie);
    if (r.uderzony || zdarzenie || zbliza < 4) continue;
    if (zbliza < FIGURKA.prog) { if (czas - (r.chwieje ?? -9) > 0.5) { r.chwieje = czas; zdarzenie = { typ: 'chwianie', autko: c.p }; } } else { r.uderzony = true; r.od = czas; zdarzenie = { typ: 'upadekFigurki', autko: c.p }; }
  }
  return zdarzenie;
}

// A lying ribbon slows you down. The first car to drive over it tears it to shreds.
function rozdarcie(r, ciala, czas) {
  for (const w of r.pasy) {
    if (w.rozdarty || w.rx < 6 || (w === r.pasy.at(-1) && (r.vx || r.vz))) continue;
    const c = Math.cos(w.kat), s = Math.sin(w.kat);
    const na = ciala.find((o) => { const dx = o.x - w.x, dz = o.z - w.z; return o.p && Math.abs(o.y - w.y) < 2 && ((dx * c - dz * s) / w.rx) ** 2 + ((dx * s + dz * c) / w.rz) ** 2 < 0.55 && Math.hypot(o.vx, o.vz) > 25; });
    if (na) { w.rozdarty = czas; w.moc = 0.4; return { typ: 'rozdarcie', plama: w, autko: na.p }; }
  }
  return null;
}

function krokCiastka(r, ciala, czas) {
  const zasieg = r.uderzony ? r.plama.rx * 0.8 : r.r;
  const jest = ciala.some((c) => Math.abs(c.y - r.y) < 2 && Math.hypot(c.x - r.x, c.z - r.z) < zasieg + c.r * 0.6 && Math.hypot(c.vx, c.vz) > 4);
  const nowy = jest && !r.naNim; r.naNim = jest;
  if (!nowy || r.przejazdy >= CIASTKO.length) return null;
  const poziom = CIASTKO[r.przejazdy++];
  if (!r.uderzony) { r.uderzony = true; r.od = czas; r.plama = { typ: 'ciastko', x: r.x, z: r.z, y: r.y, moc: 1, od: czas - 1, nowa: true, ...poziom }; return { typ: 'kruszenie', plama: r.plama, nowa: true }; }
  Object.assign(r.plama, poziom);
  return { typ: 'kruszenie', plama: r.plama };
}
