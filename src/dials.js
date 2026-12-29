// Dials: every car has its own style. Revs, gear and the toy's real speed in cm/s.
const SZCZYT = [24, 45, 68, 108];  // speed (cm/s) at 8 thousand revs in successive gears
const JALOWE = 0.9, W_GORE = 7.4, W_DOL = 3.6, CZERWONE = 7, MAKS_V = 120; // thousands of revs per minute, end of the speed scale in cm/s

// Round scale: centre (x, y), angles in degrees (0 = straight up) and the largest value.
function skala(x, y, od, ile, maks) {
  const kat = (w) => od + (Math.min(maks, w) / maks) * ile;
  const punkt = (w, r) => { const k = (kat(w) * Math.PI) / 180; return [+(x + Math.sin(k) * r).toFixed(1), +(y - Math.cos(k) * r).toFixed(1)]; };
  return {
    kat, punkt,
    luk: (a, b, r, klasa) => `<path class="${klasa}" d="M${punkt(a, r)}A${r} ${r} 0 ${Math.abs(kat(b) - kat(a)) > 180 ? 1 : 0} ${ile > 0 ? 1 : 0} ${punkt(b, r)}"/>`,
    kreski: (co, r0, r1, klasa, a = 0, b = maks) => { let t = ''; for (let w = a; w <= b + 1e-6; w += co) t += `<path class="${klasa}" d="M${punkt(w, r0)}L${punkt(w, r1)}"/>`; return t; },
    liczby: (co, r, klasa, dy = 5) => { let t = ''; for (let w = 0; w <= maks; w += co) { const [px, py] = punkt(w, r); t += `<text class="${klasa}" x="${px}" y="${(py + dy).toFixed(1)}">${w}</text>`; } return t; },
    igla: (id, dl, gr) => `<path class="igla" data-id="${id}" data-xy="${x} ${y}" d="M${x - gr} ${y + dl * 0.16}L${x - gr * 0.3} ${y - dl}L${x + gr * 0.3} ${y - dl}L${x + gr} ${y + dl * 0.16}Z"/><circle cx="${x}" cy="${y}" r="${(gr * 2.5).toFixed(1)}" fill="url(#z-os)"/>`,
  };
}

// Shared materials: metal ring, shadow inside the dial and glass reflection.
const TWORZYWA = `<defs>
  <linearGradient id="z-metal" x2=".35" y2="1"><stop offset="0" stop-color="#fbfcfd"/><stop offset=".3" stop-color="#8b9299"/><stop offset=".5" stop-color="#e4e8eb"/><stop offset=".72" stop-color="#5c636a"/><stop offset="1" stop-color="#c3c9ce"/></linearGradient>
  <linearGradient id="z-czern" x2=".35" y2="1"><stop offset="0" stop-color="#62666d"/><stop offset=".35" stop-color="#1b1c20"/><stop offset=".7" stop-color="#0c0d0f"/><stop offset="1" stop-color="#3d4046"/></linearGradient>
  <radialGradient id="z-glab"><stop offset=".68" stop-color="#000" stop-opacity="0"/><stop offset=".93" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>
  <linearGradient id="z-szklo" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity=".02"/></linearGradient>
  <radialGradient id="z-os" cx=".35" cy=".3"><stop offset="0" stop-color="#aeb4ba"/><stop offset=".5" stop-color="#3a3d42"/><stop offset="1" stop-color="#0b0c0e"/></radialGradient>
</defs>`;
const okragla = (x, y, r, metal, tlo, gr = 9) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${metal})"/><circle cx="${x}" cy="${y}" r="${r - gr + 2}" fill="#050506"/><circle cx="${x}" cy="${y}" r="${r - gr}" fill="${tlo}"/>`;
const szklo = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#z-glab)"/><path class="szklo" d="M${x - r * 0.86} ${y - r * 0.2}A${r * 0.88} ${r * 0.88} 0 0 1 ${x + r * 0.86} ${y - r * 0.2}Q${x} ${y - r * 0.52} ${x - r * 0.86} ${y - r * 0.2}Z"/>`;

