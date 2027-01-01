// Prizori uloga: šta se vidi kad neka uloga noću nešto uradi. Samo podaci, crta ih scena.js.
//
// Prizor je objekat. Svaki dio je niz kadrova [sekunda, { ... }]. Kadar nasljeđuje sve iz prethodnog, a između kadrova se klizi.
//   traje     koliko traje cijeli prizor. Noću se vidi samo do UDAR.
//   glumac    onaj ko radi (đavo, doktor...), meta onaj kome se radi
//   kamera    { oko, cilj, fov }, svjetlo { mrak, boja, p, i }
//   gori      koliko od šest svijeća gori, prazna: srednja slika na zidu ostane bez lika (1) ili ne (0)
// Mjesta su u metrima od stolice mete: x desno, y prema stolu, z gore. Uz `kod: 'glumac'` od stolice onoga ko radi.
// Kadar glumca i mete:
//   kor [x, y, z], okret (0 gleda u sto, 180 u onoga ko sjedi), nagib
//   R, L      gdje su šake: tačka, ili 'vrat', 'glava', 'rame' mete. Bez toga vise niz tijelo.
//   pR, pL    kuda gledaju prsti; fR, fL stopala; lean, twist, crouch, head [lijevo-desno, gore-dole, nakrivo], curl (preko 54 je šaka)
//   san       spava za stolom, gleda: 'glava' mete ili tačka, lice { open, wide, anger, sad, teeth, blink... }, drzi: 'fenjer'

/** U ovoj sekundi noćni prizor svake uloge staje. Svima traje isto, da telefon ne oda ko je đavo. */
export const UDAR = 7;

const NA_STOLU = { san: false, kor: [0, 0, 0], lean: 60, twist: 0, crouch: 0.43, R: [0.24, 0.74, 0.79], L: [-0.3, 0.58, 0.79], pR: [-0.3, 1, 0], pL: [0.5, 1, 0], head: [-62, 12, 24], curl: 12, gleda: null, lice: { sad: 0.4, open: 0.25 } };
const BUDAN = { san: false, lean: 3, R: [0.2, 0.46, 0.79], L: [-0.2, 0.46, 0.79], pR: [-0.3, 1, 0], pL: [0.3, 1, 0], head: [0, 0, 0], curl: 24, lice: { wide: 0.5 } };
const STRAH = { wide: 1, open: 0.9, sad: 0.8 };
const BIJES = { anger: 1, teeth: 0.8 };

