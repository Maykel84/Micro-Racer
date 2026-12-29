// Sterowanie: klawiatura, pad i dotyk. Wszystkie trzy dają to samo: { gaz, hamulec, skret, reczny }, a skręt od -1 (w prawo) do 1 (w lewo).
// Klawiatura: strzałki lub WASD, spacja to hamulec ręczny. Używamy kodów klawiszy, więc układ klawiatury nie ma znaczenia.
const KLAWISZE = {
  ArrowUp: 'gaz', KeyW: 'gaz', ArrowDown: 'hamulec', KeyS: 'hamulec',
  ArrowLeft: 'lewo', KeyA: 'lewo', ArrowRight: 'prawo', KeyD: 'prawo',
  Space: 'reczny',
};
// Numery przycisków pada w standardowym układzie przeglądarki (A, B, X to krzyżyk, kółko i kwadrat).
const PAD = { gaz: [7, 0], hamulec: [6, 1], reczny: [2, 5, 4], lewo: 14, prawo: 15, gora: 12, dol: 13, odNowa: 9, wybierz: 0, martwe: 0.14, spust: 0.12 };
const DOTYK = { zakres: 52, martwe: 0.08 }; // o ile pikseli przesuwa się kciuk do pełnego skrętu

export const ekranDotykowy = () => matchMedia('(pointer: coarse)').matches;
export const wPionie = () => ekranDotykowy() && innerHeight > innerWidth;
export const telefon = () => ekranDotykowy() && Math.min(screen.width, screen.height) < 600;

// Odchylenie gałki z martwą strefą. Mały ruch skręca delikatniej niż duży.
export const galka = (x, martwe) => { const t = Math.max(0, Math.abs(x) - martwe) / (1 - martwe); return Math.sign(x) * Math.min(1, t) ** 1.4; };

// Stan pada: osie i przyciski zamienione na sterowanie. Zwraca null, gdy nic nie jest wciśnięte.
export function zPada(pad) {
  const wcisniety = (nr) => { const b = pad.buttons[nr]; return !!b && (b.pressed || b.value > PAD.spust); }, jest = (lista) => (lista.some(wcisniety) ? 1 : 0);
  const krzyzak = (wcisniety(PAD.lewo) ? 1 : 0) - (wcisniety(PAD.prawo) ? 1 : 0), w = { gaz: jest(PAD.gaz), hamulec: jest(PAD.hamulec), skret: krzyzak || -galka(pad.axes[0] ?? 0, PAD.martwe) || 0, reczny: jest(PAD.reczny) };
  return w.gaz || w.hamulec || w.skret || w.reczny ? w : null;
}

