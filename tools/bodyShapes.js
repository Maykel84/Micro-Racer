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

export const KOLA = {
  sportowe: { przod: 2.42, tyl: -2.32, rPrzod: 0.63, rTyl: 0.67 },
  van: { przod: 2.5, tyl: -2.3, rPrzod: 0.72, rTyl: 0.72 },
  terenowka: { przod: 2.35, tyl: -2.3, rPrzod: 0.86, rTyl: 0.86 },
  osobowka: { przod: 2.42, tyl: -2.25, rPrzod: 0.65, rTyl: 0.65 },
  kompakt: { przod: 2.02, tyl: -2.06, rPrzod: 0.6, rTyl: 0.6 },
  autobus: { przod: 2.75, tyl: -2.2, rPrzod: 0.92, rTyl: 0.92 },
};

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
      const od = Math.hypot(z - zk, y - r);
      if (o.kanciaste) { // off-roader: a wide angular opening, the flat mudguards above it are separate parts
        f = wytnij(f, Math.max((((Math.abs(z - zk) / 1.0) ** 5 + (Math.max(0, y - r) / 0.9) ** 5) ** 0.2 - 1) * r, 1.02 - x), 0.05); continue;
      }
      // Wheel arches: a thin rim, or a full round mudguard as on old lorries.
      if (o.blotniki) f = lacz(f, Math.max(Math.hypot((od - r - 0.13) * 0.9, Math.max(0, Math.abs(x - 1.5) - 0.34)) - 0.17, r * 0.55 - y), 0.22);
      else f = lacz(f, przetnij(Math.max(Math.abs(od - r - 0.16) - o.rant, 1.0 - x, r * 0.6 - y), x - o.obrys(zk) - o.poszerz, 0.09), 0.12);
      f = wytnij(f, Math.max(od - r - 0.1, 1.05 - x), 0.1);
      if (!o.blotniki) f = lacz(f, scianka(x, y, od, r), 0.06);
    }
    for (const [zz, yy, hh] of o.zderzaki) f = lacz(f, pudelko(x, y - yy, z - zz + Math.sign(zz) * 0.05 * x * x, o.obrys(zz) + 0.08, hh, 0.2, 0.1), 0.05);
    for (const [px, py, pz, sx, sy, sz] of o.wneki ?? []) f = wytnij(f, pudelko(x - px, y - py, z - pz, sx, sy, sz, 0.06), 0.06);
    for (const [px, py, pz, sx, sy, sz] of o.dodatki ?? []) f = lacz(f, pudelko(x - px, y - py, z - pz, sx, sy, sz, 0.05), 0.08);
    return f;
  };
}

// Inner wall of a wheel arch. Without it a low bonnet would leave a hole between the arch and the body.
const scianka = (x, y, od, r) => Math.max(Math.abs(x - 1.03) - 0.045, od - r - 0.16, r - y);

// Van in the style of old buses: rounded nose, upright sides, tall windscreen and a long, slightly curved roof.
const van = () => nadwozie(KOLA.van, {
  maska: krzywa([[-4, 1.7], [3.1, 1.7], [3.62, 1.6], [3.92, 1.3]]), obrys: krzywa([[-4, 1.5], [-3.5, 1.72], [2.6, 1.75], [3.3, 1.67], [3.98, 1.36]]),
  dach: krzywa([[-3.95, 2.2], [-3.78, 2.72], [-3.4, 3.03], [-2.4, 3.17], [1.4, 3.19], [2.5, 3.08], [2.95, 2.82], [3.32, 2.3], [3.7, 1.66], [4, 1.1]]),
  pas: 1.68, prog: 0.26, przod: 3.95, tyl: -3.88, luk: 0.075, wypukla: 0.03, rog: 0.46, wys: 3.19, kabDol: 1.68, kabGora: 1.33, stromo: 0.66, rogDachu: 0.5, kabPrzod: 3.8, kabTyl: -3.8,
  rant: 0.04, poszerz: 0.07, blistry: 0.05, zderzaki: [[3.86, 0.5, 0.13], [-3.84, 0.5, 0.13]],
});

// Off-roader: a narrow angular body, high off the ground. The wide, flat mudguards stand out from it.
const terenowka = () => nadwozie(KOLA.terenowka, {
  maska: krzywa([[-4, 2.05], [0.9, 2.05], [3.2, 2.0], [3.8, 1.94]]), obrys: krzywa([[-4, 1.52], [1.1, 1.53], [2.2, 1.44], [3.8, 1.34]]),
  dach: krzywa([[-3.7, 2.99], [-3.4, 3.08], [0.4, 3.1], [0.72, 2.98], [1.2, 2.05], [1.4, 1.5]]),
  pas: 2.02, prog: 0.78, przod: 3.62, tyl: -3.6, luk: 0.012, wypukla: 0.02, rog: 0.13, wys: 3.1, kabDol: 1.49, kabGora: 1.34, stromo: 0.72, rogDachu: 0.15, kabPrzod: 1.45, kabTyl: -3.56,
  kanciaste: true, zderzaki: [[3.78, 0.86, 0.17], [-3.68, 0.86, 0.17]], dodatki: [[0, 2.02, 2.2, 0.46, 0.055, 0.85]],
});

