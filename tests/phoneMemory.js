// Checks every track in the phone version, at each of the three graphics steps: it has to load without errors and stay within the memory limit.
// New tracks are included by themselves, because the list comes from src/track.js. Run it after adding or changing a track.
// Needs Playwright (npm i -D playwright && npx playwright install chromium) and a local server: python3 -m http.server 8000
// Use: node tests/phoneMemory.js [address] [step 0-2] [track]
import { TORY } from '../src/track.js';
const [adres = 'http://127.0.0.1:8000', stopien, tor] = process.argv.slice(2);
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright').then((m) => m.default ?? m);
const LIMITY = [110, 70, 40], KSZTALTY = 60; // MB of pictures and shapes, with four cars like in a race
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let zle = 0;
for (const s of stopien ? [+stopien] : [0, 1, 2]) for (const t of tor ? [tor] : Object.keys(TORY)) {
  const c = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await c.newPage(), bledy = [];
  p.on('pageerror', (e) => bledy.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') bledy.push(m.text().slice(0, 200)); });
  await p.addInitScript((x) => localStorage.setItem('nieudane-wczytanie', x), s);
  await p.goto(`${adres}/?test&lekko&tor=${t}`);
  const wczytany = await p.waitForFunction("window.test && document.getElementById('ladowanie').classList.contains('gotowe')", null, { timeout: 60000 }).then(() => true, () => false);
  const m = wczytany ? await p.evaluate(() => { for (const x of window.test.modele.slice(4)) window.test.scena.remove(x.auto); return window.test.pamiec(); }) : { obrazy: 0, ksztalty: 0 }, mb = (x) => Math.round(x / 1e6);
  const ok = wczytany && !bledy.length && mb(m.obrazy) <= LIMITY[s] && mb(m.ksztalty) <= KSZTALTY; if (!ok) zle++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} step ${s} ${t}: pictures ${mb(m.obrazy)} of ${LIMITY[s]} MB, shapes ${mb(m.ksztalty)} of ${KSZTALTY} MB${wczytany ? '' : ', did not load'}${bledy.length ? `, errors: ${bledy.join(' | ')}` : ''}`);
  await c.close();
}
await b.close(); console.log(zle ? `FAIL: ${zle}` : 'all tracks fit on a phone'); process.exit(zle ? 1 : 0);
