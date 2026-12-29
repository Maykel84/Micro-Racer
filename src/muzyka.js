// Muzyka grana na żywo przez przeglądarkę, bez plików. Każdy tor ma własny utwór.
// Melodia: 8 ósemek na takt, liczby to dźwięki MIDI (69 = a), kropka to pauza.
const AKORDY = { // dźwięki akordu, pierwszy to bas
  Am: [45, 57, 60, 64], Dm: [38, 57, 62, 65], E7: [40, 56, 62, 64], F: [41, 57, 60, 65], C: [36, 55, 60, 64], G: [43, 55, 59, 62],
  Cmaj7: [36, 59, 64, 67], Am7: [45, 55, 60, 64], Dm7: [38, 57, 60, 65], G7: [43, 53, 59, 62], Em7: [40, 55, 59, 62], A7: [45, 55, 61, 64], Fmaj7: [41, 57, 60, 64],
};
export const UTWORY = {
  // Szybki, zadziorny wyścig po kuchni.
  kuchnia: {
    tempo: 146, styl: 'surf',
    A: ['Am: 69 . 72 76 . 74 72 71', 'Am: 69 . 64 69 . 71 72 .', 'Dm: 74 . 77 81 . 79 77 76', 'Am: 76 . 72 69 . . . .', 'E7: 71 . 68 71 . 74 76 .', 'E7: 74 . 71 68 . 71 74 .', 'Am: 72 . 69 72 . 76 81 .', 'E7: 80 . 76 . 71 . 68 .'],
    B: ['F: 77 . . 81 . 79 77 .', 'C: 76 . . 79 . 76 72 .', 'G: 74 . . 79 . 77 74 .', 'Am: 72 . 71 72 . 76 . .', 'F: 77 . 77 79 . 81 84 .', 'C: 79 . 76 72 . 76 79 .', 'E7: 80 . 80 83 . 80 76 .', 'E7: 76 74 71 68 64 . . .'],
  },
  // Swing do slalomu między świecami.
  salon: {
    tempo: 152, styl: 'swing',
    A: ['Dm7: 74 . . 77 . 76 74 .', 'G7: 71 . 74 . 77 . 76 .', 'Cmaj7: 76 . . 79 . 76 72 .', 'A7: 73 . 76 . 79 . . .', 'Dm7: 81 . . 77 . 74 77 .', 'G7: 79 . 77 . 74 . 71 .', 'Cmaj7: 72 . 76 . 79 . 83 .', 'A7: 81 . . 79 . 76 73 .'],
    B: ['Fmaj7: 81 . 79 . 77 . 76 .', 'Em7: 79 . . 76 . 74 71 .', 'Dm7: 77 . 76 . 74 . 72 .', 'G7: 74 . . 71 . . 67 .', 'Fmaj7: 84 . . 81 . 77 81 .', 'Em7: 83 . 79 . 76 . 79 .', 'A7: 85 . 81 . 79 . 76 .', 'G7: 77 . 74 . 71 . . .'],
  },
  // Mocny, równy rytm do treningu.
  silownia: {
    tempo: 138, styl: 'trening',
    A: ['Am: 69 69 . 72 . 69 76 .', 'Am: 69 69 . 72 . 74 72 .', 'F: 65 65 . 69 . 72 77 .', 'G: 67 67 . 71 . 74 79 .', 'Am: 81 . 79 76 . 72 76 .', 'Am: 81 . 84 81 . 79 76 .', 'F: 77 . 81 77 . 72 69 .', 'E7: 76 . 80 76 . 74 71 .'],
    B: ['F: 81 . . 77 . . 81 .', 'G: 83 . . 79 . . 83 .', 'Am: 84 . 83 . 81 . 76 .', 'C: 79 . 84 . 88 . . .', 'F: 89 . 88 . 84 . 81 .', 'G: 86 . 83 . 79 . 74 .', 'E7: 80 . 83 . 86 . 88 .', 'E7: 88 . 86 83 80 . 76 .'],
  },
  // Wesoła, nakręcana pozytywka.
  pokoj: {
    tempo: 156, styl: 'pozytywka',
    A: ['C: 79 . 76 79 . 76 72 .', 'F: 81 . 77 81 . 84 81 .', 'G: 79 . 74 79 . 83 86 .', 'C: 84 . 79 76 . 72 . .', 'C: 72 76 79 76 72 76 79 84', 'Am: 81 . 84 81 . 76 72 .', 'Dm: 74 . 77 81 . 77 74 .', 'G: 79 77 74 71 74 . . .'],
    B: ['F: 84 . 84 81 . 77 81 .', 'C: 79 . 79 76 . 72 76 .', 'G: 74 74 . 79 . 83 79 .', 'C: 84 . 88 84 . 79 . .', 'F: 89 . 86 84 . 81 77 .', 'Em7: 83 . 79 76 . 79 83 .', 'Dm: 81 77 74 77 81 . 86 .', 'G: 83 . 79 . 74 . 71 .'],
  },
  // Bąbelkowy, skoczny wyścig po łazience.
  lazienka: {
    tempo: 132, styl: 'babelki',
    A: ['C: 72 . 76 . 79 . 76 79', 'Am: 81 . 79 76 . . 72 .', 'F: 77 . 81 . 84 . 81 77', 'G: 79 . 74 . 71 . 74 .', 'C: 72 . 76 . 79 . 84 .', 'Am: 81 . 84 81 . 76 . .', 'Dm: 74 77 81 . 77 . 74 .', 'G: 79 . 83 . 79 . . .'],
    B: ['F: 84 . . 81 . . 77 .', 'G: 83 . . 79 . . 74 .', 'Em7: 79 . 83 . 86 . 83 .', 'Am: 84 . 81 . 76 . . .', 'F: 81 81 . 84 . 81 77 .', 'G: 79 79 . 83 . 79 74 .', 'C: 76 . 79 . 84 . 88 .', 'G: 86 . 83 . 79 . 74 .'],
  },
  // Spokojna, słoneczna rozgrzewka.
  rozgrzewka: {
    tempo: 108, styl: 'bossa',
    A: ['Cmaj7: 76 . . 79 . . 76 .', 'Am7: 72 . . 76 . . . .', 'Dm7: 74 . . 77 . . 74 .', 'G7: 71 . . 74 . . . .', 'Em7: 76 . 79 . 83 . 79 .', 'A7: 81 . . 79 . 76 73 .', 'Dm7: 77 . . 76 . 74 . .', 'G7: 74 . 71 . 67 . . .'],
    B: ['Fmaj7: 81 . . 79 . 77 . .', 'Em7: 79 . . 76 . 71 . .', 'Dm7: 77 . . 74 . 69 . .', 'Cmaj7: 72 . 76 . 79 . . .', 'Fmaj7: 81 . 84 . 81 . 79 .', 'Em7: 79 . 76 . 71 . . .', 'Dm7: 74 . 77 . 81 . . .', 'G7: 79 . 77 . 74 . 71 .'],
  },
};
const FORMA = ['A', 'A', 'B', 'A', 'B']; // kolejność części, potem od początku
const hz = (nuta) => 440 * 2 ** ((nuta - 69) / 12);