// Sports car: a black racing dial, a glowing rev arc, digital speed and shift lights.
function sportowe() {
  const o = skala(0, 8, -135, 225, 8);
  let lampki = ''; for (let i = 0; i < 7; i++) lampki += `<circle class="lampka l${i}" cx="${-39 + i * 13}" cy="${-92 - 7 * Math.cos((i - 3) * 0.42)}" r="4.6"/>`;
  return {
    okno: '-106 -110 212 218',
    svg: `<defs><radialGradient id="z-karbon"><stop offset="0" stop-color="#2d2f35"/><stop offset="1" stop-color="#0a0b0d"/></radialGradient></defs>${okragla(0, 8, 98, 'z-czern', 'url(#z-karbon)', 8)}<circle class="obrecz" cy="8" r="90"/>${lampki}
      ${o.luk(0, 8, 77, 'tor')}${o.luk(CZERWONE, 8, 77, 'czerwone')}<g class="postep">${o.luk(0, 8, 77, 'lico')}</g>${o.kreski(0.5, 65, 69, 'skala')}${o.kreski(1, 62, 69, 'gruba')}${o.liczby(1, 51, 'cyfra')}
      <path class="igla" data-id="obroty" data-xy="0 8" d="M-3.4 -33L-1 -80L1 -80L3.4 -33Z"/>
      <text class="duza" data-id="cm" y="22"></text><text class="mala" y="37">cm/s</text>${szklo(0, 8, 90)}<rect class="pole" x="32" y="46" width="42" height="44" rx="8"/><path class="szklo" d="M36 50H70V66H36Z"/><text class="bieg" data-id="bieg" x="53" y="80"></text>`,
    igly: { obroty: (s) => o.kat(s.obroty) }, postep: true, klasa: (s) => (s.obroty > 7 ? 'sw7' : s.obroty > 4 ? `sw${Math.floor((s.obroty - 4) * 2.2) + 1}` : ''),
  };
}

// Van: an old cream dial in chrome. The large needle shows speed, the small one revs.
function van(tlo = ['#fff8e4', '#e9d7ab']) {
  const v = skala(0, 0, -130, 260, MAKS_V), o = skala(0, 47, -100, 200, 8);
  return {
    okno: '-106 -106 212 212',
    svg: `<defs><radialGradient id="z-krem"><stop offset=".3" stop-color="${tlo[0]}"/><stop offset="1" stop-color="${tlo[1]}"/></radialGradient></defs>${okragla(0, 0, 103, 'z-metal', 'url(#z-krem)', 11)}<circle class="pierscien" r="60"/>
      ${v.luk(0, MAKS_V, 87, 'cienka')}${v.luk(95, MAKS_V, 83, 'czerwone')}${v.kreski(5, 80, 87, 'skala')}${v.kreski(20, 73, 87, 'gruba')}${v.liczby(20, 60, 'cyfra', 6)}<text class="mala" y="-25">cm/s</text>
      <circle cy="47" r="29" fill="url(#z-metal)"/><circle class="maly" cy="47" r="26"/>${o.kreski(1, 18, 23, 'cienka')}${o.luk(CZERWONE, 8, 21, 'czerwone')}<text class="drobna" y="67">obr.</text>${o.igla('obroty', 19, 1.7)}
      <rect class="okienko" x="-52" y="4" width="22" height="24" rx="3"/><text class="bieg" data-id="bieg" x="-41" y="23"></text>${v.igla('predkosc', 78, 3.4)}${szklo(0, 0, 92)}`,
    igly: { predkosc: (s) => v.kat(s.v), obroty: (s) => o.kat(s.obroty) },
  };
}

