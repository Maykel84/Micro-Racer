// Plamy z zupy, sosu, kakao, mleka i wody na ekranie. Same spływają po kilku sekundach.
const BARWY = { sos: ['#a82410', '#e0654a'], zupa: ['#718f24', '#b7d062'], kakao: ['#4a2412', '#8a5432'], mleko: ['#fbf8f0', '#ffffff'], woda: ['#bfe3f2', '#ffffff'], szampon: ['#ef8cc0', '#ffffff'], magnezja: ['#eef0f2', '#ffffff'] };
const NAJWIECEJ = 9;
const los = (a, b) => a + (b - a) * Math.random();

// Każdy kształt osobno, bo nakładające się części jednej ścieżki wycinają w sobie dziury.
const osobno = (d) => d.split('M').slice(1).map((c) => `<path d="M${c}"/>`).join('');
const kolo = (x, y, r) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

// Kleks: miękki środek, obłe wypustki i osobne kropelki dookoła.
function kleks(x, y, r) {
  const n = 28, faza = los(0, 6), p = [];
  for (let i = 0; i < n; i++) { const k = (i / n) * Math.PI * 2, d = r * (0.84 + 0.09 * Math.sin(k * 3 + faza) + 0.07 * Math.sin(k * 5 - faza)); p.push([x + Math.cos(k) * d, y + Math.sin(k) * d]); }
  const sr = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  return `M${sr(p[n - 1], p[0])}` + p.map((q, i) => `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${sr(q, p[(i + 1) % n])}`).join('') + 'Z';
}
function wypustki(x, y, r) {
  let d = ''; const ile = Math.round(los(6, 9)), faza = los(0, 6);
  for (let i = 0; i < ile; i++) {
    const a = faza + (i / ile) * 6.28 + los(-0.25, 0.25), dl = r * los(1, 1.42), w = r * los(0.11, 0.2), sx = Math.cos(a), sy = Math.sin(a), p = (o, b) => `${(x + sx * o - sy * b).toFixed(1)} ${(y + sy * o + sx * b).toFixed(1)}`;
    d += `M${p(r * 0.6, -w * 2)}Q${p(r * 0.95, -w * 0.5)} ${p(dl, -w * 0.8)}L${p(dl, w * 0.8)}Q${p(r * 0.95, w * 0.5)} ${p(r * 0.6, w * 2)}Z` + kolo(x + sx * dl, y + sy * dl, +w.toFixed(1));
    if (Math.random() < 0.7) d += kolo(x + sx * dl * los(1.25, 1.55), y + sy * dl * los(1.25, 1.5), +(w * los(0.35, 0.75)).toFixed(1));
  }
  return d;
}

export function utworzBrud(warstwa) {
  return {
    chlap(plyn, ile = 2) {
      const [ciemny, jasny] = BARWY[plyn];
      for (let i = 0; i < ile; i++) {
        const rozmiar = los(30, 50), przezroczysta = plyn === 'woda', s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        s.setAttribute('viewBox', '0 0 100 100');
        const brzeg = kleks(50, 45, 31); let d = brzeg;
        for (let k = 0; k < 2; k++) { const x = los(36, 64), dl = los(74, 98), w = los(1.6, 3); d += `M${x - w} 55L${x - w * 0.6} ${dl}A${w} ${w * 1.3} 0 1 0 ${x + w * 0.6} ${dl}L${x + w} 55Z`; } // zacieki
        s.innerHTML = `<g fill="${ciemny}" opacity="${przezroczysta ? 0.3 : 1}">${osobno(d + wypustki(50, 45, 31))}</g><path d="${kleks(41, 34, 9)}" fill="${jasny}" opacity=".45"/>${przezroczysta ? `<path d="${brzeg}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".5"/>` : ''}`;
        Object.assign(s.style, { width: `${rozmiar}vmin`, height: `${rozmiar}vmin`, left: `calc(${los(14, 82)}% - ${rozmiar / 2}vmin)`, top: `calc(${los(14, 72)}% - ${rozmiar / 2}vmin)` });
        s.style.setProperty('--kat', `${los(-14, 14)}deg`); s.style.setProperty('--czas', `${los(4, 5.6)}s`);
        s.addEventListener('animationend', () => s.remove()); warstwa.append(s);
        while (warstwa.children.length > NAJWIECEJ) warstwa.firstChild.remove();
      }
    },
    wyczysc() { warstwa.replaceChildren(); },
  };
}
