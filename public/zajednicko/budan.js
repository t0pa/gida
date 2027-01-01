// Telefon se ne zaključava dok je igra otvorena. Preglednik to dopušta samo uz HTTPS, kojeg na kućnoj mreži nema, a dok svira snimak ekran ostaje upaljen.
// Snimak je crn i tih, ali ima zvučni zapis i nema `loop`: Safari inače pusti da se telefon zaključa.
const snimak = document.createElement('video');
let dirnuto = false;
snimak.setAttribute('playsinline', '');
snimak.addEventListener('timeupdate', () => { if (snimak.currentTime > 2) snimak.currentTime = 0; });
// Safari ne pušta snimak sa servera koji ne šalje dijelove datoteke, pa se prvo cijeli skine.
fetch('/zajednicko/budan.mp4').then((r) => { if (!r.ok) throw new Error(`budan.mp4: ${r.status}`); return r.blob(); }).then((b) => { snimak.src = URL.createObjectURL(b); if (dirnuto) budan(); }).catch((e) => console.error(e));

/** Pozovi na svaki dodir. */
export function budan() { dirnuto = true; if (snimak.src && snimak.paused) snimak.play().catch(() => {}); } // ako sad ne smije, pokuša na sljedeći dodir
document.addEventListener('visibilitychange', () => { if (!document.hidden && dirnuto) budan(); });
