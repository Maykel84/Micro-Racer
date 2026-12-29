// Particles and clouds: dust, splashes, crumbs from under the wheels.
import * as THREE from './three.js';

const ILE = 220, ILE_CHMUR = 56;
const BARWY = { piasek: ['#e9bd72', '#fff0c4', '#c48f48'], okruchy: ['#c98a45', '#e6bd80'], cukier: ['#ffffff'], maka: ['#fffaf0'], ciastko: ['#c98a45', '#e6bd80', '#a8642c'], sol: ['#ffffff', '#e8e8ea'], woda: ['#cfe6ee', '#ffffff'], mleko: ['#fffdf6'], kakao: ['#5b2f17', '#7a4526'], sos: ['#b82a12', '#d8502c'], zupa: ['#7fa02c', '#a5c04a'], olej: ['#c88a10', '#e0a828'], szampon: ['#e86fb0', '#ffd3ea', '#ffffff'], mydliny: ['#ffffff', '#e4f4fa'], zel: ['#3fb8d8', '#a8e4f2'], odzywka: ['#fff2dc', '#f3d9b0'], recznik: ['#f0b323'], pasta: ['#ffffff', '#5fc6e8'], papier: ['#f6b9cd', '#fbd9e4'],
  liscie: ['#5d8f3e', '#d9a02e', '#c4553a'], fredzle: ['#ece4d6', '#e0a72e'], puzzle: ['#5fb0e6', '#ffc40c', '#d6352b'], szybka: ['#e4f4fa', '#ffffff'], wosk: ['#fff3dc', '#e58fa2'], woskTwardy: ['#fff3dc'], magnezja: ['#ffffff', '#eef0f2'] };
const los = (a, b) => a + (b - a) * Math.random();