// Off-roader: a thick screwed frame, an amber display and rev bars.
function terenowka(rama = ['#7d8560', '#4b5038', '#2e3223']) {
  let slupki = ''; for (let i = 0; i < 16; i++) { const h = 13 + i * 1.7; slupki += `<rect class="slupek${i >= 14 ? ' ostatni' : ''}" x="${-80 + i * 10.1}" y="${-32 - h}" width="7.6" height="${h}" rx="1.4"/>`; }
  let opisy = '', linie = ''; for (let i = 0; i <= 8; i += 2) opisy += `<text class="drobna" x="${-79 + i * 19.8}" y="-20">${i}</text>`; for (let y = -74; y < 76; y += 3) linie += `M-88 ${y}H88`;
  const sruby = [[-94, -80], [94, -80], [-94, 80], [94, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="url(#z-metal)" stroke="#22241a"/><path class="naciecie" d="M${x - 3.6} ${y - 2.4}L${x + 3.6} ${y + 2.4}"/>`).join('');
  return {
    okno: '-108 -94 216 188',
    svg: `<defs><linearGradient id="z-oliwka" x2=".3" y2="1"><stop offset="0" stop-color="${rama[0]}"/><stop offset=".4" stop-color="${rama[1]}"/><stop offset="1" stop-color="${rama[2]}"/></linearGradient><radialGradient id="z-bursztyn"><stop offset="0" stop-color="#3b2806"/><stop offset="1" stop-color="#150e03"/></radialGradient></defs>
      <rect x="-106" y="-92" width="212" height="184" rx="24" fill="url(#z-oliwka)" stroke="#1d2015" stroke-width="2.5"/>${sruby}<rect x="-92" y="-80" width="184" height="160" rx="13" fill="#0a0b07"/><rect x="-88" y="-76" width="176" height="152" rx="10" fill="url(#z-bursztyn)"/>${slupki}${opisy}<path class="kreska" d="M-80 -12H80"/>
      <text class="cien" x="20" y="48">888</text><text class="duza" data-id="cm" x="20" y="48"></text><text class="mala" x="24" y="66">cm/s</text><text class="drobna" x="-68" y="2">BIEG</text><text class="bieg" data-id="bieg" x="-68" y="38"></text><path class="linie" d="${linie}"/><path class="szklo" d="M-88 -66Q-88 -76 -78 -76H78Q88 -76 88 -66V-40Q0 -20 -88 -32Z"/>`,
    slupki: 16, igly: {},
  };
}

// Estate: two dials in chrome tubes, revs on the left, speed on the right and the gear between them.
function osobowka() {
  const o = skala(-64, 0, -130, 260, 8), v = skala(64, 0, -130, 260, MAKS_V);
  return {
    okno: '-134 -72 268 144',
    svg: `<defs><radialGradient id="z-granat"><stop offset="0" stop-color="#1d3550"/><stop offset="1" stop-color="#0a0f17"/></radialGradient></defs><rect x="-60" y="-40" width="120" height="92" rx="16" fill="url(#z-czern)"/>${okragla(-64, 0, 69, 'z-metal', 'url(#z-granat)', 8)}${okragla(64, 0, 69, 'z-metal', 'url(#z-granat)', 8)}
      ${o.luk(0, 8, 56, 'tor')}${o.kreski(0.5, 50, 54, 'skala')}${o.kreski(1, 46, 54, 'gruba')}${o.luk(CZERWONE, 8, 56, 'czerwone')}${o.liczby(1, 37, 'cyfra', 4)}${v.luk(0, MAKS_V, 56, 'tor')}${v.kreski(10, 50, 54, 'skala')}${v.kreski(20, 46, 54, 'gruba')}${v.liczby(20, 34, 'cyfra', 4)}
      <text class="drobna" x="-64" y="31">×1000 obr.</text><text class="drobna" x="64" y="31">cm/s</text>${o.igla('obroty', 48, 2.2)}${v.igla('predkosc', 48, 2.2)}${szklo(-64, 0, 61)}${szklo(64, 0, 61)}
      <rect x="-15" y="29" width="30" height="31" rx="6" fill="#05080c" stroke="#7f8a95" stroke-width="1.5"/><text class="bieg" data-id="bieg" x="0" y="53"></text>`,
    igly: { obroty: (s) => o.kat(s.obroty), predkosc: (s) => v.kat(s.v) },
  };
}

// Compact: a rally rev counter with a white face, a large gear field and a green speed display.
function kompakt() {
  const o = skala(0, 0, -120, 240, 8), sruby = [0, 1, 2, 3, 4, 5].map((i) => { const a = i * Math.PI / 3 + 0.52; return `<circle cx="${(98 * Math.sin(a)).toFixed(1)}" cy="${(-98 * Math.cos(a)).toFixed(1)}" r="2.8" fill="url(#z-metal)"/>`; }).join('');
  return {
    okno: '-106 -106 212 212',
    svg: `<defs><radialGradient id="z-biel"><stop offset=".4" stop-color="#ffffff"/><stop offset="1" stop-color="#dcd9cd"/></radialGradient></defs>${okragla(0, 0, 104, 'z-czern', 'url(#z-biel)', 13)}${sruby}${o.luk(5.5, CZERWONE, 80, 'zolte')}${o.luk(CZERWONE, 8, 80, 'czerwone')}${o.kreski(0.25, 79, 86, 'skala')}${o.kreski(1, 71, 86, 'gruba')}${o.liczby(1, 57, 'cyfra', 8)}
      <text class="podpis" y="-24">MM84 RALLY</text><rect class="ekran" x="-42" y="28" width="84" height="36" rx="5"/><text class="duza" data-id="cm" x="14" y="57"></text><text class="drobna jedn" x="28" y="56">cm/s</text>
      ${o.igla('obroty', 76, 3.4)}${szklo(0, 0, 91)}<rect class="pole" x="-16" y="68" width="32" height="31" rx="6"/><text class="bieg" data-id="bieg" y="92"></text>`,
    igly: { obroty: (s) => o.kat(s.obroty) },
  };
}

// Bus: a wide yellow dashboard with a long speedometer, a red slider and a small rev clock.
function autobus() {
  const o = skala(82, 0, -120, 240, 8), X = (v) => -112 + (Math.min(MAKS_V, v) / MAKS_V) * 128; let t = '';
  for (let v = 0; v <= MAKS_V; v += 10) t += `<path class="${v % 20 ? 'skala' : 'gruba'}" d="M${X(v).toFixed(1)} -24V${v % 20 ? -16 : -10}"/>${v % 20 ? '' : `<text class="cyfra" x="${X(v).toFixed(1)}" y="6">${v}</text>`}`;
  return {
    okno: '-134 -68 268 136',
    svg: `<defs><linearGradient id="z-szkolny" x2=".12" y2="1"><stop offset="0" stop-color="#ffe066"/><stop offset=".25" stop-color="#f7bb0c"/><stop offset="1" stop-color="#c98a00"/></linearGradient><linearGradient id="z-deska" y2="1"><stop offset="0" stop-color="#050506"/><stop offset="1" stop-color="#2a2c31"/></linearGradient></defs>
      <rect x="-132" y="-66" width="264" height="132" rx="26" fill="url(#z-szkolny)" stroke="#1b1b1b" stroke-width="3"/><rect x="-124" y="-50" width="152" height="68" rx="11" fill="url(#z-metal)"/><rect x="-121" y="-47" width="146" height="62" rx="9" fill="url(#z-deska)"/><path class="pas" d="M${X(0)} -27H${X(MAKS_V)}"/>${t}<text class="drobna" x="-48" y="-34">cm/s</text>
      <path class="igla suwak" d="M-114.4 -42H-109.6V-4L-112 0L-114.4 -4Z"/><path class="szklo" d="M-121 -38Q-121 -47 -112 -47H16Q25 -47 25 -38V-26Q-48 -16 -121 -22Z"/>
      ${okragla(82, 0, 45, 'z-metal', '#141519', 6)}${o.kreski(1, 29, 35, 'gruba')}${o.luk(CZERWONE, 8, 33, 'czerwone')}<text class="drobna" x="82" y="27">obr.</text>${o.igla('obroty', 30, 2)}${szklo(82, 0, 39)}
      <text class="drobna podpis" x="-92" y="47">BIEG</text><rect class="pole" x="-70" y="26" width="36" height="31" rx="7"/><text class="bieg" data-id="bieg" x="-52" y="49"></text><circle cx="4" cy="42" r="11" fill="url(#z-metal)"/><circle class="lampka-stop" cx="4" cy="42" r="8"/>`,
    igly: { obroty: (s) => o.kat(s.obroty) }, suwak: (s) => X(s.v) - X(0),
  };
}
// Dial of every car: [layout, its colours, additional class].
const STYLE = {
  apex: [sportowe], hauler: [van, ['#e9dcff', '#b9a0e6'], 'zegar-hauler'], wagon: [osobowka], rally: [kompakt], beast: [terenowka], madbus: [autobus],
  monster: [van, ['#d8f58a', '#86cf1a'], 'zegar-monster'], buggy: [terenowka, ['#4fd0e2', '#0f8ba1', '#07424e'], 'zegar-buggy'],
};

export function utworzObrotomierz(miejsce, auto) {
  let styl, igly, teksty, slupki, suwak, stop, postep, dlugosc = 0, bieg = 0, obroty = JALOWE, v = 0;
  function zmien(nowe) {
    const [uklad, barwy, klasa = ''] = STYLE[nowe]; styl = uklad(barwy); miejsce.className = `zegar-${uklad.name} ${klasa}`;
    miejsce.innerHTML = `<svg viewBox="${styl.okno}" aria-hidden="true">${TWORZYWA}${styl.svg}</svg>`;
    igly = [...miejsce.querySelectorAll('[data-xy]')].map((el) => [el, el.dataset.xy, styl.igly[el.dataset.id]]);
    suwak = miejsce.querySelector('.suwak'); postep = miejsce.querySelector('.postep path'); if (postep) { dlugosc = postep.getTotalLength(); postep.setAttribute('stroke-dasharray', dlugosc); } stop = miejsce.querySelector('.lampka-stop');
    teksty = Object.fromEntries([...miejsce.querySelectorAll('text[data-id]')].map((el) => [el.dataset.id, el])); slupki = [...miejsce.querySelectorAll('.slupek')];
  }
  const wpisz = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
  zmien(auto);

  return {
    zmien,
    aktualizuj(p, wejscie, dt) {
      const teraz = p.upadek ? 0 : Math.abs(p.predkosc), wstecz = p.predkosc < -1;
      const obr = () => JALOWE + (teraz / SZCZYT[bieg]) * (8 - JALOWE);
      if (wstecz) bieg = 0;
      while (bieg < 3 && !wstecz && obr() > W_GORE) bieg++;
      while (bieg > 0 && obr() < W_DOL) bieg--;
      // Wheels without grip (oil, flight) spin freely and the engine howls.
      let cel = (p.olej > 0 || p.wLocie) && wejscie.gaz ? 7.6 : obr();
      if (wejscie.gaz && !p.upadek) cel = Math.max(cel, 2.2);
      obroty += (Math.min(8, cel) - obroty) * (1 - Math.exp(-14 * dt)); v += (teraz - v) * (1 - Math.exp(-12 * dt));
      const s = { obroty, v };
      for (const [el, xy, kat] of igly) el.setAttribute('transform', `rotate(${kat(s).toFixed(1)} ${xy})`);
      if (suwak) suwak.setAttribute('transform', `translate(${styl.suwak(s).toFixed(1)})`);
      if (postep) postep.setAttribute('stroke-dashoffset', (dlugosc * (1 - obroty / 8)).toFixed(1));
      if (stop) stop.classList.toggle('pali', wejscie.hamulec > 0); // brake light indicator in the bus
      slupki.forEach((el, i) => el.classList.toggle('pali', obroty >= (i + 0.5) / 2));
      if (styl.klasa) { const k = `zegar-sportowe ${styl.klasa(s)}`; if (miejsce.className !== k) miejsce.className = k; }
      wpisz(teksty.bieg, wstecz ? 'R' : String(bieg + 1)); wpisz(teksty.cm, String(Math.round(teraz)));
    },
    stan: () => ({ bieg: bieg + 1, obroty }),
  };
}
