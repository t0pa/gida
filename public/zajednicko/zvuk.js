// Zvuci velikog ekrana. Prave se uživo; snimci pripovjedača su u glas.js.
let k, ukljucen = true;
export const probudi = () => { k ??= new AudioContext(); k.resume(); };
export const prebaci = () => (ukljucen = !ukljucen);
function ton(f, kad, traje, vrsta = 'triangle', jacina = 0.16) {
  const o = k.createOscillator(), g = k.createGain(), t = k.currentTime + kad;
  o.type = vrsta; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(jacina, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + traje);
  o.connect(g).connect(k.destination); o.start(t); o.stop(t + traje);
}
const niz = (note, korak, vrsta, j) => note.forEach((f, i) => f && ton(f, i * korak, korak * 1.8, vrsta, j));
const ZVUCI = {
  ulaz: () => niz([392, 587], 0.09),
  faza: () => niz([294, 370, 440], 0.1, 'square', 0.05),
  otkucaj: () => ton(880, 0, 0.07, 'square', 0.05),
  otkrivanje: () => niz([196, 208, 247, 392], 0.13, 'sawtooth', 0.06),
  kraj: () => { niz([294, 0, 311, 370, 392, 440, 0, 392, 370, 311, 294, 0, 587], 0.12, 'sawtooth', 0.07); niz([147, 220, 147, 220, 147, 220, 147], 0.24, 'triangle', 0.14); },
};
export const pusti = (ime) => { if (k && ukljucen && k.state === 'running') ZVUCI[ime](); };
