// Pripovjedač: pušta snimke koje server najavi, samo na velikom ekranu, da se zvuk sa više uređaja ne preklapa.
// Snimak se prvo cijeli skine, jer Safari ne pušta zvuk sa servera koji ne šalje dijelove datoteke.
const zvuk = new Audio(), skinuti = new Map();
let zadnji = null, otkljucan = false;

/** Kratka tišina, da prvi dodir otključa zvuk za cijelu igru. */
function tisina() {
  const b = new DataView(new ArrayBuffer(844)), pisi = (i, t) => [...t].forEach((z, k) => b.setUint8(i + k, z.charCodeAt(0)));
  pisi(0, 'RIFF'); b.setUint32(4, 836, true); pisi(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); pisi(36, 'data'); b.setUint32(40, 800, true);
  for (let i = 44; i < 844; i++) b.setUint8(i, 128);
  return URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }));
}
const skini = (put) => {
  if (!skinuti.has(put)) {
    const p = fetch(put).then(async (r) => { if (!r.ok) throw new Error(`${put}: ${r.status}`); return URL.createObjectURL(await r.blob()); });
    p.catch(() => skinuti.delete(put)); // sljedeći put probaj ponovo
    skinuti.set(put, p);
  }
  return skinuti.get(put);
};

export const utisaj = (da) => { zvuk.muted = da; };
/** Pozovi na svaki dodir. */
export function otkljucaj() {
  if (otkljucan) return;
  zvuk.src = tisina();
  zvuk.play().then(() => { otkljucan = true; if (zadnji) pusti(zadnji); }, () => {});
}
async function pusti(g) {
  try {
    const url = await skini(g.put);
    if (zadnji !== g || g.pauza) return;
    const od = (performance.now() - g.pocetak) / 1000;
    if (zvuk.src !== url) zvuk.src = url;
    if (od > 0.25) zvuk.currentTime = od; // ko se tek vratio, uskače gdje su i ostali
    await zvuk.play();
    otkljucan = true;
  } catch (e) { if (e.name !== 'AbortError' && e.name !== 'NotAllowedError') g.javi('Glas pripovjedača se nije učitao.'); }
}

/** m je stanje sa servera. m.snimci se skinu unaprijed, a m.glas je ono što se upravo govori. */
export function pripovijedaj(m, javi) {
  if (m.faza !== 'igra') { if (zadnji) zvuk.pause(); zadnji = null; return; }
  m.snimci?.forEach((put) => skini(put).catch(() => {}));
  if (m.glas && m.glas.n !== zadnji?.n) {
    zvuk.pause();
    zadnji = { ...m.glas, pocetak: performance.now() - m.glas.od, pauza: m.pauza, javi };
    pusti(zadnji);
  } else if (zadnji && zadnji.pauza !== m.pauza) {
    if (m.pauza) { zadnji.stao = performance.now(); zvuk.pause(); } else { zadnji.pocetak += performance.now() - (zadnji.stao ?? performance.now()); }
    zadnji.pauza = m.pauza;
    if (!m.pauza && !zvuk.ended) pusti(zadnji);
  }
}
