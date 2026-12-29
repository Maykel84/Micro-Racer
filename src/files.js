// Loading files that three.js has no loader for, and packed ones (.gz). Every file also counts towards the loading bar.
import { DefaultLoadingManager as licznik } from 'three';

export async function wczytajBufor(adres) {
  licznik.itemStart(adres);
  try {
    const odp = await fetch(adres); if (!odp.ok) throw new Error(`${odp.status} ${adres}`);
    const dane = await odp.arrayBuffer(), b = new Uint8Array(dane, 0, 2);
    if (b[0] !== 0x1f || b[1] !== 0x8b) return dane; // a server may have unpacked the file on its own
    return await new Response(new Blob([dane]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  } finally { licznik.itemEnd(adres); }
}
