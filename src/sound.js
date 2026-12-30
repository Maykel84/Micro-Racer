// Sound: engine, tyres, surfaces and events on the track. Everything is made by the browser, without files.
import { szum, utworzMuzyke } from './music.js';
import { LEKKO } from './device.js';

const GLOSNOSC = { muzyka: 0.6, efekty: 0.75 };
const pamiec = { czytaj(k) { try { return localStorage.getItem(k) !== 'nie'; } catch { return true; } }, zapisz(k, v) { try { localStorage.setItem(k, v ? 'tak' : 'nie'); } catch { /* preview without storage */ } } };
const los = (a, b) => a + (b - a) * Math.random();

export function utworzDzwiek(nowyKontekst = () => new AudioContext()) {
  const wlaczone = { muzyka: pamiec.czytaj('muzyka'), efekty: pamiec.czytaj('efekty') };
  let ctx = null, tor = null, muzyka, tory, silnik, pisk, toczenie, turlanie, wrzenie, echo, bufor;

  // The browser allows sound only after the first key press or click.
  function obudz() {
    if (!ctx) {
      ctx = nowyKontekst(); bufor = szum(ctx, 2);
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -10; limit.ratio.value = 6; limit.connect(ctx.destination);
      tory = Object.fromEntries(['muzyka', 'efekty'].map((n) => { const g = ctx.createGain(); g.gain.value = wlaczone[n] ? GLOSNOSC[n] : 0; g.connect(limit); return [n, g]; }));
      // Tunnel reverb: a short repeating echo.
      echo = ctx.createGain(); echo.gain.value = 0; const op = ctx.createDelay(0.2), zw = ctx.createGain(); op.delayTime.value = 0.045; zw.gain.value = 0.55;
      echo.connect(op); op.connect(zw).connect(op); op.connect(limit);
      muzyka = utworzMuzyke(ctx, tory.muzyka, { lekko: LEKKO }); if (tor) muzyka.graj(tor);
      silnik = zbudujSilnik(); pisk = petla('bandpass', 2300, 5); toczenie = petla('bandpass', 500, 0.8); turlanie = petla('lowpass', 170, 1); wrzenie = petla('bandpass', 420, 1.6);
      tory.efekty.connect(echo);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  function zbudujSilnik() {
    const g = ctx.createGain(), f = ctx.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 500; f.Q.value = 3;
    const o = [['sawtooth', 1, 0.5], ['square', 0.5, 0.35], ['triangle', 2.01, 0.3]].map(([typ, krotnosc, glos]) => {
      const x = ctx.createOscillator(), w = ctx.createGain(); x.type = typ; w.gain.value = glos; x.connect(w).connect(f); x.start(); return { x, krotnosc };
    });
    f.connect(g).connect(tory.efekty); return { o, g, f };
  }
  function petla(typ, czest, Q) { // looped noise, we only control its volume and tone
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bufor; s.loop = true; f.type = typ; f.frequency.value = czest; f.Q.value = Q; g.gain.value = 0; s.connect(f).connect(g).connect(tory.efekty); s.start(); return { f, g };
  }
  function ton(czest, doCzest, dl, glos, typ = 'sine', opoznij = 0) {
    const t = ctx.currentTime + opoznij, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = typ; o.frequency.setValueAtTime(czest, t); o.frequency.exponentialRampToValueAtTime(doCzest, t + dl);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(glos, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dl);
    o.connect(g).connect(tory.efekty); o.start(t); o.stop(t + dl + 0.02);
  }
  function szmer(dl, glos, typ, czest, doCzest = czest, opoznij = 0) {
    const t = ctx.currentTime + opoznij, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bufor; f.type = typ; f.frequency.setValueAtTime(czest, t); f.frequency.exponentialRampToValueAtTime(doCzest, t + dl);
    g.gain.setValueAtTime(glos, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dl); s.connect(f).connect(g).connect(tory.efekty); s.start(t, Math.random()); s.stop(t + dl + 0.02);
  }
  const chrupanie = (ile, glos) => { for (let i = 0; i < ile; i++) szmer(los(0.02, 0.05), glos * los(0.5, 1), 'bandpass', los(1500, 4200), 900, i * los(0.012, 0.03)); };

  let ostatnieUderzenie = 0;
  const ZDARZENIA = {
    uderzenie({ sila }) {
      if (ctx.currentTime - ostatnieUderzenie < 0.09) return; ostatnieUderzenie = ctx.currentTime;
      const g = Math.min(1, sila / 70); ton(190, 60, 0.16, 0.5 * g + 0.08, 'triangle'); szmer(0.07, 0.35 * g, 'bandpass', 1300, 500); ton(1900, 1500, 0.12, 0.09 * g, 'square');
    },
    rozlanie({ rekwizyt }) {
      if (rekwizyt.typ === 'papier') { ton(130, 90, 0.12, 0.4); szmer(0.7, 0.2, 'bandpass', 2200, 3400); return; }
      if (rekwizyt.typ === 'solniczka') { ton(2100, 1900, 0.2, 0.2); szmer(0.9, 0.22, 'highpass', 5200, 7500); return; }
      if (rekwizyt.typ === 'ramka') { ton(300, 140, 0.1, 0.3, 'triangle'); for (let i = 0; i < 6; i++) ton(los(2600, 5200), los(2400, 4800), 0.18, 0.1, 'sine', 0.05 + i * 0.03); return; }
      const szklo = rekwizyt.typ === 'szklanka' || rekwizyt.typ === 'wazon'; for (const [i, f] of (szklo ? [2650, 3480, 4410] : [820, 1240, 2030]).entries()) ton(f, f * 0.97, szklo ? 0.7 : 0.35, 0.16 / (i + 1));
      szmer(0.65, 0.4, 'bandpass', 1500, 380, 0.05); for (let i = 0; i < 6; i++) ton(los(500, 900), los(900, 1500), 0.06, 0.07, 'sine', 0.12 + i * 0.07);
    },
    zapowiedz({ daleko }) { const g = Math.max(0.03, 1 - daleko / 160); for (let i = 0; i < 8; i++) ton(46, 43, 0.12, 0.5 * g, 'triangle', i * 0.12); }, // the speaker cone trembles a second earlier
    bas({ mocny, daleko }) { const g = Math.max(0.08, 1 - daleko / 260) * (mocny ? 1 : 0.7); ton(88, 32, mocny ? 0.9 : 0.55, 0.95 * g); ton(176, 60, 0.3, 0.4 * g, 'triangle'); szmer(0.3, 0.3 * g, 'lowpass', 420, 90); },
    klawisz({ nr }) { const f = 261.63 * 2 ** (([0, 2, 4, 5, 7, 9, 11][nr % 7] + 12 * Math.floor(nr / 7) - 12) / 12); ton(f, f, 0.5, 0.2, 'triangle'); ton(f * 2, f * 2, 0.25, 0.07); },
    kabel() { ton(150, 70, 0.09, 0.35, 'triangle'); ton(230, 110, 0.07, 0.2, 'triangle', 0.06); },
    podPrad() { ton(520, 520, 0.12, 0.3, 'square'); ton(390, 390, 0.2, 0.3, 'square', 0.16); },
    ogon() { szmer(0.6, 0.35, 'lowpass', 500, 1500); },
    zgarniecie() { ton(230, 330, 0.35, 0.3, 'sawtooth'); szmer(0.3, 0.4, 'lowpass', 900, 400); },
    lapaBlokuje() { ton(120, 70, 0.14, 0.5, 'triangle'); },
    kot() { ton(520, 760, 0.16, 0.22, 'sawtooth'); ton(760, 380, 0.42, 0.2, 'sawtooth', 0.15); }, // a short, grumpy meow
    lapaWGorze() { szmer(0.5, 0.35, 'bandpass', 2600, 4200); ton(260, 420, 0.4, 0.14, 'sawtooth'); }, // hiss and growl
    kwiat() { szmer(0.12, 0.35, 'bandpass', 1500, 600); szmer(0.06, 0.2, 'highpass', 3000, 5000); },
    lapa() { ton(130, 38, 0.3, 0.95, 'triangle'); szmer(0.16, 0.8, 'lowpass', 1700, 260); szmer(0.1, 0.4, 'highpass', 2500, 4200); ton(740, 360, 0.42, 0.3, 'sawtooth', 0.1); },
    sprezyna() { ton(120, 330, 0.16, 0.3); ton(330, 180, 0.2, 0.16, 'sine', 0.14); },
    chwianie() { for (let i = 0; i < 5; i++) ton(1500, 1450, 0.05, 0.12 - i * 0.02, 'triangle', i * 0.13); },
    upadekFigurki() { ton(1700, 1500, 0.35, 0.25); ton(2430, 2300, 0.3, 0.14, 'sine', 0.03); ton(180, 80, 0.15, 0.4, 'triangle'); },
    zmianaPasow() { ton(660, 660, 0.12, 0.2, 'square'); ton(990, 990, 0.2, 0.2, 'square', 0.14); },
    skakanka() { szmer(0.12, 0.6, 'bandpass', 2600, 900); ton(210, 420, 0.12, 0.3, 'triangle', 0.03); },
    stosDrzy({ daleko }) { const g = 1 - daleko / 170; if (g > 0) for (let i = 0; i < 7; i++) ton(1250, 1180, 0.05, 0.16 * g, 'square', i * 0.09); },
    stosSpadl({ daleko }) { const g = 1 - daleko / 260; if (g <= 0) return; ton(105, 36, 0.4, 0.95 * g, 'triangle'); for (const [i, f] of [1130, 1710, 2390].entries()) ton(f, f * 0.98, 0.5, 0.16 * g / (i + 1)); szmer(0.12, 0.5 * g, 'bandpass', 2200, 700); },
    zgniecenie() { ton(620, 90, 0.35, 0.5, 'sawtooth'); szmer(0.25, 0.4, 'lowpass', 900, 200); },
    falaLiny() { szmer(0.3, 0.45, 'lowpass', 600, 1700); ton(90, 170, 0.2, 0.4, 'triangle'); },
    pas({ v }) { ton(v > 0 ? 300 : 420, v > 0 ? 560 : 230, 0.22, 0.2, 'triangle'); szmer(0.2, 0.18, 'bandpass', 900, v > 0 ? 1900 : 400); },
    pilkaLekarska({ sila, kg }) { ton(kg > 5 ? 85 : 110, 32, 0.32, Math.min(0.95, 0.5 + sila / 150), 'triangle'); szmer(0.14, 0.6, 'lowpass', 800, 180); },
    trampolina() { ton(95, 260, 0.13, 0.65); ton(260, 120, 0.3, 0.35, 'sine', 0.11); },
    worek({ sila }) { ton(120, 45, 0.18, Math.min(0.9, 0.3 + sila / 90), 'triangle'); szmer(0.1, 0.4, 'lowpass', 1100, 300); },
    podwiezienie() { szmer(0.7, 0.4, 'bandpass', 500, 2400); ton(180, 520, 0.5, 0.2, 'triangle'); },
    siodelkoWraca() { szmer(0.3, 0.3, 'bandpass', 1500, 500); },
    gwizdek({ daleko }) { const g = 1 - daleko / 330; if (g <= 0) return; for (const o of [0, 0.28]) for (const f of [740, 932, 1109]) ton(f, f * 0.98, o ? 0.45 : 0.18, 0.13 * g, 'triangle', o); szmer(0.6, 0.1 * g, 'bandpass', 2600, 2000); },
    pociag() { ton(140, 50, 0.25, 0.7, 'triangle'); szmer(0.15, 0.5, 'bandpass', 1300, 500); ton(880, 860, 0.2, 0.15, 'square', 0.08); },
    mostDzwoni({ daleko }) { const g = 1 - daleko / 230; if (g > 0) for (let i = 0; i < 5; i++) ton(i % 2 ? 988 : 1318, i % 2 ? 980 : 1310, 0.13, 0.2 * g, 'triangle', i * 0.15); },
    skokMost() { ton(260, 620, 0.25, 0.25, 'triangle'); szmer(0.3, 0.15, 'bandpass', 500, 1700); },
    kulki() { for (let i = 0; i < 6; i++) ton(los(2600, 4200), los(2500, 4000), 0.06, 0.12, 'sine', i * los(0.02, 0.05)); },
    robot() { ton(660, 660, 0.09, 0.2, 'square'); ton(440, 440, 0.09, 0.2, 'square', 0.12); ton(880, 880, 0.14, 0.2, 'square', 0.24); },
    pole({ co }) { if (co === 'ruch') [523, 659, 784, 1047].forEach((f, i) => ton(f, f, 0.12, 0.2, 'square', i * 0.05)); if (co === 'stoj') { ton(330, 325, 0.2, 0.25, 'square'); ton(330, 325, 0.35, 0.25, 'square', 0.25); } if (co === 'cofnij') ton(900, 180, 0.5, 0.35, 'triangle'); if (co === 'mandat') { ton(1500, 1700, 0.1, 0.2, 'square'); ton(1500, 1700, 0.25, 0.2, 'square', 0.14); } if (co === 'zwykle') ton(1200, 1150, 0.04, 0.08, 'triangle'); },
    zolnierz() { ton(900, 600, 0.07, 0.25, 'triangle'); ton(1500, 1300, 0.05, 0.12, 'square', 0.03); },
    domino() { ton(1400, 1200, 0.05, 0.3, 'triangle'); }, kostkaDomina({ nr, daleko }) { const g = 1 - daleko / 160; if (g > 0) ton(1050 + nr * 45, 900 + nr * 45, 0.05, 0.28 * g, 'triangle'); }, poDomino() { ton(180, 90, 0.08, 0.35, 'triangle'); ton(1300, 1000, 0.05, 0.15, 'square', 0.03); },
    zmianaPokoju() { [523, 659, 784].forEach((f, i) => ton(f, f, 0.12, 0.14, 'triangle', i * 0.07)); },
    hop() { ton(260, 640, 0.18, 0.4, 'triangle'); }, tama() { ton(190, 90, 0.12, 0.6, 'triangle'); ton(950, 700, 0.06, 0.2, 'square'); }, wyskok() { ton(320, 1250, 0.45, 0.35, 'triangle'); szmer(0.5, 0.35, 'bandpass', 700, 2800); },
    baczek() { for (let i = 0; i < 4; i++) ton(2100 - i * 240, 1900 - i * 240, 0.05, 0.22, 'square', i * 0.035); szmer(0.08, 0.35, 'highpass', 4200, 2500); }, stukBaczkow({ daleko }) { const g = 1 - daleko / 110; if (g > 0) { ton(2700, 2300, 0.04, 0.16 * g, 'square'); ton(3900, 3600, 0.05, 0.08 * g); } },
    kaczkiIda({ daleko = 0 }) { const g = 0.3 * Math.max(0, 1 - daleko / 160); if (g > 0.02) for (const t of [0, 0.2, 0.4]) ton(560, 360, 0.11, g, 'sawtooth', t); },
    kwak({ mala }) { for (const t of mala ? [0] : [0, 0.17]) { ton(mala ? 980 : 520, mala ? 700 : 330, 0.12, 0.3, 'sawtooth', t); } },
    mostWGorze({ sila }) { ton(150, 80, 0.14, Math.min(0.6, 0.25 + sila / 180), 'triangle'); },
    cios() { ton(150, 50, 0.22, 0.7); szmer(0.12, 0.5, 'lowpass', 900, 200); ton(520, 180, 0.35, 0.25, 'triangle', 0.05); }, unik() { szmer(0.16, 0.35, 'bandpass', 900, 2600); }, piasek() { szmer(0.4, 0.4, 'bandpass', 2600, 1200); },
    ciasto({ sila }) { const g = Math.min(1, 0.35 + sila / 90); ton(210, 90, 0.16, 0.5 * g, 'sine'); szmer(0.18, 0.45 * g, 'lowpass', 700, 180); ton(120, 260, 0.1, 0.25 * g, 'sine', 0.12); }, // soft splat
    korbka({ daleko }) { const g = 1 - daleko / 170; if (g > 0) [523, 659, 784, 659, 880, 1047].forEach((f, i) => ton(f, f, 0.08, 0.18 * g, 'triangle', i * 0.09)); },
    pajacyk({ daleko }) { const g = 1 - daleko / 200; if (g > 0) { ton(180, 620, 0.12, 0.3 * g); ton(620, 260, 0.3, 0.2 * g, 'sine', 0.12); } },
    gniotek({ sila }) { const g = Math.min(1, 0.35 + sila / 90); ton(170, 420, 0.09, 0.6 * g, 'sine'); ton(420, 150, 0.22, 0.5 * g, 'sine', 0.09); ton(1500, 2100, 0.1, 0.14 * g, 'triangle', 0.04); }, // squeak of a soft toy
    rozjazd() { ton(500, 760, 0.08, 0.25, 'square'); }, strzalkaOdbita() { ton(520, 300, 0.05, 0.2, 'triangle'); },
    mur({ sila }) { const g = Math.min(1, sila / 80); for (let i = 0; i < 9; i++) ton(los(420, 1100), los(250, 600), 0.07, 0.3 * g, 'square', i * los(0.015, 0.045)); szmer(0.25, 0.5 * g, 'bandpass', 1600, 600); },
    basen() { szmer(0.5, 0.5, 'lowpass', 1100, 300); for (let i = 0; i < 7; i++) ton(los(180, 340), los(260, 460), 0.08, 0.2, 'sine', i * 0.05); },
    laser({ daleko }) { const g = Math.max(0.25, 1 - daleko / 200); for (let i = 0; i < 4; i++) ton(1700 + i * 120, 1700 + i * 120, 0.05, 0.13 * g, 'sine', i * 0.2); }, strzal({ daleko }) { const g = Math.max(0.15, 1 - daleko / 260); ton(420, 120, 0.12, 0.6 * g, 'triangle'); szmer(0.13, 0.6 * g, 'bandpass', 1900, 600); },
    trafienie() { ton(300, 110, 0.16, 0.6, 'triangle'); szmer(0.1, 0.4, 'lowpass', 1500, 400); },
    wyrzutnia() { ton(110, 760, 0.4, 0.5, 'sawtooth'); szmer(0.5, 0.45, 'bandpass', 500, 3000); },
    kruszenie() { chrupanie(9, 0.6); },
    skok() { szmer(0.25, 0.12, 'bandpass', 500, 1500); },
    ladowanie({ sila }) { const g = Math.min(1, sila / 90); if (g < 0.1) return; ton(120, 48, 0.2, 0.7 * g + 0.1); szmer(0.1, 0.3 * g, 'lowpass', 900, 300); },
    ochlapanie() { szmer(0.16, 0.45, 'lowpass', 1500, 350); ton(420, 190, 0.12, 0.2); ton(300, 520, 0.09, 0.12, 'sine', 0.07); },
    stopienie() { szmer(2.2, 0.4, 'highpass', 3200, 5200); szmer(0.6, 0.3, 'bandpass', 900, 400); ton(240, 70, 0.7, 0.25, 'sawtooth'); },
    petla() { [659, 880, 1175, 1760].forEach((f, i) => ton(f, f, 0.2, 0.17, 'triangle', i * 0.06)); },
    ostygly() { ton(500, 900, 0.14, 0.18, 'triangle'); szmer(0.2, 0.2, 'bandpass', 1200, 2400); },
    plusk() { szmer(0.16, 0.9, 'lowpass', 900, 260); szmer(0.9, 0.55, 'bandpass', 2600, 700); for (let i = 0; i < 6; i++) ton(los(260, 520), los(700, 1300), 0.08, 0.1, 'sine', 0.25 + i * 0.09); }, // falling into the sink, and bubbles
    podloga() { ton(110, 34, 0.5, 0.9); szmer(0.9, 0.6, 'lowpass', 1500, 120); for (let i = 0; i < 4; i++) ton(los(1200, 2600), los(900, 1600), 0.09, 0.09, 'square', 0.05 + i * 0.07); },
    powrot() { [523, 784, 1047].forEach((f, i) => ton(f, f, 0.22, 0.16, 'triangle', i * 0.07)); },
    punkt() { ton(1047, 1047, 0.14, 0.2, 'triangle'); ton(1568, 1568, 0.32, 0.2, 'triangle', 0.08); },
    okrazenie({ rekord }) { (rekord ? [784, 988, 1175, 1568] : [784, 988, 1175]).forEach((f, i) => { ton(f, f, 0.3, 0.2, 'triangle', i * 0.1); ton(f / 2, f / 2, 0.25, 0.07, 'square', i * 0.1); }); },
    pominiety() { ton(330, 320, 0.17, 0.13, 'square'); ton(233, 220, 0.32, 0.13, 'square', 0.17); },
    odliczanie({ ile }) { const f = ile ? 440 : 880; ton(f, f, ile ? 0.18 : 0.6, 0.25, 'triangle'); ton(f / 2, f / 2, ile ? 0.18 : 0.6, 0.1, 'square'); },
    meta() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { ton(f, f, 0.32, 0.22, 'triangle', i * 0.13); ton(f / 2, f / 2, 0.3, 0.08, 'square', i * 0.13); }); },
    wystrzal() { ton(150, 620, 0.28, 0.45, 'triangle'); ton(300, 1240, 0.24, 0.16, 'square'); szmer(0.3, 0.3, 'bandpass', 500, 2600); }, // spring of the lid
    zamkniecie() { ton(420, 300, 0.1, 0.12, 'square'); ton(1250, 1180, 0.16, 0.06); },
    kosz() { ton(170, 60, 0.35, 0.6, 'triangle'); ton(640, 600, 0.5, 0.18); ton(930, 900, 0.4, 0.1, 'sine', 0.05); },
    przyklejenie() { szmer(0.22, 0.4, 'lowpass', 500, 160); ton(210, 90, 0.2, 0.18, 'sine'); },
    oderwanie() { ton(130, 420, 0.1, 0.35, 'sine'); szmer(0.09, 0.3, 'bandpass', 900, 1800, 0.05); },
    toaleta() { ZDARZENIA.plusk(); szmer(2.3, 0.7, 'bandpass', 900, 320, 0.25); szmer(1.9, 0.4, 'lowpass', 700, 180, 0.4); for (let i = 0; i < 7; i++) ton(los(150, 260), los(70, 120), 0.12, 0.28, 'sine', 1.7 + i * 0.1); }, // flushing and gurgling
    rozdarcie() { for (let i = 0; i < 7; i++) szmer(0.05, 0.4, 'bandpass', 2400 + i * 350, 1800, i * 0.035); },
    olej() { ton(900, 240, 0.55, 0.2); szmer(0.4, 0.25, 'lowpass', 900, 250); },
  };

  return {
    wlaczone, obudz,
    kontekst: () => ctx,
    graj(nazwa) { tor = nazwa; muzyka?.graj(nazwa); },
    przelacz(co) { wlaczone[co] = !wlaczone[co]; pamiec.zapisz(co, wlaczone[co]); if (ctx) tory[co].gain.setTargetAtTime(wlaczone[co] ? GLOSNOSC[co] : 0, ctx.currentTime, 0.04); return wlaczone[co]; },
    zdarzenie(z) { if (ctx?.state === 'running' && wlaczone.efekty && !z.rywal) ZDARZENIA[z.typ]?.(z); },
    // Outside a race (menu, loading) the engine and the other continuous sounds fade out and only the music plays on.
    pozaWyscigiem() {
      if (ctx?.state !== 'running') return;
      for (const x of [silnik, pisk, toczenie, turlanie, wrzenie]) x.g.gain.setTargetAtTime(0, ctx.currentTime, 0.06); echo.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      if (wlaczone.muzyka) muzyka.aktualizuj();
    },
    // Every frame: engine by revs, tyres by slip, rustle by surface.
    aktualizuj(s, obroty, gaz) {
      if (ctx?.state !== 'running') return;
      const p = s.p, t = ctx.currentTime, v = Math.hypot(p.vx, p.vz), jedzie = !p.upadek, naZiemi = jedzie && !p.wLocie, u = (param, w, k = 0.05) => param.setTargetAtTime(w, t, k);
      if (wlaczone.muzyka) muzyka.aktualizuj();
      const f = 34 + obroty * 25; for (const { x, krotnosc } of silnik.o) u(x.frequency, f * krotnosc, 0.03);
      u(silnik.f.frequency, 260 + obroty * 190 + (gaz ? 500 : 0)); u(silnik.g.gain, p.upadek?.lezy ? 0 : gaz ? 0.17 : 0.09, 0.08);
      const slizg = naZiemi && !p.grunt && v > 18 ? Math.min(1, Math.max(0, Math.abs(p.poslizg) - 0.16) * 2.2 + 0.6 * (p.blokada ?? 0)) : 0;
      u(pisk.g.gain, slizg * 0.28); u(pisk.f.frequency, 1700 + v * 9);
      const [barwa, moc] = { woda: [1500, 0.35], mleko: [1300, 0.35], kakao: [1100, 0.35], olej: [600, 0.18], sol: [4200, 0.4], cukier: [4600, 0.28], okruchy: [2600, 0.35], ciastko: [2600, 0.35], maka: [700, 0.3], magnezja: [800, 0.25], szampon: [1200, 0.3], mydliny: [900, 0.15], zel: [500, 0.4], odzywka: [500, 0.4], recznik: [600, 0.25], papier: [3200, 0.35], pasta: [450, 0.4], liscie: [3400, 0.3], fredzle: [700, 0.3], puzzle: [2100, 0.45], szybka: [5200, 0.2], wosk: [420, 0.35], piasek: [1900, 0.5], woskTwardy: [1000, 0.12] }[p.grunt] ?? [420, 0.05];
      u(toczenie.f.frequency, barwa); u(toczenie.g.gain, naZiemi ? moc * Math.min(1, v / 60) : 0);
      const blisko = s.pomarancze.reduce((m, o) => (o.wPowietrzu ? m : Math.min(m, Math.hypot(o.x - p.x, o.z - p.z))), 999);
      const garnek = Math.min(999, ...s.garnki.map((g) => Math.hypot(g.x - p.x, g.z - p.z, (g.y - p.y) * 2))); // bubbling near the pots
      u(wrzenie.g.gain, Math.max(0, 1 - garnek / 95) * (0.3 + 0.22 * Math.sin(t * 23) * Math.sin(t * 7.3)), 0.02); u(wrzenie.f.frequency, 380 + 170 * Math.sin(t * 17), 0.02);
      u(turlanie.g.gain, Math.max(0, 1 - blisko / 70) * 0.55); u(echo.gain, p.pod?.typ === 'tunel' ? 0.5 : 0, 0.1);
    },
  };
}
