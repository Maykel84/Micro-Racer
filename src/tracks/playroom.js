// Lap of a 7.6 x 9.5 m playroom: a serpentine on the rug between brick banks, three interlacing electric trains,
// a castle with a drawbridge, bed, shelf, desk with a robot and spinning tops, board game, soldiers and two loops with a jump into the ball pit.
// toys.js computes the movement of the toys, and the look is in playroom.js and playroomFurniture.js.
import { ulozTor, filaryTorow } from './railway.js';

const Z = (typ, x0, x1, z0, z1, y, reszta = {}) => ({ typ, x: (x0 + x1) / 2, z: (z0 + z1) / 2, a: x1 - x0, b: z1 - z0, y, blok: true, ...reszta });
const TYL = Math.PI, PRAWO = Math.PI / 2;
const ZAMEK = 36, LOZKO = 36, POLKA = 70, STOL = 36; // heights of the levels
const MOST = { x0: 355, x1: 425, z: 310, a: 47, y: ZAMEK, dl: 35 }; // two leaves of dl cm each, hinges at x0 and x1

// Points of an arc from angle a0 to a1 in degrees: 0 = +x, 90 = +z.
const luk = (x, z, r, a0, a1, ile, szer, y = 0) => Array.from({ length: ile + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / ile) * Math.PI) / 180; return [Math.round((x + r * Math.cos(a)) * 10) / 10, Math.round((z + r * Math.sin(a)) * 10) / 10, szer, y]; });
const brzeg = (...a) => luk(...a).map(([x, z, , y]) => [x, z, y]); // the same arc as a rail
const skrzydlo = (x, kat) => ({ typ: 'most', x, z: MOST.z, kat, a: MOST.a, b: MOST.dl, y: ZAMEK, y1: ZAMEK, ruchomy: true, spoczynek: { x, b: MOST.dl, y1: ZAMEK } });

// Brick banks on the outside of bends and along straights, as in racing. They are low, so that you can see the route.
const BANDA = 4.6, prosta = (x0, z0, x1, z1) => [[x0, z0, 0], [x1, z1, 0]];
const BANDY = [
  brzeg(190, 118, 57.5, 85, 15, 6, 0), brzeg(270, 80, 57.5, 175, 365, 14, 0), brzeg(350, 110, 57.5, 175, -5, 14, 0), brzeg(430, 80, 57.5, 175, 270, 8, 0),
  brzeg(640, 100, 77.5, -85, 0, 8, 0), brzeg(640, 250, 77.5, 0, 85, 8, 0), brzeg(100, 200, 59.5, 100, 260, 12, 0),
  // straights: gaps remain where the trains cross
  prosta(436, 22.5, 544, 22.5), prosta(494, 57.5, 544, 57.5), prosta(573, 22.5, 640, 22.5), prosta(573, 57.5, 612, 57.5), prosta(717.5, 106, 717.5, 150), prosta(717.5, 177, 717.5, 246), prosta(682.5, 177, 682.5, 214),
  prosta(118, 175.5, 186, 175.5), prosta(120, 140.5, 160, 140.5), prosta(290, 224.5, 222, 224.5), prosta(290, 259.5, 222, 259.5),
  // bend behind the castle, bend before the soldiers and bend behind the pool
  brzeg(150, 360, 67.5, -95, -160, 6, 0), brzeg(596, 505, 57.5, -4, -86, 7, 0), brzeg(348, 284, 57, -10, -80, 6, 0),
].map((b) => b.map(([x, z, y]) => [x, z, y, BANDA]));

