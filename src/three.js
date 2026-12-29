// Three.js with a denser mesh: cylinders, spheres and roundings have half as many faces again, so edges are smooth.
// On phones it is the other way round: shapes get a little simpler (device.js). Shapes with fewer than eight faces (pencils, nuts, bricks) are angular on purpose and stay unchanged.
import * as T from 'three';
export * from 'three';
import { LEKKO } from './device.js';

const gesciej = (n, k = 1.5, maks = 96) => (LEKKO && n >= 8 ? Math.max(8, Math.round(n * 0.35) * 2) : n < 8 || n >= maks ? n : Math.min(maks, Math.round((n * k) / 2) * 2));
export class SphereGeometry extends T.SphereGeometry { constructor(r = 1, a = 32, b = 16, ...reszta) { super(r, gesciej(a), gesciej(b, 1.5, 64), ...reszta); } }
export class CylinderGeometry extends T.CylinderGeometry { constructor(g = 1, d = 1, h = 1, a = 32, ...reszta) { super(g, d, h, gesciej(a), ...reszta); } }
export class ConeGeometry extends T.ConeGeometry { constructor(r = 1, h = 1, a = 32, ...reszta) { super(r, h, gesciej(a), ...reszta); } }
export class CircleGeometry extends T.CircleGeometry { constructor(r = 1, a = 32, ...reszta) { super(r, gesciej(a), ...reszta); } }
export class CapsuleGeometry extends T.CapsuleGeometry { constructor(r = 1, h = 1, k = 4, a = 8, ...reszta) { super(r, h, k < 4 ? k : LEKKO ? 4 : Math.round(k * 1.5), gesciej(a), ...reszta); } }
export class TorusGeometry extends T.TorusGeometry { constructor(r = 1, t = 0.4, a = 12, b = 48, ...reszta) { super(r, t, gesciej(a, 1.5, 32), gesciej(b, 1.5, 128), ...reszta); } }
export class LatheGeometry extends T.LatheGeometry { constructor(p, a = 12, ...reszta) { super(p, gesciej(a), ...reszta); } }
export class ExtrudeGeometry extends T.ExtrudeGeometry { constructor(k, o = {}) { super(k, { ...o, curveSegments: LEKKO ? Math.max(3, Math.round((o.curveSegments ?? 12) * 0.4)) : gesciej(o.curveSegments ?? 12, 1.2, 48), bevelSegments: LEKKO ? 1 : (o.bevelSegments ?? 3) === 2 ? 3 : o.bevelSegments }); } }
