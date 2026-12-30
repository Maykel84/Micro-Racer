// A memory limit for the pictures of a track on a phone. Every track goes through it when it is built, also the ones added in the future,
// so a new track with too many or too large pictures gets smaller ones by itself instead of closing the page on a weaker phone.
import { LEKKO, STOPIEN } from './device.js';

const MB = 1e6;
export const LIMIT = [110, 70, 40][STOPIEN] * MB; // pictures of the track and the cars together
export const LIMIT_KSZTALTOW = 60 * MB;           // shapes are only measured, tests/phoneMemory.js reports a track above this
const NAJMNIEJSZY = 128;
const waga = (o) => o.width * o.height * 4 * 4 / 3; // four bytes per pixel and a third more for the smaller copies
const wagaZrodla = (z, t) => [...t][0].userData.bajty ?? waga(z.data); // a car empties its canvas after sending it to the graphics card

function zbierz(scena) {
  const obrazy = new Map(), ksztalty = new Set();
  const dodaj = (t) => { if (!t?.isTexture || t.isRenderTargetTexture || !(t.image?.width || t.userData.bajty) || t.isDataTexture || t.isData3DTexture) return; const z = t.source; if (!obrazy.has(z)) obrazy.set(z, new Set()); obrazy.get(z).add(t); };
  scena.traverse((o) => {
    if (o.geometry) for (const a of [o.geometry.index, ...Object.values(o.geometry.attributes)]) if (a) ksztalty.add(a);
    for (const m of [o.material ?? []].flat()) { for (const w of Object.values(m)) dodaj(w); for (const u of [...Object.values(m.uniforms ?? {}), m.userData?.barwa, m.userData?.cechy]) dodaj(u?.value); }
  });
  return { obrazy, ksztalty };
}
const suma = (obrazy) => [...obrazy].reduce((s, [z, t]) => s + wagaZrodla(z, t), 0);

export function zmierz(scena) {
  const { obrazy, ksztalty } = zbierz(scena);
  const bajty = (a) => (a.isInterleavedBufferAttribute ? 0 : a.count * a.itemSize * (a.normalized || !(a.array instanceof Float32Array) ? 2 : 4));
  return { obrazy: suma(obrazy), ile: obrazy.size, ksztalty: [...ksztalty].reduce((s, a) => s + bajty(a), 0) };
}

// Halves the largest photographs until everything fits. Pictures drawn in code are left alone, because some of them change during a race.
export function zmiescWLimicie(scena) {
  if (!LEKKO) return 0;
  const { obrazy } = zbierz(scena); let razem = suma(obrazy), ile = 0;
  const zdjecia = [...obrazy.keys()].filter((z) => !(z.data instanceof HTMLCanvasElement) || z.data.zdjecie);
  while (razem > LIMIT) {
    const z = zdjecia.reduce((a, b) => (!a || waga(b.data) > waga(a.data) ? b : a), null); if (!z || Math.min(z.data.width, z.data.height) / 2 < NAJMNIEJSZY) break;
    const stary = z.data, k = Object.assign(document.createElement('canvas'), { zdjecie: true, width: Math.round(stary.width / 2), height: Math.round(stary.height / 2) });
    k.getContext('2d', { willReadFrequently: true }).drawImage(stary, 0, 0, k.width, k.height);
    razem += waga(k) - waga(stary); ile++;
    for (const t of obrazy.get(z)) t.dispose(); // its size changes, so the graphics card needs a new one
    z.data = k; stary.close?.(); for (const t of obrazy.get(z)) t.needsUpdate = true;
  }
  return ile;
}
