// Lap of a 7.6 x 7 m gym: treadmill, plate bends, dumbbell rack, ropes, boxes, cable machine, bench, balls and rower.
// The fastest track in the game: long straights and wide bends, hindered mostly by hard moving gear (gymEquipment.js).
const Z = (typ, x0, x1, z0, z1, y, reszta = {}) => ({ typ, x: (x0 + x1) / 2, z: (z0 + z1) / 2, a: x1 - x0, b: z1 - z0, y, blok: true, ...reszta });
const TYL = Math.PI, PRAWO = Math.PI / 2;
// Row of treadmills driven towards -x. v = belt speed in cm/s: positive carries the car, negative brakes it.
const RZAD = { z: 485, y: 12, pas: 111, garb: 10, przerwa: 14, a: 38, wybicie: 2.8 };
const PASY = [75, -42].map((v, i) => ({ v, x1: 502 - i * (RZAD.pas + RZAD.garb + RZAD.przerwa) })).map((p) => ({ ...p, x0: p.x1 - RZAD.pas, z0: RZAD.z - RZAD.a / 2, z1: RZAD.z + RZAD.a / 2, y: RZAD.y }));
const KONIEC = PASY.at(-1).x0 - RZAD.garb;
const BIEZNIA = 14, SKRZYNIE = 70, ATLAS = 110, LAWKA = 40, SZYNA = 16; // heights of the levels

// Points of an arc from angle a0 to a1 in degrees: 0 = +x, 90 = +z.
const luk = (x, z, r, a0, a1, ile, szer, y = 0) => Array.from({ length: ile + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / ile) * Math.PI) / 180; return [Math.round((x + r * Math.cos(a)) * 10) / 10, Math.round((z + r * Math.sin(a)) * 10) / 10, szer, y]; });
// Banked bend: a quarter or half ring that rises towards its outer edge. od and kat in radians.
const banda = (x, z, r0, r1, wys, od, kat, x0, x1, z0, z1) => ({ ...Z('banda', x0, x1, z0, z1, 0), banda: { x, z, r0, r1, wys, od, kat } });

