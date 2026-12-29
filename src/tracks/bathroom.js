// Lap of a 3.6 x 4 m bathroom: floor, rim of the bathtub, toilet, floor again, a jump from the bin to the washbasin, washing machine and a slide down a pipe.
// x to the right, z into the room, y up. Zero is the floor, so falling off furniture ends on the tiles or in the bathtub.
const Z = (typ, x0, x1, z0, z1, y, reszta = {}) => ({ typ, x: (x0 + x1) / 2, z: (z0 + z1) / 2, a: x1 - x0, b: z1 - z0, y, blok: true, ...reszta });
const TYL = Math.PI, LEWO = -Math.PI / 2, PRAWO = Math.PI / 2; // directions -z, -x and +x
const SEDES = 42, WANNA = 56, UMYWALKA = 74, PRALKA = 78, KOSZ = 24; // heights of the levels

// Two drain pipes from the washing machine to the floor, with rails and a soap wedge before them.
const RURY = { x: 149, z: 145, kat: 0, dl: 150, y: PRALKA, y1: 0, ile: 10, gladko: 30, podpory: [132, 166] }, ODSTEP = 8.5;

export default {
  nazwa: 'Łazienka',
  muzyka: 'lazienka',
  szerokosc: 24,
  lazienka: true, // furniture and look from bathroom.js
  podloga: 0,
  slisko: 0.9, // wet tiles: slightly less grip on the floor
  swiatlo: 'bathroom', // file with the baked light: assets/lighting/bathroom.bin
  pokoj: { x: 360, z: 404, zamkniety: true },
  start: { x: 196, z: 337 },
  okrazenia: 3,
  srodek: [
    // floor: from the pipes to the ramp up the bathtub
    [149, 236, 30], [151, 262, 24], [156, 295, 22], [168, 322, 22], [190, 336, 24], [240, 338, 26], [285, 336, 24], [316, 338, 22], [333, 350, 22], [335, 370, 22], [322, 385, 20], [302, 391, 18],
    // a floor squeegee as a ramp and three sides of the bathtub
    [200, 392, 19, 28], [104, 392, 19, WANNA], [62, 391, 21, WANNA], [38, 389, 21, WANNA], [22, 381, 21, WANNA], [13, 364, 20, WANNA], [13, 300, 20, WANNA], [13, 240, 21, WANNA], [17, 220, 22, WANNA], [30, 208, 22, WANNA], [48, 206, 22, WANNA], [63, 200, 21, WANNA], [71, 187, 19, WANNA],
    // a comb to the toilet and a washboard to the floor
    [72, 158, 18, 49], [72, 132, 18, SEDES], [75, 116, 20, SEDES], [84, 106, 20, SEDES], [98, 104, 19, SEDES], [156, 104, 19, 21], [214, 104, 20],
    // slalom between paper rolls
    [230, 104, 24], [250, 105, 24], [270, 114, 24], [278, 132, 24], [276, 156, 24], [262, 176, 24], [238, 186, 24], [212, 192, 24], [196, 206, 24], [192, 228, 24], [198, 252, 24], [214, 270, 24], [240, 277, 26], [275, 280, 26], [300, 296, 23], [320, 302, 21], [337, 297, 21], [346, 282, 20], [346, 266, 20],
    // ramp, bin lid and a flight over the toilet to the washbasin top
    [346, 223, 20, KOSZ], [346, 196, 20, KOSZ], [346, 104, 20, UMYWALKA], [346, 60, 21, UMYWALKA], [344, 38, 21, UMYWALKA], [333, 21, 20, UMYWALKA], [314, 15, 20, UMYWALKA], [300, 15, 19, UMYWALKA],
    // combs to the washing machine and pipes to the floor
    [196, 15, 19, PRALKA], [180, 17, 24, PRALKA], [163, 26, 28, PRALKA], [152, 42, 32, PRALKA], [149, 58, 34, PRALKA], [149, 72, 34, PRALKA - 1], [149, 145, 34, 39], [149, 219, 34],
  ],
  powierzchnie: [
    Z('posadzka', 0, 360, 0, 404, 0, { gr: 3 }),
    Z('wanna', 0, 104, 380, 404, WANNA), Z('wanna', 0, 26, 224, 380, WANNA), Z('wanna', 0, 104, 184, 224, WANNA), Z('wanna', 78, 104, 224, 380, WANNA),
    Z('sedes', 36, 98, 82, 132, SEDES), Z('umywalka', 300, 360, 0, 142, UMYWALKA), Z('pralka', 118, 196, 0, 73, PRALKA), Z('klapa', 333, 360, 195, 223, KOSZ),
    { typ: 'sciagaczka', x: 201, z: 392, kat: LEWO, a: 21, b: 194, y: 0, y1: WANNA },
    { typ: 'grzebien', x: 72, z: 158, kat: TYL, a: 21, b: 52, y: WANNA, y1: SEDES, ile: 1 },
    { typ: 'tara', x: 156, z: 104, kat: PRAWO, a: 21, b: 116, y: SEDES, y1: 0 },
    { typ: 'podjazd', x: 346, z: 244.5, kat: TYL, a: 22, b: 43, y: 0, y1: KOSZ },
    { typ: 'grzebien', x: 248, z: 13.5, kat: LEWO, a: 27, b: 104, y: UMYWALKA, y1: PRALKA, ile: 2 },
  ],
  tunele: [1, -1].map((s) => ({ ...RURY, x: RURY.x + ODSTEP * s, r: 8 })),
  kliny: [{ x: RURY.x, z: 63, kat: 0, b: 14, y: PRALKA }],
  sciany: [{ x: 180, z: -2, a: 380, b: 4 }, { x: -2, z: 202, a: 4, b: 420 }, { x: 362, z: 202, a: 4, b: 420 }, { x: 180, z: 406, a: 380, b: 4 }, { x: 358.4, z: 304, a: 3.4, b: 92 }], // the last one is the door frame
  // Lid of the pedal bin: the first one onto it flies to the washbasin. Whoever finds it open falls inside.
  klapa: { x: 346, z: 209, a: 27, b: 28, y: KOSZ, kat: TYL, cel: { x: 346, z: 104, y: UMYWALKA }, nadCelem: 20 },
  // Toilet between the bin and the cabinet. A car launched badly falls into the bowl and after flushing returns before the ramp to the bin.
  toaleta: { x: 322, z: 168.5, rx: 15, rz: 11, woda: 30, brzeg: 42, powrot: { x: 344, z: 288 } },
  loty: [{ x0: 330, x1: 360, z0: 143, z1: 194 }], // here the route hangs in the air
  // The bathtub fills up during the race.
  zlew: { x0: 26, x1: 78, z0: 224, z1: 380, dno: 12, woda: 20 },
  rant: { x0: 26, x1: 78, z0: 224, z1: 380, rog: 6, y: WANNA, prog: 40 }, // from how many cm/s the rim launches a car into the water
  napelnianie: { od: 20, do: 52, czas: 75 },
  // On the water side the bathtub has no rails: you can fall in. Other rails guide you through narrow places.
  barierki: [
    ...[1, -1].map((s) => [[149 + 17 * s, 56, PRALKA], [149 + 15.7 * s, 69.5, PRALKA]]),
    [[120, 2, PRALKA], [120, 71, PRALKA], [131, 71, PRALKA]], [[167, 71, PRALKA], [194.5, 71, PRALKA], [194.5, 26.5, PRALKA], [300, 26.5, UMYWALKA], [301.5, 140, UMYWALKA]],
    [[300, 381.5, 0], [104, 381.5, WANNA], [79, 381.5, WANNA]], [[79, 222.5, WANNA], [102.5, 222.5, WANNA], [102.5, 185.5, WANNA], [83, 185.5, WANNA], [83, 131, SEDES], [96.5, 131, SEDES], [96.5, 115, SEDES], [214, 115, 0]],
    [[2, 185.5, WANNA], [61, 185.5, WANNA], [61, 131, SEDES], [37.5, 131, SEDES], [37.5, 83.5, SEDES], [96.5, 83.5, SEDES], [98, 93, SEDES], [214, 93, 0]],
  ],
  bramki: [[228, 338], [334, 357], [60, 391, WANNA], [13, 310, WANNA], [40, 207, WANNA], [84, 106, SEDES], [278, 138], [214, 191], [240, 277], [345, 280], [346, 78, UMYWALKA], [166, 24, PRALKA], [151, 256]],
  plamy: [
    { typ: 'szampon', x: 282, z: 331, rx: 13, rz: 7, moc: 1 }, { typ: 'woda', x: 158, z: 300, rx: 9, rz: 12, moc: 1 }, { typ: 'zel', x: 194, z: 341, rx: 9, rz: 6, moc: 1 },
    { typ: 'recznik', x: 13, z: 345, rx: 11.5, rz: 13, moc: 1, y: WANNA }, { typ: 'woda', x: 32, z: 205, rx: 9, rz: 7, moc: 0.9, y: WANNA },
    { typ: 'odzywka', x: 280, z: 148, rx: 7, rz: 10, moc: 1 }, { typ: 'woda', x: 193, z: 230, rx: 8, rz: 12, moc: 1 }, { typ: 'szampon', x: 306, z: 290, rx: 11, rz: 7, moc: 1 },
    { typ: 'zel', x: 342, z: 62, rx: 6, rz: 9, moc: 0.9, y: UMYWALKA }, { typ: 'woda', x: 176, z: 21, rx: 9, rz: 7, moc: 0.9, y: PRALKA },
    // soap marks on the rim of the bathtub and squeezed toothpaste by the washbasin
    { typ: 'mydliny', x: 52, z: 391, rx: 14, rz: 6.5, moc: 1, y: WANNA }, { typ: 'mydliny', x: 14, z: 316, rx: 8, rz: 14, moc: 1, y: WANNA }, { typ: 'mydliny', x: 13, z: 289, rx: 7.5, rz: 15, moc: 1, y: WANNA }, { typ: 'mydliny', x: 14, z: 260, rx: 8, rz: 16, moc: 1, y: WANNA },
    { typ: 'pasta', x: 340, z: 94, rx: 11, rz: 6, moc: 1, y: UMYWALKA, kat: 0.35 }, { typ: 'pasta', x: 351, z: 38, rx: 7, rz: 8, moc: 1, y: UMYWALKA, kat: 1.2 }, { typ: 'pasta', x: 318, z: 11, rx: 9, rz: 5, moc: 1, y: UMYWALKA, kat: -0.2 },
    // water runs over the rim when the bathtub is almost full
    { typ: 'woda', x: 15, z: 300, rx: 10, rz: 16, moc: 1, y: WANNA, od: 62, nowa: true }, { typ: 'woda', x: 56, z: 390, rx: 15, rz: 9, moc: 1, y: WANNA, od: 78, nowa: true },
  ],
  rekwizyty: [
    { typ: 'papier', x: 285, z: 128, r: 5 }, { typ: 'papier', x: 256, z: 173, r: 5 }, { typ: 'papier', x: 222, z: 196, r: 5 }, { typ: 'papier', x: 205, z: 252, r: 5 }, { typ: 'papier', x: 254, z: 284, r: 5 },
    { typ: 'mydlo', x: 246, z: 331, r: 3 }, { typ: 'mydlo', x: 328, z: 360, r: 3 }, { typ: 'mydlo', x: 270, z: 272, r: 3 }, { typ: 'mydlo', x: 44, z: 394, r: 3, y: WANNA }, { typ: 'mydlo', x: 9, z: 330, r: 3, y: WANNA }, { typ: 'mydlo', x: 18, z: 286, r: 3, y: WANNA }, { typ: 'mydlo', x: 8, z: 250, r: 3, y: WANNA }, { typ: 'mydlo', x: 40, z: 213, r: 3, y: WANNA }, 
    { typ: 'szampon', x: 160, z: 282, r: 3.2 }, { typ: 'odzywka', x: 262, z: 345, r: 3.2 }, { typ: 'szampon', x: 200, z: 214, r: 3.2 }, { typ: 'kubek', x: 330, z: 27, r: 3.1, y: UMYWALKA },
  ],
  // Bath bombs roll to the bathtub: some fall into the water, others circle on the floor.
  drogiPomaranczy: [
    [[92, 204, WANNA], [60, 208], [30, 210], [14, 232], [13, 290], [30, 312], [50, 320]],
    [[288, 166], [276, 172], [240, 190], [196, 214], [196, 262], [168, 300], [122, 310]],
    [[90, 392, WANNA], [50, 392], [22, 384], [13, 350], [14, 310], [32, 292], [52, 290]],
    [[226, 128], [262, 118], [276, 160], [244, 190], [200, 232], [160, 286], [120, 270]],
  ],
  warzywa: [{ typ: 'kaczka', postac: 'cylinder', droga: [[210, 332], [250, 344], [300, 332], [250, 330]] }, { typ: 'kaczka', postac: 'rock', droga: [[196, 256], [228, 274], [272, 284], [228, 279]] },
    { typ: 'kaczka', postac: 'klaun', droga: [[250, 192], [272, 160], [254, 118], [262, 176]] }, { typ: 'kaczka', postac: 'recznik', droga: [[150, 262], [160, 306], [176, 318], [162, 290]] }],
  // Ducks that only watch: [character, x, z, y, rotation, size], and three more float in the bathtub.
  widownia: [['cylinder', 20, 107, 82, 1.4, 6], ['rock', 126, 64, PRALKA, 2.4, 4.4], ['klaun', 309, 126, UMYWALKA, 1.7, 5], ['kask', 91, 278, WANNA, 1.6, 5]],
  plywaja: ['pirat', 'kask', 'recznik'],
  kapie: [{ x: 214, z: 338, y: 80 }, { x: 300, z: 340, y: 80 }, { x: 277, z: 150, y: 80 }, { x: 13, z: 262, y: 120 }, { x: 170, z: 22, y: 130 }],
  odcinki: [['lok'], ['perla'], ['patyczek'], ['lok', 'patyczek']],
  odstepPlatkow: 12,
  pomaranczeNaStart: 2,
  czasKuli: 26, // the bomb stays on the floor for this many seconds
  rzeczy: [],
  // Ramp supports: [x, z, height, made of]
  filary: [[130, 132, 43.2, 'walki'], [168, 132, 43.2, 'walki'], [130, 166, 21.1, 'szczotka'], [168, 166, 21.1, 'szczotka'], [220.4, 385, 21.4, 'szczotka'], [220.4, 399, 21.4, 'szczotka'], [177.7, 385, 33.7, 'walki'], [177.7, 399, 33.7, 'walki'], [135.0, 385, 46.0, 'walki'], [135.0, 399, 46.0, 'walki'], [118, 97, 33.6, 'walki'], [118, 111, 33.6, 'walki'], [142, 97, 24.9, 'szczotka'], [142, 111, 24.9, 'szczotka'], [166, 97, 16.2, 'walki'], [166, 111, 16.2, 'walki'], [248, 5.5, 74.8, 'walki'], [248, 21.5, 74.8, 'walki']],
  // The laundry lies between stretches of the track: [kind, x, z, rotation, collision radius, colour, pattern, colour of waistband and trim]
  ubrania: [
    ['bokserki', 238, 230, 0.5, 15, '#bfe3f7', 'traktorki', '#1f5fa8'], ['majtki', 244, 143, 1.1, 9, '#fff3f6', 'serduszka', '#e0214f'], ['skarpeta', 226, 148, -0.4, 8, '#2f7fb8', 'kropki', '#f7f2e6'],
    ['bokserki', 122, 268, 2.2, 13, '#fff1c9', 'donuty', '#e6397c'], ['majtki', 128, 316, 0.3, 9, '#cdeee0', 'kotki', '#ff8fb0'], ['skarpeta', 232, 308, 1.4, 8, '#f7f2e6', 'paski', '#e2703a'],
    ['majtki', 196, 306, 1.8, 8, '#7fd0de', 'kaczuszki', '#f0762a'], ['bluzka', 290, 361, 1.5, 9, '#e6397c', 'kropki', '#ffd3e4'], ['majtki', 236, 361, 1.5, 7, '#5b2a86', 'gwiazdki', '#ffe066'], ['bokserki', 308, 232, 0.2, 9, '#2c8f7a', 'banany', '#143f52'],
  ],
  kolizje: [
    // laundry: miekkie = which piece of clothing, counted from 1
    { typ: 'blok', x: 238.0, z: 230.0, a: 27.7, b: 23.0, kat: 0.5, miekkie: 1 }, { typ: 'blok', x: 240.5, z: 141.2, a: 17.5, b: 5.1, kat: 1.1, miekkie: 2 }, { x: 246.3, z: 144.2, r: 3.4, miekkie: 2 }, { typ: 'blok', x: 226.8, z: 146.1, a: 4.9, b: 11.8, kat: -0.4, miekkie: 3 }, { typ: 'blok', x: 226.0, z: 154.9, a: 10.4, b: 5.7, kat: -0.4, miekkie: 3 }, { typ: 'blok', x: 122.0, z: 268.0, a: 24.0, b: 19.9, kat: 2.2, miekkie: 4 }, { typ: 'blok', x: 126.8, z: 312.2, a: 17.5, b: 5.1, kat: 0.3, miekkie: 5 }, { x: 128.8, z: 318.5, r: 3.4, miekkie: 5 }, { typ: 'blok', x: 230.0, z: 307.7, a: 4.9, b: 11.8, kat: 1.4, miekkie: 6 }, { typ: 'blok', x: 238.8, z: 306.4, a: 10.4, b: 5.7, kat: 1.4, miekkie: 6 }, { typ: 'blok', x: 192.6, z: 306.8, a: 15.5, b: 4.6, kat: 1.8, miekkie: 7 }, { x: 198.2, z: 305.5, r: 3.0, miekkie: 7 }, { typ: 'blok', x: 290.4, z: 361.0, a: 10.1, b: 14.7, kat: 1.5, miekkie: 8 }, { typ: 'blok', x: 288.9, z: 360.9, a: 16.8, b: 6.7, kat: 1.5, miekkie: 8 }, { typ: 'blok', x: 232.9, z: 360.8, a: 13.6, b: 4.0, kat: 1.5, miekkie: 9 }, { x: 238.0, z: 361.1, r: 2.7, miekkie: 9 }, { typ: 'blok', x: 308.0, z: 232.0, a: 16.6, b: 13.8, kat: 0.2, miekkie: 10 },
    // bathtub: towels, a duck in a helmet, tap and candles
    { typ: 'blok', x: 91, z: 246.5, a: 21, b: 24, kat: 0, y: WANNA }, { x: 91, z: 278, r: 5, y: WANNA }, { typ: 'blok', x: 90.5, z: 318, a: 9, b: 29, kat: 0, y: WANNA }, { typ: 'blok', x: 91, z: 360.5, a: 6, b: 23, kat: 0, y: WANNA },
    // laundry basket, and the bin pedal with papers beside it
    { x: 60, z: 40, r: 24, wys: 50 }, { typ: 'blok', x: 327, z: 209, a: 10, b: 9, kat: 0 }, { x: 325, z: 203, r: 2.2 }, { x: 320, z: 212, r: 1.8 }, { x: 326, z: 219, r: 2 }, { typ: 'blok', x: 130, z: 12, a: 17, b: 7, kat: 0.5, y: PRALKA }, { x: 124, z: 5, r: 5, y: PRALKA },
    { x: 317, z: 62, r: 14, y: UMYWALKA }, { x: 317, z: 44, r: 1.8, y: UMYWALKA }, { x: 126, z: 64, r: 5, y: PRALKA }, { x: 309, z: 126, r: 5, y: UMYWALKA }, { typ: 'blok', x: 316, z: 99, a: 20, b: 5, kat: 0.25, y: UMYWALKA }, { typ: 'blok', x: 330, z: 168.5, a: 60, b: 35, kat: 0, y: 0, wys: 42 }, { x: 354, z: 146.5, r: 4.5 }, { x: 354, z: 190.5, r: 5, wys: 28 }, { typ: 'blok', x: 20, z: 107, a: 32, b: 46, kat: 0, y: 0, wys: 78 }],
};
