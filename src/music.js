// Music played live by the browser, without files. Every room has its own modern style: tech house in the kitchen, UK garage
// in the bathroom, nu-disco in the living room, phonk in the gym, future bass in the playroom and synthwave in the menu.
// Notes are MIDI numbers (69 = A). A melody is a list of "step note length", with 16 steps in a bar.
const AKORDY = {
  Am9: [33, 57, 60, 64, 71], Am7: [33, 57, 60, 64, 67], F9: [29, 57, 60, 64, 67], Cmaj9: [36, 55, 59, 62, 64], G6: [31, 55, 59, 62, 64], Em7: [28, 55, 59, 62, 64],
  Dm9: [38, 57, 60, 64, 65], G9: [31, 53, 57, 59, 62], A7: [33, 55, 59, 61, 64], E7: [28, 56, 59, 62, 64], Fmaj7: [29, 57, 60, 64, 65], Am: [33, 57, 60, 64], F: [29, 57, 60, 65], C: [36, 55, 60, 64], G: [31, 55, 59, 62], Dm: [38, 57, 62, 65], E: [28, 56, 59, 64],
};
// Layers: k kick, p clap and hats, b bass, c chords, m melody, w second voice, r riser in the last two bars.
export const UTWORY = {
  kuchnia: { // tech house: a rolling bass and a short, cheeky hook
    glosnosc: 0.62, tempo: 126, swing: 0.08, styl: 'house', akordy: ['Am7', 'Am7', 'F9', 'G6', 'Am7', 'Am7', 'Dm9', 'E7'],
    stopa: 'x...x...x...x...', klask: '....x.......x...', hat: '..x...x...x...x.', szur: 'xxxxxxxxxxxxxxxx', bas: '0 0 2, 3 0 1, 6 12 1, 8 0 1, 11 10 1, 14 7 2', stab: [3, 6, 11],
    melodia: ['0 69 1, 3 72 1, 6 74 1, 8 76 2, 11 74 1, 14 72 1', '0 69 1, 3 72 1, 6 74 2, 10 72 1, 12 69 2', '0 72 1, 3 76 1, 6 77 1, 8 76 2, 11 72 1, 14 69 1', '0 71 1, 3 74 1, 6 76 2, 10 74 1, 12 71 2',
      '0 76 1, 3 76 1, 6 79 1, 8 81 3, 14 79 1', '0 76 1, 3 74 1, 6 72 1, 8 74 2, 12 69 3', '0 77 1, 3 76 1, 6 74 1, 8 69 2, 11 74 1, 14 77 1', '0 76 2, 4 74 1, 6 71 1, 8 68 4'],
    forma: ['kpb', 'kpbc', 'kpbcm', 'cmr', 'kpbcmw', 'kpbcmw', 'pbcr', 'kpbcm'],
  },
  lazienka: { // UK garage: a skipping beat, organ chords and a gliding sub bass
    glosnosc: 0.57, tempo: 132, swing: 0.24, styl: 'garage', akordy: ['Fmaj7', 'Em7', 'Dm9', 'Cmaj9', 'Fmaj7', 'Em7', 'Am9', 'Am7'],
    stopa: 'x.........x.....', klask: '....x.......x...', hat: '..x..xx...x..xx.', szur: 'x.x.x.x.x.x.x.x.', bas: '0 0 4, 6 0 1, 7 12 2, 10 7 3, 14 0 2', stab: [0, 3, 9, 14],
    melodia: ['0 72 2, 3 76 1, 6 79 2, 9 76 1, 12 72 2', '0 71 2, 3 74 1, 6 79 3, 12 76 2', '0 69 2, 3 72 1, 6 77 2, 9 76 1, 12 74 2', '0 76 4, 7 74 1, 10 72 4',
      '0 81 2, 3 79 1, 6 76 2, 9 79 1, 12 72 2', '0 79 2, 3 76 1, 6 74 3, 12 71 2', '0 72 2, 3 76 1, 6 81 4, 12 79 2', '0 76 2, 4 74 2, 8 72 4'],
    forma: ['pbc', 'kpbc', 'kpbcm', 'kpbcm', 'cmr', 'kpbcmw', 'kpbcmw', 'kpc'],
  },
  salon: { // nu-disco: octave bass, a choppy funk guitar and bright strings
    glosnosc: 0.62, tempo: 120, swing: 0.06, styl: 'disco', akordy: ['Dm9', 'G9', 'Cmaj9', 'Am9', 'Dm9', 'G9', 'Em7', 'A7'],
    stopa: 'x...x...x...x...', klask: '....x.......x...', hat: '..x...x...x...x.', szur: 'x.xxx.xxx.xxx.xx', bas: '0 0 2, 2 12 1, 4 0 2, 6 12 1, 8 0 2, 10 12 1, 11 7 1, 12 10 2, 14 12 1', stab: [2, 3, 6, 9, 11, 14],
    melodia: ['0 77 3, 4 76 2, 8 74 3, 12 72 2', '0 74 6, 8 71 2, 12 74 2', '0 76 3, 4 74 2, 8 72 3, 12 71 2', '0 72 6, 10 69 2, 12 72 3',
      '0 81 3, 4 79 2, 8 77 3, 12 76 2', '0 79 6, 8 77 2, 12 74 2', '0 76 3, 4 79 2, 8 83 5', '0 81 4, 6 79 2, 10 76 2, 12 73 3'],
    forma: ['kpb', 'kpbc', 'kpbcm', 'kpbcm', 'bcr', 'kpbcmw', 'kpbcmw', 'kpbc'],
  },
  silownia: { // phonk: a cowbell tune over a heavy, distorted 808
    glosnosc: 0.55, tempo: 142, swing: 0, styl: 'phonk', akordy: ['Am', 'Am', 'F', 'G', 'Am', 'Am', 'F', 'E'],
    stopa: 'x..x..x...x..x..', klask: '....x.......x...', hat: 'x.x.x.xxx.x.x.x.', szur: '................', bas: '0 0 3, 3 0 3, 6 0 4, 10 12 3, 13 0 3', stab: [0],
    melodia: ['0 69 1, 2 69 1, 4 72 1, 6 69 1, 8 76 2, 11 74 1, 13 72 1', '0 69 1, 2 69 1, 4 72 1, 6 74 1, 8 72 2, 11 69 1, 13 67 1', '0 69 1, 2 69 1, 4 72 1, 6 69 1, 8 77 2, 11 76 1, 13 72 1', '0 71 1, 2 71 1, 4 74 1, 6 71 1, 8 79 2, 11 76 1, 13 74 1',
      '0 81 1, 2 81 1, 4 79 1, 6 76 1, 8 81 2, 11 79 1, 13 76 1', '0 74 1, 2 74 1, 4 76 1, 6 72 1, 8 69 4', '0 77 1, 2 77 1, 4 76 1, 6 72 1, 8 77 2, 11 76 1, 13 72 1', '0 76 1, 2 76 1, 4 74 1, 6 71 1, 8 68 2, 12 71 2'],
    forma: ['pm', 'kpbm', 'kpbm', 'kpbcm', 'cmr', 'kpbcmw', 'kpbcmw', 'kpb'],
  },
  pokoj: { // future bass: wide pumping chords, a half-time beat and a glass bell tune
    glosnosc: 0.62, tempo: 150, swing: 0, styl: 'future', akordy: ['Fmaj7', 'G6', 'Em7', 'Am7', 'Fmaj7', 'G6', 'Cmaj9', 'E7'],
    stopa: 'x.....x...x.....', klask: '........x.......', hat: 'x.x.x.x.x.x.xxxx', szur: '................', bas: '0 0 5, 6 0 3, 10 0 5', stab: [0, 3, 6, 10, 13],
    melodia: ['0 84 2, 3 81 2, 6 79 2, 10 76 2, 13 79 2', '0 83 2, 3 79 2, 6 76 2, 10 74 4', '0 79 2, 3 76 2, 6 74 2, 10 71 2, 13 74 2', '0 76 4, 6 72 2, 10 69 4',
      '0 84 2, 3 81 2, 6 84 2, 10 88 2, 13 84 2', '0 86 2, 3 83 2, 6 79 2, 10 83 4', '0 88 2, 3 84 2, 6 83 2, 10 79 2, 13 76 2', '0 80 4, 6 83 2, 10 88 4'],
    forma: ['pcm', 'pbcmr', 'kpbcm', 'kpbcm', 'cm', 'pcmr', 'kpbcmw', 'kpbcmw'],
  },
  rozgrzewka: { // lo-fi beat
    glosnosc: 0.7, tempo: 88, swing: 0.2, styl: 'lofi', akordy: ['Dm9', 'G9', 'Cmaj9', 'Am9', 'Fmaj7', 'Em7', 'Dm9', 'G9'],
    stopa: 'x......x..x.....', klask: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', szur: '................', bas: '0 0 5, 7 0 2, 10 7 4', stab: [0, 7],
    melodia: ['4 77 2, 7 76 2, 10 72 4', '2 74 2, 6 71 6', '4 76 2, 7 79 2, 10 76 4', '2 72 2, 6 69 6', '4 81 2, 7 79 2, 10 76 4', '2 79 2, 6 74 6', '4 77 2, 7 74 2, 10 69 4', '2 71 2, 6 74 6'],
    forma: ['kpbc', 'kpbcm', 'kpbcm', 'kpbc'],
  },
  menu: { // synthwave for the title page
    glosnosc: 0.9, tempo: 104, swing: 0, styl: 'synthwave', akordy: ['Am9', 'F9', 'Cmaj9', 'G6', 'Am9', 'F9', 'Dm9', 'G6'],
    stopa: 'x.......x.......', klask: '....x.......x...', hat: '..x...x...x...x.', szur: '................', bas: '0 0 1, 2 0 1, 4 0 1, 6 0 1, 8 0 1, 10 0 1, 12 0 1, 14 12 1', stab: [0],
    melodia: ['0 76 6, 8 72 3, 12 74 4', '0 72 8, 10 69 5', '0 76 6, 8 79 3, 12 76 4', '0 74 10', '0 81 6, 8 79 3, 12 76 4', '0 77 8, 10 76 5', '0 74 6, 8 77 3, 12 81 4', '0 79 10'],
    forma: ['bcw', 'kpbcw', 'kpbcmw', 'kpbcmw'],
  },
};
const hz = (nuta) => 440 * 2 ** ((nuta - 69) / 12);
const nuty = (tekst) => tekst.split(', ').map((n) => n.split(' ').map(Number));