export function szum(ctx, sek = 1) {
  const b = ctx.createBuffer(1, ctx.sampleRate * sek, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

export function utworzMuzyke(ctx, cel) {
  const bufor = szum(ctx);
  let utwor = null, start = 0, krok = 0;

  function ton(t, nuta, dl, glos, { fala = 'triangle', filtr = 3000, atak = 0.005, rozstroj = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = fala; o.frequency.value = hz(nuta); o.detune.value = rozstroj;
    f.type = 'lowpass'; f.frequency.setValueAtTime(filtr, t); f.frequency.exponentialRampToValueAtTime(Math.max(200, filtr * 0.35), t + dl);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(glos, t + atak); g.gain.exponentialRampToValueAtTime(0.0001, t + dl);
    o.connect(f).connect(g).connect(cel); o.start(t); o.stop(t + dl + 0.02);
  }
  function szmer(t, dl, glos, typ, czest) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = bufor; f.type = typ; f.frequency.value = czest;
    g.gain.setValueAtTime(glos, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dl);
    s.connect(f).connect(g).connect(cel); s.start(t, (krok * 0.137) % 0.7); s.stop(t + dl + 0.02);
  }
  function stopa(t, glos = 0.5) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.11);
    g.gain.setValueAtTime(glos, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g).connect(cel); o.start(t); o.stop(t + 0.22);
  }
  const marimba = (t, n, glos) => { ton(t, n, 0.42, glos, { fala: 'sine', filtr: 6000 }); ton(t, n + 24, 0.09, glos * 0.35, { fala: 'sine', filtr: 9000 }); };
  const lyzki = (t, glos) => { ton(t, 98, 0.05, glos, { fala: 'square', filtr: 9000 }); ton(t, 103, 0.06, glos * 0.7, { fala: 'triangle', filtr: 9000 }); }; // stuk łyżek

  // Jedna ósemka utworu.
  function zagraj(t, nr, dl) {
    const u = utwor, taktow = Math.floor(nr / 8), czesc = FORMA[Math.floor(taktow / 8) % FORMA.length], obieg = Math.floor(taktow / 8) % FORMA.length;
    const [nazwa, nuty] = u[czesc][taktow % 8].split(': '), akord = AKORDY[nazwa], i = nr % 8, nuta = +nuty.split(' ')[i];
    const wejscie = nr < 32; // pierwsze takty bez melodii
    if (u.styl === 'surf') {
      ton(t, [akord[0], akord[0], akord[0] + 12, akord[0], akord[0] + 7, akord[0], akord[0] + 12, akord[0] + 7][i], dl * 0.95, 0.3, { fala: 'sawtooth', filtr: 750 });
      if (i % 2) for (const a of akord.slice(1)) ton(t, a, 0.1, 0.055, { fala: 'square', filtr: 2600 });
      if (i === 0 || i === 3 || i === 4) stopa(t, i === 3 ? 0.32 : 0.5);
      if (i === 2 || i === 6) { szmer(t, 0.15, 0.24, 'bandpass', 1900); lyzki(t, 0.035); }
      szmer(t, i % 2 ? 0.05 : 0.03, 0.075, 'highpass', 7500);
      if (taktow % 8 === 7 && i > 4) szmer(t, 0.1, 0.2, 'bandpass', 1500 - i * 90);
      if (nuta && !wejscie) { // gitara: dwa lekko rozstrojone głosy
        ton(t, nuta, 0.34, 0.12, { fala: 'sawtooth', filtr: 3400, rozstroj: -6 }); ton(t, nuta, 0.34, 0.1, { fala: 'square', filtr: 2800, rozstroj: 7 });
        if (obieg > 1) marimba(t, nuta + 12, 0.07);
      }
    } else if (u.styl === 'babelki') {
      if (i % 2 === 0) ton(t, [akord[0], 0, akord[0] + 7, 0, akord[0] + 12, 0, akord[0] + 7][i], dl * 0.8, 0.3, { filtr: 1100 });
      else for (const a of akord.slice(1)) ton(t, a + 12, 0.09, 0.06, { fala: 'square', filtr: 2200 });
      if (i % 4 === 0) stopa(t, 0.42); if (i === 4) szmer(t, 0.09, 0.2, 'bandpass', 2400);
      szmer(t, 0.025, i % 2 ? 0.07 : 0.03, 'highpass', 8500);
      if ((nr * 7 + taktow) % 5 === 0) { ton(t, 84 + ((nr * 5) % 12), 0.05, 0.06, { fala: 'sine', filtr: 9000 }); ton(t + 0.05, 91 + ((nr * 5) % 12), 0.05, 0.05, { fala: 'sine', filtr: 9000 }); } // bąbelki
      if (nuta && !wejscie) { marimba(t, nuta, 0.2); ton(t, nuta, 0.16, 0.05, { fala: 'square', filtr: 2600 }); if (obieg > 1) marimba(t + dl / 2, nuta + 12, 0.05); }
    } else if (u.styl === 'pozytywka') {
      if (i % 4 === 0) { ton(t, akord[0] + (i ? 7 : 0), dl * 1.2, 0.3, { filtr: 900 }); stopa(t, i ? 0.22 : 0.4); } else if (i % 2 === 0) for (const a of akord.slice(1)) ton(t, a + 12, 0.08, 0.06, { fala: 'square', filtr: 2400 }); // um-pa um-pa
      if (i % 4 === 2) szmer(t, 0.07, 0.16, 'bandpass', 2900); if (taktow % 4 === 3 && i > 5) lyzki(t, 0.03); if (nr % 16 === 15) ton(t, 96, 0.05, 0.05, { fala: 'square', filtr: 5000 }); // tryb nakręcanej zabawki
      if (nuta && !wejscie) { marimba(t, nuta, 0.17); ton(t, nuta + 12, 0.5, 0.07, { fala: 'sine', filtr: 9000 }); if (obieg > 1) ton(t, nuta, 0.14, 0.05, { fala: 'square', filtr: 2200 }); }
    } else if (u.styl === 'trening') {
      if (i % 2 === 0) stopa(t, 0.55); else ton(t, akord[0], dl * 0.8, 0.34, { fala: 'sawtooth', filtr: 900 }); // stopa na każdą ćwierć, bas pomiędzy
      ton(t + dl / 2, akord[0] + (i % 4 === 3 ? 12 : 0), dl * 0.4, 0.2, { fala: 'sawtooth', filtr: 700 });
      if (i % 4 === 2) { szmer(t, 0.13, 0.26, 'bandpass', 1700); szmer(t + 0.012, 0.08, 0.16, 'bandpass', 2600); } // klaśnięcie
      szmer(t, i % 2 ? 0.07 : 0.025, i % 2 ? 0.09 : 0.04, 'highpass', 8000); if ([0, 3, 6].includes(i)) akord.slice(1).forEach((a) => ton(t, a + 12, 0.16, 0.05, { fala: 'sawtooth', filtr: 2600, rozstroj: 6 }));
      if (taktow % 8 === 7 && i > 3) szmer(t, 0.12, 0.08 + 0.04 * i, 'highpass', 1500 + i * 700);
      if (nuta && !wejscie) { ton(t, nuta, 0.2, 0.11, { fala: 'square', filtr: 3600, rozstroj: -7 }); ton(t, nuta, 0.24, 0.1, { fala: 'sawtooth', filtr: 3000, rozstroj: 7 }); if (obieg > 1) ton(t, nuta + 12, 0.12, 0.05, { fala: 'square', filtr: 4200 }); }
    } else if (u.styl === 'swing') {
      if (i % 2 === 0) ton(t, [akord[0], akord[0] + 7, akord[0] + 9, akord[0] + 11][i / 2], dl * 1.7, 0.34, { filtr: 800, atak: 0.015 }); // kroczący bas
      if (i === 3 || (i === 6 && taktow % 2)) akord.slice(1).forEach((a) => ton(t, a, 0.22, 0.075, { filtr: 2200 }));
      if (i % 2 === 0) szmer(t, 0.11, i % 4 === 2 ? 0.1 : 0.05, 'bandpass', 5200); if (i % 4 === 3) szmer(t, 0.05, 0.06, 'highpass', 8000); // miotełki
      if (i === 0) stopa(t, 0.24); if (i % 4 === 2) ton(t, 88, 0.03, 0.03, { fala: 'square', filtr: 6000 }); // pstryknięcie
      if (nuta && !wejscie) { ton(t, nuta, 0.32, 0.17, { fala: 'triangle', filtr: 3600, atak: 0.015 }); ton(t, nuta + 12, 0.2, 0.04, { fala: 'sine', filtr: 6000 }); if (obieg > 1) ton(t, nuta - 5, 0.26, 0.06, { fala: 'triangle', filtr: 2400 }); }
    } else {
      if (i === 0 || i === 3 || i === 4 || i === 7) ton(t, i === 3 || i === 4 ? akord[0] + 7 : akord[0], dl * 1.5, 0.3, { filtr: 900, atak: 0.012 });
      if ((taktow % 2 ? [1, 4, 6] : [0, 3, 6]).includes(i)) akord.slice(1).forEach((a, k) => ton(t + k * 0.012, a + 12, 0.5, 0.075, { filtr: 2400 }));
      if (i % 4 === 0) stopa(t, 0.26);
      szmer(t, 0.045, i % 2 ? 0.035 : 0.06, 'highpass', 8000);
      if ((taktow % 2 ? [2, 5] : [0, 3, 6]).includes(i)) lyzki(t, 0.03);
      if (nuta && !wejscie) { marimba(t, nuta, 0.22); if (obieg > 1) ton(t, nuta - 12, 0.4, 0.05, { filtr: 1800 }); }
    }
  }

  return {
    graj(nazwa) { utwor = UTWORY[nazwa] ?? null; krok = 0; start = ctx.currentTime + 0.12; },
    // Woła się w każdej klatce: planuje dźwięki trochę do przodu, więc rytm się nie chwieje.
    aktualizuj(naprzod = 0.25) {
      if (!utwor) return;
      const osemka = 30 / utwor.tempo, czas = (k) => start + k * osemka + (k % 2 ? osemka * ({ bossa: 0.08, swing: 0.3 }[utwor.styl] ?? 0) : 0);
      if (czas(krok) < ctx.currentTime - 0.3) start += ctx.currentTime - czas(krok) + 0.05; // po przerwie gra dalej, nie nadrabia
      while (czas(krok) < ctx.currentTime + naprzod) { zagraj(Math.max(czas(krok), ctx.currentTime), krok, osemka); krok++; }
    },
  };
}