export default {
  nazwa: 'Siłownia',
  muzyka: 'silownia',
  szerokosc: 30,
  silownia: true, // look from gym.js, moving gear from gymEquipment.js
  podloga: 0,
  swiatlo: 'gym', // file with the baked light: assets/lighting/gym.bin
  pokoj: { x: 760, z: 700, zamkniety: true },
  start: { x: 145, z: 60, y: 0 },
  okrazenia: 3,
  srodek: [
    // rubber floor, skipping rope and a two-belt treadmill that you drive off
    [150, 60, 30], [240, 60, 30], [290, 60, 34], [335, 60, 34, BIEZNIA], [420, 60, 34, BIEZNIA], [508, 60, 34, BIEZNIA], [562, 60, 32],
    ...luk(620, 130, 70, -90, 90, 6, 32),
    // dumbbell rack and a slalom between kettlebells
    [570, 200, 28], [505, 200, 26], [440, 200, 28], [400, 207, 32], [355, 193, 32], [310, 207, 32], [268, 200, 32],
    ...luk(230, 270, 70, -90, -180, 3, 30),
    // ropes to the boxes, then a plank and the beam of the cable machine
    [160, 285, 27], [160, 400, 27, 35], [160, 515, 27, SKRZYNIE], ...luk(210, 600, 50, 180, 90, 3, 27, SKRZYNIE), [240, 650, 28, SKRZYNIE], [356, 650, 30, ATLAS], [470, 650, 32, ATLAS], [570, 650, 30, ATLAS],
    ...luk(610, 600, 50, 90, 0, 3, 27, ATLAS),
    // bench back, seat under the barbell and a jump to the mat
    [660, 512, 27, 75], [660, 425, 27, LAWKA], [660, 382, 27, LAWKA], [660, 325, 30],
    ...luk(615, 313, 48, 0, -90, 3, 30),
    // medicine balls: three straights and two wide U-turns
    [540, 265, 30], [400, 265, 30], ...luk(270, 320, 55, -90, -270, 6, 30), [400, 375, 32], [510, 375, 30], ...luk(540, 430, 55, -90, 90, 6, 30), [540, 485, 32], [502, 485, 32, RZAD.y], [370, 485, 32, RZAD.y], [KONIEC, 485, 32, RZAD.y], [205, 485, 30], [160, 485, 28],
    ...luk(100, 430, 55, 90, 180, 3, 28),
    // rower
    [45, 385, 28, SZYNA], [45, 300, 28, SZYNA], [45, 225, 28, SZYNA], [45, 180, 28], ...luk(105, 120, 60, 180, 270, 3, 29),
  ],
  loty: [{ x0: 511, x1: 556, z0: 30, z1: 90 }, { x0: 630, x1: 690, z0: 322, z1: 379 }, { x0: 208, x1: KONIEC - 1, z0: 465, z1: 505 }],
  powierzchnie: [
    Z('posadzka', 0, 760, 0, 700, 0, { gr: 3 }),
    { typ: 'najazd', grubo: 14, x: 312.5, z: 60, kat: PRAWO, a: 40, b: 45, y: 0, y1: BIEZNIA }, Z('bieznia', 335, 510, 40, 80, BIEZNIA, { gr: 14 }),
    banda(620, 130, 62, 92, 11, -PRAWO, TYL, 620, 712, 38, 222), banda(230, 270, 62, 92, 10, TYL, PRAWO, 138, 230, 178, 270),
    // row of treadmills: ramp, belts, shaped housing ends to jump from and slanted foam in the gaps that leads to the next treadmill
    { typ: 'najazd', grubo: 14, x: 521, z: RZAD.z, kat: -PRAWO, a: RZAD.a, b: 38, y: 0, y1: RZAD.y },
    ...PASY.map((p) => Z('bieznia', p.x0, p.x1, p.z0, p.z1, p.y, { gr: 12 })),
    ...PASY.map((p) => ({ typ: 'obudowa', grubo: 14, x: p.x0 - RZAD.garb / 2, z: RZAD.z, kat: -PRAWO, a: RZAD.a, b: RZAD.garb, y: RZAD.y, y1: RZAD.y + RZAD.wybicie })),
    ...PASY.slice(0, -1).map((p) => ({ typ: 'pianka', grubo: 12, x: p.x0 - RZAD.garb - RZAD.przerwa / 2, z: RZAD.z, kat: -PRAWO, a: RZAD.a, b: RZAD.przerwa, y: RZAD.y - 5, y1: RZAD.y })),
    { typ: 'liny', grubo: 5, x: 160, z: 400, kat: 0, a: 29, b: 230, y: 0, y1: SKRZYNIE },
    Z('skrzynie', 138, 240, 515, 682, SKRZYNIE, { gr: 70 }), { typ: 'kladka', x: 298, z: 650, kat: PRAWO, a: 36, b: 116, y: SKRZYNIE, y1: ATLAS },
    Z('belka', 356, 596, 632, 670, ATLAS, { gr: 5 }), Z('belka', 596, 684, 600, 682, ATLAS, { gr: 5 }),
    { typ: 'oparcie', grubo: 7, x: 660, z: 512.5, kat: TYL, a: 32, b: 175, y: ATLAS, y1: LAWKA }, Z('siedzisko', 644, 676, 380, 425, LAWKA, { gr: 8 }), Z('materac', 590, 700, 240, 380, 0.6, { gr: 0.6 }),
    { typ: 'najazd', grubo: 16, x: 45, z: 405, kat: TYL, a: 30, b: 40, y: 0, y1: SZYNA }, Z('szyna', 30, 60, 225, 385, SZYNA, { gr: 9 }), { typ: 'najazd', grubo: 16, x: 45, z: 204, kat: TYL, a: 30, b: 42, y: SZYNA, y1: 0 },
  ],
  sciany: [{ x: 380, z: -2, a: 800, b: 4 }, { x: -2, z: 350, a: 4, b: 740 }, { x: 762, z: 350, a: 4, b: 740 }, { x: 380, z: 702, a: 800, b: 4 }],

  // ---------- Moving gear (gymEquipment.js)
  bieznia: { x0: 335, x1: 510, z0: 40, z1: 80, y: BIEZNIA },
  rzad: PASY,
  skakanka: { x: 242, z0: 38, z1: 82, os: 9.6, r: 9.2 },
  // Six weight stacks above the beam, alternating sides. Each reaches past the middle of the route, so driving straight risks a hit and the way round is on the other side.
  stosy: [385, 421, 457, 493, 529, 565].map((x, i) => ({ x, z: i % 2 ? 645 : 655 })).map((s) => ({ ...s, a: 17, b: 15, y: ATLAS })),
  pilka: { x: 440, z: 321, r: 15, pole: [262, 575, 236, 458] },
  worek: { x: 215, z: 320, r: 6, dl: 100 },
  siodelko: { x: 45, z: 305, zasieg: 60, a: 17, b: 17, y: SZYNA },

  barierki: [
    [[290, 78.5, 0], [335, 78.5, BIEZNIA], [510, 78.5, BIEZNIA]], [[290, 41.5, 0], [335, 41.5, BIEZNIA], [510, 41.5, BIEZNIA]],
    // edge of the plates in both banked bends
    luk(620, 130, 91.5, -90, 90, 14, 0).map(([x, z]) => [x, z, 1, 15]), luk(230, 270, 91.5, -90, -180, 8, 0).map(([x, z]) => [x, z, 1, 15]),
    ...[-1, 1].map((s) => [[540, 485 + s * 17.5, 0], [502, 485 + s * 17.5, RZAD.y], [KONIEC, 485 + s * 17.5, RZAD.y]]), // along the row of treadmills
    // ropes, boxes, plank, beam and bench: on both sides
    [[146, 284, 0], [146, 515, SKRZYNIE], [146, 600, SKRZYNIE], [152, 628, SKRZYNIE], [172, 654, SKRZYNIE], [200, 665, SKRZYNIE], [240, 666.5, SKRZYNIE], [356, 668, ATLAS], [600, 668, ATLAS], [640, 656, ATLAS], [668, 628, ATLAS], [674.5, 600, ATLAS], [674.5, 425, LAWKA], [674.5, 381, LAWKA]],
    [[174, 284, 0], [174, 515, SKRZYNIE], [174, 598, SKRZYNIE], [185, 624, SKRZYNIE], [210, 634, SKRZYNIE], [240, 633.5, SKRZYNIE], [356, 633.5, ATLAS], [604, 633.5, ATLAS], [628, 626, ATLAS], [642, 612, ATLAS], [645.5, 600, ATLAS], [645.5, 425, LAWKA], [645.5, 381, LAWKA]],
    [[31.5, 424, 0], [31.5, 385, SZYNA], [31.5, 225, SZYNA], [31.5, 184, 0]], [[58.5, 424, 0], [58.5, 385, SZYNA], [58.5, 225, SZYNA], [58.5, 184, 0]],
  ],
  bramki: [[150, 60], [566, 60], [690, 130, 1], [590, 200], [428, 201], [285, 203], [160, 330, 14], [160, 560, SKRZYNIE], [300, 650, 90], [515, 650, ATLAS], [600, 650, ATLAS], [660, 386, LAWKA], [560, 265], [350, 265], [290, 375], [500, 375], [PASY[0].x0 + 45, 485, RZAD.y], [PASY[1].x0 + 85, 485, RZAD.y], [184, 485], [60, 468], [45, 355, SZYNA], [48, 140]],
  plamy: [
    { typ: 'magnezja', x: 180, z: 232, rx: 13, rz: 11, moc: 0.9 }, { typ: 'magnezja', x: 335, z: 372, rx: 14, rz: 9, moc: 0.9 }, { typ: 'magnezja', x: 205, z: 641, rx: 11, rz: 8, moc: 0.8, y: SKRZYNIE },
    { typ: 'woda', x: 470, z: 270, rx: 12, rz: 6.5, moc: 0.9 }, // the only liquid: a puddle from a water bottle
  ],
  rekwizyty: [],
  // Small massage balls that escaped from the basket.
  drogiPomaranczy: [
    [[600, 300], [500, 262], [400, 268], [300, 262], [225, 300], [240, 360], [400, 378], [560, 385]],
    [[250, 120], [180, 80], [110, 62], [60, 110], [45, 160]],
    [[400, 140], [390, 200], [300, 200], [200, 215], [150, 262]],
    [[560, 440], [470, 400], [380, 430], [270, 400], [120, 400], [100, 440], [60, 470]],
  ],
  // Huge medicine balls roll across two straights, back and forth. Both weigh what is written on them.
  warzywa: [
    { typ: 'lekarska', postac: 'lekarska5', droga: [[345, 240], [345, 430], [352, 436], [352, 240]] },
    { typ: 'lekarska', postac: 'lekarska8', droga: [[478, 432], [478, 240], [485, 236], [485, 432]] },
  ],
  kapie: null,
  odcinki: [['krazek', 'opaska'], ['opaska'], ['zacisk', 'krazek'], ['opaska', 'krazek']],
  odstepPlatkow: 15,
  pomaranczeNaStart: 1,
  czasKuli: 26,
  rzeczy: [],
  filary: [
    [362, 636, ATLAS, 0, 0], [362, 666, ATLAS, 0, 0], [470, 666, ATLAS, 0, 0], [470, 636, ATLAS, 0, 0], [592, 636, ATLAS, 0, 0], [680, 678, ATLAS, 0, 0], [602, 678, ATLAS, 0, 0], [680, 604, ATLAS, 0, 0], // legs of the cable machine
    [150, 400, 28, 0, 0, 2], [170, 400, 28, 0, 0, 2], // trestles under the ropes
    [650, 400, 32, 0, 0, 2.5], [670, 400, 32, 0, 0, 2.5], [650, 505, 60, 0, 0, 2.5], [670, 505, 60, 0, 0, 2.5], // legs of the bench
  ],
  kolizje: [
    ...PASY.flatMap((p) => [-1, 1].map((s) => ({ x: p.v > 0 ? p.x1 : p.x0, z: 485 + s * 21.5, r: 1.8, y: 0, wys: 60 }))), // console posts
    { x: 511, z: 37, r: 3, y: 0, wys: 60 }, { x: 511, z: 83, r: 3, y: 0, wys: 60 }, // treadmill posts
    { typ: 'blok', x: 505, z: 182.5, a: 130, b: 5, kat: 0, y: 0, wys: 30 }, { typ: 'blok', x: 505, z: 217.5, a: 130, b: 5, kat: 0, y: 0, wys: 30 }, // sides of the dumbbell rack
    { x: 400, z: 191, r: 6.5, y: 0, wys: 14, odwaznik: 0, celowo: true }, { x: 355, z: 209, r: 6.5, y: 0, wys: 14, odwaznik: 1, celowo: true }, { x: 310, z: 191, r: 6.5, y: 0, wys: 14, odwaznik: 2, celowo: true },
    { x: 410, z: 387, r: 9, y: 0, wys: 6, talerze: 2, celowo: true }, { x: 300, z: 254, r: 9, y: 0, wys: 6, talerze: 1, celowo: true }, { x: 545, z: 276, r: 8, y: 0, wys: 6, talerze: 2, celowo: true }, // plates lying by the route
    { typ: 'blok', x: 640, z: 402, a: 4, b: 5, kat: 0, y: 0, wys: 78 }, { typ: 'blok', x: 680, z: 402, a: 4, b: 5, kat: 0, y: 0, wys: 78 }, // barbell stands
    { typ: 'blok', x: 150, z: 22, a: 40, b: 30, kat: 0, y: 0, wys: 6 }, // scales
    { x: 242, z: 36, r: 3, y: 0, wys: 12 }, { x: 242, z: 84, r: 3, y: 0, wys: 12 }, { typ: 'blok', x: 14, z: 250, a: 20, b: 34, kat: 0, y: 0, wys: 38 }, // skipping rope stands and the rower's fan
    { typ: 'blok', x: 95, z: 305, a: 34, b: 60, kat: 0, y: 0, wys: 28 }, { x: 320, z: 130, r: 24, y: 0, wys: 40 }, { typ: 'blok', x: 480, z: 130, a: 130, b: 34, kat: 0, y: 0, wys: 45 }, // a bench with a towel, a basket of balls, a flat bench with a barbell
    { typ: 'blok', x: 420, z: 575, a: 150, b: 40, kat: 0, y: 0, wys: 60 }, // a pile of boxes in the middle of the hall
  ],
};
