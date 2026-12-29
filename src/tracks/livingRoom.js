// Lap of a 5.5 x 4.5 m living room: chest of drawers, TV cabinet, book bridge, window sill, armchair, floor, sofa, coffee table and bookcase.
// x to the right, z into the room, y up. Zero is the floor, so falling off furniture ends on the parquet.
const Z = (typ, x0, x1, z0, z1, y, reszta = {}) => ({ typ, x: (x0 + x1) / 2, z: (z0 + z1) / 2, a: x1 - x0, b: z1 - z0, y, blok: true, ...reszta });
const TYL = Math.PI, LEWO = -Math.PI / 2, PRAWO = Math.PI / 2; // directions -z, -x and +x
const KOMODA = 80, RTV = 50, ATLASY = 90, PARAPET = 90, OPARCIE = 62, SOFA = 44, STOLIK = 45, REGAL = 45; // heights of the levels

export default {
  nazwa: 'Salon',
  muzyka: 'salon',
  szerokosc: 24,
  salon: true, // furniture and look from livingRoom.js
  podloga: 0,
  swiatlo: 'living-room', // file with the baked light: assets/lighting/living-room.bin
  pokoj: { x: 550, z: 450, zamkniety: true },
  start: { x: 60, z: 27, y: KOMODA },
  okrazenia: 3,
  srodek: [
    // chest of drawers: start and a slalom between frames, then down the keys to the TV cabinet
    [17, 118, 20, KOMODA], [17, 85, 21, KOMODA], [20, 56, 22, KOMODA], [33, 34, 23, KOMODA], [56, 26, 25, KOMODA], [84, 33, 25, KOMODA], [112, 31, 24, KOMODA], [143, 40, 22, KOMODA],
    [226, 40, 22, RTV], [262, 40, 23, RTV], [330, 40, 23, RTV], [364, 39, 21, RTV],
    // book bridge and a column of atlases
    [425, 38, 21, 70], [455, 38, 21, 70], [508, 38, 21, ATLASY], [523, 45, 22, ATLASY], [530, 62, 22, PARAPET],
    [525, 95, 27, PARAPET], [534, 135, 27, PARAPET], [525, 175, 27, PARAPET], [534, 215, 27, PARAPET], [530, 250, 28, PARAPET], [530, 284, 26, PARAPET],
    // blanket on the armchair's back, the seat and a throw down to the floor
    [530, 356, 22, OPARCIE], [530, 378, 22, OPARCIE], [524, 396, 21, OPARCIE], [510, 404, 21, OPARCIE], [468, 404, 21, SOFA], [456, 393, 22, SOFA], [452, 370, 22, SOFA], [452, 340, 22, SOFA],
    // parquet, then a long way on the rug: book jump, U-turn and a pass under the coffee table
    [452, 234, 24], [453, 175, 26], [447, 144, 26], [430, 126, 25], [412, 122, 24], [360, 122, 22, 17], [304, 122, 22, 17], [283, 122, 22, 21], [272, 122, 24], [235, 122, 26], [190, 121, 26], [145, 114, 26], [114, 118, 26], [100, 140, 26], [104, 172, 26], [120, 204, 26], [150, 219, 26], [195, 222, 26], [240, 217, 25], [276, 201, 24],
    // book tunnel under the jump, U-turn by the gamepad and a second tunnel
    [296, 176, 22], [300, 145, 20], [300, 105, 20], [307, 84, 20], [322, 76, 20], [337, 84, 20], [344, 105, 20], [345, 140, 20], [355, 156, 21], [368, 174, 23], [377, 196, 22], [380, 233, 22],
    // sofa: cushions, remote control and the cat's tail
    [380, 344, 21, SOFA], [379, 370, 22, SOFA], [366, 392, 22, SOFA], [342, 400, 23, SOFA], [310, 398, 24, SOFA], [282, 386, 23, SOFA], [252, 377, 22, SOFA], [222, 377, 22, SOFA], [203, 366, 21, SOFA], [196, 346, 20, SOFA],
    // skateboard to the coffee table: puzzle one way, candles the other
    [196, 271, 20, STOLIK], [198, 258, 21, STOLIK], [208, 246, 21, STOLIK], [226, 243, 25, STOLIK], [265, 246, 27, STOLIK], [302, 246, 25, STOLIK], [324, 238, 21, STOLIK], [335, 219, 21, STOLIK], [328, 199, 21, STOLIK], [309, 188, 21, STOLIK], [286, 181, 20, STOLIK], [258, 197, 21, STOLIK], [230, 181, 20, STOLIK], [203, 190, 23, STOLIK], [164, 190, 21, STOLIK],
    // snowboard to the bookcase and book stairs
    [78, 190, 21, REGAL], [64, 194, 21, REGAL], [55, 209, 21, REGAL], [54, 232, 21, REGAL], [54, 290, 21, REGAL], [50, 311, 21, REGAL], [36, 322, 21, REGAL], [22, 312, 21, REGAL], [17, 292, 20, REGAL], [17, 245, 20, 57], [17, 224, 20, 57], [17, 180, 20, 69], [17, 166, 20, 69], [17, 131, 20, KOMODA],
  ],
  powierzchnie: [
    Z('posadzka', 0, 550, 0, 450, 0, { gr: 3 }),
    Z('komoda', 0, 146, 0, 60, KOMODA), Z('komoda', 0, 34, 60, 131, KOMODA), Z('rtv', 206, 366, 0, 56, RTV), Z('atlasy', 507, 550, 0, 64, ATLASY), Z('parapet', 510, 550, 64, 288, PARAPET, { gr: 5 }),
    Z('fotel', 510, 550, 345, 424, OPARCIE), Z('sofa', 425, 510, 340, 424, SOFA), Z('sofa', 150, 402, 345, 424, SOFA), Z('stolik', 165, 350, 165, 275, STOLIK, { gr: 4 }), Z('regal', 0, 78, 131, 345, REGAL),
    { typ: 'klawisze', x: 186, z: 40, kat: PRAWO, a: 26, b: 84, y: KOMODA, y1: RTV },
    { typ: 'ksiazki', x: 395, z: 38, kat: PRAWO, a: 24, b: 62, y: RTV, y1: 70 }, { typ: 'otwarta', x: 440, z: 38, kat: PRAWO, a: 30, b: 32, y: 70, gr: 5 }, { typ: 'ksiazki', x: 482, z: 38, kat: PRAWO, a: 24, b: 54, y: 70, y1: ATLASY },
    { typ: 'koc', x: 530, z: 320, kat: 0, a: 32, b: 74, y: PARAPET, y1: OPARCIE }, { typ: 'koc', grubo: 40, x: 490, z: 404, kat: LEWO, a: 32, b: 44, y: OPARCIE, y1: SOFA }, { typ: 'koc', x: 452, z: 287.5, kat: TYL, a: 28, b: 107, y: SOFA, y1: 0 },
    { typ: 'magazyny', grubo: 5.6, x: 380, z: 289, kat: 0, a: 25, b: 114, y: 0, y1: SOFA },
    { typ: 'poduszka', x: 340, z: 398, kat: LEWO, a: 36, b: 32, y: SOFA, y1: SOFA + 9, grubo: 14 }, // you jump off the cushion
    // a jump of books lying open, with two tunnels below
    { typ: 'skocznia', grubo: 6.4, x: 387.5, z: 122, kat: LEWO, a: 30, b: 55, y: 0, y1: 17 }, Z('pomost', 304, 360, 107, 137, 17, { gr: 2 }), { typ: 'skocznia', x: 293, z: 122, kat: LEWO, a: 30, b: 22, y: 17, y1: 21 },
    { typ: 'deskorolka', x: 196, z: 309, kat: TYL, a: 23, b: 78, y: SOFA, y1: STOLIK }, { typ: 'snowboard', x: 121, z: 190, kat: LEWO, a: 27, b: 92, y: STOLIK, y1: REGAL + 0.1 },
    { typ: 'schody', x: 15, z: 267, kat: TYL, a: 30, b: 46, y: REGAL, y1: 57, grubo: 40 }, Z('stopien', 0, 30, 223, 245, 57, { gr: 12 }), { typ: 'schody', x: 15, z: 201.5, kat: TYL, a: 30, b: 45, y: 57, y1: 69, grubo: 40 }, Z('stopien', 0, 30, 164, 180, 69, { gr: 24 }), { typ: 'schody', x: 15, z: 147.5, kat: TYL, a: 30, b: 35, y: 69, y1: KOMODA, grubo: 40 },
  ],
  sciany: [{ x: 275, z: -2, a: 580, b: 4 }, { x: -2, z: 225, a: 4, b: 480 }, { x: 552, z: 225, a: 4, b: 480 }, { x: 275, z: 452, a: 580, b: 4 }],

  // ---------- Surprises
  // Three speakers of the soundbar. One trembles for a second and then booms: weak bass moves the car, strong bass throws it towards the edge.
  soundbar: { glosniki: [236, 286, 336], z: 25, y: RTV, zasieg: 25, do: 57 },
  dywan: { x0: 88, x1: 434, z0: 66, z1: 330 },
  // Wires from devices to the power strip under the cabinet or to a wall socket. Where they lie on the track they bump the car. [x, z, height]
  przedluzacz: { x: 286, z: 49 },
  przewody: [
    { od: 'soundbar', punkty: [[262, 24, RTV], [264, 40, RTV], [268, 57, RTV], [270, 58, 0], [276, 50, 0]] },
    { od: 'konsola', punkty: [[356, 20, RTV], [350, 38, RTV], [342, 57, RTV], [340, 58, 0], [326, 72, 0], [322, 94, 0]] }, // to the gamepad on the rug
    { od: 'lampa', punkty: [[416, 186, 0], [434, 196, 0], [452, 190, 0], [490, 198, 0], [548, 204, 0]] },
    { od: 'tablet', punkty: [[262, 172, 0], [236, 152, 0], [214, 122, 0], [232, 80, 0], [262, 57, 0], [280, 50, 0]] },
    { od: 'stacja robota', punkty: [[250, 62, 0], [262, 58, 0], [282, 51, 0]] },
    { od: 'subwoofer', punkty: [[196, 66, 0], [220, 60, 0], [252, 56, 0], [279, 49, 0]] },
    { od: 'przedłużacz', punkty: [[298, 49, 0], [350, 60, 0], [430, 62, 0], [500, 78, 0], [548, 84, 0]] },
  ],
  // The cat sleeps on the sofa and its tail sweeps the track every now and then.
  kot: { x: 250, z: 408, a: 46, b: 25, y: SOFA, ogon: { x: 230, z: 402, dl: 54, spi: -1.2, zamiata: -2.75 }, lapa: { x: 264, z: 396, dl: 24 } },
  mis: { x: 389, z: 409 },
  // Candles: the wax first sticks, then hardens and becomes slippery.
  swiece: [{ x: 286, z: 196, r: 3.2, h: 15, wosk: [279, 184] }, { x: 258, z: 181, r: 2.8, h: 10, wosk: [259, 193] }, { x: 230, z: 196, r: 3.2, h: 18, wosk: [231, 184] }],
  rozsypane: [{ typ: 'puzel', x: 270, z: 246, y: STOLIK, rx: 34, rz: 15, ile: 190 }],

  barierki: [
    [[414, 108.5, 0], [360, 108.5, 17], [304, 108.5, 17]], [[414, 135.5, 0], [360, 135.5, 17], [304, 135.5, 17]], [[313, 137, 0], [322, 151, 0], [331.5, 137, 0]], // book jump
    // front of the chest of drawers, bridge and column of atlases
    [[35.5, 131, KOMODA], [35.5, 61, KOMODA], [100, 58.5, KOMODA], [146, 54, KOMODA], [226, 54, RTV]], [[146, 26, KOMODA], [226, 26, RTV]],
    [[344, 54.5, RTV], [362, 51, RTV], [425, 51, 70], [455, 51, 70], [507, 51, ATLASY], [511.5, 64, ATLASY], [511.5, 286, PARAPET]], [[366, 25, RTV], [425, 25, 70], [455, 25, 70], [508, 25, ATLASY]],
    // armchair and the way down to the floor
    [[514, 286, PARAPET], [514, 356, OPARCIE], [511.5, 391, OPARCIE], [468, 391, SOFA]], [[546.5, 286, PARAPET], [546.5, 356, OPARCIE]], [[438.5, 342, SOFA], [438.5, 235, 0]], [[465.5, 342, SOFA], [465.5, 235, 0]],
    // way onto the sofa and edge of the seat
    [[368, 233, 0], [368, 345, SOFA]], [[392, 233, 0], [392, 345, SOFA]], [[366, 346.5, SOFA], [300, 346.5, SOFA]], [[208, 345, SOFA], [208, 273.5, STOLIK], [348.5, 273.5, STOLIK], [348.5, 166.5, STOLIK], [185, 166.5, STOLIK], [166.5, 177, STOLIK], [77, 177, REGAL]], [[152, 374, SOFA], [168, 356, SOFA], [184, 346.5, SOFA], [184, 273, STOLIK], [166.5, 262, STOLIK], [166.5, 212, STOLIK], [182, 207, STOLIK]],
    // snowboard and bookcase
    [[182, 207, STOLIK], [166.5, 203, STOLIK], [77, 203, REGAL], [76.5, 343.5, REGAL], [2, 343.5, REGAL]], 
    [[29.5, 290, REGAL], [29.5, 245, 57], [29.5, 223, 57], [29.5, 180, 69], [29.5, 165, 69], [29.5, 131, KOMODA]], [[77, 176, REGAL], [31, 176, REGAL]],
  ],
  bramki: [[62, 27, KOMODA], [116, 31, KOMODA], [272, 40, RTV], [514, 41, ATLASY], [530, 115, PARAPET], [528, 252, PARAPET], [454, 382, SOFA], [453, 168], [424, 124], [205, 122], [102, 156], [205, 222], [322, 76], [379, 207], [366, 392, SOFA], [290, 390, SOFA], [262, 248, STOLIK], [331, 206, STOLIK], [214, 187, STOLIK], [54, 260, REGAL], [17, 234, 57], [17, 100, KOMODA]],
  plamy: [
    { typ: 'liscie', x: 534, z: 112, rx: 11, rz: 9, moc: 0.8, y: PARAPET }, { typ: 'liscie', x: 524, z: 158, rx: 10, rz: 9, moc: 0.8, y: PARAPET }, { typ: 'woda', x: 530, z: 236, rx: 9, rz: 8, moc: 0.9, y: PARAPET }, // by the watering can
    { typ: 'fredzle', x: 530, z: 361, rx: 15, rz: 4.5, moc: 1, y: OPARCIE }, { typ: 'fredzle', x: 452, z: 229, rx: 14, rz: 5, moc: 1 },
    { typ: 'okruchy', x: 160, z: 117, rx: 14, rz: 10, moc: 0.8 }, { typ: 'liscie', x: 104, z: 172, rx: 10, rz: 13, moc: 0.9 }, { typ: 'kakao', x: 190, z: 226, rx: 12, rz: 7, moc: 0.9 },
    { typ: 'puzzle', x: 270, z: 247, rx: 34, rz: 13, moc: 1, y: STOLIK },
    { typ: 'okruchy', x: 372, z: 382, rx: 8, rz: 8, moc: 0.7, y: SOFA }, { typ: 'liscie', x: 54, z: 250, rx: 10, rz: 10, moc: 0.8, y: REGAL },
  ],
  rekwizyty: [
    { typ: 'ramka', x: 86, z: 22, r: 3.4, y: KOMODA, obrot: 0.2, obraz: 0 }, { typ: 'ramka', x: 58, z: 37, r: 3.4, y: KOMODA, obrot: 2.9, obraz: 1 }, { typ: 'ramka', x: 104, z: 43, r: 3.4, y: KOMODA, obrot: 2.5, obraz: 2 }, { typ: 'ramka', x: 20, z: 98, r: 3.2, y: KOMODA, obrot: 0.4, obraz: 3 },
    { typ: 'figurka', x: 127, z: 26, r: 3, y: KOMODA, pada: 0.25, masa: 1.35 }, { typ: 'figurka', wzor: 'slon', x: 112, z: 196, r: 3.4, y: 0, pada: -0.9, masa: 1.35 }, // figurines are 35% heavier than vases
    { typ: 'wazon', x: 533, z: 94, r: 3.4, y: PARAPET, masa: 1, kolor: 0 }, { typ: 'wazon', x: 526, z: 135, r: 3.4, y: PARAPET, masa: 1, kolor: 1 }, { typ: 'wazon', x: 535, z: 175, r: 3.4, y: PARAPET, masa: 1, kolor: 2 },
    { typ: 'kakao', x: 312, z: 255, r: 3.1, y: STOLIK },
  ],
  // Balls of yarn the cat was playing with.
  drogiPomaranczy: [
    [[200, 90], [160, 125], [110, 130], [105, 170], [150, 215], [240, 220], [290, 180]],
    [[430, 215], [452, 165], [437, 95], [385, 84], [322, 78], [240, 92], [150, 110]],
    [[240, 390, SOFA], [280, 384], [330, 384], [372, 388], [378, 360], [380, 280], [380, 200], [350, 158]],
    [[130, 150], [150, 214], [220, 222], [285, 195], [250, 142], [190, 118]],
  ],
  warzywa: [{ typ: 'odkurzacz', droga: [[262, 92], [200, 100], [125, 96], [106, 140], [128, 208], [200, 220], [252, 200], [246, 142]] }],
  kapie: null,
  odcinki: [['guzik', 'szpulka'], ['popcorn'], ['szpulka', 'guzik'], ['guzik'], ['popcorn', 'guzik'], ['szpulka']],
  odstepPlatkow: 12,
  pomaranczeNaStart: 2,
  czasKuli: 30,
  rzeczy: [ // [model, part, x, z, rotation, scale, radius, y above the furniture, level]
    ['mantel_clock_01', null, 54, 143, 1.57, 1, 0, 24, REGAL], ['Camera_01', 'Camera_01', 130, 9, 0.4, 1, 6, 0, KOMODA], ['potted_plant_04', null, 52, 165, 0.3, 1, 0, 24, REGAL], ['ceramic_vase_01', null, 60, 410, 0, 1, 11, 0, 0],
  ],
  filary: [],
  kolizje: [
    { typ: 'blok', x: 14.5, z: 201, a: 29, b: 43, kat: 0, y: REGAL, wys: 9, ksiazki: true }, { typ: 'blok', x: 14.5, z: 147.5, a: 29, b: 33, kat: 0, y: REGAL, wys: 21, ksiazki: true }, { typ: 'blok', x: 54, z: 153, a: 46, b: 44, kat: 0, y: REGAL, wys: 24, ksiazki: true }, { typ: 'blok', x: 440, z: 38, a: 31, b: 29, kat: 0, y: 0, wys: 65, ksiazki: true }, // books under the stairs and beside them
    { typ: 'blok', x: 286, z: 19, a: 128, b: 10, kat: 0, y: RTV }, // soundbar
    { typ: 'blok', x: 250, z: 408, a: 46, b: 26, kat: 0, y: SOFA, kot: true },
    { x: 286, z: 196, r: 3.2, y: STOLIK, swieca: 0 }, { x: 258, z: 181, r: 2.8, y: STOLIK, swieca: 1 }, { x: 230, z: 196, r: 3.2, y: STOLIK, swieca: 2 },
    { x: 130, z: 9, r: 7.5, y: KOMODA }, { x: 60, z: 410, r: 10, y: 0 }, // camera and vase in the corner
    { x: 516, z: 213, r: 4.7, y: PARAPET }, // watering can
    { x: 416, z: 186, r: 12 }, { x: 165, z: 86, r: 5 }, { typ: 'blok', x: 196, z: 68, a: 20, b: 18, kat: 0, y: 0, wys: 20 }, { typ: 'blok', x: 250, z: 62, a: 14, b: 9, kat: 0, y: 0 }, { typ: 'blok', x: 322, z: 99, a: 13, b: 8, kat: 0, y: 0 }, { typ: 'blok', x: 359, z: 12, a: 15, b: 23, kat: 0, y: RTV, wys: 20 }, { typ: 'blok', x: 280, z: 7, a: 148, b: 14, kat: 0, y: RTV }, // lamp, cactus, subwoofer, robot station, gamepad and console
    { x: 387.5, z: 407, r: 10, y: SOFA }, // teddy
    ...[300, 344].flatMap((x) => [-9.8, 9.8].map((d) => ({ typ: 'barierka', x: x + d, z: 122, a: 1.2, b: 30, kat: 0, y: 0, wys: 10 }))), { typ: 'blok', x: 322, z: 122, a: 17, b: 28, kat: 0, y: 0, wys: 13 }, // books of the tunnel
    ...[[171, 171], [344, 171], [171, 269], [344, 269]].map(([x, z]) => ({ x, z, r: 3, y: 0, wys: 38 })), // legs of the coffee table
    { typ: 'blok', x: 276, z: 425.5, a: 250, b: 23, kat: 0, y: SOFA, wys: 38 }, { typ: 'blok', x: 167, z: 411, a: 26, b: 11, kat: 0.28, y: SOFA, wys: 26 }, { typ: 'blok', x: 297, z: 411.5, a: 22, b: 10, kat: -0.12, y: SOFA, wys: 22 }, // back cushions and pillows
    // backs and sides of the sofa and armchair
    { typ: 'blok', x: 275, z: 437, a: 290, b: 26, kat: 0, y: 0, wys: 85 }, { typ: 'blok', x: 140, z: 385, a: 20, b: 80, kat: 0, y: 0, wys: 62 }, { typ: 'blok', x: 412, z: 385, a: 20, b: 80, kat: 0, y: 0, wys: 62 }, { typ: 'blok', x: 487, z: 437, a: 126, b: 26, kat: 0, y: 0, wys: 92 }, { typ: 'blok', x: 430, z: 382, a: 13, b: 84, kat: 0, y: 0, wys: 62 },
    { typ: 'blok', x: 540, z: 190, a: 12, b: 130, kat: 0, y: 0, wys: 70 }, // radiator under the window
  ],
};
