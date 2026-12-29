// Multi-level lap of a 5.2 x 3.9 m kitchen: worktop, shelf, cabinets above the sink, dresser, table and chair seats.
// x to the right, z into the room, y up. Zero is the height of the worktop, the floor is at -88.
const Z = (typ, x0, x1, z0, z1, y, reszta = {}) => ({ typ, x: (x0 + x1) / 2, z: (z0 + z1) / 2, a: x1 - x0, b: z1 - z0, y, blok: true, ...reszta });
const TYL = Math.PI, LEWO = -Math.PI / 2, PRAWO = Math.PI / 2; // directions -z, -x and +x
const POLKA = 36, GORA = 72, KREDENS = 30, TACA = 11, STOL = -13, KRZESLO = -38; // heights of the levels

// Two cans side by side. gladko = how many cm at each end flatten into an arc, podpora = what the row lies on (podporyNa: at which part of its length).
// Rails guide the car before the entry, and a cheese wedge stands between the cans.
const ODSTEP = 8.5;
const PARY = [
  { x: 502.2, z: 275, kat: TYL, dl: 108, y: POLKA, y1: GORA, ile: 9, gladko: 27, podpora: 'sciana', sciana: -17.6, podporyNa: [0.27, 0.5, 0.73] },
  { x: 241, z: 19, kat: LEWO, dl: 106, y: GORA, y1: GORA, ile: 6, gladko: 14, podpora: 'deska' },
  { x: 53.7, z: 274, kat: TYL, dl: 100, y: KREDENS, y1: 0, ile: 9, gladko: 27, podpora: 'korki', podporyNa: [0.16, 0.36, 0.6] },
  { x: 135, z: 175, kat: PRAWO, dl: 74, y: 0, y1: TACA, ile: 7, gladko: 20, podpora: 'drazki', podporyNa: [0.3, 0.7] },
  { x: 432, z: 154, kat: TYL, dl: 122, y: KRZESLO, y1: 0, ile: 10, gladko: 27, podpora: 'drazki', podporyNa: [0.3, 0.55, 0.8] },
];
// A point "bok" to the left and "wzdluz" ahead of the middle of the pair.
const obok = (t, bok, wzdluz) => [t.x + Math.cos(t.kat) * bok + Math.sin(t.kat) * wzdluz, t.z - Math.sin(t.kat) * bok + Math.cos(t.kat) * wzdluz];
const puszkiPary = (t) => [1, -1].map((s) => { const [x, z] = obok(t, ODSTEP * s, 0); return { ...t, x, z, r: 8 }; });
const lejek = (t) => [1, -1].map((s) => [[...obok(t, 17 * s, -t.dl / 2 - 14), t.y], [...obok(t, 15.7 * s, -t.dl / 2 - 0.5), t.y]]);
const klin = (t) => { const [x, z] = obok(t, 0, -t.dl / 2 - 7); return { x, z, kat: t.kat, b: 14, y: t.y }; };

