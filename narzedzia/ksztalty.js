// Kształty karoserii. Każde auto to funkcja (x, y, z) -> liczba:
// ujemna = środek auta, dodatnia = powietrze, zero = powierzchnia.
// Jednostka: centymetr. Przód auta: +z, góra: +y.

const mieszaj = (a, b, t) => a + (b - a) * t;
const zakres = (t) => Math.min(1, Math.max(0, t));
const gladko = (a, b, v) => { const t = zakres((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const dzwon = (v, srodek, szer) => Math.exp(-(((v - srodek) / szer) ** 2));

// Łagodne łączenie i odejmowanie brył. k = promień zaokrąglenia.
const lacz = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const przetnij = (a, b, k) => -lacz(-a, -b, k);
const wytnij = (a, b, k) => przetnij(a, -b, k);

// Gładka krzywa przez punkty [z, wartość] (bez falowania między punktami).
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
  sportowe: { przod: 2.42, tyl: -2.32, rPrzod: 0.63, rTyl: 0.7 },
  van: { przod: 2.5, tyl: -2.3, rPrzod: 0.72, rTyl: 0.72 },
  terenowka: { przod: 2.35, tyl: -2.3, rPrzod: 0.86, rTyl: 0.86 },
  osobowka: { przod: 2.4, tyl: -2.25, rPrzod: 0.62, rTyl: 0.62 },
  kompakt: { przod: 2.02, tyl: -2.06, rPrzod: 0.6, rTyl: 0.6 },
  autobus: { przod: 2.55, tyl: -2.3, rPrzod: 1, rTyl: 1 },
};

// Zwykłe nadwozie: dół z maską i bagażnikiem, kabina, nadkola i zderzaki. Kształt opisują krzywe wzdłuż auta.
function nadwozie(k, o) {
  return (xx, y, z) => {
    const x = Math.abs(xx);
    // blistry: blacha nad kołem wybrzusza się łagodnie i ginie pod linią szyb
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
      // Błotniki: zwykłe są cienkim rantem, a kanciaste pełną płytą nad kołem.
      const pelny = o.kanciaste && ((Math.abs((z - zk) / (r + 0.38)) ** 5 + (Math.max(0, y - r) / (r + 0.3)) ** 5) ** 0.2 - 1) * r;
      const rant = Math.max(o.kanciaste ? pelny : Math.abs(od - r - 0.16) - o.rant, x - o.obrys(zk) - o.poszerz, 1.3 - x, r * 0.6 - y);
      f = lacz(f, rant, 0.12);
      f = wytnij(f, Math.max(od - r - 0.1, 1.05 - x), 0.06);
    }
    for (const [zz, yy, hh] of o.zderzaki) f = lacz(f, pudelko(x, y - yy, z - zz + Math.sign(zz) * 0.05 * x * x, o.obrys(zz) + 0.08, hh, 0.2, 0.1), 0.05);
    for (const [px, py, pz, sx, sy, sz] of o.wneki ?? []) f = wytnij(f, pudelko(x - px, y - py, z - pz, sx, sy, sz, 0.06), 0.06);
    for (const [px, py, pz, sx, sy, sz] of o.dodatki ?? []) f = lacz(f, pudelko(x - px, y - py, z - pz, sx, sy, sz, 0.05), 0.08);
    return f;
  };
}

// Van w stylu dawnych busów, ale usportowiony: niski, gładki, z szerokimi nadkolami, dokładką z przodu i lotką na dachu.
const van = () => nadwozie(KOLA.van, {
  maska: krzywa([[-4, 1.62], [2.7, 1.62], [3.5, 1.5], [3.98, 1.12]]), obrys: krzywa([[-4, 1.52], [-3.4, 1.8], [2.7, 1.82], [3.45, 1.66], [3.98, 1.22]]),
  dach: krzywa([[-3.95, 2.3], [-3.65, 2.86], [-3.1, 3.08], [-0.4, 3.18], [1.6, 3.12], [2.35, 2.86], [2.95, 2.25], [3.5, 1.5], [3.85, 0.95]]),
  pas: 1.6, prog: 0.2, przod: 3.96, tyl: -3.86, luk: 0.09, wypukla: 0.04, rog: 0.5, wys: 3.16, kabDol: 1.7, kabGora: 1.26, stromo: 0.62, rogDachu: 0.55, kabPrzod: 3.7, kabTyl: -3.74,
  rant: 0.1, poszerz: 0.12, zderzaki: [],
  dodatki: [[0, 3.06, -3.72, 1.12, 0.045, 0.42], [0, 0.26, 3.72, 1.42, 0.05, 0.3], [0, 0.26, 0.1, 1.86, 0.06, 1.55], [0, 0.3, -3.7, 1.35, 0.07, 0.25]],
});

// Terenówka: kanciasta, wysoko zawieszona, z szerokimi nadkolami i grubymi zderzakami.
const terenowka = () => nadwozie(KOLA.terenowka, {
  maska: krzywa([[-4, 1.94], [0.9, 1.95], [3.2, 1.86], [3.8, 1.74]]), obrys: krzywa([[-4, 1.66], [-3.5, 1.72], [3, 1.7], [3.8, 1.58]]),
  dach: krzywa([[-3.7, 2.95], [-3.4, 3.08], [0.4, 3.1], [0.75, 2.95], [1.35, 1.95], [1.6, 1.4]]),
  pas: 1.92, prog: 0.72, przod: 3.72, tyl: -3.66, luk: 0.015, wypukla: 0.012, rog: 0.16, wys: 3.1, kabDol: 1.62, kabGora: 1.42, stromo: 0.72, rogDachu: 0.18, kabPrzod: 1.6, kabTyl: -3.6,
  rant: 0.12, poszerz: 0.36, kanciaste: true, zderzaki: [[3.82, 0.86, 0.17], [-3.72, 0.86, 0.17]],
  wneki: [[0, 1.45, 3.78, 0.78, 0.22, 0.16]], dodatki: [[0, 1.98, 2.3, 0.5, 0.06, 0.9]],
});

// Osobówka: typowe rodzinne kombi z długim dachem do samego tyłu i wyraźną maską.
const osobowka = () => nadwozie(KOLA.osobowka, {
  maska: krzywa([[-4, 1.52], [1.2, 1.52], [2.2, 1.46], [3.3, 1.28], [3.75, 1.1], [3.98, 0.86]]), obrys: krzywa([[-4, 1.5], [-3.5, 1.7], [-2.2, 1.78], [2.4, 1.76], [3.4, 1.62], [3.98, 1.3]]),
  dach: krzywa([[-3.95, 1.4], [-3.75, 1.85], [-3.45, 2.3], [-3.1, 2.44], [-1.6, 2.54], [-0.2, 2.54], [0.45, 2.38], [1.1, 1.98], [1.85, 1.46], [2.3, 1.05]]),
  pas: 1.48, prog: 0.3, przod: 3.95, tyl: -3.9, luk: 0.05, wypukla: 0.025, rog: 0.26, wys: 2.54, kabDol: 1.56, kabGora: 1.2, stromo: 0.72, rogDachu: 0.28, kabPrzod: 2.25, kabTyl: -3.8,
  rant: 0.04, poszerz: 0.02, zderzaki: [[3.86, 0.54, 0.2], [-3.82, 0.56, 0.2]], wneki: [[0, 0.5, 4.05, 0.95, 0.08, 0.22]],
  dodatki: [[0, 2.36, -3.5, 1.02, 0.04, 0.22]],
});

// Kompakt: rajdowy hatchback z dawnych lat. Nadkola to lekkie przetłoczenia blachy, a szyby i klapa są mocno pochylone.
const kompakt = () => nadwozie(KOLA.kompakt, {
  maska: krzywa([[-3.3, 1.42], [1.2, 1.44], [2.2, 1.34], [2.8, 1.2], [3.2, 1.02]]), obrys: krzywa([[-3.3, 1.3], [-2.9, 1.44], [-2, 1.49], [2, 1.48], [2.8, 1.4], [3.2, 1.24]]),
  dach: krzywa([[-3.2, 1.42], [-2.98, 1.8], [-2.62, 2.26], [-2.2, 2.42], [-1.2, 2.48], [-0.2, 2.46], [0.22, 2.33], [0.75, 1.92], [1.3, 1.46], [1.7, 1.0]]),
  pas: 1.42, prog: 0.27, przod: 3.14, tyl: -3.12, luk: 0.05, wypukla: 0.03, rog: 0.24, wys: 2.48, kabDol: 1.33, kabGora: 1.06, stromo: 0.72, rogDachu: 0.24, kabPrzod: 1.7, kabTyl: -3.02,
  rant: 0.035, poszerz: 0.15, blistry: 0.17, zderzaki: [[3.06, 0.54, 0.2], [-3.04, 0.56, 0.2]], wneki: [[0, 0.5, 3.24, 0.72, 0.07, 0.2]],
  dodatki: [[0, 2.36, -2.74, 0.98, 0.035, 0.24], [0, 2.49, -0.32, 0.2, 0.06, 0.2], [0, 1.39, 1.98, 0.34, 0.045, 0.34], [0, 0.27, 3.16, 1.16, 0.03, 0.16]],
});

// Szkolny autobus: wysokie pudło, krótka maska i nadkola nad wielkimi terenowymi kołami.
const autobus = () => nadwozie(KOLA.autobus, {
  maska: krzywa([[-4, 2.4], [2, 2.4], [3, 2.32], [3.6, 2.16], [3.95, 1.9]]), obrys: krzywa([[-4, 1.7], [-3.7, 1.82], [1.9, 1.82], [2.4, 1.5], [3.95, 1.36]]),
  dach: krzywa([[-3.95, 3.7], [-3.7, 4.12], [-3.2, 4.3], [1.5, 4.3], [1.95, 4.12], [2.15, 3.4], [2.32, 2.4], [2.5, 1.6]]),
  pas: 2.3, prog: 0.95, przod: 3.9, tyl: -3.86, luk: 0.02, wypukla: 0.02, rog: 0.24, wys: 4.3, kabDol: 1.8, kabGora: 1.56, stromo: 0.7, rogDachu: 0.42, kabPrzod: 2.42, kabTyl: -3.82,
  rant: 0.13, poszerz: 0.14, zderzaki: [[3.94, 1.12, 0.2], [-3.88, 1.12, 0.2]], wneki: [[0, 1.75, 4, 0.72, 0.28, 0.16]],
});

function sportowe() {
  const k = KOLA.sportowe;
  const maska = krzywa([[-4.05, 1.5], [-3.6, 1.62], [-2.4, 1.6], [-1, 1.42], [0.6, 1.36], [1.6, 1.34], [2.6, 1.22], [3.5, 0.98], [4.05, 0.74]]);
  const spod = krzywa([[-4.05, 0.5], [-3.4, 0.34], [-2, 0.28], [2.6, 0.28], [4.05, 0.32]]);
  const obrys = krzywa([[-4.05, 1.5], [-3.7, 1.72], [-2.4, 1.93], [-0.9, 1.76], [0.4, 1.7], [2.3, 1.84], [3.2, 1.72], [3.8, 1.42], [4.05, 1.08]]);
  const dach = krzywa([[-3.5, 1.35], [-2.6, 1.72], [-1.6, 2.1], [-0.7, 2.3], [-0.05, 2.32], [0.5, 2.18], [1.1, 1.82], [1.75, 1.36], [2.2, 1.0]]);

  return (xx, y, z) => {
    const x = Math.abs(xx);
    // Dolna część: maska, błotniki, drzwi, tył.
    const w = obrys(z) - 0.16 * gladko(0.95, 1.7, y) - 0.12 * (1 - gladko(0.28, 0.7, y))
      - 0.07 * dzwon(y, 0.82, 0.2) * dzwon(z, 0.1, 1.5);
    const blotnik = 0.32 * dzwon(z, k.przod, 0.95) * gladko(0.5, 1.3, x)
      + 0.24 * dzwon(z, k.tyl, 1.1) * gladko(0.7, 1.5, x);
    const gora = maska(z) + blotnik - 0.05 * x * x * 0.4 + 0.07 * dzwon(x, 0, 0.5) * dzwon(z, 2.3, 1.2);
    let f = przetnij((x - w) * 0.95, (y - gora) * 0.9, 0.42);
    f = przetnij(f, spod(z) - y, 0.22);
    f = przetnij(f, Math.abs(z) - 4.0 + 0.05 * x * x, 0.3);

    // Kabina.
    const wysokosc = zakres((y - 1.3) / 1.05);
    const wk = mieszaj(1.42, 0.98, wysokosc) - 0.12 * gladko(-1.4, -3.2, z);
    let kab = przetnij((x - wk) * 0.9, (y - dach(z) + 0.05 * x * x) * 0.8, 0.3);
    kab = przetnij(kab, Math.max(1.0 - y, Math.abs(z + 0.6) - 2.8), 0.1);
    f = lacz(f, kab, 0.13);

    // Poszerzone nadkola i wycięcia na koła.
    for (const [zk, r] of [[k.przod, k.rPrzod], [k.tyl, k.rTyl]]) {
      const od = Math.hypot(z - zk, y - r);
      const rant = Math.max(Math.abs(od - r - 0.15) - 0.06, x - obrys(zk) + 0.02, 1.4 - x, r * 0.75 - y);
      f = lacz(f, rant, 0.2);
      f = wytnij(f, Math.max(od - r - 0.09, 1.08 - x), 0.07);
    }

    // Wloty powietrza: przód, boki za drzwiami, żebra na masce.
    f = wytnij(f, pudelko(x, y - 0.55, z - 4.05, 0.62, 0.13, 0.42, 0.09), 0.08);
    f = wytnij(f, pudelko(x - 1.18, y - 0.58, z - 3.75, 0.24, 0.15, 0.5, 0.09), 0.08);
    const u = (z + 1.12) * 0.94 + (y - 1.0) * 0.34;
    f = wytnij(f, pudelko(x - 1.86, y - 1.0 , u, 0.24, 0.27, 0.3, 0.12), 0.12);
    // Tył: wnęka tablicy i dyfuzor.
    f = wytnij(f, pudelko(x, y - 0.95, z + 4.12, 0.5, 0.16, 0.2, 0.06), 0.06);
    f = wytnij(f, pudelko(x, y - 0.42, z + 4.1, 1.15, 0.2, 0.42, 0.08), 0.08);
    // Lotka na krawędzi bagażnika.
    f = lacz(f, pudelko(x, y - 1.66 + 0.05 * x * x - (-3.7 - z) * 0.25, z + 3.66 - 0.07 * x * x, 1.5, 0.045, 0.3, 0.04), 0.2);
    return f;
  };
}

export const KSZTALTY = { sportowe, van, terenowka, osobowka, kompakt, autobus };