/** Đavo izroni ispod stola, povuče metu dolje i vrati je mrtvu. */
const ispodStola = {
  traje: 11,
  kamera: [[0, { oko: [1.25, 1.95, 1.85], cilj: [0, 0.2, 1.05], fov: 54 }], [6.6, { oko: [1.35, 1.05, 1.5], cilj: [0, 0.2, 1.08], fov: 50 }], [9.5, { oko: [1.1, 1.9, 1.85], cilj: [0, 0.35, 0.95], fov: 52 }]],
  svjetlo: [[0, { i: 0, p: [0, 0.75, 1.15], boja: [1, 0.12, 0.05] }], [3.6, { i: 0 }], [4.6, { i: 0.55 }], [7.6, { i: 0.55 }], [8.2, { i: 0 }]],
  meta: [[0, { san: true }], [2.6, {}], [3.6, BUDAN], [4.4, { head: [0, -28, 0] }], [5.2, { head: [0, -14, 0], lean: -4, lice: STRAH }],
    [6.7, { lean: 2 }], [7.0, { kor: [0, 0.04, -0.12], lean: 14, R: [0.34, 0.35, 1.2], L: [-0.34, 0.35, 1.2], pR: [0.3, 0.3, 1], pL: [-0.3, 0.3, 1] }], [7.5, { kor: [0, 0.06, -1.25], lean: 4, R: [0.24, 0.3, 0.86], L: [-0.24, 0.3, 0.86] }], [8.6, { kor: [0, 0.06, -1.3], lice: {} }], [9.3, { ...NA_STOLU, lean: 10, kor: [0, 0, 0] }], [9.9, NA_STOLU]],
  glumac: [[0, { kor: [0, 0.3, -1.6], okret: 180, R: [-0.17, 0.42, 0.5], L: [0.17, 0.42, 0.5], pR: [0, 1, 0], pL: [0, 1, 0], gleda: 'glava', lice: BIJES }], [1.8, {}], [2.5, { R: [-0.17, 0.44, 0.8], L: [0.17, 0.42, 0.5] }], [3.1, { L: [0.17, 0.44, 0.8] }], [3.8, {}], [4.9, { kor: [0, 0.27, -0.62] }], [5.5, {}], [5.9, { R: [-0.16, 0.1, 1.06], L: [0.16, 0.1, 1.06], pR: [0, 1, 0.2], pL: [0, 1, 0.2], curl: 44 }], [6.8, {}], [7.5, { kor: [0, 0.27, -1.75], R: [-0.16, 0.12, -0.1], L: [0.16, 0.12, -0.1] }]],
};
/** Iz mraka iza stolice dođu ruke i slome vrat. */
const slomljenVrat = {
  traje: 11,
  kamera: [[0, { oko: [-0.8, 2.3, 1.75], cilj: [0, 0, 1.3], fov: 54 }], [6.8, { oko: [-0.45, 1.85, 1.6], cilj: [0, -0.1, 1.38], fov: 50 }], [8.8, { oko: [-0.7, 2.2, 1.85], cilj: [0, 0.2, 1.1], fov: 52 }]],
  svjetlo: [[0, { i: 0, p: [0.5, 0.2, 1.9], boja: [1, 0.14, 0.06] }], [4.2, { i: 0 }], [5.4, { i: 0.55 }], [9.5, { i: 0.2 }], [10.6, { i: 0 }]],
  meta: [[0, { san: true }], [1.0, {}], [2.0, { ...BUDAN, lice: { wide: 0.2 } }], [2.7, { head: [38, 0, 0] }], [3.3, {}], [4.0, { head: [-36, 0, 0] }], [4.6, {}], [5.1, { head: [0, 0, 0] }], [6.0, { lice: STRAH, R: [0.17, 0.2, 1.12], L: [-0.17, 0.2, 1.12], pR: [-0.3, 0, 1], pL: [0.3, 0, 1], curl: 50 }], [6.9, { head: [-12, 6, 0] }], [7.08, { head: [88, 4, 14], lice: { open: 0.4, sad: 0.3 } }], [7.5, { R: [0.26, 0.1, 0.62], L: [-0.26, 0.1, 0.62], pR: [0, 0.3, -1], pL: [0, 0.3, -1] }], [8.2, {}], [8.9, { ...NA_STOLU, head: [70, 8, 30] }]],
  glumac: [[0, { kor: [0, -1.35, 0], lean: 0, curl: 14, lice: BIJES }], [2.6, {}], [4.4, { kor: [0, -0.56, 0], lean: 5 }], [5.0, { R: [0.3, -0.05, 1.34], L: [-0.3, -0.05, 1.34], pR: [-0.2, 0.6, 0.5], pL: [0.2, 0.6, 0.5] }], [5.9, { R: [0.135, 0.06, 1.23], L: [-0.135, 0.06, 1.23], lean: 14, curl: 40, gleda: 'glava' }], [6.9, {}], [7.08, { R: [0.0, 0.19, 1.24], L: [-0.03, -0.12, 1.26], twist: 12 }], [8.0, {}], [8.6, { R: [0.3, -0.2, 1.1], L: [-0.3, -0.2, 1.1], twist: 0 }], [10.6, { kor: [0, -1.4, 0], lean: 0 }]],
};
/** Svijeće se gase jedna po jedna. Kad se jedna upali, đavo čuči na stolu. */
const svijece = {
  traje: 11,
  smeta: [[0, 1.05, 1.25]], // plašt đavola na stolu, da kamera ne stane iza njega
  kamera: [[0, { oko: [1.75, 1.7, 2.0], cilj: [0, 0.35, 1.05], fov: 58 }], [4.2, { oko: [2.05, 1.2, 1.85], cilj: [0, 0.5, 1.32] }], [6.8, { oko: [1.95, 0.8, 1.8], cilj: [0, 0.45, 1.34], fov: 58 }], [9, { oko: [1.3, 1.7, 1.85], cilj: [0, 0.35, 0.98], fov: 52 }]],
  gori: [[0, 6], [1.0, 5], [1.6, 4], [2.2, 3], [2.8, 2], [3.4, 1], [4.0, 0]],
  svjetlo: [[0, { mrak: 0, i: 0, p: [0.6, 0.3, 1.75], boja: [1, 0.16, 0.07] }], [3.9, { mrak: 0 }], [4.1, { mrak: 1 }], [4.9, { mrak: 1, i: 0 }], [5.0, { mrak: 0.35, i: 0.5 }], [8.6, { i: 0.5 }], [8.8, { mrak: 1, i: 0 }], [9.4, { mrak: 0 }]],
  meta: [[0, { san: true }], [1.2, {}], [2.2, BUDAN], [2.9, { head: [-30, 4, 0] }], [3.6, { head: [26, 4, 0] }], [4.2, { head: [0, 6, 0] }], [4.9, {}], [5.3, { lean: -8, lice: STRAH }], [6.5, { R: [0.12, 0.2, 1.08], L: [-0.12, 0.2, 1.08], pR: [-0.2, 0, 1], pL: [0.2, 0, 1], curl: 50 }], [7.0, { lean: -4 }], [7.3, { ...NA_STOLU, lean: 64, head: [-60, 4, 10], lice: { ...STRAH, open: 0.4 } }], [8.0, { lice: { sad: 0.4, open: 0.25 } }]],
  glumac: [[0, { kor: [0, 3, -4], okret: 180, crouch: 0.66, fR: [0.2, 0.06, 0], fL: [-0.2, 0.06, 0], lean: 26, R: [-0.3, 0.62, 0.8], L: [0.3, 0.62, 0.8], gleda: 'glava', curl: 30, lice: BIJES }], [4.4, {}], [4.41, { kor: [0, 0.92, 0.765] }], [5.4, {}], [6.3, { kor: [0, 0.82, 0.765], lean: 38, R: [-0.05, 0.13, 1.14], pR: [0, 1, 0.1], curl: 46 }], [7.0, {}], [7.3, { R: 'glava', pR: [0, 0.4, -1], lean: 46 }], [8.8, {}], [8.81, { kor: [0, 3, -4] }]],
};
/** Slika na zidu ostane prazna, a đavo je iza mete. */
const praznaSlika = {
  traje: 11,
  uSobi: 3.0, // do ove sekunde kamera je u mjerama sobe, a ne stolice
  kamera: [[0, { oko: [0, -0.3, 1.85], cilj: [0, 2.26, 2.13], fov: 58 }], [3.0, { oko: [0, 0.35, 1.95], cilj: [0, 2.26, 2.13], fov: 54 }], [4.6, { oko: [0.8, 2.2, 1.75], cilj: [0, 0, 1.33], fov: 54 }], [6.8, { oko: [0.5, 1.8, 1.6], cilj: [0, -0.1, 1.38], fov: 50 }], [8.8, { oko: [0.7, 2.2, 1.85], cilj: [0, 0.2, 1.1], fov: 52 }]],
  prazna: [[0, 0], [1.75, 1]],
  svjetlo: [[0, { mrak: 0, i: 0, p: [-0.5, 0.3, 1.8], boja: [1, 0.14, 0.06] }], [1.5, { mrak: 0 }], [1.6, { mrak: 1 }], [1.9, { mrak: 1 }], [2.0, { mrak: 0 }], [4.4, { i: 0 }], [5.2, { i: 0.55 }], [9.6, { i: 0.2 }], [10.6, { i: 0 }]],
  meta: [[0, { san: true }], [2.6, {}], [3.6, { ...BUDAN, lice: { wide: 0.3 } }], [5.0, { head: [0, 8, 0] }], [5.6, { lean: -5, head: [0, 14, 0], lice: { wide: 1, sad: 0.8 }, R: [0.22, 0.28, 0.98], L: [-0.24, 0.27, 1.0], pR: [-0.3, 0, 1], pL: [0.3, 0, 1], curl: 50 }], [6.85, {}], [7.1, { head: [0, 24, 0], lice: { wide: 1, open: 0.7 } }], [7.9, { R: [0.26, 0.12, 0.66], L: [-0.26, 0.12, 0.66], pR: [0, 0.3, -1], pL: [0, 0.3, -1], lice: { open: 0.4 } }], [8.8, NA_STOLU]],
  glumac: [[0, { kor: [0, -1.4, 0], lice: { ...BIJES, smile: 0.5 }, curl: 16 }], [3.3, {}], [4.5, { kor: [0, -0.56, 0], lean: 6 }], [4.8, {}], [5.4, { L: [-0.05, 0.17, 1.15], pL: [1, 0.1, 0], curl: 34, lean: 12, gleda: 'glava' }], [5.7, {}], [6.3, { R: [0.3, 0.1, 1.42], pR: [-0.3, 0.5, 0.8] }], [6.85, { R: [0.16, 0.15, 1.05], pR: [-1, 0.2, 0] }], [7.05, { R: [-0.2, 0.16, 1.03] }], [7.8, {}], [8.5, { R: [0.3, -0.2, 1.0], L: [-0.3, -0.2, 1.0], lean: 4 }], [10.6, { kor: [0, -1.4, 0] }]],
};