// Fast estate: low and wide, with a long roof falling towards a slanted tailgate, swollen arches and a blunt nose.
const osobowka = () => nadwozie(KOLA.osobowka, {
  maska: krzywa([[-4, 1.5], [1.2, 1.5], [2.2, 1.45], [3.2, 1.32], [3.75, 1.16], [3.98, 0.94]]), obrys: krzywa([[-4, 1.46], [-3.4, 1.68], [-2.2, 1.76], [0, 1.68], [2.4, 1.75], [3.3, 1.66], [3.98, 1.36]]),
  dach: krzywa([[-3.95, 1.36], [-3.72, 1.62], [-3.3, 2.06], [-2.9, 2.27], [-1.6, 2.4], [-0.2, 2.42], [0.45, 2.3], [1.1, 1.94], [1.85, 1.46], [2.3, 1.05]]),
  pas: 1.46, prog: 0.26, przod: 3.95, tyl: -3.9, luk: 0.06, wypukla: 0.03, rog: 0.24, wys: 2.42, kabDol: 1.52, kabGora: 1.14, stromo: 0.72, rogDachu: 0.26, kabPrzod: 2.25, kabTyl: -3.8,
  rant: 0.06, poszerz: 0.08, blistry: 0.09, zderzaki: [[3.86, 0.5, 0.18], [-3.82, 0.54, 0.2]],
  wneki: [[0, 0.72, 4.06, 0.74, 0.26, 0.17], [1.24, 0.56, 4.0, 0.24, 0.16, 0.22], [0.62, 1.52, 2.62, 0.17, 0.07, 0.36]],
  dodatki: [[0, 2.24, -3.24, 1.0, 0.035, 0.24], [0, 1.45, 2.4, 0.32, 0.03, 0.9]],
});

// Compact: a rally hatchback from the old days. The arches are light creases, and the windows and tailgate are steeply slanted.
const kompakt = () => nadwozie(KOLA.kompakt, {
  maska: krzywa([[-3.3, 1.42], [1.2, 1.44], [2.2, 1.34], [2.8, 1.2], [3.2, 1.02]]), obrys: krzywa([[-3.3, 1.3], [-2.9, 1.44], [-2, 1.49], [2, 1.48], [2.8, 1.4], [3.2, 1.24]]),
  dach: krzywa([[-3.2, 1.42], [-2.98, 1.8], [-2.62, 2.26], [-2.2, 2.42], [-1.2, 2.48], [-0.2, 2.46], [0.22, 2.33], [0.75, 1.92], [1.3, 1.46], [1.7, 1.0]]),
  pas: 1.42, prog: 0.27, przod: 3.14, tyl: -3.12, luk: 0.05, wypukla: 0.03, rog: 0.24, wys: 2.48, kabDol: 1.33, kabGora: 1.06, stromo: 0.72, rogDachu: 0.24, kabPrzod: 1.7, kabTyl: -3.02,
  rant: 0.05, poszerz: 0.13, blistry: 0.16, zderzaki: [[3.06, 0.54, 0.2], [-3.04, 0.56, 0.2]], wneki: [[0, 0.5, 3.24, 0.72, 0.07, 0.2]],
  dodatki: [[0, 2.36, -2.74, 0.98, 0.035, 0.24], [0, 2.49, -0.32, 0.2, 0.06, 0.2], [0, 1.36, 2.0, 0.3, 0.035, 0.7], [0, 0.27, 3.16, 1.16, 0.03, 0.16]],
});

// School bus: a rounded passenger box, a separate rounded bonnet between full mudguards and large off-road wheels.
const autobus = () => nadwozie(KOLA.autobus, {
  maska: krzywa([[-4, 2.3], [2, 2.36], [2.7, 2.34], [3.4, 2.2], [3.75, 2.04], [3.95, 1.8]]), obrys: krzywa([[-4, 1.64], [-3.6, 1.8], [1.7, 1.8], [2.15, 1.52], [3.2, 1.32], [3.95, 1.16]]),
  dach: krzywa([[-3.98, 3.3], [-3.8, 3.8], [-3.3, 4.12], [-1, 4.24], [1.2, 4.18], [1.75, 4.0], [2.08, 3.5], [2.32, 2.5], [2.5, 1.7]]),
  pas: 2.26, prog: 0.85, przod: 3.9, tyl: -3.9, luk: 0.05, wypukla: 0.09, rog: 0.3, wys: 4.24, kabDol: 1.8, kabGora: 1.54, stromo: 0.7, rogDachu: 0.72, kabPrzod: 2.42, kabTyl: -3.88,
  blotniki: true, zderzaki: [[3.98, 0.94, 0.15], [-3.92, 0.98, 0.17]], wneki: [[0, 1.6, 4.0, 0.6, 0.36, 0.14]],
});

