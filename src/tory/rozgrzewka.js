// Rozgrzewka: krótka pętla na jednym blacie, 480 x 280 cm.
export default {
  nazwa: 'Rozgrzewka',
  muzyka: 'rozgrzewka',
  szerokosc: 34,
  start: { x: 300, z: 236 },
  srodek: [
  [380, 236], [300, 236], [210, 237], [140, 234], [88, 214], [62, 176], [58, 130], [70, 84],
  [112, 50], [180, 42], [240, 56], [300, 60], [360, 44], [412, 58], [440, 100], [440, 160], [424, 212],
],
  // Po czym się jeździ. blok = pełny mebel aż do podłogi, w który można uderzyć bokiem.
  powierzchnie: [
    { typ: 'blat', x: 240, z: 140, a: 480, b: 280, y: 0, blok: true },
    { typ: 'szpatulka', x: 288, z: 52, kat: Math.PI / 2, a: 13, b: 17, y: 0, y1: 5 },
  ],
  bramki: [[290.5, 236], [62, 172], [205, 46], [386, 48], [440, 148]],
  kolizje: [
  { x: 226, z: 192, a: 45, b: 24.6, kat: 0.25 },  // deska
  { x: 158, z: 190, r: 11 },                      // czajniczek
  { x: 262, z: 207, r: 7.2 }, { x: 187, z: 207, r: 5.4 }, { x: 125, z: 196, r: 12.4 },
  { x: 108, z: 150, r: 18.5 },                    // miska
  { x: 214, z: 216, r: 3.8 }, { x: 203, z: 211, r: 3 }, { x: 172, z: 263, r: 4.9 },
  { x: 52, z: 236, r: 14 }, { x: 28, z: 160, r: 12.6 },
  { x: 262, z: 262, a: 8.5, b: 30, kat: 1.35 },   // łyżka
  { x: 140, z: 138, r: 4 }, { x: 152, z: 131, r: 4 }, { x: 98, z: 108, r: 4 },
  { x: 245, z: 88, a: 21, b: 21, kat: 0.5 }, { x: 330, z: 84, r: 7.2 }, { x: 392, z: 96, r: 4.9 }, { x: 384, z: 103, r: 4.7 },
  { x: 404, z: 160, r: 12.4 }, { x: 462, z: 30, r: 5 }, { x: 180, z: 14, r: 5.2 },
],
  plamy: [
  { typ: 'okruchy', x: 262, z: 228, rx: 15, rz: 11, moc: 0.8 },
  { typ: 'okruchy', x: 140, z: 226, rx: 15, rz: 12, moc: 0.8 },
  { typ: 'okruchy', x: 66, z: 120, rx: 12, rz: 14, moc: 0.9 },
  { typ: 'okruchy', x: 430, z: 130, rx: 14, rz: 15, moc: 0.9 },
  { typ: 'maka', x: 268, z: 224, rx: 13, rz: 8, moc: 1 },
  { typ: 'maka', x: 150, z: 240, rx: 18, rz: 9, moc: 1, kat: 2 },
  { typ: 'cukier', x: 194, z: 221, rx: 13, rz: 7, moc: 0.7 },
  { typ: 'woda', x: 384, z: 239, rx: 15, rz: 9, moc: 1 },
  { typ: 'woda', x: 62, z: 84, rx: 7, rz: 5, moc: 0.5 },
  { typ: 'olej', x: 156, z: 38, rx: 11, rz: 6.5, moc: 1 },
],
  rekwizyty: [
  { typ: 'szklanka', x: 222, z: 246, r: 2.9 },     // mleko
  { typ: 'kubek', x: 116, z: 60, r: 3.1 },         // woda
  { typ: 'solniczka', x: 425, z: 104, r: 2 },
  { typ: 'herbatnik', x: 340, z: 50, r: 3.1 },
  { typ: 'herbatnik', x: 84, z: 206, r: 3.1 },
  { typ: 'herbatnik', x: 344, z: 230, r: 3.1 },
],
  drogiPomaranczy: [
  [[362, 10], [350, 130], [330, 264], [300, 172], [466, 214], [468, 112], [350, 130], [300, 262]],
  [[12, 92], [180, 96], [215, 14], [305, 125], [322, 264], [345, 150], [462, 126]],
  [[468, 150], [462, 128], [340, 130], [345, 14], [402, 14], [362, 130], [304, 262], [300, 140], [180, 88], [20, 88]],
],
  odcinki: [['kolko'], ['kokardka'], ['kulka'], ['rurka'], ['kolko', 'kulka']],
  odstepPlatkow: 7,
  // [plik, część (lub null), x, z, obrót, skala, wysokość nad blatem, promień cienia pod spodem]
  przedmioty: [
  ['wooden_cutting_board', null, 226, 192, 0.25, 1, 0, 0],
  ['croissant', null, 222, 190, 0.9, 1, 4.1, 0],
  ['tea_set_01', 'tea_set_01_teapot_01', 158, 190, 2.4, 1.15, 0, 11],
  ['tea_set_01', 'tea_set_01_teapot_01_lid', 158, 190, 2.4, 1.15, 0, 0],
  ['tea_set_01', 'tea_set_01_saucer_circular_03', 262, 207, 0, 1, 0, 8],
  ['tea_set_01', 'tea_set_01_cup_small_01', 262, 207, 0.6, 1, 0.5, 0],
  ['tea_set_01', 'tea_set_01_sugar_cup_01', 187, 207, 0.4, 1, 0, 6],
  ['tea_set_01', 'tea_set_01_sugar_cup_01_lid', 187, 207, 0.4, 1, 0, 0],
  ['tea_set_01', 'tea_set_01_plate_large_circular_03', 125, 196, 0, 1.35, 0, 14],
  ['wooden_bowl_01', null, 108, 150, 0, 1.2, 0, 18],
  ['food_apple_01', null, 103, 152, 1, 1.1, 5, 0],
  ['food_apple_01', null, 113, 145, 3, 1.05, 5.5, 0],
  ['lemon', null, 114, 156, 0.5, 1, 9.5, 0],
  ['lemon', null, 214, 216, 0.8, 1, 4.2, 4],
  ['food_lime_01', null, 203, 211, 2, 1, 0, 3.4],
  ['food_apple_01', null, 172, 263, 0.4, 1, 0, 4.5],
  ['pot_enamel_01', null, 52, 236, 0.7, 1.35, 0, 14],
  ['brass_pan_01', null, 28, 160, 1.1, 1.3, 0, 13],
  ['wooden_spoon', null, 262, 262, 1.35, 1.15, 1.8, 0],
  ['wine_bottles_01', 'wine_bottles_01_bordeaux', 140, 138, 0, 1, 0, 5],
  ['wine_bottles_01', 'wine_bottles_01_alsace', 152, 131, 0, 1, 0, 5],
  ['wine_bottles_01', 'wine_bottles_01_champagne', 98, 108, 0, 1, 0, 5],
  ['tea_set_01', 'tea_set_01_plate_large_square_01', 245, 88, 0.5, 1.15, 0, 13],
  ['tea_set_01', 'tea_set_01_saucer_circular_04', 330, 84, 0, 1, 0, 8],
  ['tea_set_01', 'tea_set_01_cup_small_02', 330, 84, 3.6, 1, 0.5, 0],
  ['croissant', null, 245, 88, 2.2, 0.95, 1.6, 0],
  ['food_apple_01', null, 392, 96, 2, 1, 0, 4.5],
  ['food_apple_01', null, 384, 103, 4, 0.95, 0, 4.5],
  ['tea_set_01', 'tea_set_01_plate_large_circular_03', 404, 160, 0, 1.35, 0, 14],
  ['food_lime_01', null, 401, 157, 1, 1, 1.2, 0],
  ['lemon', null, 409, 163, 2, 1, 4.6, 0],
  ['wine_bottles_01', 'wine_bottles_01_burgundy', 462, 30, 0, 1, 0, 5],
  ['tea_set_01', 'tea_set_01_sugar_cup_01', 180, 14, 1, 1, 0, 6],
],
};
