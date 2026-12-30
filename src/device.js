// Phones and tablets get lighter files, simpler shapes and smaller textures, because they have less memory and a weaker graphics chip.
// LEKKO: the light version. STOPIEN: how much lighter still, 0 to 2. Every loading that never finished (the phone ran out of memory and closed the page)
// moves one step up, so each phone finds the best graphics it can carry. OSZCZEDNIE: step 1 or 2.
// For testing on a computer: ?lekko in the address.
import * as THREE from 'three';

const okno = typeof window !== 'undefined' && typeof matchMedia === 'function';
export const LEKKO = okno && (matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('lekko'));
const ZNAK = 'nieudane-wczytanie', pamiec = (f) => { try { return f(localStorage); } catch { return null; } };
export const STOPIEN = LEKKO ? Math.min(2, Math.max(0, +(pamiec((p) => p.getItem(ZNAK)) ?? 0) || 0)) : 0, OSZCZEDNIE = STOPIEN > 0;
export const PLOTNO = LEKKO ? [0.5, 0.35, 0.25][STOPIEN] : 1; // resolution of the images drawn in code
// Every canvas of the game comes from here. On a phone it stays in ordinary memory: each accelerated canvas takes a piece of the small graphics memory.
export function nowePlotno(width, height) { const c = Object.assign(document.createElement('canvas'), { width, height }); c.getContext('2d', { willReadFrequently: LEKKO }); return c; }
// Every loading of a track is marked before it begins and the mark is taken off when it ends. A page closed by the phone leaves the mark, closing it yourself does not.
const oznacz = (ile) => pamiec((p) => p.setItem(ZNAK, ile));
export const zaczynam = () => { if (LEKKO) { oznacz(Math.min(2, STOPIEN + 1)); od = performance.now(); } };
export const udaloSie = () => { if (LEKKO) { oznacz(STOPIEN); sesja((p) => p.removeItem(POWROT)); } }; // a phone stays with the step that worked

// The race being loaded is written down, so that after a failure the page opens it again by itself, one step lighter. Three attempts at most.
const POWROT = 'powrot', sesja = (f) => { try { return f(sessionStorage); } catch { return null; } };
const dawny = LEKKO ? sesja((p) => JSON.parse(p.getItem(POWROT) ?? 'null')) : null, prob = dawny?.prob ?? 0;
export const powrot = prob < 3 ? dawny : null; // after the third failure the title page opens instead
export function zapamietajWyscig(tor) { if (LEKKO) sesja((p) => p.setItem(POWROT, JSON.stringify({ tor, prob: (powrot ? prob : 0) + 1 }))); }
if (powrot) zapamietajWyscig(powrot.tor); else sesja((p) => p.removeItem(POWROT));
export function sprobujLzej() { if (!LEKKO || (powrot && prob >= 2) || !sesja((p) => p.getItem(POWROT))) return false; setTimeout(() => location.reload(), 1200); return true; }

// Loading report. A phone that runs out of memory closes the page without a word, so the last step is written down all the time
// and shown after the next opening. It stays in the player's browser and is not sent anywhere.
export const WERSJA = '1.2.1';
const RAPORT = 'raport-wczytywania', ZA_DLUGO = 25000; let od = 0, plansza = '', ostatni = '', blad = '';
const poprzedni = LEKKO ? pamiec((p) => p.getItem(RAPORT)) : null;
export const raport = () => `v${WERSJA}${STOPIEN ? ` min${STOPIEN}` : ''} | ${plansza} | ${ostatni} | ${Math.round((performance.now() - od) / 1000)} s${blad && ` | ${blad}`}`;
export function krok(nazwa, tor = plansza) { plansza = tor; ostatni = nazwa; if (LEKKO) pamiec((p) => p.setItem(RAPORT, raport())); }
export function zapiszBlad(e) { blad = String(e?.stack ?? e?.message ?? e).replace(/https?:\/\/[^/\s]+/g, '').slice(0, 300); if (LEKKO) pamiec((p) => p.setItem(RAPORT, raport())); }
export const zapomnijRaport = () => { blad = ''; if (LEKKO) pamiec((p) => p.removeItem(RAPORT)); };
export const dawnyRaport = () => poprzedni;
export const zaDlugo = () => LEKKO && performance.now() - od > ZA_DLUGO;
if (okno && LEKKO) {
  addEventListener('error', (e) => { if (e.message) zapiszBlad(e.error ?? e.message); }); addEventListener('unhandledrejection', (e) => zapiszBlad(e.reason));
  // Leaving the page is no failure, unless the loading had been stuck for a long time.
  const wychodzi = () => { if (blad || (ostatni && !ostatni.startsWith('race') && zaDlugo())) return; udaloSie(); zapomnijRaport(); };
  addEventListener('pagehide', wychodzi); document.addEventListener('visibilitychange', () => { if (document.hidden) wychodzi(); });
}

// Changes materials and shapes that a phone draws too slowly: real refraction becomes ordinary transparency, tiny objects cast no shadow.
export function odchudz(grupa) {
  if (!LEKKO) return;
  grupa.traverse((o) => {
    if (!o.isMesh) return; if (o.geometry.userData.scalona) lekkaSiatka(o.geometry, o.material);
    for (const m of [o.material].flat()) if (m.transmission > 0) { m.opacity = Math.min(m.opacity, 1 - 0.72 * m.transmission); m.transmission = 0; m.transparent = true; m.depthWrite = false; m.needsUpdate = true; }
    if (o.castShadow && !o.isInstancedMesh) { o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) < 1.1 && !o.parent?.name) o.castShadow = false; }
  });
}

// Objects too small to notice from where the camera is are not drawn at all. Checked several times a second.
export function utworzHoryzont() {
  let lista = [], nr = 0;
  return {
    nowaPlansza(grupa) { lista = []; if (!LEKKO) return; grupa.updateMatrixWorld(true); grupa.traverse((o) => { if (!o.isMesh || o.isInstancedMesh) return; o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere(); const r = o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); if (r > 0 && r < 14) lista.push({ o, r, s: o.geometry.boundingSphere.center }); }); },
    aktualizuj(kamera) {
      if (!lista.length || nr++ % 10) return; const { x, y, z } = kamera.position;
      for (const { o, r, s } of lista) { const m = o.matrixWorld.elements, d = Math.hypot(m[0] * s.x + m[4] * s.y + m[8] * s.z + m[12] - x, m[1] * s.x + m[5] * s.y + m[9] * s.z + m[13] - y, m[2] * s.x + m[6] * s.y + m[10] * s.z + m[14] - z); if (r / d < 0.003) o.layers.disable(0); else o.layers.enable(0); }
    },
  };
}

// A merged, never changing mesh on a phone: normals take 4 bytes instead of 12, texture coordinates go away when there is no texture,
// and the copy in ordinary memory is released as soon as the graphics card has its own.
function lekkaSiatka(geo, mat) {
  geo.userData.scalona = false; geo.computeBoundingSphere(); geo.computeBoundingBox();
  const n = geo.attributes.normal; if (n && n.array instanceof Float32Array) { const w = new Int8Array(n.count * 4); for (let i = 0; i < n.count; i++) for (let k = 0; k < 3; k++) w[i * 4 + k] = Math.round(n.array[i * 3 + k] * 127); geo.setAttribute('normal', new THREE.BufferAttribute(w, 4, true)); }
  if (geo.attributes.uv && !Object.values(mat).some((x) => x?.isTexture)) geo.deleteAttribute('uv');
  function zwolnij() { this.array = null; }
  for (const a of [geo.index, ...Object.values(geo.attributes)]) a?.onUpload(zwolnij);
}
