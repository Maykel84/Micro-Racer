// Controls: keyboard, gamepad and touch. All three give the same: { gaz, hamulec, skret, reczny }, with steering from -1 (right) to 1 (left).
// Keyboard: arrows or WASD, space is the handbrake. We use key codes, so the keyboard layout does not matter.
const KLAWISZE = {
  ArrowUp: 'gaz', KeyW: 'gaz', ArrowDown: 'hamulec', KeyS: 'hamulec',
  ArrowLeft: 'lewo', KeyA: 'lewo', ArrowRight: 'prawo', KeyD: 'prawo',
  Space: 'reczny',
};
// Gamepad button numbers in the browser's standard layout (A, B, X are cross, circle and square).
const PAD = { gaz: [7, 0], hamulec: [6, 1], reczny: [2, 5, 4], lewo: 14, prawo: 15, gora: 12, dol: 13, odNowa: 9, wybierz: 0, martwe: 0.14, spust: 0.12 };
// How many pixels the thumb moves for a full turn, how gentle small movements are, and how much of the turn is taken away at full speed. The player picks one in the menu.
const DOTYK = { martwe: 0.07, zakres: 86 };
export const CZULOSCI = { lagodny: { zakres: 86, lagodnie: 1.8, mniej: 0.25 }, sredni: { zakres: 74, lagodnie: 1.45, mniej: 0.08 }, mocny: { zakres: 58, lagodnie: 1.2, mniej: 0 } };

export const ekranDotykowy = () => matchMedia('(pointer: coarse)').matches;
export const wPionie = () => ekranDotykowy() && innerHeight > innerWidth;
export const telefon = () => ekranDotykowy() && Math.min(screen.width, screen.height) < 600;

// Stick deflection with a dead zone. A small movement steers more gently than a large one.
export const galka = (x, martwe, krzywa = 1.4) => { const t = Math.max(0, Math.abs(x) - martwe) / (1 - martwe); return Math.sign(x) * Math.min(1, t) ** krzywa; };

// Gamepad state: axes and buttons turned into controls. Returns null when nothing is pressed.
export function zPada(pad) {
  const wcisniety = (nr) => { const b = pad.buttons[nr]; return !!b && (b.pressed || b.value > PAD.spust); }, jest = (lista) => (lista.some(wcisniety) ? 1 : 0);
  const krzyzak = (wcisniety(PAD.lewo) ? 1 : 0) - (wcisniety(PAD.prawo) ? 1 : 0), w = { gaz: jest(PAD.gaz), hamulec: jest(PAD.hamulec), skret: krzyzak || -galka(pad.axes[0] ?? 0, PAD.martwe) || 0, reczny: jest(PAD.reczny) };
  return w.gaz || w.hamulec || w.skret || w.reczny ? w : null;
}