const PRILAZ = [[0, { kor: [0.98, -0.72, 0], okret: 42 }], [0.35, { fR: [0.1, 0.18, 0.05], fL: [-0.1, -0.12, 0] }], [0.75, { kor: [0.76, -0.42, 0], fR: [0.1, -0.1, 0], fL: [-0.1, 0.18, 0.05] }], [1.3, { kor: [0.56, -0.14, 0], fR: [0.1, 0, 0], fL: [-0.1, 0, 0], okret: 46 }]];
const PORED = [[0, { oko: [-0.9, 2.2, 1.85], cilj: [0.2, 0.05, 1.2], fov: 56 }], [6.8, { oko: [-0.7, 1.8, 1.7], cilj: [0.2, 0.15, 1.2], fov: 52 }]];

/** Doktor nađe puls na vratu onoga ko spava. */
const puls = {
  traje: UDAR,
  kamera: PORED,
  svjetlo: [[0, { p: [0.1, 0.9, 1.9], boja: [0.75, 0.85, 1], i: 0.35 }]],
  meta: [[0, { san: true }]],
  glumac: [...PRILAZ, [2.4, { lean: 18, crouch: 0.16, R: 'vrat', pR: [0, 1, -0.2], curl: 18, gleda: 'glava', lice: { sad: 0.2 } }], [4.6, { head: [0, -4, 0] }], [5.0, { head: [0, -14, 0], lice: { smile: 0.6 } }], [5.4, { head: [0, -2, 0] }], [6.4, { lean: 4, crouch: 0, R: [0.62, 0.2, 0.95] }]],
};
/** Doktor čuva sebe: sjedi i broji svoj puls. */
const svojPuls = {
  traje: UDAR,
  kod: 'glumac',
  kamera: [[0, { oko: [0.1, 1.5, 1.85], cilj: [0, 0.15, 1.05], fov: 60 }], [6.8, { oko: [0.05, 1.1, 1.65], cilj: [0, 0.15, 1.1], fov: 60 }]],
  svjetlo: [[0, { p: [0.1, 0.9, 1.9], boja: [0.75, 0.85, 1], i: 0.35 }]],
  glumac: [[0, { san: true }], [1.2, {}], [2.3, { ...BUDAN, lice: {} }], [3.2, { L: [-0.05, 0.32, 1.02], pL: [1, 0.2, 0], R: [0.03, 0.32, 1.08], pR: [-1, 0.1, -0.2], head: [0, -24, 0] }], [5.2, {}], [5.7, { head: [0, -6, 0], lice: { smile: 0.5 } }]],
};
/** Policajac fenjerom osvijetli lice. */
const fenjer = {
  traje: UDAR,
  kamera: PORED,
  svjetlo: [[0, { i: 0 }]],
  meta: [[0, { san: true }]],
  glumac: [[0, { ...PRILAZ[0][1], drzi: 'fenjer', R: [1.1, -0.5, 0.95], pR: [0, 0.2, -1], curl: 60 }], [0.35, PRILAZ[1][1]], [0.75, { ...PRILAZ[2][1], R: [0.86, -0.1, 1.0] }], [1.3, { ...PRILAZ[3][1], R: [0.62, 0.3, 1.1] }], [2.6, { R: [0.36, 0.42, 1.42], lean: 12, gleda: 'glava', lice: { anger: 0.5 } }], [4.0, { R: [0.3, 0.55, 1.3], lean: 24, crouch: 0.08 }], [5.4, {}], [6.4, { R: [0.5, 0.3, 1.2], lean: 6, crouch: 0 }]],
};
/** Civil podigne glavu i gleda u onoga na koga sumnja. */
const pogled = {
  traje: UDAR,
  kod: 'glumac',
  kamera: [[0, { oko: [0.1, 1.5, 1.8], cilj: [0, 0.2, 1.08], fov: 60 }], [5, { oko: [0.05, 1.0, 1.5], cilj: [0, 0.1, 1.2], fov: 56 }]],
  svjetlo: [[0, { p: [0.2, 0.9, 1.8], boja: [0.6, 0.72, 1], i: 0.3 }]],
  glumac: [[0, { san: true }], [1.4, {}], [2.6, { ...BUDAN, gleda: 'glava', lice: { anger: 0.3 } }], [4.4, { lean: 9, lice: { anger: 0.9 } }], [5.6, {}], [6.8, { san: true }]],
};

export const UBISTVA = { ispodStola, slomljenVrat, svijece, praznaSlika };
export const PREGLEDI = { puls };
export const SEBE = { svojPuls };
export const PROVJERE = { fenjer };
export const SUMNJE = { pogled };
