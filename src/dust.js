// Dust in the sunlight and sparks in collisions. One point cloud per kind, so even a phone draws them almost for free.
import * as THREE from './three.js';

const PYLKI = 420, ISKRY = 160, ZASIEG = 70; // ZASIEG: half the side of the cube around the camera in which the dust floats
const los = (a, b) => a + (b - a) * Math.random();

export function utworzPylki(scena) {
  const czas = { value: 0 }, gdzie = { value: new THREE.Vector3() }, skala = { value: 600 };
  const pyl = new THREE.BufferGeometry(), miejsca = new Float32Array(PYLKI * 3).map(() => Math.random()); pyl.setAttribute('position', new THREE.BufferAttribute(miejsca, 3));
  const pylki = new THREE.Points(pyl, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { czas, gdzie, skala },
    // Every speck follows its own path, and when the camera moves away it returns from the other side of the cube.
    vertexShader: `uniform float czas, skala; uniform vec3 gdzie; varying float moc;
      void main() { float s = position.x * 40., B = ${ZASIEG.toFixed(1)} * 2.;
        vec3 q = position * B + vec3(sin(czas * .21 + s) * 5. + czas * 1.3, sin(czas * .33 + s * 1.7) * 3. - czas * .5, cos(czas * .18 + s * 2.3) * 5.);
        q = mod(q - gdzie + B * .5, B) - B * .5; float d = length(q); vec4 v = viewMatrix * vec4(gdzie + q, 1.);
        moc = smoothstep(${ZASIEG.toFixed(1)}, 25., d) * smoothstep(5., 14., d) * (.35 + .65 * pow(.5 + .5 * sin(czas * (.5 + position.y) + s * 5.), 3.));
        gl_Position = projectionMatrix * v; gl_PointSize = max(1.5, skala * (.16 + .2 * position.z) / -v.z); }`,
    fragmentShader: 'varying float moc; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .86, .6) * moc * smoothstep(.5, .05, d) * .95, 1.); }' }));
  pylki.frustumCulled = false; pylki.renderOrder = 190; pylki.visible = false; scena.add(pylki);

  // A spark is a short dash: from where it is to where it was a moment ago.
  const g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(ISKRY * 6), 3), bar = new THREE.BufferAttribute(new Float32Array(ISKRY * 6), 3); g.setAttribute('position', pos); g.setAttribute('color', bar);
  const kreski = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); kreski.frustumCulled = false; kreski.renderOrder = 195; scena.add(kreski);
  const iskry = Array.from({ length: ISKRY }, () => ({ zycie: 0 })); let nr = 0;

  return {
    wlacz(tak) { pylki.visible = tak; },
    iskrz(x, y, z, sila) {
      for (let i = 0; i < Math.min(40, 6 + sila * 0.5); i++) { const a = los(0, 6.3), v = los(15, 40 + sila); iskry[nr] = { x, y, z, vx: Math.sin(a) * v, vy: los(8, 55), vz: Math.cos(a) * v, dno: y - 0.9, zycie: los(0.2, 0.55) }; nr = (nr + 1) % ISKRY; }
    },
    aktualizuj(dt, kamera, wysokosc) {
      czas.value += dt; gdzie.value.copy(kamera.position); skala.value = wysokosc;
      iskry.forEach((s, i) => {
        s.zycie -= dt; const j = Math.min(1, Math.max(0, s.zycie * 4));
        if (j) { s.vy -= 170 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.y < s.dno) { s.y = s.dno; s.vy *= -0.45; }
          pos.setXYZ(i * 2, s.x, s.y, s.z); pos.setXYZ(i * 2 + 1, s.x - s.vx * 0.022, s.y - s.vy * 0.022, s.z - s.vz * 0.022); }
        bar.setXYZ(i * 2, 4 * j, 2.3 * j, 0.7 * j); bar.setXYZ(i * 2 + 1, 1.2 * j, 0.25 * j, 0);
      });
      pos.needsUpdate = bar.needsUpdate = true;
    },
  };
}
