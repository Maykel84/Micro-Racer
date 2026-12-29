// Size of the visible part of the window. On an iPhone it changes when the address bar hides, the phone turns or the keyboard closes, and the browser
// reports it late or leaves the page scrolled. Then the picture and the places that react to a finger drift apart.
// So the page always takes exactly the visible area, the image and the buttons use the same numbers, and any scrolling is undone.
export function utworzOkno(naZmiane) {
  const widok = window.visualViewport, okno = { w: innerWidth, h: innerHeight }, styl = document.documentElement.style;
  const pisze = () => document.activeElement?.tagName === 'INPUT'; // the keyboard covers part of the page, which should not shrink because of it
  function sprawdz() {
    if (pisze()) return;
    if (scrollX || scrollY || document.documentElement.scrollTop || document.body.scrollTop) { scrollTo(0, 0); document.body.scrollTop = 0; }
    const caly = !widok || Math.abs(widok.scale - 1) > 0.01, w = Math.round(caly ? innerWidth : widok.width), h = Math.round(caly ? innerHeight : widok.height);
    if (!w || !h || w === okno.w && h === okno.h) return;
    okno.w = w; okno.h = h; wpisz(); naZmiane();
  }
  const wpisz = () => { styl.setProperty('--szer', `${okno.w}px`); styl.setProperty('--wys', `${okno.h}px`); };
  const kilkaRazy = () => { for (const za of [0, 120, 400, 1000]) setTimeout(sprawdz, za); };
  wpisz(); sprawdz();
  for (const z of ['resize', 'orientationchange', 'pageshow', 'focusout', 'scroll']) addEventListener(z, kilkaRazy);
  document.addEventListener('fullscreenchange', kilkaRazy); widok?.addEventListener('resize', kilkaRazy); widok?.addEventListener('scroll', kilkaRazy);
  setInterval(sprawdz, 700); // not every change is reported
  return okno;
}