// $ znajduje element po id. naReset: wyścig od nowa, naTryb: zmiana sposobu sterowania, naDotyk: pierwszy dotyk przycisków jazdy.
export function utworzSterowanie({ $, naReset, naTryb, naDotyk }) {
  let tryb = ekranDotykowy() ? 'dotyk' : 'klawiatura';
  const zmien = (nowy) => { if (nowy === tryb) return; tryb = nowy; document.body.classList.toggle('dotyk', tryb === 'dotyk'); naTryb(tryb); };
  document.body.classList.toggle('dotyk', tryb === 'dotyk');

  // ---------- Klawiatura
  const wcisniete = new Set();
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || document.body.classList.contains('na-tytule')) return; // na stronie tytułowej klawisze obsługuje formularz
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (KLAWISZE[e.code]) { wcisniete.add(e.code); e.preventDefault(); zmien('klawiatura'); }
    if (e.code === 'KeyR' && !e.repeat) naReset();
  });
  addEventListener('keyup', (e) => wcisniete.delete(e.code));
  const jest = (co) => ([...wcisniete].some((k) => KLAWISZE[k] === co) ? 1 : 0);

  // ---------- Dotyk: lewy kciuk skręca, prawy trzyma gaz i hamulce. Kciuk może przejechać z przycisku na przycisk bez odrywania.
  const kciuki = new Map(), kierownica = $('kierownica'), pedaly = $('pedaly'), uchwyt = $('uchwyt'), przyciski = [...pedaly.querySelectorAll('[data-co]')];
  let skret = 0;
  const pod = (x, y) => { let naj = null, min = 70; for (const b of przyciski) { const r = b.getBoundingClientRect(), d = Math.hypot(x - r.x - r.width / 2, y - r.y - r.height / 2) - r.width / 2; if (d < min) { min = d; naj = b.dataset.co; } } return naj; };
  const trzyma = (co) => [...kciuki.values()].includes(co);
  const pokaz = () => { for (const b of przyciski) b.classList.toggle('wcisniety', trzyma(b.dataset.co)); uchwyt.style.transform = `translateX(${-skret * DOTYK.zakres}px)`; };
  const pusc = (e) => { const co = kciuki.get(e.pointerId); if (co === undefined) return; kciuki.delete(e.pointerId); if (typeof co === 'object' && co) { skret = 0; kierownica.style.removeProperty('--x'); kierownica.style.removeProperty('--y'); } pokaz(); };
  kierownica.addEventListener('pointerdown', (e) => {
    e.preventDefault(); if ([...kciuki.values()].some((k) => k && typeof k === 'object')) return;
    const r = kierownica.getBoundingClientRect(); kierownica.setPointerCapture(e.pointerId); kciuki.set(e.pointerId, { x: e.clientX }); skret = 0; // kierownica pojawia się pod kciukiem
    kierownica.style.setProperty('--x', `${e.clientX - r.x}px`); kierownica.style.setProperty('--y', `${e.clientY - r.y}px`); naDotyk(); pokaz();
  });
  kierownica.addEventListener('pointermove', (e) => { const k = kciuki.get(e.pointerId); if (!k || typeof k !== 'object') return; skret = -galka(Math.max(-1, Math.min(1, (e.clientX - k.x) / DOTYK.zakres)), DOTYK.martwe) || 0; pokaz(); });
  pedaly.addEventListener('pointerdown', (e) => { e.preventDefault(); pedaly.setPointerCapture(e.pointerId); kciuki.set(e.pointerId, pod(e.clientX, e.clientY)); naDotyk(); pokaz(); });
  pedaly.addEventListener('pointermove', (e) => { if (kciuki.has(e.pointerId)) { kciuki.set(e.pointerId, pod(e.clientX, e.clientY)); pokaz(); } });
  for (const el of [kierownica, pedaly]) for (const z of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(z, pusc);
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') zmien('dotyk'); }, true);
  for (const z of ['contextmenu', 'selectstart', 'gesturestart']) document.addEventListener(z, (e) => { if (tryb === 'dotyk') e.preventDefault(); });

  const puscWszystko = () => { wcisniete.clear(); kciuki.clear(); skret = 0; pokaz(); };
  addEventListener('blur', puscWszystko); // żeby autko nie jechało samo po zmianie okna
  addEventListener('resize', () => { if (wPionie()) puscWszystko(); });

  // ---------- Pad. Przeglądarka nie wysyła zdarzeń przycisków, więc sprawdzamy go w każdej klatce.
  let dawne = [], menu = null, menuOd = 0, nrPada = -1;
  const pady = () => { try { return [...(navigator.getGamepads?.() ?? [])].filter((p) => p?.connected); } catch { return []; } }; // strona w ramce może nie mieć zgody na pada
  // Przyciski w kolejności dla pada. Na stronie tytułowej zaczynamy od Startu.
  const doWyboru = (okno) => { const l = [...okno.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent), i = l.findIndex((b) => b.type === 'submit' && b.id === 't-start'); return i > 0 ? [l[i], ...l.slice(0, i), ...l.slice(i + 1)] : l; };
  function przyciskiPada(pad) {
    const teraz = pad.buttons.map((b) => b.pressed || b.value > 0.5), x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0; teraz[20] = teraz[PAD.lewo] || teraz[PAD.gora] || x < -0.6 || y < -0.6; teraz[21] = teraz[PAD.prawo] || teraz[PAD.dol] || x > 0.6 || y > 0.6;
    const nowy = (nr) => teraz[nr] && !dawne[nr], okno = !$('tytul').hidden ? $('tytul') : $('wyniki').hidden ? null : $('wyniki');
    if (okno !== menu) { menu = okno; menuOd = performance.now(); if (okno && tryb === 'pad') doWyboru(okno)[0].focus(); }
    if (okno && performance.now() - menuOd > 700) { // po mecie i na stronie tytułowej: krzyżak lub gałka wybiera przycisk, A go naciska
      const lista = doWyboru(okno), i = lista.indexOf(document.activeElement);
      if (nowy(20) || nowy(21)) lista[(Math.max(0, i) + (nowy(20) ? lista.length - 1 : 1)) % lista.length].focus(); else if (nowy(PAD.wybierz)) (lista[i] ?? lista[0]).click();
    } else if (!okno && nowy(PAD.odNowa)) naReset();
    if (teraz.some((b, nr) => b && !dawne[nr])) zmien('pad');
    dawne = teraz;
  }

  const czytaj = () => {
    const lista = pady(), aktywny = lista.find((p) => zPada(p) || p.buttons.some((b) => b.pressed)) ?? lista.find((p) => p.index === nrPada) ?? lista[0]; let pad = null;
    if (aktywny) { if (aktywny.index !== nrPada) { nrPada = aktywny.index; dawne = []; } przyciskiPada(aktywny); pad = $('wyniki').hidden && $('tytul').hidden ? zPada(aktywny) : null; }
    if (pad) { zmien('pad'); return pad; }
    return { gaz: jest('gaz') || (trzyma('gaz') ? 1 : 0), hamulec: jest('hamulec') || (trzyma('hamulec') ? 1 : 0), skret: jest('lewo') - jest('prawo') || skret, reczny: jest('reczny') || (trzyma('reczny') ? 1 : 0) };
  };
  return { czytaj, pusc: puscWszystko, get tryb() { return tryb; } };
}