// Electric trains. Every row is the corners of a track [x, z, height]. Where rails cross, one goes over the other on a viaduct.
const KOLEJ = [
  { skok: true, przejazdy: [{ x: 560, z: 40 }, { x: 700, z: 165 }], punkty: [[560, 13], [742, 13], [742, 165], [610, 165], [610, 268, 5], [430, 268, 13], [430, 236, 13], [490, 236, 13], [560, 236, 3.5], [560, 150, 0]] }, // goods train, the one you jump through
  { przejazdy: [{ x: 390, z: 95 }, { x: 310, z: 95 }], punkty: [[270, 95], [270, 184], [480, 184], [480, 252], [590, 252], [590, 95, 13], [540, 95, 13], [405, 95]] }, // express through the serpentine
  { przejazdy: [{ x: 150, z: 242 }, { x: 300, z: 242 }], punkty: [[150, 272, 0, 14], [300, 272, 0, 14], [300, 216, 0, 14], [320, 216], [460, 216, 17], [575, 216, 17], [575, 130, 17], [440, 130, 17], [440, 200, 17], [290, 200], [150, 200, 0, 14]] }, // steam engine across the straight behind the pool
].map((k) => ({ ...k, tor: ulozTor(k.punkty) }));

export default {
  nazwa: 'Pokój zabaw',
  muzyka: 'pokoj',
  szerokosc: 30,
  pokojZabaw: true,
  podloga: 0,
  swiatlo: 'playroom', // file with the baked light: assets/lighting/playroom.bin
  pokoj: { x: 760, z: 950, zamkniety: true },
  start: { x: 122, z: 158, y: 0 }, // before the line (145), otherwise the first training lap does not count
  okrazenia: 3,
  srodek: [
    // street rug: a serpentine between the banks and then a jump through the train
    [115, 158, 30], [150, 158, 30], ...luk(190, 118, 40, 90, 0, 3, 30), ...luk(270, 80, 40, 180, 360, 6, 30), ...luk(350, 110, 40, 180, 0, 6, 30), ...luk(430, 80, 40, 180, 270, 3, 30),
    [480, 40, 30], [530, 40, 32], [590, 40, 32], ...luk(640, 100, 60, -90, 0, 4, 32), [700, 140, 32], [700, 200, 32], ...luk(640, 250, 60, 0, 90, 4, 32),
    // brick castle: a ramp of boxes, drawbridge and a chute with marbles
    [590, 310, 30], [480, 310, 30, ZAMEK], [425, 310, 30, ZAMEK], [355, 310, 30, ZAMEK], [300, 310, 30, ZAMEK], [175, 310, 30],
    ...luk(150, 360, 50, -90, -180, 3, 29),
    // to the bed, over the duvet and on to the shelf with the xylophone and the desk
    [100, 420, 29], [100, 530, 29, LOZKO], [100, 615, 30, LOZKO], [100, 700, 29, LOZKO], [100, 800, 29, POLKA], ...luk(150, 840, 50, 180, 90, 3, 29, POLKA), [185, 890, 31, POLKA], [260, 890, 31, POLKA], [340, 890, 31, POLKA], [420, 890, 31, POLKA],
    // jump to the board: its lower and right side, then down the box
    [465, 890, 32, STOL], [540, 890, 32, STOL], ...luk(596, 850, 40, 90, 0, 3, 32, STOL), [636, 760, 32, STOL], [636, 674, 29, STOL], [636, 569, 29], ...luk(596, 505, 40, 0, -90, 3, 30),
    // soldiers and dominoes, a launcher to one of two loops, and a landing in the ball pit
    [540, 465, 32], [490, 465, 32], [456, 462, 26], [430, 461, 24], [404, 448, 16], [391, 428, 24], [390, 400, 30], [390, 350, 30], [390, 286, 28],
    // under the bridge and through the brick wall back to the rug
    ...luk(348, 284, 42, 0, -90, 3, 28), [280, 242, 30], [200, 242, 30], ...luk(100, 200, 42, 90, 270, 6, 30),
  ],
  loty: [{ x0: 421, x1: 463, z0: 870, z1: 912 }, { x0: 384, x1: 431, z0: 436, z1: 470 }],
  powierzchnie: [
    Z('posadzka', 0, 760, 0, 950, 0, { gr: 3 }),
    { typ: 'rampa', x: 534, z: 40, kat: PRAWO, a: 32, b: 20, y: 0, y1: 3 }, { typ: 'rampa', x: 700, z: 139, kat: 0, a: 32, b: 20, y: 0, y1: 3 },
    { typ: 'pudelka', grubo: 40, x: 535, z: 310, kat: -PRAWO, a: 40, b: 110, y: 0, y1: ZAMEK }, Z('zamek', 425, 480, 286, 334, ZAMEK), Z('zamek', 300, 355, 286, 334, ZAMEK),
    skrzydlo(MOST.x1 - MOST.dl / 2, -PRAWO), skrzydlo(MOST.x0 + MOST.dl / 2, PRAWO),
    { typ: 'rynna', grubo: 40, x: 237.5, z: 310, kat: -PRAWO, a: 38, b: 125, y: ZAMEK, y1: 0 },
    { typ: 'plastik', grubo: 5, x: 100, z: 475, kat: 0, a: 38, b: 110, y: 0, y1: LOZKO }, Z('lozko', 26, 170, 530, 700, LOZKO, { gr: 14 }), { typ: 'plastik', grubo: 5, x: 100, z: 750, kat: 0, a: 38, b: 100, y: LOZKO, y1: POLKA },
    Z('polka', 62, 170, 800, 926, POLKA, { gr: 5 }), Z('polka', 170, 188, 854, 926, POLKA, { gr: 5 }), Z('klawisze', 188, 252, 854, 926, POLKA, { gr: 5 }), Z('biurko', 252, 420, 854, 926, POLKA, { gr: 5 }),
    Z('stol', 420, 658, 674, 916, STOL, { gr: 5 }), { typ: 'plansza', grubo: 5, x: 636, z: 621.5, kat: TYL, a: 38, b: 105, y: STOL, y1: 0 },
  ],
  sciany: [{ x: 380, z: -2, a: 800, b: 4 }, { x: -2, z: 475, a: 4, b: 990 }, { x: 762, z: 475, a: 4, b: 990 }, { x: 380, z: 952, a: 800, b: 4 }],

  // ---------- Moving toys (toys.js)
  ulice: { x0: 24, x1: 470, z0: 8, z1: 274, gladko: 10.5 }, // rug. Up to gladko cm from the middle of the route there is a printed street, then grass
  most: MOST,
  kolej: KOLEJ,
  kulki: { x0: 190, x1: 290, z: 310, ile: 26 },
  robot: { y: POLKA, x0: 268, x1: 408, z0: 879, z1: 901 }, // desk: the robot and the tops move around it
  baczki: { y: POLKA, x0: 262, x1: 414, z0: 877, z1: 903, ile: 5 },
  // Four fields of the board lie on its lower side. Further along the table stand play dough figures.
  pola: { y: STOL, dl: 27, szer: 44, lista: [500, 527, 554, 581].map((x) => ({ x, z: 890, kat: PRAWO })) },
  zolnierze: [[512, 460], [512, 471], [504, 455], [504, 466], [504, 477], [496, 461], [496, 472], [488, 456], [488, 467], [488, 478], [480, 462], [480, 473]],
  domino: [...Array.from({ length: 9 }, (_, i) => [506 - i * 4.4, 449.5, -PRAWO]), ...Array.from({ length: 6 }, (_, i) => [466.5 - 1.2 * Math.min(i, 2), 452.5 + i * 4.2, 0])],
  // Two loops from one double launcher: the right half of the entry is orange, the left one blue. The routes split, and at the end both
  // throw the car forward at a different angle, so the flights can cross over the pool.
  // wjazd and koniec are the x values between which the launcher catches a car. Points of the strip behind the loop are [x, z, height].
  petle: [
    { kolor: 'pomaranczowa', z: 455, wjazd: 432, koniec: 300, pol: 6.5, x: 320, r: 19, przesun: 12, najmniej: 122, nitka: [[320, 443, 0], [290, 443, 2], [258, 443, 10], [230, 450, 20], [214, 472, 29], [214, 502, 35], [230, 530, 38], [262, 545, 39], [300, 550, 38], [332, 549, 37], [354, 538, 36], [365, 520, 35], [372, 498, 37]] },
    { kolor: 'niebieska', z: 467, wjazd: 432, koniec: 250, pol: 6.5, x: 270, r: 22, przesun: -12, najmniej: 205, nitka: [[270, 479, 0], [244, 480, 2], [218, 490, 6], [198, 514, 15], [194, 548, 27], [210, 582, 38], [246, 602, 45], [300, 606, 46], [356, 604, 43], [396, 592, 39], [420, 568, 36], [422, 540, 34], [416, 520, 34], [409, 498, 36]] },
  ],
  basen: { x0: 345, x1: 435, z0: 350, z1: 440, ile: 470 },
  mur: { x: 205, z: 242 },
  // Three dart guns. The first guards the rug, the second knocks cars off the drawbridge, and the third aims at the jump from the desk to the board.
  // y is the height of the gun, dol the height the tripod stands at, strefa the area where a car becomes a target,
  // and szansa says how often the gun fires at all: [normally, on easy]. It does not fire at the same car twice in a row.
  pistolety: [
    { x: 508, z: 170, y: 46, dol: 16, wieza: true, nazwa: 'KWAK-9', strefa: { x0: 273, x1: 743, z0: 0, z1: 270, y0: -1, y1: 12, zasieg: 235 } },
    { x: 413, z: 232, y: 52, dol: 22, wieza: true, nazwa: 'KWAK-12', szansa: [0.5, 0.3], seria: 0.15, strefa: { x0: 352, x1: 470, z0: 286, z1: 334, y0: 30, y1: 90 } },
    { x: 452, z: 826, y: 66, dol: STOL, nazwa: 'KWAK-50', szansa: [0.5, 0.3], seria: 0.2, strefa: { x0: 372, x1: 480, z0: 868, z1: 912, y0: 34, y1: 110 } },
  ],
  gniotki: [{ x: 270, z: 32, r: 4.6, jaki: 'pierozek' }, { x: 478, z: 48.5, r: 4.4, jaki: 'pieczarka' }, { x: 708.5, z: 212, r: 4.8, jaki: 'kotek' }, { x: 252, z: 233, r: 4.4, jaki: 'pieczarka' }],

  bandy: BANDY.length, // this many of the first rails are brick banks, the rest are crayons
  barierki: [
    ...BANDY,
    ...[-1, 1].flatMap((s) => [[[590, 310 + s * 17, 0], [480, 310 + s * 17, ZAMEK], [427, 310 + s * 17, ZAMEK]], [[353, 310 + s * 17, ZAMEK], [300, 310 + s * 17, ZAMEK], [175, 310 + s * 17, 0]]]), // the bridge itself has no rails: you can fall off it
    [[69, 402, 0], [83, 426, 2], [83, 530, LOZKO], [73, 551, LOZKO]], [[131, 402, 0], [117, 426, 2], [117, 530, LOZKO], [135, 551, LOZKO]],
    [[83, 700, LOZKO], [83, 706, 38], [83, 800, POLKA], ...brzeg(150, 840, 67, 180, 90, 7, 0, POLKA), [420, 907, POLKA]], [[117, 700, LOZKO], [117, 706, 38], [117, 800, POLKA], ...brzeg(150, 840, 33, 180, 146, 2, 0, POLKA)], [...brzeg(150, 840, 33, 124, 90, 2, 0, POLKA), [420, 873, POLKA]],
    [[476, 910, STOL], ...brzeg(596, 850, 57, 90, 0, 6, 0, STOL), [653, 674, STOL], [653, 569, 0]],
    [[424, 870, STOL], [424, 678, STOL], [619, 678, STOL], [619, 569, 0]],
    // funnel to the double launcher and the sides of the pool
    [[470, 441, 0], [434, 446.8, 0], [410, 446.8, 0]], [[470, 488, 0], [434, 475.2, 0], [410, 475.2, 0]], [[343, 346, 0], [343, 441.5, 0], [437, 441.5, 0], [437, 346, 0]],
  ],
  bramki: [[145, 158], [230, 100], [350, 150], [430, 40], [506, 40], [640, 40], [700, 222], [600, 310], [452, 310, ZAMEK], [270, 310, 27], [163, 311], [100, 388], [100, 615, LOZKO], [175, 890, POLKA], [268, 890, POLKA], [400, 890, POLKA], [482, 890, STOL], [636, 778, STOL], [636, 690, STOL], [636, 535], [540, 465], [390, 296], [270, 242], [58, 200]],
  bramkiWLocie: [9], // behind the bridge a flight high above the gate counts too
  wjazdNaMost: { x: 429.5, z: 310, pol: 17 }, // hinge of the leaf: from half of the rise you cannot drive in here
  // Attractions between the castle and the desk: ducks cross the road, wheels sink in the sandbox, and a glove jumps out of a turning box.
  parada: { x0: 77, x1: 123, z0: 356, z1: 379, ile: 4 }, // the ducks walk round this rectangle, with its short sides on the roadside
  piaskownica: { x0: 72, x1: 136, z0: 554, z1: 676, y: LOZKO },
  pajacyk: { x: 139, z: 851, y: POLKA, kat: -Math.PI / 4, wachlarz: 1.15, zasieg: 54 }, // kat is the middle of the fan in which the box turns
  // Play dough figures behind the board: they stand on the route, and when hit they bend, lie down and block the way differently.
  ciastolina: { y: STOL, mata: { x0: 606.3, x1: 657.5, z0: 674.6, z1: 915.4 }, miejsca: [[631, 832], [641, 804], [631, 752], [641, 724], [606, 796], [605, 728]] },
  plamy: [], rekwizyty: [],
  // Large marbles rolling on the floor.
  drogiPomaranczy: [
    [[440, 210], [380, 235], [300, 250], [200, 235], [110, 250], [60, 200], [90, 150], [170, 150], [230, 90]],
    [[600, 560], [570, 490], [500, 470], [560, 440], [600, 380], [620, 310]],
    [[190, 400], [120, 370], [150, 310], [80, 260], [60, 200], [110, 160], [200, 145], [232, 60], [270, 40]],
    [[640, 300], [700, 240], [700, 100], [640, 45], [520, 45], [430, 45], [390, 90]],
  ],
  warzywa: [],
  kapie: null,
  odcinki: [['klocek', 'zeton'], ['domek', 'klocek'], ['szklana', 'zeton'], ['kredka', 'klocek']],
  odstepPlatkow: 15,
  pomaranczeNaStart: 1,
  czasKuli: 30,
  rzeczy: [],
  filary: [[68, 806, POLKA, 0, 0], [164, 806, POLKA, 0, 0], [68, 920, POLKA, 0, 0], [240, 920, POLKA, 0, 0], [240, 860, POLKA, 0, 0], [414, 920, POLKA, 0, 0], [414, 860, POLKA, 0, 0], [428, 908, STOL, 0, 0, 3.5], [650, 908, STOL, 0, 0, 3.5], [650, 682, STOL, 0, 0, 3.5], [428, 682, STOL, 0, 0, 3.5], [100, 490, 19, 0, 0, 4], [100, 750, 49, 0, 0, 4], [636, 640, 23, 0, 0, 4]],
  kolizje: [
    { x: 82, z: 348, r: 0.8, y: 0, wys: 13, latarnia: true }, { x: 118, z: 348, r: 0.8, y: 0, wys: 13, latarnia: true }, // lights at the duck crossings
    { typ: 'blok', x: 548, z: 836, a: 9, b: 9, kat: 0.5, y: STOL, wys: 9, kostka: 5 }, { typ: 'blok', x: 578, z: 800, a: 9, b: 9, kat: 0.9, y: STOL, wys: 9, kostka: 2 }, // dice
    { x: 512, z: 786, r: 8, y: STOL, wys: 18, burmistrz: true }, ...[[486, 806], [592, 742], [556, 706], [448, 716]].map(([x, z]) => ({ x, z, r: 2.4, y: STOL, wys: 9, pionek: true })),
    { typ: 'blok', x: 474, z: 752, a: 17, b: 24, kat: 0.12, y: STOL, wys: 2.2, karty: 0 }, { typ: 'blok', x: 548, z: 752, a: 17, b: 24, kat: -0.1, y: STOL, wys: 1.6, karty: 1 },
    ...[351, 429].flatMap((x) => [288.5, 331.5].map((z) => ({ x, z, r: 4.2, y: ZAMEK, wys: 24 }))), // the towers by the bridge stop the car before it gets behind the rail
    { x: 508, z: 170, r: 9.5, y: 0, wys: 45, statyw: true }, { x: 413, z: 232, r: 9.5, y: 0, wys: 51, statyw: true }, { x: 452, z: 826, r: 9, y: STOL, wys: 29, statyw: true }, ...filaryTorow(KOLEJ.map((k) => k.tor)),
    ...[432.5].map((z) => ({ typ: 'blok', x: 320, z, a: 34, b: 3, kat: 0, y: 0, wys: 40, stojak: 0 })), ...[456.5, 489.5].map((z) => ({ typ: 'blok', x: 270, z, a: 34, b: 3, kat: 0, y: 0, wys: 46, stojak: 1 })), // loop stands
    { typ: 'blok', x: 276.8, z: 138, a: 4.4, b: 44, kat: 0, y: 0, wys: 1.8, peron: true }, { typ: 'blok', x: 284.5, z: 138, a: 9, b: 26, kat: 0, y: 0, wys: 13, stacja: true }, { typ: 'blok', x: 468, z: 156, a: 15, b: 11, kat: 0.2, y: 0, wys: 6.5, zasilacz: true, cel: [462, 182.5] }, // station and power supply of the railway
    ...[70.5, 137.5].map((x) => ({ typ: 'blok', x, z: 615, a: 3, b: 128, kat: 0, y: LOZKO, wys: 5, deska: true })), ...[[79, 590, 4.6], [128, 612, 5], [79, 655, 4.6]].map(([x, z, r], i) => ({ x, z, r, y: LOZKO, wys: 7, babka: i })), { x: 139, z: 851, r: 6.4, y: POLKA, wys: 11, pajacyk: true },
    { x: 612, z: 762, r: 4, y: STOL, wys: 7.5, kubek: 0 }, { x: 612, z: 704, r: 4, y: STOL, wys: 7.5, kubek: 2 }, { x: 600, z: 822, r: 4, y: STOL, wys: 7.5, kubek: 4 }, { typ: 'blok', x: 599, z: 850, a: 22, b: 4, kat: 0.25, y: STOL, wys: 3.8, walek: true }, // tubs of play dough and a rolling pin
    // furniture and large toys
    { typ: 'blok', x: 76, z: 62, a: 84, b: 46, kat: 0.12, y: 0, wys: 45, mebel: 'skrzynia' }, { typ: 'blok', x: 475, z: 562, a: 70, b: 44, kat: -0.1, y: 0, wys: 45, mebel: 'skrzynia2' }, { x: 700, z: 452, r: 56, y: 0, wys: 130, mebel: 'namiot' },
    { typ: 'blok', x: 44, z: 572, a: 30, b: 62, kat: 0, y: LOZKO, wys: 13, poduszka: '#ffffff' }, { typ: 'blok', x: 42, z: 652, a: 30, b: 66, kat: 0.08, y: LOZKO, wys: 13, poduszka: '#f7b8c8' }, { typ: 'blok', x: 172, z: 615, a: 3, b: 170, kat: 0, y: LOZKO, wys: 5 },
    { typ: 'blok', x: 396, z: 902, a: 42, b: 70, kat: 0, y: 0, wys: 64, mebel: 'szuflady' }, { x: 338, z: 812, r: 20, y: 0, wys: 46, mebel: 'krzeslo' },
    { typ: 'blok', x: 718, z: 590, a: 90, b: 40, kat: -Math.PI / 2, y: 0, wys: 60, mebel: 'domek' }, { typ: 'blok', x: 35, z: 420, a: 50, b: 90, kat: 0, y: 0, wys: 95, mebel: 'regal' },
    { x: 318, z: 650, r: 30, y: 0, wys: 80, zabawka: 'mis' }, { x: 350, z: 56, r: 16, y: 0, wys: 14, zabawka: 'samolot', kat: 0.4 }, { typ: 'blok', x: 692, z: 362, a: 58, b: 28, kat: 0.18, y: 0, wys: 30, zabawka: 'wywrotka' },
    { x: 640, z: 100, r: 21, y: 0, wys: 46, zabawka: 'krolik' }, { x: 650, z: 236, r: 18, y: 0, wys: 16, zabawka: 'samolot', kat: 2.4 }, { x: 172, z: 78, r: 15, y: 0, wys: 34, zabawka: 'dino' },
    { x: 180, z: 440, r: 24, y: 0, wys: 40, zabawka: 'slon' }, { typ: 'blok', x: 255, z: 715, a: 62, b: 28, kat: 0.5, y: 0, wys: 24, zabawka: 'wyscigowka' }, { x: 360, z: 735, r: 26, y: 0, wys: 50, zabawka: 'dino' }, { x: 540, z: 172, r: 9, y: 0, wys: 14, zabawka: 'pierozek' }, { x: 628, z: 68, r: 8, y: 0, wys: 13, zabawka: 'pieczarka' }, { x: 505, z: 400, r: 14, y: 0, wys: 22, zabawka: 'klocki' }, { x: 150, z: 118, r: 8, y: 0, wys: 13, zabawka: 'chmurka' }, { x: 205, z: 650, r: 15, y: 0, wys: 24, zabawka: 'klocki' },
    ...[[620, 402, 13], [732, 338, 12], [556, 424, 9], [304, 612, 12], [300, 790, 13], [222, 806, 11], [176, 486, 11]].map(([x, z, r]) => ({ x, z, r, y: 0, wys: r * 1.45, zabawka: 'klocki' })), { x: 590, z: 372, r: 9, y: 0, wys: 14, zabawka: 'chmurka' }, { x: 34, z: 322, r: 14, y: 0, wys: 26, zabawka: 'krolik' },
    ...[20, 60].map((z) => ({ x: 551, z, r: 0.7, y: 0, wys: 15 })), ...[680, 720].map((x) => ({ x, z: 156, r: 0.7, y: 0, wys: 15 })), ...[371, 409].map((x) => ({ x, z: 104, r: 0.7, y: 0, wys: 15 })), ...[291, 329].map((x) => ({ x, z: 86, r: 0.7, y: 0, wys: 15 })), // signals
...[[159, 222], [159, 262], [309, 222], [309, 262]].map(([x, z]) => ({ x, z, r: 0.7, y: 0, wys: 15 })),
    ...[340, 370].flatMap((x) => [176.5, 191].map((z) => ({ typ: 'blok', x, z, a: 4, b: 3, kat: 0, y: 0, wys: 13 }))), // express tunnel
  ],
};