export default {
  nazwa: 'Kuchnia',
  muzyka: 'kuchnia',
  barwnoscSwiatla: 1.45,
  swiatlo: 'kitchen', // file with the baked light: assets/lighting/kitchen.bin
  szerokosc: 24,
  pokoj: { x: 520, z: 390 },
  start: { x: 78, z: 18 },
  okrazenia: 3, // a race with rivals. A track without this number is a free ride
  // [x, z, track width, height]. Without a height: worktop.
  srodek: [
    // worktop by the wall and above the sink
    [80, 18, 22], [130, 20, 24], [180, 17, 18], [240, 16.5, 14], [300, 16, 19], [335, 12, 19], [365, 12, 19], [400, 17], [445, 20], [480, 34], [486, 66], [474, 100], [464, 140], [471, 190], [462, 240], [468, 290], [468, 332],
    // U-turn, ramp, U-turn on the shelf above the worktop and cans even higher
    [472, 352, 22], [485, 364, 22], [498, 353, 22], [502, 332, 20], [502, 232, 18, 18], [502, 136, 18, POLKA], [497, 118, 20, POLKA], [485, 110, 20, POLKA], [472, 117, 20, POLKA], [467, 136, 20, POLKA],
    [464, 185, 22, POLKA], [470, 235, 22, POLKA], [464, 285, 22, POLKA], [467, 332, 22, POLKA], [471, 355, 24, POLKA], [485, 369, 24, POLKA], [498.5, 360, 28, POLKA], [502.2, 343, 32, POLKA], [502.2, 329, 34, POLKA], [502.2, 275, 34, 54], [502.2, 221, 34, GORA], [501, 170, 24, GORA], [504, 120, 20, GORA], [502, 74, 20, GORA],
    [499, 42, 20, GORA], [484, 24, 20, GORA], [455, 18, 22, GORA], [400, 19, 22, GORA], [345, 18, 24, GORA], [308, 19, 32, GORA], [294, 19, 34, GORA], [241, 19, 34, GORA], [188, 19, 34, GORA], [140, 19, 24, GORA], [80, 18, 22, GORA], [46, 21, 20, GORA], [24, 38, 20, GORA],
    // down to the dresser, U-turn and cans to its worktop
    [18, 66, 18, GORA], [17, 90, 17, GORA], [17, 136, 17, 51], [17, 188, 18, KREDENS], [17, 240, 20, KREDENS], [17, 300, 20, KREDENS], [17, 336, 22, KREDENS], [21, 355, 24, KREDENS], [35, 366, 24, KREDENS], [49.5, 356, 28, KREDENS], [53.7, 338, 32, KREDENS],
    [53.7, 324, 34, KREDENS], [53.7, 274, 34, 15], [53.7, 224, 34], [51, 200, 30], [53, 182, 28], [66, 173, 28], [84, 175, 32], [98, 175, 34], [135, 175, 34, 5.5], [172, 175, 34, TACA], [195, 178, 26, TACA],
    // three straights on the tray with legs
    [230, 184, 24, TACA], [280, 170, 24, TACA], [325, 176, 24, TACA], [346, 188, 24, TACA], [350, 205, 24, TACA], [338, 222, 24, TACA], [300, 234, 24, TACA], [260, 222, 24, TACA], [222, 226, 24, TACA], [198, 236, 24, TACA], [187, 252, 24, TACA], [193, 270, 24, TACA], [215, 283, 24, TACA], [260, 274, 24, TACA], [305, 284, 22, TACA], [326, 284, 18, TACA],
    // down to the table and three straights under the tray
    [355, 284, 17, -1], [382, 283, 20, STOL], [396, 276, 20, STOL], [402, 264, 20, STOL], [396, 252, 22, STOL], [376, 246, 22, STOL], [330, 250, 22, STOL], [270, 243, 22, STOL], [215, 249, 22, STOL], [194, 242, 22, STOL], [187, 230, 22, STOL], [194, 218, 22, STOL], [215, 211, 22, STOL], [270, 215, 22, STOL], [330, 208, 22, STOL], [364, 211, 22, STOL], [382, 204, 22, STOL], [389, 192, 22, STOL], [381, 179, 22, STOL], [360, 173, 22, STOL], [300, 177, 22, STOL], [240, 171, 22, STOL], [195, 174, 20, STOL], [172, 174, 18, STOL],
    // chair seats
    [149, 174, 17, -26], [126, 175, 18, KRZESLO], [111, 184, 20, KRZESLO], [106, 200, 24, KRZESLO], [108, 235, 28, KRZESLO], [105, 270, 28, KRZESLO], [107, 302, 26, KRZESLO], [116, 319, 26, KRZESLO], [135, 327, 28, KRZESLO], [180, 330, 30, KRZESLO], [240, 325, 30, KRZESLO], [300, 330, 30, KRZESLO], [360, 325, 30, KRZESLO], [396, 327, 28, KRZESLO], [416, 320, 26, KRZESLO], [429, 302, 26, KRZESLO], [432, 270, 26, KRZESLO], [432, 232, 30, KRZESLO], [432, 215, 34, KRZESLO],
    // cans back to the worktop, front of the worktop and U-turn
    [432, 154, 34, -19], [432, 93, 34], [430, 76, 28], [420, 61, 24], [403, 55, 22], [385, 55, 21], [360, 58, 19], [332, 58, 19], [300, 54, 18], [240, 53.5, 14], [180, 52, 19], [130, 54, 22], [85, 52, 22], [62, 51, 22], [48, 46, 22], [42, 35, 22], [48, 24, 22], [62, 19, 22],
  ],
  powierzchnie: [
    // Worktop: by the wall with an opening for the sink, on the right, and the peninsula.
    Z('szafka', 0, 195, 0, 70, 0), Z('szafka', 285, 520, 0, 70, 0), Z('szafka', 195, 285, 0, 9, 0), Z('szafka', 195, 285, 61, 70, 0),
    Z('szafka', 450, 520, 70, 388, 0), Z('szafka', 396, 450, 70, 98, 0),
    // Cabinets above the sink with a gap for the window. gr = thickness of furniture you can drive under.
    Z('gorna', 0, 190, 0, 36, GORA, { gr: 28 }), Z('gorna', 0, 50, 36, 90, GORA, { gr: 28 }), Z('gorna', 292, 520, 0, 36, GORA, { gr: 28 }), Z('gorna', 464, 520, 36, 74, GORA, { gr: 28 }),
    // Shelves above the right worktop: the lower one with two wide ends, and the upper one.
    Z('polka', 450, 520, 84, 138, POLKA, { gr: 3 }), Z('polka', 450, 484, 138, 328, POLKA, { gr: 3 }), Z('polka', 450, 520, 328, 388, POLKA, { gr: 3 }), Z('polka', 484, 520, 74, 224, GORA, { gr: 3 }),
    // Dresser: a wide base and a narrower upper part with a platform.
    Z('kredens', 0, 74, 118, 390, 0), Z('podest', 73, 100, 137, 213, 0, { gr: 3 }), Z('nadstawka', 0, 34, 182, 322, KREDENS, { gr: 30.5 }), Z('nadstawka', 0, 74, 322, 390, KREDENS, { gr: 30.5 }),
    Z('stol', 170, 415, 154, 302, STOL, { gr: 5 }), Z('taca', 170, 326, 157, 299, TACA, { gr: 2 }), Z('taca', 326, 366, 157, 262, TACA, { gr: 2 }),
    // Seats: chairs on the left, a row along the table, two on the right.
    Z('krzesla', 84, 130, 152, 304, KRZESLO, { gr: 6 }), Z('krzesla', 84, 449.5, 304, 350, KRZESLO, { gr: 6 }), Z('krzesla', 400, 449.5, 212, 304, KRZESLO, { gr: 6 }),
    // Boards. The first two lie on the sink: they meet the stone at the wall side and at the front, with open water between them.
    { typ: 'deska', x: 240, z: 16.5, kat: PRAWO, a: 16, b: 104, y: 1 }, { typ: 'deska', x: 240, z: 53.5, kat: LEWO, a: 16, b: 104, y: 1 },
    { typ: 'deska', x: 502, z: 231, kat: TYL, a: 21, b: 192, y: 0, y1: POLKA },
    { typ: 'deska', x: 17, z: 137, kat: 0, a: 21, b: 102, y: GORA, y1: KREDENS },
    { typ: 'deska', x: 149, z: 174, kat: LEWO, a: 21, b: 50, y: STOL, y1: KRZESLO },
    { typ: 'deska', x: 353, z: 284, kat: PRAWO, a: 21, b: 58, y: TACA, y1: STOL },
  ],
  // Crisp cans without a bottom: r is the inner radius, ile the number of cans in a row.
  tunele: PARY.flatMap(puszkiPary),
  kliny: PARY.map(klin),
  sciany: [{ x: 260, z: -2, a: 540, b: 4 }, { x: -2, z: 195, a: 4, b: 400 }, { x: 522, z: 220, a: 4, b: 450 }, { x: 487, z: 416, a: 66, b: 54 }], // three walls and the fridge at the end of the worktop
  lodowka: { x0: 454, x1: 520, z0: 389, z1: 443, wys: 100 },
  // Supports you can drive into: stacks of cork under the long board and the legs of the tray. [x, z, height, kind, level, radius]
  filary: [...[0.35, 0.62, 0.86].map((t) => [502, 231 - (t - 0.5) * 192, POLKA * t - 1.6, 'korek', 0, 3.8]), ...[[174, 160], [174, 296], [363, 160], [363, 259], [323, 296]].map(([x, z]) => [x, z, TACA - STOL + 2, 'nozka', STOL, 1.1]), [401, 288, STOL - KRZESLO, 'noga stołu', KRZESLO, 4.3]],
  // Chopstick rails: [x, z, height] of successive points.
  barierki: [
    ...PARY.flatMap(lejek),
    [[452.5, 100, 0], [452.5, 387, 0]], [[414, 96.5, 0], [398, 96.5, 0], [398, 68.5, 0], [3, 68.5, 0]], // edge of the right worktop and front of the worktop
    [[490.5, 322, 0], [490.5, 140, POLKA]], [[519.5, 323, 0], [513.5, 323, 0], [513.5, 140, POLKA]], [[451, 86, POLKA], [519, 86, POLKA]], [[451, 86, POLKA], [451, 387, POLKA]], [[483, 142, POLKA], [483, 326, POLKA]], // ramp and shelf
    [[485, 220, GORA], [485, 74, GORA], [465, 74, GORA], [465, 35, GORA], [308, 35, GORA]], [[186, 35, GORA], [49, 35, GORA], [49, 88.5, GORA], [28.5, 88.5, GORA], [28, 188, KREDENS]], // wall cabinets and the way down
    [[6, 88, GORA], [6, 188, KREDENS]], [[33, 196, KREDENS], [33, 324, KREDENS]], [[72.5, 324, KREDENS], [72.5, 388.5, KREDENS], [2, 388.5, KREDENS]], // upper part of the dresser
    [[72.5, 222, 0], [72.5, 211.5, 0], [98.5, 211.5, 0], [98.5, 192, 0]], [[98.5, 158, 0], [98.5, 138.5, 0], [72.5, 138.5, 0], [72.5, 119.5, 0], [2, 119.5, 0]], // bend between the cans on the dresser
    [[172, 158, TACA], [365, 158, TACA], [365, 261, TACA], [328, 261, TACA], [327, 273, TACA], [380, 273, STOL]], [[172, 193, TACA], [172, 298, TACA], [325, 298, TACA], [328, 295, TACA], [380, 295, STOL]], // edge of the tray and the way down
    [[172, 186, STOL], [172, 301, STOL], [414, 301, STOL], [414, 155, STOL], [172, 155, STOL], [172, 163.5, STOL]], // edge of the table
    [[180, 163.5, STOL], [172, 163.5, STOL], [126, 163.5, KRZESLO]], [[172, 184.5, STOL], [131, 184.5, KRZESLO], [129, 190, KRZESLO]], // down from the table
    [[129, 190, KRZESLO], [129, 304.5, KRZESLO], [401, 304.5, KRZESLO], [401, 213.5, KRZESLO], [413.5, 213.5, KRZESLO]], // seats on the table side
    [[129, 162, KRZESLO], [122, 153, KRZESLO], [87, 153, KRZESLO], [87, 347, KRZESLO], [446.8, 347, KRZESLO], [446.8, 229, KRZESLO]], // and on the backrest side
  ],
  // Shared worktop of the cabinets (one piece with an opening for the sink) and the place of the hob.
  obrysSzafek: [[0, 0], [520, 0], [520, 388], [450, 388], [450, 98], [396, 98], [396, 70], [0, 70]],
  kuchenka: { x0: 320, x1: 376 },
  // Pots of boiling soup splash drops. Burners without a pot are hot and melt wheels.
  garnki: [{ x: 336, z: 35, r: 8, h: 10, plyn: 'sos', kolor: '#2f6fb0' }, { x: 360, z: 35, r: 8, h: 11, plyn: 'zupa', kolor: '#e9b12e' }],
  palniki: [{ x: 362, z: 19.5, r: 5.5 }, { x: 335, z: 50.5, r: 5.5 }],
  zlew: { x0: 195, x1: 285, z0: 9, z1: 61, dno: -20, woda: -14 },
  bramki: [[98, 18], [400, 17], [466, 215], [466, 230, POLKA], [503, 130, GORA], [345, 17, GORA], [100, 18, GORA], [17, 250, KREDENS], [266, 174, TACA],
    [350, 205, TACA], [270, 225, TACA], [187, 252, TACA], [260, 274, TACA], [300, 246, STOL], [187, 230, STOL], [300, 211, STOL], [383, 203, STOL], [240, 171, STOL], // serpentines on the tray and the table
    [107, 250, KRZESLO], [240, 324, KRZESLO], [431, 289, KRZESLO], [300, 54]],
  // Without "y" a thing stands on the worktop or lower, with "y" on the given level.
  plamy: [
    { typ: 'woda', x: 150, z: 14, rx: 13, rz: 7, moc: 1 }, { typ: 'maka', x: 412, z: 21, rx: 13, rz: 7, moc: 1 }, { typ: 'okruchy', x: 464, z: 285, rx: 9, rz: 15, moc: 0.8 },
    { typ: 'cukier', x: 468, z: 235, rx: 8, rz: 12, moc: 0.7, y: POLKA }, { typ: 'okruchy', x: 380, z: 18, rx: 14, rz: 8, moc: 0.8, y: GORA }, { typ: 'woda', x: 13, z: 268, rx: 6, rz: 11, moc: 0.8, y: KREDENS },
    { typ: 'maka', x: 285, z: 172, rx: 13, rz: 7, moc: 1, y: TACA }, { typ: 'mleko', x: 255, z: 219, rx: 9, rz: 6, moc: 0.9, y: TACA },
    { typ: 'olej', x: 262, z: 211, rx: 9, rz: 6, moc: 1 }, { typ: 'okruchy', x: 280, z: 247, rx: 15, rz: 9, moc: 0.9 },
    { typ: 'cukier', x: 108, z: 240, rx: 8, rz: 12, moc: 0.7 }, { typ: 'kakao', x: 370, z: 172, rx: 9, rz: 6, moc: 0.9 }, { typ: 'okruchy', x: 368, z: 325, rx: 14, rz: 9, moc: 0.9 }, { typ: 'mleko', x: 192, z: 324, rx: 10, rz: 6.5, moc: 0.9 }, { typ: 'maka', x: 272, z: 328, rx: 12, rz: 8, moc: 1 }, { typ: 'woda', x: 430, z: 266, rx: 8, rz: 9, moc: 1 }, { typ: 'olej', x: 152, z: 55, rx: 8, rz: 6, moc: 1 },
  ],
  rekwizyty: [
    { typ: 'szklanka', x: 310, z: 21, r: 2.9 }, { typ: 'kakao', x: 473, z: 160, r: 3.1 }, { typ: 'herbatnik', x: 463, z: 220, r: 3.1 },
    { typ: 'herbatnik', x: 467, z: 180, r: 3.1, y: POLKA }, { typ: 'solniczka', x: 473, z: 285, r: 2, y: POLKA }, { typ: 'herbatnik', x: 120, z: 20, r: 3.1, y: GORA },
    { typ: 'solniczka', x: 240, z: 188, r: 2, y: TACA }, { typ: 'herbatnik', x: 310, z: 232, r: 3.1, y: TACA }, { typ: 'kakao', x: 250, z: 281, r: 3.1, y: TACA },
    { typ: 'herbatnik', x: 320, z: 210, r: 3.1 }, { typ: 'kubek', x: 330, z: 169, r: 3.1 }, { typ: 'herbatnik', x: 110, z: 205, r: 3.1 }, { typ: 'szklanka', x: 134, z: 318, r: 2.9 }, { typ: 'herbatnik', x: 170, z: 332, r: 3.1 }, { typ: 'kakao', x: 233, z: 334, r: 3.1 }, { typ: 'kubek', x: 326, z: 320, r: 3.1 }, { typ: 'solniczka', x: 404, z: 332, r: 2 }, { typ: 'herbatnik', x: 436, z: 244, r: 3.1 },
    { typ: 'solniczka', x: 392, z: 60, r: 2 }, { typ: 'herbatnik', x: 100, z: 53, r: 3.1 },
  ],
  drogiPomaranczy: [
    [[436, 58], [400, 20], [385, 50], [350, 58], [308, 50], [300, 20], [260, 35]],
    [[190, 180, TACA], [260, 225], [330, 180], [330, 240], [230, 280], [180, 220], [150, 230]],
    [[390, 338, KRZESLO], [300, 316], [210, 340], [150, 318], [105, 300], [108, 230], [104, 170]],
    [[470, 350], [462, 280], [474, 200], [462, 110], [420, 60], [392, 20], [345, 10], [300, 30], [250, 35]],
  ],
  // Vegetables and lemons circle around their own stretch. Most of them are by the fridge.
  warzywa: [
    { typ: 'pomidor', droga: [[458, 318], [480, 296], [458, 272], [478, 316]] }, { typ: 'cytryna', droga: [[484, 380], [458, 366], [468, 338], [482, 352], [506, 378]] },
    { typ: 'ogorek', droga: [[466, 372], [467, 150]] }, { typ: 'pomidor', droga: [[460, 222], [480, 200], [460, 170], [478, 236]] },
    { typ: 'cytryna', droga: [[380, 250], [220, 245], [200, 215], [340, 212]].map(([x, z]) => [x, z, STOL]) }, { typ: 'pomidor', droga: [[110, 28], [180, 22], [140, 12], [60, 26]] },
    { typ: 'ogorek', droga: [[150, 327], [390, 327]].map(([x, z]) => [x, z, KRZESLO]) }, { typ: 'pomidor', droga: [[96, 285], [118, 262], [96, 236], [118, 300]].map(([x, z]) => [x, z, KRZESLO]) },
  ],
  odcinki: [['kolko'], ['rurka'], ['kokardka'], ['kulka'], ['kolko', 'kulka']],
  odstepPlatkow: 11,
  pomaranczeNaStart: 3,
  // Objects standing on furniture: [file, part, x, z, rotation, scale, collision radius, height above the furniture, level]
  // Radius 0 means: it lies on another object or out of the car's reach.
  rzeczy: [
    // worktop: the strip between two stretches of the track
    ['wine_bottles_01', 'wine_bottles_01_bordeaux', 92, 35, 0, 1, 4, 0], ['wine_bottles_01', 'wine_bottles_01_alsace', 104, 35, 2, 1, 4, 0], ['food_lime_01', null, 118, 36, 2, 1, 3, 0], ['lemon', null, 130, 35, 0.8, 1, 3.8, 4.2],
    ['yellow_onion', null, 170, 35, 1, 1, 3.8, 0], ['food_avocado_01', null, 181, 34, 0, 0.9, 3.5, 0],
    ['russian_food_cans_01', 'russian_food_cans_01_can_cond', 303, 34, 0, 1.8, 4, 0], ['russian_food_cans_01', 'russian_food_cans_01_salt_box', 394, 35, 0.4, 1.8, 3.6, 0], ['food_apple_01', null, 406, 35, 0, 1, 4.6, 0],
    ['wooden_bowl_01', null, 18, 53, 0, 0.95, 14.5, 0], ['food_apple_01', null, 12, 55, 1, 1, 0, 4], ['food_apple_01', null, 24, 49, 3, 1, 0, 4], ['tea_set_01', 'tea_set_01_sugar_cup_01', 12, 12, 1, 1, 5.4, 0],
    ['food_pomegranate_01', null, 452, 60, 2, 1, 5.4, 0], ['vintage_electric_kettle', null, 510, 14, 2.6, 0.62, 9.6, 0], ['food_lime_01', null, 457, 90, 1, 1, 3, 0],
    ['yellow_onion', null, 485, 300, 0, 0.9, 3.4, 0], ['food_lime_01', null, 484, 250, 0, 1, 3, 0], ['food_apple_01', null, 513, 380, 1, 1, 4.6, 0],
    ['vintage_microwave', null, 501, 100, -1.57, 0.4, 0, 0, 0, { a: 43, b: 30, wys: 21 }], ['brass_pot_01', null, 505, 158, 0, 0.62, 9.4, 0], ['tea_set_01', 'tea_set_01_sugar_cup_01', 511, 52, 0.4, 1, 5.4, 0],
    // shelves on the right
    ['tea_set_01', 'tea_set_01_saucer_circular_03', 511, 95, 0, 1, 8.2, 0, POLKA], ['tea_set_01', 'tea_set_01_cup_small_01', 511, 95, 0.6, 1, 0, 0.5, POLKA], ['food_lime_01', null, 456, 382, 0, 1, 3, 0, POLKA], ['food_apple_01', null, 513, 381, 0, 1, 4.6, 0, POLKA],
    // wall cabinets
    ['wine_bottles_01', 'wine_bottles_01_burgundy', 511, 9, 0, 1, 4, 0, GORA], ['wicker_basket_01', null, 12, 10, 0.4, 0.55, 11, 0, GORA], ['food_pomegranate_01', null, 512, 24, 0, 1, 5.4, 0, GORA],
    // dresser
    ['tea_set_01', 'tea_set_01_teapot_01', 12, 376, 2.4, 0.95, 9.5, 0, KREDENS], ['tea_set_01', 'tea_set_01_teapot_01_lid', 12, 376, 2.4, 0.95, 0, 0, KREDENS], ['food_apple_01', null, 66, 382, 0, 1, 4.6, 0, KREDENS],
    ['wooden_bowl_02', null, 14, 160, 0, 1.3, 8.5, 0], ['lemon', null, 13, 160, 0, 1, 0, 6], ['yellow_onion', null, 30, 132, 0, 1, 3.8, 0], ['wine_bottles_01', 'wine_bottles_01_bordeaux', 62, 128, 0, 1, 4, 0], ['food_apple_01', null, 91, 204, 0, 1, 4.6, 0],
    // tray
    ['tea_set_01', 'tea_set_01_plate_large_circular_03', 318, 204, 0, 1.05, 9.6, 0, TACA], ['croissant', null, 318, 203, 2.2, 0.8, 0, 1.4, TACA], ['tea_set_01', 'tea_set_01_saucer_circular_04', 282, 201, 0, 1, 7.2, 0, TACA], ['tea_set_01', 'tea_set_01_cup_small_02', 282, 201, 3, 1, 0, 0.5, TACA],
    ['tea_set_01', 'tea_set_01_saucer_circular_03', 230, 254, 0, 1, 7.2, 0, TACA], ['tea_set_01', 'tea_set_01_cup_small_01', 230, 254, 0.6, 1, 0, 0.5, TACA], ['lemon', null, 270, 250, 0.8, 1, 3.8, 4.2, TACA], ['food_lime_01', null, 284, 253, 0.8, 1, 3, 0, TACA], ['food_apple_01', null, 188, 210, 0, 1, 4.6, 0, TACA], ['hamburger_buns', 'hamburger_buns_01', 200, 205, 0, 1, 6.4, 0, TACA],
    // chairs: slalom, once on the left, once on the right
    ['food_apple_01', null, 95, 222, 0, 1, 4.6, 0, KRZESLO], ['yellow_onion', null, 119, 256, 1, 1, 3.8, 0, KRZESLO], ['food_lime_01', null, 116, 284, 2, 1, 3, 0, KRZESLO], ['yellow_onion', null, 156, 339, 3, 1, 3.8, 0, KRZESLO], ['food_avocado_01', null, 214, 316, 4, 1, 3.5, 0, KRZESLO], ['food_lime_01', null, 250, 336, 5, 1, 3, 0, KRZESLO], ['food_pomegranate_01', null, 300, 319, 6, 1, 5.4, 0, KRZESLO], ['food_apple_01', null, 345, 337, 7, 1, 4.6, 0, KRZESLO], ['yellow_onion', null, 386, 316, 8, 1, 3.8, 0, KRZESLO], ['food_lime_01', null, 441, 288, 9, 1, 3, 0, KRZESLO],
    // table beside the tray
    ['wine_bottles_01', 'wine_bottles_01_alsace', 372, 192, 0, 1, 4, 0], ['food_pomegranate_01', null, 384, 264, 0, 1, 5.4, 0], ['food_apple_01', null, 215, 230, 0, 1, 4.6, 0], ['yellow_onion', null, 250, 229, 0, 1, 3.8, 0], ['food_lime_01', null, 300, 229, 0, 1, 3, 0],
  ],
  // Standing crisp cans: [x, z, flavour, level]
  puszki: [[62, 35, 0], [456, 94, 0, POLKA], [40, 80, 3, GORA], [402, 178, 1, STOL], [180, 290, 2, STOL]],
  kolizje: [{ x: 336, z: 35, r: 8.4 }, { x: 360, z: 35, r: 8.4 }],
};