export function utworzEfekty(scena) {
  const bryly = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness: 0.35 }), ILE);
  bryly.frustumCulled = false; bryly.castShadow = false;
  const drobiny = Array.from({ length: ILE }, () => ({ zycie: 0 })), o = new THREE.Object3D(), barwa = new THREE.Color();
  for (let i = 0; i < ILE; i++) { bryly.setColorAt(i, barwa.set('#fff')); }
  let nr = 0;
  scena.add(bryly);

  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), x = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const k = i * 2.4, d = 30 * Math.sqrt(i / 26), px = 64 + Math.cos(k) * d, py = 64 + Math.sin(k) * d, g = x.createRadialGradient(px, py, 0, px, py, 30); g.addColorStop(0, 'rgb(255 255 255 / .34)'); g.addColorStop(1, 'rgb(255 255 255 / 0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  const tex = new THREE.CanvasTexture(c);
  const chmury = Array.from({ length: ILE_CHMUR }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.renderOrder = 200; scena.add(s); return { s, zycie: 0 }; });
  let nrCh = 0;

  const kregi = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f4fcff', transparent: true, depthWrite: false })); m.visible = false; m.renderOrder = 190; scena.add(m); return { m, t: 9 }; });

  function drobina(px, py, pz, vx, vy, vz, r, kolor, zycie = 0.9, dno = 0) {
    const i = nr; nr = (nr + 1) % ILE;
    drobiny[i] = { px, py, pz, vx, vy, vz, r, zycie, dno }; bryly.setColorAt(i, barwa.set(kolor)); bryly.instanceColor.needsUpdate = true;
  }
  function chmura(px, py, pz, vx, vy, vz, r, rosnie, zycie, kolor = '#d9cfc2', moc = 0.8, wiek = 0) {
    const e = chmury[nrCh]; nrCh = (nrCh + 1) % ILE_CHMUR;
    Object.assign(e, { px, py, pz, vx, vy, vz, r, rosnie, zycie, cale: zycie + wiek, moc });
    e.s.material.color.set(kolor); e.s.material.rotation = los(0, 6); e.s.visible = true;
  }

  return {
    spodKol(p, typ) { // what the rear wheels throw up
      const v = Math.hypot(p.vx, p.vz); if (v < 12) return;
      if ((typ === 'maka' || typ === 'magnezja') && Math.random() < 0.6) chmura(p.x - Math.sin(p.kat) * 2.6, p.y + 0.9, p.z - Math.cos(p.kat) * 2.6, p.vx * 0.2 + los(-5, 5), los(4, 9), p.vz * 0.2 + los(-5, 5), 1.6, 8, 0.9, '#fffaf0', 0.5);
      const barwy = BARWY[typ], plyn = typ === 'woda' || typ === 'mleko' || typ === 'olej' || typ === 'kakao' || typ === 'szampon' || typ === 'mydliny';
      for (const s of [1, -1]) if (Math.random() < 0.55) {
        const bx = p.x - Math.sin(p.kat) * 2.4 + Math.cos(p.kat) * 1.5 * s, bz = p.z - Math.cos(p.kat) * 2.4 - Math.sin(p.kat) * 1.5 * s;
        const pi = typ === 'piasek', w = pi ? 0.1 : 0.35, od = pi ? 14 : 0, a = Math.sin(p.kat), b = Math.cos(p.kat); // sand sprays behind the car and to the sides, never onto the roof
        drobina(bx, p.y + 0.3, bz, p.vx * w - a * od + b * od * 0.8 * s + los(-9, 9) * (pi ? 0.3 : 1), los(10, plyn ? 32 : 26), p.vz * w - b * od - a * od * 0.8 * s + los(-9, 9) * (pi ? 0.3 : 1), los(0.07, plyn ? 0.2 : 0.17), barwy[Math.floor(Math.random() * barwy.length)], 0.7, p.y);
      }
    },
    dym(p) { // tyre smoke under the handbrake
      if (Math.random() > 0.5) return;
      const s = Math.random() < 0.5 ? 1 : -1;
      chmura(p.x - Math.sin(p.kat) * 2.3 + Math.cos(p.kat) * 1.5 * s, p.y + 0.5, p.z - Math.cos(p.kat) * 2.3 - Math.sin(p.kat) * 1.5 * s, p.vx * 0.15, 3, p.vz * 0.15, 0.9, 5, 0.6, '#efece8', 0.22);
    },
    rozbryzg(plama, r) {
      const b = BARWY[plama.typ], k = r.kierunek;
      if (plama.zrodlo) { // the liquid gushes one way: first a solid wave, then single drops
        const h = r.typ === 'szklanka' ? 7 : 5;
        for (let i = 0; i < 70; i++) { const rzut = i / 70, a = k + los(-0.16, 0.16) + los(-0.45, 0.45) * rzut, v = los(22, 40) + 42 * rzut * Math.random(); drobina(r.x + Math.sin(k) * 2.4 + los(-1, 1), r.y + h * los(0.6, 1), r.z + Math.cos(k) * 2.4 + los(-1, 1), Math.sin(a) * v, los(2, 16) + 22 * rzut * Math.random(), Math.cos(a) * v, los(0.45, 0.6) - 0.38 * rzut, b[i % b.length], 0.75, r.y); }
        return;
      }
      for (let i = 0; i < (r.typ === 'herbatnik' ? 26 : 46); i++) {
        const a = k + los(-0.8, 0.8), v = los(12, r.typ === 'herbatnik' ? 34 : 75), kx = r.typ === 'herbatnik' ? Math.random() * 6.3 : a;
        drobina(r.x + los(-1.5, 1.5), r.y + los(0.4, r.typ === 'herbatnik' ? 0.6 : 6), r.z + los(-1.5, 1.5), Math.sin(kx) * v, los(14, 46), Math.cos(kx) * v, los(0.09, plama.typ === 'sol' ? 0.14 : 0.23), b[Math.floor(Math.random() * b.length)], 1.1, r.y);
      }
    },
    zderzenie({ x, y, z, sila }) { // sparks and a puff where the cars touched
      const ile = Math.min(26, Math.round(sila / 2.5)); for (let i = 0; i < ile; i++) { const a = Math.random() * 6.3, v = los(20, 40 + sila * 0.6); drobina(x, y + 1.3, z, Math.sin(a) * v, los(14, 52), Math.cos(a) * v, los(0.06, 0.15), ['#fff3b0', '#ffc93c', '#ff8a28', '#ffffff'][i % 4], 0.55, y); }
      for (let i = 0; i < 4; i++) { const a = i * 1.6; chmura(x + Math.sin(a), y + 1, z + Math.cos(a), Math.sin(a) * 10, 6, Math.cos(a) * 10, 1.1, 6, 0.45, '#efe9df', 0.45); }
    },
    ladowanie(p) { for (let i = 0; i < 7; i++) { const a = i * 0.9; chmura(p.x + Math.sin(a) * 2, p.y + 0.4, p.z + Math.cos(a) * 2, p.vx * 0.3 + Math.sin(a) * 9, 3, p.vz * 0.3 + Math.cos(a) * 9, 1, 7, 0.6, '#eadfce', 0.4); } },
    podloga(px, py, pz, vx, vz) { // a large cloud after hitting the floor
      // Puffs that are dense from the first frame hide the spot where the car vanishes.
      for (let i = 0; i < 9; i++) { const a = i * 0.7; chmura(px + Math.sin(a) * (i ? 2.6 : 0), py + los(1.5, 4.5), pz + Math.cos(a) * (i ? 2.6 : 0), Math.sin(a) * 5, los(3, 9), Math.cos(a) * 5, los(9, 12), 13, 0.9, i % 2 ? '#d8d2ca' : '#bfb8af', 1, 0.09); }
      for (let i = 0; i < 30; i++) { const a = (i / 30) * 12.6 + los(-0.2, 0.2), v = i < 18 ? los(16, 34) : los(2, 10); chmura(px + Math.sin(a), py + los(4, 7), pz + Math.cos(a), Math.sin(a) * v + vx * 0.5, i < 18 ? los(1, 6) : los(10, 24), Math.cos(a) * v + vz * 0.5, los(6, 10), los(14, 26), los(1.2, 2.1), i % 3 ? '#fffaf2' : '#cfc0ad', 1); }
      for (let i = 0; i < 30; i++) { const a = Math.random() * 6.3, v = los(15, 60); drobina(px, py + 0.5, pz, Math.sin(a) * v, los(25, 75), Math.cos(a) * v, los(0.1, 0.3), '#cbb9a2', 1.4, py); }
    },
    ochlapanie(z) { if (z.x === undefined) return; const b = BARWY[z.plyn]; for (let i = 0; i < 16; i++) { const a = Math.random() * 6.3, v = los(10, 34); drobina(z.x, z.y + 0.4, z.z, Math.sin(a) * v, los(12, 40), Math.cos(a) * v, los(0.1, 0.28), b[i % b.length], 0.7, z.y - 2); } },
    strzepy({ x, z, y }) { for (let i = 0; i < 34; i++) { const a = Math.random() * 6.3, v = los(8, 40); drobina(x + los(-8, 8), y + 0.4, z + los(-5, 5), Math.sin(a) * v, los(25, 70), Math.cos(a) * v, los(0.2, 0.5), i % 3 ? '#f6b9cd' : '#fbd9e4', 1.3, y); } },
    bas({ x, y, z, mocny }) { // gust from the speaker towards the track
      for (let i = 0; i < (mocny ? 16 : 9); i++) { const a = los(-0.7, 0.7), v = los(35, mocny ? 95 : 60); chmura(x + los(-3, 3), y + los(1, 4), z + 1, Math.sin(a) * v, los(1, 8), Math.cos(a) * v, 2, 9, los(0.4, 0.7), '#d8f1fb', mocny ? 0.5 : 0.3); }
    },
    platki({ x, y, z, kolor }) { for (let i = 0; i < 7; i++) { const a = los(0, 6.3), v = los(8, 24); drobina(x, y + 1, z, Math.sin(a) * v, los(12, 30), Math.cos(a) * v, los(0.2, 0.38), ['#e0453a', '#ffd84d', '#ffffff', '#e6639a', '#f2772f'][kolor], 1.1, y); } },
    lapa({ x, y, z }) { for (let i = 0; i < 12; i++) { const a = i * 0.52; chmura(x + Math.sin(a) * 2, y + 1.5, z + Math.cos(a) * 2, Math.sin(a) * 30, los(2, 10), Math.cos(a) * 30 - 12, 1.6, 9, 0.55, '#fff6e6', 0.65); } for (let i = 0; i < 26; i++) { const a = los(0, 6.3), v = los(15, 45); drobina(x, y + 2, z, Math.sin(a) * v, los(15, 45), Math.cos(a) * v, los(0.12, 0.3), ['#d98a45', '#f6e6cd', '#8f4a1c'][i % 3], 0.9, y - 2); } }, // dust balls and fur
    wystrzal({ x, y, z }) { for (let i = 0; i < 12; i++) { const a = i * 0.52; chmura(x + Math.sin(a) * 6, y, z + Math.cos(a) * 6, Math.sin(a) * 26, los(4, 12), Math.cos(a) * 26, 2.5, 9, 0.6, '#eef3f5', 0.55); } },
    kropla(z) { const b = BARWY[z.plyn]; for (let i = 0; i < 4; i++) { const a = Math.random() * 6.3; drobina(z.x, z.y + 0.3, z.z, Math.sin(a) * 13, los(10, 22), Math.cos(a) * 13, los(0.08, 0.16), b[i % b.length], 0.4, z.y); } },
    topienie(p, sila) { // black smoke from under the wheels on the hob
      if (Math.random() > sila) return; const s = Math.random() < 0.5 ? 1 : -1, t = Math.random() < 0.5 ? 2.3 : -2.3;
      chmura(p.x + Math.sin(p.kat) * t + Math.cos(p.kat) * 1.5 * s, p.y + 0.8, p.z + Math.cos(p.kat) * t - Math.sin(p.kat) * 1.5 * s, los(-3, 3), los(11, 19), los(-3, 3), 1.2, 7, los(0.7, 1.1), Math.random() < 0.6 ? '#3a3735' : '#6e6a66', 0.55);
    },
    plusk(px, py, pz) { // falling into water: a crown of drops, foam and ripples
      for (let i = 0; i < 130; i++) { const a = Math.random() * 6.3, srodek = i < 40, v = srodek ? los(0, 12) : los(18, 44); drobina(px + Math.sin(a) * (srodek ? 0.6 : 2.4), py + 0.4, pz + Math.cos(a) * (srodek ? 0.6 : 2.4), Math.sin(a) * v, srodek ? los(70, 125) : los(45, 85), Math.cos(a) * v, los(0.14, srodek ? 0.55 : 0.4), i % 3 ? '#9fd3e8' : '#ffffff', 1.5, py - 1); }
      for (let i = 0; i < 16; i++) { const a = i * 0.4, b = i % 2; chmura(px + Math.sin(a) * (b ? 2.5 : 0.5), py + los(0.8, 3), pz + Math.cos(a) * (b ? 2.5 : 0.5), Math.sin(a) * 14 * b, b ? 7 : los(16, 34), Math.cos(a) * 14 * b, los(4, 7), 7, los(0.45, 0.8), i % 3 ? '#e4f4fa' : '#a9d6e8', 0.85, 0.05); }
      kregi.forEach((k, i) => { k.m.position.set(px, py + 0.12 + i * 0.03, pz); k.t = -i * 0.16; });
    },
    aktualizuj(dt) {
      for (const k of kregi) { k.t += dt; const t = k.t / 1.5; k.m.visible = t > 0 && t < 1; if (k.m.visible) { k.m.scale.setScalar(2 + 24 * Math.sqrt(t)); k.m.material.opacity = 0.75 * (1 - t); } }

      drobiny.forEach((d, i) => {
        if (d.zycie > 0) {
          d.zycie -= dt; d.vy -= 180 * dt; d.px += d.vx * dt; d.py += d.vy * dt; d.pz += d.vz * dt;
          if (d.py < d.dno + d.r) { d.py = d.dno + d.r; d.vy *= -0.25; d.vx *= 0.6; d.vz *= 0.6; }
          o.position.set(d.px, d.py, d.pz); o.scale.setScalar(d.zycie > 0 ? d.r * Math.min(1, d.zycie * 6) : 0);
        } else o.scale.setScalar(0);
        o.updateMatrix(); bryly.setMatrixAt(i, o.matrix);
      });
      bryly.instanceMatrix.needsUpdate = true;
      for (const e of chmury) {
        if (e.zycie <= 0) { e.s.visible = false; continue; }
        e.zycie -= dt; const t = 1 - Math.max(0, e.zycie) / e.cale, h = Math.exp(-2.2 * dt);
        e.vx *= h; e.vy *= h; e.vz *= h; e.px += e.vx * dt; e.py += e.vy * dt; e.pz += e.vz * dt;
        e.s.position.set(e.px, e.py, e.pz); e.s.scale.setScalar(e.r + e.rosnie * Math.sqrt(t)); e.s.material.opacity = e.moc * Math.min(1, t * 12) * (1 - t) ** 1.3;
      }
    },
  };
}