function sportowe() {
  const k = KOLA.sportowe;
  const maska = krzywa([[-4.05, 1.42], [-3.6, 1.52], [-2.4, 1.52], [-1, 1.42], [0.6, 1.37], [1.6, 1.35], [2.6, 1.25], [3.4, 1.07], [3.8, 0.94], [4.05, 0.8]]);
  const spod = krzywa([[-4.05, 0.5], [-3.4, 0.34], [-2, 0.28], [2.6, 0.28], [4.05, 0.32]]);
  const obrys = krzywa([[-4.05, 1.42], [-3.6, 1.64], [-2.4, 1.78], [-0.9, 1.7], [0.4, 1.65], [2.3, 1.73], [3.2, 1.64], [3.75, 1.44], [4.05, 1.16]]);
  const dach = krzywa([[-3.5, 1.35], [-2.6, 1.72], [-1.6, 2.1], [-0.7, 2.3], [-0.05, 2.32], [0.5, 2.18], [1.1, 1.82], [1.75, 1.36], [2.2, 1.0]]);

  return (xx, y, z) => {
    const x = Math.abs(xx);
    // Lower part: bonnet, wings, doors, rear.
    const w = obrys(z) - 0.16 * gladko(0.95, 1.7, y) - 0.12 * (1 - gladko(0.28, 0.7, y))
      - 0.04 * dzwon(y, 0.8, 0.2) * dzwon(z, 0.1, 1.4);
    const blotnik = 0.15 * dzwon(z, k.przod, 1.0) * gladko(0.5, 1.3, x)
      + 0.16 * dzwon(z, k.tyl, 1.15) * gladko(0.7, 1.5, x);
    const gora = maska(z) + blotnik - 0.05 * x * x * 0.4 + 0.03 * dzwon(x, 0, 0.6) * dzwon(z, 2.3, 1.2);
    let f = przetnij((x - w) * 0.95, (y - gora) * 0.9, 0.42);
    f = przetnij(f, spod(z) - y, 0.22);
    f = przetnij(f, Math.abs(z) - 4.0 + 0.05 * x * x, 0.3);

    // Cabin.
    const wysokosc = zakres((y - 1.3) / 1.05);
    const wk = mieszaj(1.42, 0.98, wysokosc) - 0.12 * gladko(-1.4, -3.2, z);
    let kab = przetnij((x - wk) * 0.9, (y - dach(z) + 0.05 * x * x) * 0.8, 0.3);
    kab = przetnij(kab, Math.max(1.0 - y, Math.abs(z + 0.6) - 2.8), 0.1);
    f = lacz(f, kab, 0.13);

    // Widened arches and wheel cut-outs.
    for (const [zk, r] of [[k.przod, k.rPrzod], [k.tyl, k.rTyl]]) {
      const od = Math.hypot(z - zk, y - r);
      const rant = przetnij(Math.max(Math.abs(od - r - 0.17) - 0.07, 1.0 - x, r * 0.75 - y), x - obrys(zk) - 0.03, 0.1);
      f = lacz(f, rant, 0.14);
      f = wytnij(f, Math.max(od - r - 0.1, 1.08 - x), 0.1); f = lacz(f, scianka(x, y, od, r), 0.06);
    }

    // Air intakes: front, sides behind the doors, ribs on the bonnet.
    f = wytnij(f, pudelko(x, y - 0.55, z - 4.05, 0.62, 0.13, 0.42, 0.09), 0.08);
    f = wytnij(f, pudelko(x - 1.16, y - 0.54, z - 3.86, 0.2, 0.11, 0.4, 0.07), 0.08);
    const u = (z + 1.12) * 0.94 + (y - 1.0) * 0.34;
    f = wytnij(f, pudelko(x - 1.76, y - 0.98, u, 0.16, 0.2, 0.2, 0.08), 0.08);
    // Rear: plate recess and diffuser.
    f = wytnij(f, pudelko(x, y - 0.95, z + 4.12, 0.5, 0.16, 0.2, 0.06), 0.06);
    f = wytnij(f, pudelko(x, y - 0.42, z + 4.1, 1.15, 0.2, 0.42, 0.08), 0.08);
    // Lip on the edge of the boot.
    f = lacz(f, pudelko(x, y - 1.6 + 0.05 * x * x - (-3.7 - z) * 0.32, z + 3.66 - 0.07 * x * x, 1.36, 0.045, 0.32, 0.04), 0.2);
    return f;
  };
}

export const KSZTALTY = { sportowe, van, terenowka, osobowka, kompakt, autobus };
