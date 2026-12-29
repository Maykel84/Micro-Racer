// Phones and tablets get lighter files, simpler shapes and smaller textures, because they have less memory and a weaker graphics chip.
// LEKKO: the light version. OSZCZEDNIE: an even lighter one, after a loading that never finished (the phone ran out of memory and closed the page).
// For testing on a computer: ?lekko in the address.
const okno = typeof window !== 'undefined' && typeof matchMedia === 'function';
export const LEKKO = okno && (matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('lekko'));
const ZNAK = 'nieudany-start', pamiec = (f) => { try { return f(localStorage); } catch { return null; } };
export const OSZCZEDNIE = LEKKO && +(pamiec((p) => p.getItem(ZNAK)) ?? 0) > 0;
export const PLOTNO = OSZCZEDNIE ? 0.35 : LEKKO ? 0.5 : 1; // resolution of the images drawn in code
export const zaczynam = () => { if (LEKKO) pamiec((p) => p.setItem(ZNAK, +(p.getItem(ZNAK) ?? 0) + 1)); };
export const udaloSie = () => pamiec((p) => p.setItem(ZNAK, OSZCZEDNIE ? 1 : 0)); // a phone that has failed once stays with the lightest version

// Changes materials and shapes that a phone draws too slowly: real refraction becomes ordinary transparency, tiny objects cast no shadow.
export function odchudz(grupa) {
  if (!LEKKO) return;
  grupa.traverse((o) => {
    if (!o.isMesh) return;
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
      for (const { o, r, s } of lista) { const m = o.matrixWorld.elements, d = Math.hypot(m[0] * s.x + m[4] * s.y + m[8] * s.z + m[12] - x, m[1] * s.x + m[5] * s.y + m[9] * s.z + m[13] - y, m[2] * s.x + m[6] * s.y + m[10] * s.z + m[14] - z); if (r / d < 0.011) o.layers.disable(0); else o.layers.enable(0); }
    },
  };
}
