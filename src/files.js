// Loading files that three.js has no loader for, and packed ones (.gz). Every file also counts towards the loading bar.
import { DefaultLoadingManager as licznik } from 'three';

// A phone on a weak network often loses a single file. Each one gets three attempts, and an attempt that hangs is dropped after 30 seconds.
export async function ponawiaj(pobierz, ile = 3) {
  for (let i = 1; ; i++) {
    let za; const czas = new Promise((_, nie) => { za = setTimeout(() => nie(new Error('timeout')), 30000); });
    try { return await Promise.race([pobierz(), czas]); } catch (e) {
      if (i >= ile) throw Object.assign(new Error(`network: ${e?.message ?? e?.target?.src ?? e?.type ?? e}`), { siec: true });
    } finally { clearTimeout(za); }
    await new Promise((r) => { setTimeout(r, 500 * i * i); });
  }
}
// Keeps what has been loaded under a key. A failure is forgotten, so that the next try starts afresh.
export function zapamietane(schowek, klucz, f) {
  if (!schowek[klucz]) { const p = schowek[klucz] = f(); Promise.resolve(p).catch(() => { if (schowek[klucz] === p) delete schowek[klucz]; }); }
  return schowek[klucz];
}

export const wczytajBufor = (adres) => ponawiaj(() => pobierzBufor(adres));
async function pobierzBufor(adres) {
  licznik.itemStart(adres);
  try {
    const odp = await fetch(adres); if (!odp.ok) throw new Error(`${odp.status} ${adres}`);
    const dane = await odp.arrayBuffer(), b = new Uint8Array(dane, 0, 2);
    if (b[0] !== 0x1f || b[1] !== 0x8b) return dane; // a server may have unpacked the file on its own
    return await new Response(new Blob([dane]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  } finally { licznik.itemEnd(adres); }
}