// $ finds an element by id. naReset: restart the race, naTryb: the control method changed, naDotyk: first touch of the driving buttons.
export function utworzSterowanie({ $, naReset, naTryb, naDotyk }) {
  let tryb = ekranDotykowy() ? 'dotyk' : 'klawiatura';
  const zmien = (nowy) => { if (nowy === tryb) return; tryb = nowy; document.body.classList.toggle('dotyk', tryb === 'dotyk'); naTryb(tryb); };
  document.body.classList.toggle('dotyk', tryb === 'dotyk');

  // ---------- Keyboard
  const wcisniete = new Set();
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || document.body.classList.contains('na-tytule')) return; // on the title page the form handles the keys
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (KLAWISZE[e.code]) { wcisniete.add(e.code); e.preventDefault(); zmien('klawiatura'); }
    if (e.code === 'KeyR' && !e.repeat) naReset();
  });
  addEventListener('keyup', (e) => wcisniete.delete(e.code));
  const jest = (co) => ([...wcisniete].some((k) => KLAWISZE[k] === co) ? 1 : 0);

  // ---------- Touch: the left thumb steers, the right one holds throttle and brakes. The thumb can slide from button to button without lifting.
  const kciuki = new Map(), kierownica = $('kierownica'), pedaly = $('pedaly'), uchwyt = $('uchwyt'), przyciski = [...pedaly.querySelectorAll('[data-co]')];
  let czulosc = CZULOSCI.sredni, skret = 0, palec = 0; // palec: where the thumb is on the slider, from -1 to 1
  const pod = (x, y) => { let naj = null, min = 70; for (const b of przyciski) { const r = b.getBoundingClientRect(), d = Math.hypot(x - r.x - r.width / 2, y - r.y - r.height / 2) - r.width / 2; if (r.width && d < min) { min = d; naj = b.dataset.co; } } return naj; };
  const trzyma = (co) => [...kciuki.values()].includes(co);
  const pokaz = () => { for (const b of przyciski) b.classList.toggle('wcisniety', trzyma(b.dataset.co)); kierownica.classList.toggle('trzymana', [...kciuki.values()].some((k) => k && typeof k === 'object')); uchwyt.style.transform = `translateX(${palec * DOTYK.zakres}px)`; };
  const pusc = (e) => { const co = kciuki.get(e.pointerId); if (co === undefined) return; kciuki.delete(e.pointerId); if (typeof co === 'object' && co) skret = palec = 0; pokaz(); };
  const skreca = (e, k) => { skret = -galka(Math.max(-1, Math.min(1, (e.clientX - k.x) / czulosc.zakres)), DOTYK.martwe, czulosc.lagodnie) || 0; palec = Math.max(-1, Math.min(1, (e.clientX - k.x) / DOTYK.zakres)); };
  kierownica.addEventListener('pointerdown', (e) => {
    e.preventDefault(); if ([...kciuki.values()].some((k) => k && typeof k === 'object')) return;
    const r = $('tor-kierownicy').getBoundingClientRect(); kierownica.setPointerCapture(e.pointerId); const srodek = r.x + r.width / 2, naSuwaku = Math.abs(e.clientX - srodek) < r.width / 2 + 12;
    kciuki.set(e.pointerId, { x: naSuwaku ? srodek : e.clientX }); skreca(e, kciuki.get(e.pointerId)); naDotyk(); pokaz(); // on the slider its middle means straight ahead, beside it the place first touched
  });
  kierownica.addEventListener('pointermove', (e) => { const k = kciuki.get(e.pointerId); if (!k || typeof k !== 'object') return; skreca(e, k); pokaz(); });
  pedaly.addEventListener('pointerdown', (e) => { e.preventDefault(); pedaly.setPointerCapture(e.pointerId); kciuki.set(e.pointerId, pod(e.clientX, e.clientY)); naDotyk(); pokaz(); });
  pedaly.addEventListener('pointermove', (e) => { if (kciuki.has(e.pointerId)) { kciuki.set(e.pointerId, pod(e.clientX, e.clientY)); pokaz(); } });
  for (const el of [kierownica, pedaly]) for (const z of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(z, pusc);
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') zmien('dotyk'); }, true);
  for (const z of ['contextmenu', 'selectstart', 'gesturestart']) document.addEventListener(z, (e) => { if (tryb === 'dotyk') e.preventDefault(); });

  const puscWszystko = () => { wcisniete.clear(); kciuki.clear(); skret = palec = 0; pokaz(); };
  addEventListener('blur', puscWszystko); // so that the car does not drive on by itself after switching windows
  addEventListener('resize', () => { if (wPionie()) puscWszystko(); });

  // ---------- Gamepad. The browser sends no button events, so we check it every frame.
  let dawne = [], menu = null, menuOd = 0, nrPada = -1;
  const pady = () => { try { return [...(navigator.getGamepads?.() ?? [])].filter((p) => p?.connected); } catch { return []; } }; // a page in a frame may not be allowed to use the gamepad
  // Buttons in the order used by the gamepad. On the title page we begin with Start.
  const doWyboru = (okno) => { const l = [...okno.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent), i = l.findIndex((b) => b.type === 'submit' && b.id === 't-start'); return i > 0 ? [l[i], ...l.slice(0, i), ...l.slice(i + 1)] : l; };
  function przyciskiPada(pad) {
    const teraz = pad.buttons.map((b) => b.pressed || b.value > 0.5), x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0; teraz[20] = teraz[PAD.lewo] || teraz[PAD.gora] || x < -0.6 || y < -0.6; teraz[21] = teraz[PAD.prawo] || teraz[PAD.dol] || x > 0.6 || y > 0.6;
    const nowy = (nr) => teraz[nr] && !dawne[nr], okno = !$('tytul').hidden ? $('tytul') : $('wyniki').hidden ? null : $('wyniki');
    if (okno !== menu) { menu = okno; menuOd = performance.now(); if (okno && tryb === 'pad') doWyboru(okno)[0].focus(); }
    if (okno && performance.now() - menuOd > 700) { // after the finish and on the title page: the D-pad or stick picks a button, A presses it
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
  return { czytaj, pusc: puscWszystko, ustawCzulosc(jaka) { czulosc = CZULOSCI[jaka]; }, get czulosc() { return czulosc; }, get tryb() { return tryb; } };
}
