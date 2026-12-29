// Computes the ambient light of a track and saves assets/lighting/<file>.bin.gz.
// Usage: PLAYWRIGHT=<module path> BVH=<path to index.module.js of three-mesh-bvh> node tools/bake-light.js kuchnia http://localhost:8000
// Rays leave every grid point in all directions. A hit returns sunlight and what the previous pass computed,
// so in the second and third pass light bounces between the walls.
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright'), [plansza = 'kuchnia', adres = 'http://localhost:8000', KROK = '6', PROMIENI = '96'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 200, height: 120 } });
p.on('console', (m) => /ReadPixels|GPU stall/.test(m.text()) || console.log(m.text())); p.on('pageerror', (e) => console.log('FAIL', e.stack));
await p.route('**/bvh.js', (r) => r.fulfill({ contentType: 'text/javascript', body: readFileSync(process.env.BVH, 'utf8') }));
await p.goto(`${adres}/?test&tor=${plansza}`); await p.waitForFunction("window.test && document.getElementById('ladowanie').classList.contains('gotowe')", null, { timeout: 120000 });
const wynik = await p.evaluate(async ({ krok, promieni }) => {
  const THREE = await import('three'), { MeshBVH } = await import('/bvh.js'), { TOR, PODLOGA } = await import('/src/track.js');
  let scena = test.autko; while (scena.parent) scena = scena.parent; scena.updateMatrixWorld(true);
  // --- Shapes: opaque, fixed furniture and objects. Every triangle has the average colour of its material.
  const plotno = Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d', { willReadFrequently: true }), srednie = new Map();
  const srednia = (m) => { if (!srednie.has(m)) { const k = m.color.clone(); if (m.map?.image) { plotno.clearRect(0, 0, 8, 8); plotno.drawImage(m.map.image, 0, 0, 8, 8); const d = plotno.getImageData(0, 0, 8, 8).data, s = new THREE.Color(0, 0, 0), c = new THREE.Color(); for (let i = 0; i < 256; i += 4) s.add(c.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, THREE.SRGBColorSpace)); k.multiply(s.multiplyScalar(1 / 64)); } if (m.metalness > 0.5) k.multiplyScalar(0.6); srednie.set(m, k); } return srednie.get(m); };
  const poz = [], barwy = [], cien = []; const v = new THREE.Vector3(), M = new THREE.Matrix4(), I = new THREE.Matrix4();
  scena.traverse((o) => {
    if (!o.isMesh || !o.visible) return; let r = o, stale = false; while (r) { stale ||= !!r.userData.stale; if (!r.visible) return; r = r.parent; } if (!stale) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (!mat.color || (mat.transparent && mat.opacity < 0.9) || mat.transmission > 0) return;
    const k = srednia(mat), a = o.geometry.attributes.position, idx = o.geometry.index;
    for (let n = 0; n < (o.isInstancedMesh ? o.count : 1); n++) {
      M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(n, I); M.multiply(I); }
      const ile = idx ? idx.count : a.count; for (let i = 0; i < ile; i++) { v.fromBufferAttribute(a, idx ? idx.getX(i) : i).applyMatrix4(M); poz.push(v.x, v.y, v.z); if (i % 3 === 2) { barwy.push(k.r, k.g, k.b); cien.push(o.castShadow ? 1 : 0); } }
    }
  });
  const geo = (w) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(w), 3)); g.setIndex(new THREE.BufferAttribute(Uint32Array.from({ length: w.length / 3 }, (_, i) => i), 1)); return g; };
  const wszystko = geo(poz), T0 = performance.now(), bvh = new MeshBVH(wszystko, { indirect: true }); // indirect: triangle numbers stay the same as in the colours
  const rzuca = []; for (let i = 0; i < cien.length; i++) if (cien[i]) for (let j = 0; j < 9; j++) rzuca.push(poz[i * 9 + j]); const bvhCien = new MeshBVH(geo(rzuca));
  console.log(`triangles ${cien.length}, preparation ${Math.round(performance.now() - T0)} ms`);
  // --- Sky from the panoramic photo, and the sun
  const hdr = scena.environment.image, W = hdr.width, H = hdr.height, pol = !(hdr.data instanceof Float32Array), moc = scena.environmentIntensity, obrot = scena.environmentRotation.y, niebo = [0, 0, 0];
  const NW = 64, NH = 32, mniej = new Float32Array(NW * NH * 3); for (let y = 0; y < NH; y++) for (let x = 0; x < NW; x++) { let n = 0; for (let j = Math.floor(y * H / NH); j < (y + 1) * H / NH; j += 2) for (let i = Math.floor(x * W / NW); i < (x + 1) * W / NW; i += 2) { for (let c = 0; c < 3; c++) { const q = hdr.data[(j * W + i) * 4 + c]; mniej[(y * NW + x) * 3 + c] += pol ? THREE.DataUtils.fromHalfFloat(q) : q; } n++; } for (let c = 0; c < 3; c++) mniej[(y * NW + x) * 3 + c] *= moc / n; }
  const zNieba = (d) => { const u = ((Math.atan2(d.z, d.x) + obrot) / (2 * Math.PI) + 1.5) % 1, w = 0.5 - Math.asin(Math.max(-1, Math.min(1, d.y))) / Math.PI, i = (Math.min(NH - 1, Math.floor(w * NH)) * NW + Math.min(NW - 1, Math.floor(u * NW))) * 3; niebo[0] = mniej[i]; niebo[1] = mniej[i + 1]; niebo[2] = mniej[i + 2]; };
  let slonce; scena.traverse((o) => { if (o.isDirectionalLight) slonce = o; }); const doSlonca = slonce.position.clone().sub(slonce.target.position).normalize(), sl = slonce.color.clone().multiplyScalar(slonce.intensity / Math.PI);
  // --- Grid of points
  const od = new THREE.Vector3(-9, PODLOGA + 1, -9), nx = Math.ceil((TOR.pokoj.x + 18) / krok) + 1, nz = Math.ceil((TOR.pokoj.z + 24) / krok) + 1, ny = Math.ceil((165 - PODLOGA) / krok), ile = nx * ny * nz;
  let L = new Float32Array(ile * 3), S = new Float32Array(ile * 3), wolne = new Float32Array(ile), dobry = new Uint8Array(ile);
  const kier = Array.from({ length: promieni }, (_, i) => { const y = 1 - (2 * i + 1) / promieni, r = Math.sqrt(1 - y * y), f = i * 2.399963; return new THREE.Vector3(Math.cos(f) * r, y, Math.sin(f) * r); });
  const promien = new THREE.Ray(), doSl = new THREE.Ray(), d = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), GORA = new THREE.Vector3(0, 1, 0), g = [0, 0, 0]; doSl.direction.copy(doSlonca);
  const zSiatki = (X, P, N) => { const f = [(P.x + N.x * krok * 0.8 - od.x) / krok, (P.y + N.y * krok * 0.8 - od.y) / krok, (P.z + N.z * krok * 0.8 - od.z) / krok], i = Math.max(0, Math.min(nx - 1, Math.round(f[0]))), j = Math.max(0, Math.min(ny - 1, Math.round(f[1]))), k = Math.max(0, Math.min(nz - 1, Math.round(f[2]))), e = ((k * ny + j) * nx + i) * 3; g[0] = X[e]; g[1] = X[e + 1]; g[2] = X[e + 2]; };
  const PRZEBIEGI = 3;
  for (let nr = 0; nr < PRZEBIEGI; nr++) {
    const t0 = performance.now(), L2 = new Float32Array(ile * 3), S2 = new Float32Array(ile * 3), licz = promieni / (nr < PRZEBIEGI - 1 ? 3 : 1) | 0;
    for (let k = 0; k < nz; k++) { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const e = (k * ny + j) * nx + i; promien.origin.set(od.x + i * krok, od.y + j * krok, od.z + k * krok); q.setFromAxisAngle(GORA, (e * 0.618 % 1) * 6.283);
      let r = 0, gg = 0, b2 = 0, tyl = 0, w = 0, sx = 0, sy = 0, sz = 0;
      for (let m = 0; m < licz; m++) {
        d.copy(kier[licz === promieni ? m : (m * 3 + e % 3) % promieni]).applyQuaternion(q); promien.direction.copy(d); const h = bvh.raycastFirst(promien, THREE.DoubleSide); let a, c, z;
        if (!h) { zNieba(d); [a, c, z] = niebo; w++; }
        else { n.copy(h.face.normal); if (n.dot(d) > 0) { if (h.distance < krok * 3) tyl++; n.negate(); } w += Math.min(1, h.distance / 45);
          zSiatki(L, h.point, n); const f = h.faceIndex * 3; let s = n.dot(doSlonca); if (s > 0) { doSl.origin.copy(h.point).addScaledVector(n, 0.05); if (bvhCien.raycastFirst(doSl, THREE.DoubleSide)) s = 0; } else s = 0;
          a = barwy[f] * (g[0] + s * sl.r); c = barwy[f + 1] * (g[1] + s * sl.g); z = barwy[f + 2] * (g[2] + s * sl.b); }
        r += a; gg += c; b2 += z; const j2 = a * 0.21 + c * 0.72 + z * 0.07; sx += d.x * j2; sy += d.y * j2; sz += d.z * j2;
      }
      const j3 = Math.max(1e-6, r * 0.21 + gg * 0.72 + b2 * 0.07); L2[e * 3] = r / licz; L2[e * 3 + 1] = gg / licz; L2[e * 3 + 2] = b2 / licz; S2[e * 3] = sx / j3; S2[e * 3 + 1] = sy / j3; S2[e * 3 + 2] = sz / j3; wolne[e] = w / licz; dobry[e] = tyl < licz * 0.3 ? 1 : 0;
    } if (k % 8 === 0) await new Promise((z) => setTimeout(z)); }
    // Points inside furniture take light from their neighbours, and at the end we smooth everything slightly to hide the grain.
    for (const wygladz of [false, false, false, ...(nr === PRZEBIEGI - 1 ? [true] : [])]) { const L0 = L2.slice(), S0 = S2.slice(), W0 = wolne.slice(), D0 = dobry.slice();
      for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const e = (k * ny + j) * nx + i; if (!wygladz && D0[e]) continue; const s = [0, 0, 0, 0, 0, 0, 0]; let w = 0;
        for (let c = -1; c <= 1; c++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const I2 = i + x, J = j + y, K = k + c; if (I2 < 0 || J < 0 || K < 0 || I2 >= nx || J >= ny || K >= nz) continue; const f = (K * ny + J) * nx + I2; if (!D0[f]) continue; const u = 1 / (1 + 1.6 * (x * x + y * y + c * c)); w += u; for (let o = 0; o < 3; o++) { s[o] += u * L0[f * 3 + o]; s[3 + o] += u * S0[f * 3 + o]; } s[6] += u * W0[f]; }
        if (w) { for (let o = 0; o < 3; o++) { L2[e * 3 + o] = s[o] / w; S2[e * 3 + o] = s[3 + o] / w; } wolne[e] = s[6] / w; dobry[e] = 1; } } }
    L = L2; S = S2; let suma = 0; for (const x of L) suma += x; console.log(`pass ${nr + 1}: ${Math.round((performance.now() - t0) / 1000)} s, average ${(suma / L.length).toFixed(3)}`);
  }
  const sort = Float32Array.from(L).sort(), skala = sort[Math.floor(sort.length * 0.999)], B = new Uint8Array(32 + ile * 8), bajt = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));
  new Float32Array(B.buffer, 0, 8).set([od.x, od.y, od.z, krok, nx, ny, nz, skala]);
  for (let e = 0; e < ile; e++) { for (let c = 0; c < 3; c++) { B[32 + e * 4 + c] = bajt(Math.sqrt(L[e * 3 + c] / skala)); B[32 + ile * 4 + e * 4 + c] = bajt(S[e * 3 + c] * 0.5 + 0.5); } B[32 + e * 4 + 3] = bajt(wolne[e]); }
  let t = ''; for (let i = 0; i < B.length; i += 8192) t += String.fromCharCode(...B.subarray(i, i + 8192)); console.log(`grid ${nx} x ${ny} x ${nz}, scale ${skala.toFixed(3)}`); return btoa(t);
}, { krok: +KROK, promieni: +PROMIENI });
const dane = Buffer.from(wynik, 'base64'); writeFileSync(new URL(`../assets/lighting/${await p.evaluate("import('/src/track.js').then((m) => m.TOR.swiatlo)")}.bin.gz`, import.meta.url), gzipSync(dane, { level: 9 })); console.log(`saved: ${Math.round(dane.length / 1024)} KB`); await b.close();
