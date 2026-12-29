// Car body shapes. Every car is a function (x, y, z) -> number:
// negative = inside the car, positive = air, zero = surface.
// Unit: centimetre. Front of the car: +z, up: +y.

const mieszaj = (a, b, t) => a + (b - a) * t;
const zakres = (t) => Math.min(1, Math.max(0, t));
const gladko = (a, b, v) => { const t = zakres((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const dzwon = (v, srodek, szer) => Math.exp(-(((v - srodek) / szer) ** 2));

// Smooth joining and subtracting of shapes. k = rounding radius.
const lacz = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const przetnij = (a, b, k) => -lacz(-a, -b, k);
const wytnij = (a, b, k) => przetnij(a, -b, k);

// A smooth curve through points [z, value] (without waves between them).
export function krzywa(punkty) {
  const n = punkty.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((punkty[i + 1][1] - punkty[i][1]) / (punkty[i + 1][0] - punkty[i][0]));
  for (let i = 0; i < n; i++) {
    if (i === 0) m.push(d[0]);
    else if (i === n - 1) m.push(d[n - 2]);
    else m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  }
  return (z) => {
    if (z <= punkty[0][0]) return punkty[0][1];
    if (z >= punkty[n - 1][0]) return punkty[n - 1][1];
    let i = 0; while (z > punkty[i + 1][0]) i++;
    const h = punkty[i + 1][0] - punkty[i][0], t = (z - punkty[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return punkty[i][1] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t)
      + punkty[i + 1][1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2);
  };
}

function pudelko(x, y, z, sx, sy, sz, r) {
  const a = Math.abs(x) - sx + r, b = Math.abs(y) - sy + r, c = Math.abs(z) - sz + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r;
}

// Ordinary body: lower part with bonnet and boot, cabin, wheel arches and bumpers. Curves along the car describe the shape.
function nadwozie(k, o) {
  return (xx, y, z) => {
    const x = Math.abs(xx);
    // blisters: the metal above a wheel bulges gently and fades below the window line
    const blister = o.blistry ? o.blistry * (dzwon(z, k.przod, 0.82) + dzwon(z, k.tyl, 0.9)) * (1 - gladko(0.95, 1.36, y)) : 0;
    const w = o.obrys(z) + blister - 0.1 * gladko(o.pas - 0.5, o.pas + 0.1, y) - 0.1 * (1 - gladko(o.prog, o.prog + 0.4, y));
    let f = przetnij((x - w) * 0.97, (y - o.maska(z) + o.wypukla * x * x) * 0.95, o.rog);
    f = przetnij(f, o.prog - y, 0.16);
    f = przetnij(f, Math.max(z - o.przod + o.luk * x * x, o.tyl - z + o.luk * x * x), o.rog);
    const t = zakres((y - o.pas) / (o.wys - o.pas)), wk = mieszaj(o.kabDol, o.kabGora, t);
    let kab = przetnij((x - wk) * 0.95, (y - o.dach(z) + 0.035 * x * x) * o.stromo, o.rogDachu);
    kab = przetnij(kab, Math.max(o.pas - 0.5 - y, z - o.kabPrzod, o.kabTyl - z), 0.16);
    f = lacz(f, kab, 0.1);
    for (const [zk, r] of [[k.przod, k.rPrzod], [k.tyl, k.rTyl]]) {
      const yk = k.yk ?? r, od = Math.hypot(z - zk, y - yk), dol = yk - r;
      // Wheel arches: a thin rim, or a full round mudguard as on old lorries.
      if (o.blotniki) f = lacz(f, Math.max(Math.hypot((od - r - 0.13) * 0.9, Math.max(0, Math.abs(x - (o.blotnikX ?? 1.5)) - 0.34)) - 0.17, dol + r * 0.55 - y), 0.22);
      else f = lacz(f, przetnij(Math.max(Math.abs(od - r - 0.16) - o.rant, (o.wn ?? 1.0) - x, dol + r * 0.6 - y), x - o.obrys(zk) - o.poszerz, 0.09), 0.12);
      f = wytnij(f, Math.max(od - r - 0.1, (o.wn ?? 1.0) + .05 - x), 0.1);
      if (!o.blotniki && !o.bezScianki) f = lacz(f, scianka(x, y, od, r), 0.06);
    }
    for (const [zz, yy, hh] of o.zderzaki) f = lacz(f, pudelko(x, y - yy, z - zz + Math.sign(zz) * 0.05 * x * x, o.obrys(zz) + 0.08, hh, 0.2, 0.1), 0.05);
    for (const [px, py, pz, sx, sy, sz] of o.wneki ?? []) f = wytnij(f, pudelko(x - px, y - py, z - pz, sx, sy, sz, 0.06), 0.06);
    for (const [px, py, pz, sx, sy, sz] of o.dodatki ?? []) f = lacz(f, pudelko(x - px, y - py, z - pz, sx, sy, sz, 0.05), 0.08);
    return f;
  };
}

// Inner wall of a wheel arch. Without it a low bonnet would leave a hole between the arch and the body.
const scianka = (x, y, od, r) => Math.max(Math.abs(x - 1.03) - 0.045, od - r - 0.16, r - y);

// 01 Apex Sport: a long-distance racing car with a teardrop cabin between tall wings.
function apex() {
  const deck = krzywa([[-4.05, 1.18], [-3, 1.3], [-1.6, 1.36], [-0.4, 1.2], [1.2, 1.06], [2.4, 0.86], [3.4, 0.62], [4.05, 0.42]]);
  const obrys = krzywa([[-4.05, 1.68], [-2.3, 1.86], [-1.1, 1.72], [0.2, 1.5], [1.2, 1.6], [2.35, 1.84], [3.3, 1.76], [4.05, 1.5]]);
  const dach = krzywa([[-3.7, 1.2], [-2.6, 1.62], [-1.5, 2.0], [-0.6, 2.16], [0.1, 2.12], [0.8, 1.84], [1.5, 1.42], [2.3, 0.88]]);
  return (xx, y, z) => {
    const x = Math.abs(xx);
    const w = obrys(z) - 0.14 * (1 - gladko(0.25, 0.6, y)) - 0.18 * gladko(0.95, 1.6, y) * dzwon(z, 0, 1.6);
    const blot = (0.74 * dzwon(z, 2.25, 1.15) + 0.18 * dzwon(z, 3.5, 0.7)) * gladko(0.62, 1.12, x) + 0.42 * dzwon(z, -2.35, 1.35) * gladko(0.7, 1.2, x) + 0.1 * gladko(0.4, -0.8, z) * gladko(0.9, 1.3, x);
    let f = przetnij((x - w) * 0.95, (y - deck(z) - blot) * 0.78, 0.3);
    f = przetnij(f, 0.24 - y, 0.12); f = przetnij(f, Math.max(z - 3.98 + 0.13 * x * x, -3.95 - z), 0.12);
    const t = zakres((y - 1.1) / 1.05), wk = mieszaj(1.12, 0.66, t) - 0.45 * gladko(-0.8, -3.4, z);
    let kab = przetnij((x - wk) * 0.88, (y - dach(z) + 0.1 * x * x) * 0.78, 0.26); kab = przetnij(kab, Math.max(0.7 - y, z - 2.4, -3.7 - z), 0.1); f = lacz(f, kab, 0.12);
    for (const [zk, r] of [[2.35, 0.7], [-2.3, 0.74]]) { const od = Math.hypot(z - zk, y - r); f = wytnij(f, Math.max(od - r - 0.08, 1.1 - x), 0.05); f = lacz(f, scianka(x, y, od, r), 0.05); }
    f = wytnij(f, pudelko(x, y - 0.38, z - 4.0, 1.12, 0.1, 0.4, 0.05), 0.06); // front opening
    f = wytnij(f, pudelko(x - 1.58, y - 0.92, z + 1.15, 0.2, 0.26, 0.28, 0.08), 0.08); // side intakes
    f = wytnij(f, pudelko(x, y - 0.86, z + 4.05, 1.5, 0.17, 0.3, 0.05), 0.06);
    f = wytnij(f, pudelko(x, y - 0.4, z + 4.1, 1.3, 0.2, 0.55, 0.05), 0.06);
    return lacz(f, pudelko(x, y - 2.14, z + 0.35, 0.24, 0.13, 0.42, 0.1), 0.12); // roof scoop
  };
}

// 02 Turbo Hauler: a low family van with a sloping nose and wide arches.
const hauler = () => nadwozie({ przod: 2.45, tyl: -2.3, rPrzod: 0.68, rTyl: 0.68, yk: 0.7 }, {
  maska: krzywa([[-4, 1.72], [2, 1.72], [2.9, 1.6], [3.55, 1.42], [3.98, 1.16]]), obrys: krzywa([[-4, 1.42], [-3.5, 1.64], [-2, 1.7], [2.4, 1.72], [3.3, 1.6], [3.98, 1.26]]),
  dach: krzywa([[-3.95, 1.8], [-3.74, 2.3], [-3.5, 2.78], [-3, 2.94], [-1, 3.04], [0.3, 3.0], [1.0, 2.8], [1.9, 2.28], [2.75, 1.7], [3.2, 1.3]]),
  pas: 1.68, prog: 0.24, przod: 3.95, tyl: -3.9, luk: 0.08, wypukla: 0.045, rog: 0.24, wys: 3.04, kabDol: 1.58, kabGora: 1.2, stromo: 0.7, rogDachu: 0.28, kabPrzod: 3.0, kabTyl: -3.84,
  rant: 0.05, poszerz: 0.13, blistry: 0.06, zderzaki: [[3.86, 0.46, 0.2], [-3.84, 0.5, 0.22]],
  wneki: [[0, 0.62, 4.06, 0.86, 0.17, 0.24], [1.26, 0.6, 3.95, 0.2, 0.14, 0.3], [0, 1.12, 4.05, 0.72, 0.13, 0.14]], dodatki: [[0, 2.92, -3.74, 1.06, 0.045, 0.34]],
});

// 03 Drift Wagon: a boxy estate of the eighties with bolted-on arches.
const wagon = () => nadwozie({ przod: 2.42, tyl: -2.2, rPrzod: 0.63, rTyl: 0.63, yk: 0.65 }, {
  maska: krzywa([[-4, 1.56], [1.2, 1.58], [3.2, 1.48], [4, 1.42]]), obrys: krzywa([[-4, 1.5], [-3.4, 1.56], [3, 1.56], [4, 1.48]]),
  dach: krzywa([[-3.92, 1.5], [-3.6, 2.04], [-3.3, 2.44], [-3, 2.54], [-0.2, 2.6], [0.35, 2.52], [0.85, 2.14], [1.55, 1.56], [1.8, 1.2]]),
  pas: 1.54, prog: 0.28, przod: 3.96, tyl: -3.92, luk: 0.025, wypukla: 0.015, rog: 0.12, wys: 2.6, kabDol: 1.44, kabGora: 1.16, stromo: 0.72, rogDachu: 0.14, kabPrzod: 1.7, kabTyl: -3.86,
  rant: 0.07, poszerz: 0.2, zderzaki: [[3.92, 0.62, 0.2], [-3.88, 0.6, 0.18]], wneki: [[0, 1.16, 4.06, 1.42, 0.18, 0.13], [0, 0.5, 4.1, 0.9, 0.16, 0.3]], dodatki: [[0, 2.52, -3.42, 1.06, 0.035, 0.3]],
});

// 04 Rally Storm: a short rally hatchback with swollen arches.
const rally = () => nadwozie({ przod: 2.15, tyl: -2.1, rPrzod: 0.63, rTyl: 0.63, yk: 0.65 }, {
  maska: krzywa([[-3.6, 1.56], [1.2, 1.56], [2.4, 1.44], [3.1, 1.3], [3.5, 1.12]]), obrys: krzywa([[-3.6, 1.42], [-3, 1.54], [2.6, 1.54], [3.5, 1.34]]),
  dach: krzywa([[-3.5, 1.5], [-3.2, 1.92], [-2.8, 2.42], [-2.4, 2.58], [-1.2, 2.66], [-0.1, 2.62], [0.35, 2.48], [0.95, 2.02], [1.6, 1.5], [1.9, 1.1]]),
  pas: 1.52, prog: 0.28, przod: 3.46, tyl: -3.4, luk: 0.05, wypukla: 0.03, rog: 0.2, wys: 2.66, kabDol: 1.4, kabGora: 1.1, stromo: 0.72, rogDachu: 0.2, kabPrzod: 1.85, kabTyl: -3.32,
  rant: 0.07, poszerz: 0.2, blistry: 0.12, zderzaki: [[3.36, 0.56, 0.26], [-3.34, 0.58, 0.24]], wneki: [[0, 0.62, 3.6, 0.86, 0.1, 0.24], [0, 1.5, 2.3, 0.62, 0.09, 0.2]],
  dodatki: [[0, 2.68, -0.36, 0.36, 0.07, 0.24], [0, 0.28, 3.5, 1.4, 0.035, 0.2]],
});

// 05 Terra-Beast: a lifted pickup with an open bed.
const beast = () => { const f = nadwozie({ przod: 2.5, tyl: -2.4, rPrzod: 0.86, rTyl: 0.86, yk: 1.2 }, {
  maska: krzywa([[-4, 2.46], [-1, 2.46], [1.4, 2.5], [3.2, 2.4], [4, 2.22]]), obrys: krzywa([[-4, 1.52], [-3, 1.58], [3, 1.58], [4, 1.42]]),
  dach: krzywa([[-1.35, 2.4], [-1.18, 3.2], [-0.95, 3.52], [0.45, 3.56], [0.8, 3.42], [1.25, 2.96], [1.8, 2.44], [2.1, 2]]),
  pas: 2.44, prog: 1.3, przod: 3.92, tyl: -3.92, luk: 0.045, wypukla: 0.02, rog: 0.18, wys: 3.56, kabDol: 1.46, kabGora: 1.18, stromo: 0.74, rogDachu: 0.18, kabPrzod: 2.05, kabTyl: -1.3,
  rant: 0.04, poszerz: 0.1, zderzaki: [], wneki: [[0, 1.95, 4.05, 0.98, 0.26, 0.16]], dodatki: [[0, 2.5, 2.2, 0.7, 0.05, 0.95]],
}); return (x, y, z) => wytnij(f(x, y, z), pudelko(x, y - 2.5, z + 2.68, 1.3, 0.62, 1.14, 0.06), 0.05); };

// 06 Mad Bus: an upright box with a separate bonnet, high above off-road wheels.
const madbus = () => nadwozie({ przod: 2.7, tyl: -2.35, rPrzod: 0.92, rTyl: 0.92, yk: 1.2 }, {
  maska: krzywa([[-4, 2.6], [2, 2.6], [2.8, 2.52], [3.6, 2.36], [4, 2.14]]), obrys: krzywa([[-4, 1.66], [-3.7, 1.72], [1.5, 1.72], [1.9, 1.52], [3.2, 1.36], [4, 1.22]]),
  dach: krzywa([[-3.98, 3.7], [-3.84, 4.12], [-3.5, 4.36], [-1, 4.44], [1, 4.4], [1.5, 4.26], [1.72, 3.9], [1.95, 2.7], [2.1, 2]]),
  pas: 2.56, prog: 1.22, przod: 3.92, tyl: -3.92, luk: 0.05, wypukla: 0.08, rog: 0.24, wys: 4.44, kabDol: 1.72, kabGora: 1.56, stromo: 0.74, rogDachu: 0.42, kabPrzod: 2.02, kabTyl: -3.9,
  blotniki: true, blotnikX: 1.42, zderzaki: [], wneki: [[0, 1.86, 4.05, 0.72, 0.34, 0.16]],
});

// 07 Micro Monster: a tiny round car of the sixties sitting high on enormous wheels.
const monster = () => { const f = nadwozie({ przod: 1.62, tyl: -1.5, rPrzod: 0.52, rTyl: 0.52, yk: 0.42 }, {
  maska: krzywa([[-2.7, 0.9], [-2.4, 1.28], [-1.8, 1.44], [0.9, 1.46], [1.7, 1.36], [2.2, 1.14], [2.55, 0.78]]), obrys: krzywa([[-2.7, 0.86], [-2.3, 1.12], [-1.2, 1.24], [1.2, 1.24], [2.1, 1.1], [2.6, 0.8]]),
  dach: krzywa([[-2.6, 0.9], [-2.2, 1.5], [-1.7, 2.1], [-1.1, 2.42], [-0.3, 2.52], [0.35, 2.42], [0.75, 2.12], [1.15, 1.56], [1.45, 1.1]]),
  pas: 1.42, prog: 0.22, przod: 2.62, tyl: -2.6, luk: 0.2, wypukla: 0.12, rog: 0.42, wys: 2.52, kabDol: 1.14, kabGora: 0.86, stromo: 0.72, rogDachu: 0.4, kabPrzod: 1.4, kabTyl: -2.5,
  rant: 0.05, poszerz: 0.1, wn: 0.62, bezScianki: true, zderzaki: [],
}); return (x, y, z) => f(x, y - 2.0, z); };

// 08 Sand Storm: only the tub, the nose and the roof panel. The rest is a frame made of tubes.
const buggy = () => {
  const gora = krzywa([[-1.7, 1.92], [-0.9, 2.0], [0.9, 1.92], [1.6, 1.74], [2.6, 1.42], [3.5, 1.1]]), obrys = krzywa([[-1.7, 0.86], [-0.9, 1.12], [0.9, 1.08], [1.8, 0.78], [3.5, 0.46]]), spod = krzywa([[-1.7, 0.86], [0.6, 0.72], [2.2, 0.76], [3.5, 0.88]]);
  return (xx, y, z) => {
    const x = Math.abs(xx); let f = przetnij((x - obrys(z) + 0.18 * Math.abs(y - 1.35)) * 0.92, Math.max((y - gora(z)) * 0.92, spod(z) - y), 0.07);
    f = przetnij(f, Math.max(z - 3.45, -1.7 - z), 0.08); f = wytnij(f, pudelko(x, y - 2.0, z + 0.25, 0.84, 0.92, 1.05, 0.08), 0.04);
    return Math.min(f, pudelko(x, y - 3.0 + 0.05 * x * x - 0.02 * z, z + 0.45, 0.86, 0.045, 0.78, 0.04));
  };
};
export const KSZTALTY = { apex, hauler, wagon, rally, beast, madbus, monster, buggy };