export function szum(ctx, sek = 1) {
  const b = ctx.createBuffer(1, ctx.sampleRate * sek, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

// Drums are drawn once as short samples, so a beat costs almost nothing while driving.
function perkusja(ctx) {
  const sr = ctx.sampleRate, los = () => Math.random() * 2 - 1;
  const probka = (sek, f) => { const b = ctx.createBuffer(1, Math.ceil(sr * sek), sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / sr) * Math.min(1, (d.length - i) / 200); return b; };
  const wysoki = (n = 0.9) => { let x0 = 0, y0 = 0; return (x) => { y0 = n * (y0 + x - x0); x0 = x; return y0; }; }; // removes the low part of the noise
  const kopniecie = (dol, gora, opad, przester) => { let faza = 0; return (t) => { faza += (dol + gora * Math.exp(-t * 38)) / sr; return Math.tanh(Math.sin(2 * Math.PI * faza) * przester) * Math.exp(-t * opad) + los() * 0.25 * Math.exp(-t * 700); }; };
  const h1 = wysoki(0.55), h2 = wysoki(0.55), h3 = wysoki(0.86), h4 = wysoki(0.7), h5 = wysoki(0.6), f = [205, 304, 369, 522, 800, 1140];
  const blacha = (t) => f.reduce((s, x) => s + Math.sign(Math.sin(2 * Math.PI * x * 8.2 * t)), 0) / 6;
  return {
    stopa: probka(0.42, kopniecie(47, 190, 8, 1.9)), twarda: probka(0.5, kopniecie(44, 230, 6.5, 4)), miekka: probka(0.35, kopniecie(50, 90, 10, 1.1)),
    klask: probka(0.3, (t) => h3(los()) * (t < 0.03 ? Math.exp(-(t % 0.01) * 260) : Math.exp(-(t - 0.03) * 19)) * 0.9),
    werbel: probka(0.32, (t) => h4(los()) * Math.exp(-t * 15) * 0.8 + Math.sin(2 * Math.PI * (188 + 90 * Math.exp(-t * 60)) * t) * Math.exp(-t * 24) * 0.6),
    hat: probka(0.07, (t) => h1(los() * 0.6 + blacha(t)) * Math.exp(-t * 75)), otwarty: probka(0.3, (t) => h2(los() * 0.6 + blacha(t)) * Math.exp(-t * 13)),
    szur: probka(0.09, (t) => h5(los()) * Math.min(1, t * 90) * Math.exp(-t * 48) * 0.7),
    // A cowbell tuned to A5 (880 Hz): pitched by playing it faster or slower.
    dzwonek: probka(0.42, (t) => Math.tanh((Math.sign(Math.sin(2 * Math.PI * 880 * t)) * 0.5 + Math.sign(Math.sin(2 * Math.PI * 1307 * t)) * 0.32) * 1.4) * (0.6 * Math.exp(-t * 34) + 0.4 * Math.exp(-t * 8))),
  };
}

export function utworzMuzyke(ctx, cel, { lekko = false } = {}) {
  const bufor = szum(ctx), beben = perkusja(ctx);
  const wezel = (g, dokad) => { const w = ctx.createGain(); w.gain.value = g; w.connect(dokad); return w; };
  // Everything but the drums passes through "pompa", which dips on every kick. Reverb and a dotted echo give it space.
  const suma = wezel(1, cel), pompa = wezel(1, suma), gora = wezel(1.7, pompa); // gora: chords and melodies
  const poglos = ctx.createConvolver(), dl = lekko ? 0.7 : 1.7, imp = ctx.createBuffer(lekko ? 1 : 2, Math.ceil(ctx.sampleRate * dl), ctx.sampleRate);
  for (let k = 0; k < imp.numberOfChannels; k++) { const d = imp.getChannelData(k); let y = 0; for (let i = 0; i < d.length; i++) { y += 0.45 * (Math.random() * 2 - 1 - y); d[i] = y * (1 - i / d.length) ** 3; } }
  poglos.buffer = imp; const doPoglosu = wezel(1, poglos); poglos.connect(wezel(0.55, pompa));
  const echo = ctx.createDelay(1), sprzezenie = ctx.createGain(), przyciecie = ctx.createBiquadFilter(); przyciecie.type = 'highpass'; przyciecie.frequency.value = 500; sprzezenie.gain.value = 0.38; echo.connect(przyciecie).connect(sprzezenie).connect(echo); przyciecie.connect(wezel(0.5, pompa));
  const przester = ctx.createWaveShaper(), krzywa = new Float32Array(1025); for (let i = 0; i < 1025; i++) krzywa[i] = Math.tanh((i / 512 - 1) * 3.2); przester.curve = krzywa; przester.connect(wezel(0.27, pompa));
  // Finished notes are unplugged at once, otherwise the browser keeps computing their silence.
  const poKoncu = (zrodlo, wezly) => { zrodlo.onended = () => { for (const w of wezly) w.disconnect(); }; };
  let utwor = null, start = 0, krok = 0;

  function uderz(t, co, glos, { szybkosc = 1, strona = 0, przestrzen = 0 } = {}) {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = beben[co]; s.playbackRate.value = szybkosc; g.gain.value = glos; s.connect(g);
    const uzyte = [s, g];
    if (strona && !lekko) { const p = ctx.createStereoPanner(); p.pan.value = strona; g.connect(p).connect(suma); uzyte.push(p); } else g.connect(suma);
    if (przestrzen) { const w = wezel(przestrzen, doPoglosu); g.connect(w); uzyte.push(w); }
    poKoncu(s, uzyte); s.start(t);
  }
  // One note or a whole chord: the voices share a filter and a volume, so even a wide chord stays cheap.
  function zagrajDzwieki(t, dzwieki, dl, glos, o = {}) {
    const { fala = 'sawtooth', glosy = 1, rozstroj = 12, filtr = 2500, filtrDo = filtr, Q = 0.8, atak = 0.004, puszcza = 0.08, trzyma = 0.7, dokad = gora, przestrzen = 0, odbicie = 0, od = 0 } = o;
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), koniec = t + dl + puszcza; f.type = 'lowpass'; f.Q.value = Q; if ('automationRate' in f.frequency) f.frequency.automationRate = 'k-rate'; // much cheaper, and the ear cannot tell
    f.frequency.setValueAtTime(filtr, t); f.frequency.exponentialRampToValueAtTime(filtrDo, t + dl);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(glos, t + atak); g.gain.linearRampToValueAtTime(glos * trzyma, t + Math.max(atak + 0.001, dl)); g.gain.linearRampToValueAtTime(0, koniec);
    const boki = glosy > 1 && !lekko ? [-0.7, 0.7].map((x) => { const p = ctx.createStereoPanner(); p.pan.value = x; p.connect(f); return p; }) : [f];
    const uzyte = [f, g, ...boki.filter((x) => x !== f)]; let ostatni;
    for (const n of dzwieki) for (let k = 0; k < glosy; k++) {
      const x = ctx.createOscillator(); uzyte.push(x); ostatni = x; x.type = fala; x.detune.value = glosy > 1 ? (k / (glosy - 1) - 0.5) * 2 * rozstroj : 0;
      if (od) { x.frequency.setValueAtTime(hz(od), t); x.frequency.exponentialRampToValueAtTime(hz(n), t + 0.07); } else x.frequency.value = hz(n);
      x.connect(boki[k % boki.length]); x.start(t); x.stop(koniec + 0.01);
    }
    f.connect(g).connect(dokad);
    for (const [ile, cel2] of [[przestrzen, doPoglosu], [odbicie, echo]]) if (ile) { const w = wezel(ile, cel2); g.connect(w); uzyte.push(w); }
    poKoncu(ostatni, uzyte);
  }
  function narastanie(t, dl) { // riser before the drop
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = bufor; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(7500, t + dl); g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.16, t + dl * 0.97); g.gain.linearRampToValueAtTime(0, t + dl);
    s.connect(f).connect(g).connect(suma); s.start(t); s.stop(t + dl + 0.02);
  }

  const nisko = (t, n, dl, glos, o) => zagrajDzwieki(t, n, dl, glos, { dokad: pompa, ...o });
  const BAS = {
    house: (t, n, dl, od) => { nisko(t, [n], dl, 0.34, { fala: 'sine', od }); nisko(t, [n + 12], dl * 0.8, 0.17, { filtr: 1300, filtrDo: 260, Q: 5 }); },
    garage: (t, n, dl, od) => { nisko(t, [n], dl, 0.46, { fala: 'sine', od, trzyma: 0.9 }); nisko(t, [n + 12], dl, 0.12, { fala: 'square', filtr: 700, filtrDo: 300, od: od && od + 12 }); },
    disco: (t, n, dl) => { nisko(t, [n], dl, 0.3, { fala: 'triangle' }); nisko(t, [n + 12], dl * 0.7, 0.15, { filtr: 1500, filtrDo: 350, Q: 3 }); },
    phonk: (t, n, dl, od) => nisko(t, [n + 0], dl, 0.95, { fala: 'sine', dokad: przester, od, trzyma: 0.6 }),
    future: (t, n, dl, od) => { nisko(t, [n], dl, 0.44, { fala: 'sine', od }); nisko(t, [n + 12], dl, 0.1, { filtr: 600 }); },
    lofi: (t, n, dl) => nisko(t, [n + 12], dl, 0.36, { fala: 'sine', atak: 0.02, puszcza: 0.15 }),
    synthwave: (t, n, dl) => { nisko(t, [n + 12], dl, 0.2, { filtr: 900, filtrDo: 250, Q: 4 }); nisko(t, [n], dl, 0.2, { fala: 'sine' }); },
  };
  const AKORD = {
    house: (t, a, s) => zagrajDzwieki(t, a, s * 0.9, 0.055, { glosy: 2, rozstroj: 9, filtr: 2600, filtrDo: 700, Q: 2, przestrzen: 0.5, odbicie: 0.25 }),
    garage: (t, a, s) => { zagrajDzwieki(t, a, s * 1.7, 0.085, { fala: 'triangle', filtr: 3200, filtrDo: 1200, przestrzen: 0.4 }); zagrajDzwieki(t, a.map((n) => n + 12), s, 0.045, { fala: 'sine', filtr: 6000, przestrzen: 0.3 }); },
    disco: (t, a, s, i) => zagrajDzwieki(t, a.map((n) => n + 12), s * (i % 3 ? 0.35 : 0.8), 0.04, { fala: 'square', filtr: 3800, filtrDo: 1500, Q: 1.5, puszcza: 0.03, przestrzen: 0.2 }),
    phonk: (t, a, s) => zagrajDzwieki(t, a, s * 15, 0.03, { glosy: 2, filtr: 500, filtrDo: 1600, atak: 0.3, przestrzen: 0.8 }),
    future: (t, a, s, i) => zagrajDzwieki(t, a, s * (i === 0 || i === 10 ? 2.6 : 2.1), 0.05, { glosy: lekko ? 2 : 4, rozstroj: 16, filtr: 1800, filtrDo: 5200, atak: 0.012, przestrzen: 0.45 }),
    lofi: (t, a, s, i) => zagrajDzwieki(t, a, s * (i ? 7 : 6), 0.075, { fala: 'triangle', filtr: 1500, filtrDo: 700, atak: 0.02, puszcza: 0.3, przestrzen: 0.35 }),
    synthwave: (t, a, s) => zagrajDzwieki(t, a, s * 15.5, 0.036, { glosy: 2, rozstroj: 10, filtr: 700, filtrDo: 2400, atak: 0.12, puszcza: 0.3, przestrzen: 0.6 }),
  };
  const pluck = (glos, o) => (t, n, dl) => zagrajDzwieki(t, [n], dl, glos, { glosy: 2, rozstroj: 7, trzyma: 0.35, przestrzen: 0.35, odbicie: 0.35, ...o });
  const dzwonek = (t, n, dl, glos = 0.16) => { zagrajDzwieki(t, [n], Math.max(dl, 0.25), glos, { fala: 'sine', filtr: 9000, trzyma: 0.12, przestrzen: 0.5, odbicie: 0.3 }); zagrajDzwieki(t, [n + 19], 0.09, glos * 0.35, { fala: 'sine', filtr: 12000, trzyma: 0.1, przestrzen: 0.4 }); };
  const MELODIA = {
    house: pluck(0.12, { fala: 'square', filtr: 3600, filtrDo: 900, Q: 4 }), garage: pluck(0.17, { fala: 'triangle', filtr: 6000, filtrDo: 2200, od: 0 }), disco: pluck(0.075, { glosy: lekko ? 2 : 4, rozstroj: 12, filtr: 4200, trzyma: 0.8, atak: 0.03, puszcza: 0.12 }),
    phonk: (t, n) => uderz(t, 'dzwonek', 0.42, { szybkosc: hz(n) / 880, przestrzen: 0.3 }), future: dzwonek, lofi: (t, n, dl) => dzwonek(t, n, dl, 0.12), synthwave: pluck(0.08, { filtr: 3000, filtrDo: 1800, trzyma: 0.8, atak: 0.02, puszcza: 0.2 }),
  };
  const ZESTAW = { // kick, clap or snare, loudness of the hats and of the pumping
    house: ['stopa', 0.85, 'klask', 0.42, 0.2, 0.3], garage: ['stopa', 0.8, 'werbel', 0.42, 0.18, 0.5], disco: ['stopa', 0.75, 'klask', 0.36, 0.2, 0.45], phonk: ['twarda', 0.8, 'klask', 0.5, 0.17, 0.4],
    future: ['stopa', 0.85, 'werbel', 0.55, 0.15, 0.25], lofi: ['miekka', 0.7, 'werbel', 0.24, 0.1, 0.7], synthwave: ['stopa', 0.6, 'werbel', 0.34, 0.1, 0.55],
  };

  // One step: a sixteenth note.
  function zagraj(t, nr, s) {
    const u = utwor, takt = Math.floor(nr / 16), i = nr % 16, wTemacie = takt % 8, czesc = u.forma[Math.floor(takt / 8) % u.forma.length], ma = (w) => czesc.includes(w), akord = AKORDY[u.akordy[wTemacie]], koncowka = wTemacie === 7;
    const [stopa, silaStopy, klask, silaKlasku, silaHatu, dol] = ZESTAW[u.styl], cicho = koncowka && i >= 12 && ma('r'); // a breath before the drop
    if (ma('k') && u.stopa[i] === 'x' && !(koncowka && i > 11)) {
      uderz(t, stopa, silaStopy); pompa.gain.setValueAtTime(dol, t + 0.004); pompa.gain.linearRampToValueAtTime(1, t + s * 3.2);
    }
    if (ma('p') && !cicho) {
      if (u.klask[i] === 'x') uderz(t, klask, silaKlasku, { przestrzen: 0.25 });
      if (u.hat[i] === 'x') uderz(t, (u.styl === 'house' || u.styl === 'disco') && i % 4 === 2 ? 'otwarty' : 'hat', silaHatu * (i % 4 === 2 ? 1 : 0.75), { strona: 0.2 });
      if (u.szur[i] === 'x') uderz(t, 'szur', 0.12 * (i % 4 === 2 ? 1.3 : i % 2 ? 0.6 : 0.9), { strona: -0.3 });
      if (koncowka && i >= 8) uderz(t, i % 2 && u.styl !== 'lofi' ? 'werbel' : klask, 0.1 + i * 0.012, { szybkosc: 1 + (i - 8) * 0.03 }); // drum fill
      if ((u.styl === 'phonk' || u.styl === 'future') && wTemacie % 2 && i >= 14) uderz(t + s / 2, 'hat', silaHatu * 0.7, { strona: 0.2 }); // hat roll
    }
    if (ma('b') && !cicho) for (const [k, skok, dl] of u.nutyBasu) if (k === i) BAS[u.styl](t, akord[0] + skok, dl * s * 0.92, ['garage', 'phonk'].includes(u.styl) && skok ? akord[0] : 0);
    if (ma('c') && !cicho && u.stab.includes(i)) AKORD[u.styl](t, akord.slice(1), s, i);
    if (ma('m') && !cicho) for (const [k, n, dl] of u.nutyMelodii[wTemacie]) if (k === i) MELODIA[u.styl](t, n, dl * s);
    if (ma('w') && i % 2 === 0 && !cicho) { const a = akord.slice(1), n = a[[0, 2, 1, 3, 2, 1, 3, 2][i / 2] % a.length] + 12; zagrajDzwieki(t, [n], s * 0.8, u.styl === 'synthwave' ? 0.05 : 0.035, { fala: 'square', filtr: 2600 + 1400 * Math.sin(nr / 40), filtrDo: 700, trzyma: 0.2, odbicie: 0.4, przestrzen: 0.2 }); } // arpeggio
    if (ma('r') && wTemacie === 6 && i === 0) narastanie(t, s * 28);
  }

  return {
    graj(nazwa) {
      utwor = UTWORY[nazwa] ?? null; krok = 0; start = ctx.currentTime + 0.12; if (!utwor) return;
      utwor.nutyBasu ??= nuty(utwor.bas); utwor.nutyMelodii ??= utwor.melodia.map(nuty); suma.gain.setTargetAtTime(utwor.glosnosc, ctx.currentTime, 0.02); echo.delayTime.value = (15 / utwor.tempo) * 3;
    },
    // Called every frame: schedules sounds slightly ahead, so the rhythm does not wobble.
    aktualizuj(naprzod = 0.25) {
      if (!utwor) return;
      const s = 15 / utwor.tempo, czas = (k) => start + k * s + (k % 2 ? s * utwor.swing : 0);
      if (czas(krok) < ctx.currentTime - 0.3) start += ctx.currentTime - czas(krok) + 0.05; // after a pause it plays on, without catching up
      while (czas(krok) < ctx.currentTime + naprzod) { zagraj(Math.max(czas(krok), ctx.currentTime), krok, s); krok++; }
    },
  };
}
