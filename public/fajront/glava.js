// Glava od nekoliko velikih ravnih ploha, ista za sve. Razlikuje se samo slika na njoj, koju pravi /zajednicko/lice/lice.js.
// Prednja strana su tačke iz MediaPipe po njihovim brojevima, pa slika uvijek legne na iste oči, nos i usta.
import { TACKE } from '/zajednicko/lice/tacke.js';

const K = 0.00015, SIRINA = 2.93, VRH = 0.345, VISINA = 0.375; // stoti dio centimetra u metre glave, metri u sliku
/** Mjesto tačke lica na slici glave, od 0 do 1. Usne su na slici sklopljene, a kapci malo razmaknuti. */
export const naSlici = (n) => [0.5 + TACKE[n * 3] * K * SIRINA, (VRH - ((USNE.has(n) ? -420 : KAPCI.has(n) ? 263 + (TACKE[n * 3 + 1] - 263) * 1.6 : TACKE[n * 3 + 1]) + 940) * K) / VISINA];
const KAPCI = new Set([246, 161, 160, 159, 158, 157, 173, 155, 154, 153, 145, 144, 163, 7, 466, 388, 387, 386, 385, 384, 398, 382, 381, 380, 374, 373, 390, 249]); // oči su malo veće, da se vide i s druge strane stola
const USNE = new Set([78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 95, 88, 178, 87, 14, 317, 402, 318, 324]);
/** Mjesto visine z na slici. */
export const RED = (z) => (VRH - z) / VISINA;
const USTA = [0.03, 0.97], ZUBI = [0.16, 0.97], UHO = [0.31, 0.97]; // obojeni komadići ispod brade

// desna polovina; lijeva je ista u ogledalu
const PREDNJE = [10, 9, 168, 4, 2, 0, 13, 14, 17, 152, 103, 162, 234, 172, 150, 107, 105, 70, 33, 159, 133, 145, 129, 61, 39, 80, 88, 91, 50];
const PLOHE = [[50, 172, 234], [172, 50, 61], [107, 103, 10], [70, 162, 103], [162, 70, 234], [150, 172, 61], [150, 17, 152], [9, 107, 10], [107, 9, 168], [17, 88, 14], [107, 105, 103], [105, 70, 103], [105, 107, 159], [145, 33, 159], [33, 105, 159], [105, 33, 70], [70, 33, 234], [33, 50, 234], [33, 145, 50], [145, 129, 50], [2, 129, 4], [129, 2, 39], [50, 129, 61], [129, 39, 61], [133, 168, 4], [129, 133, 4], [133, 129, 145], [133, 145, 159], [107, 133, 159], [133, 107, 168], [2, 0, 39], [39, 80, 61], [150, 91, 17], [91, 88, 17], [91, 150, 61], [88, 91, 61], [0, 13, 39], [13, 80, 39],
  ['T0', 10, 103], ['T0', 103, 'T1'], ['T1', 103, 162], ['T1', 162, 'T2'], ['T2', 162, 'S1'], ['T2', 'S1', 'T3'], ['T3', 'S1', 'B1'], ['T3', 'B1', 'T4'], ['V', 'T0', 'T1'], ['V', 'T1', 'T2'], ['V', 'T2', 'T3'], ['V', 'T3', 'T4'],
  [162, 234, 'S2'], [162, 'S2', 'S1'], [234, 172, 'S3'], [234, 'S3', 'S2'], ['S1', 'S2', 'B2'], ['S1', 'B2', 'B1'], ['S2', 'S3', 'B3'], ['S2', 'B3', 'B2'],
  [152, 150, 'D'], [150, 172, 'D'], [172, 'S3', 'D'], ['S3', 'B3', 'D']];
const OSTALE = { // x, y, z, mjesto na slici po širini (inače po x)
  T0: [0, 0.092, 0.306], T1: [0.056, 0.084, 0.304], T2: [0.098, 0.030, 0.298], T3: [0.090, -0.050, 0.306, 0.93], T4: [0.046, -0.094, 0.304, 0.99], V: [0, 0, 0.320],
  S1: [0.113, -0.045, 0.262, 0.93], S2: [0.113, -0.045, 0.150, 0.93], S3: [0.098, -0.035, 0.066, 0.93], B1: [0.056, -0.112, 0.256, 0.995], B2: [0.060, -0.114, 0.140, 0.995], B3: [0.046, -0.078, 0.050, 0.995], D: [0, 0, 0.014] };
// šta osjećaj radi sa tačkama, u metrima: van od sredine, gore. L je samo lijeva strana
const OSJECAJ = {
  blink: { 159: [0, -0.0150] }, wide: { 159: [0, 0.0045], 145: [0, -0.002], 107: [0, 0.009], 105: [0, 0.010], 70: [0, 0.009] }, up: { 107: [0, 0.013], 105: [0, 0.014], 70: [0, 0.011] },
  anger: { 107: [-0.006, -0.012], 105: [-0.004, -0.008], 70: [0.002, 0.006], 159: [0, -0.003] }, sad: { 107: [-0.003, 0.012], 105: [0, 0.005], 70: [0, -0.008], 61: [-0.003, -0.011], 80: [0, -0.003], 88: [0, -0.003], 159: [0, -0.002] },
  smile: { 61: [0.012, 0.012], 80: [0.006, 0.004], 88: [0.006, 0.003], 39: [0.006, 0.004], 91: [0.006, 0.003], 50: [0.004, 0.010], 145: [0, 0.003] },
  open: { 14: [0, -0.030], 88: [-0.002, -0.029], 91: [-0.002, -0.027], 17: [0, -0.031], 152: [0, -0.028], 150: [0, -0.023], 172: [0, -0.010], 61: [-0.004, -0.013], D: [0, -0.015] },
  teeth: { 13: [0, 0.004], 80: [0.004, 0.005], 14: [0, -0.011], 88: [0.004, -0.011], 91: [0.004, -0.008], 17: [0, -0.008], 61: [0.006, 0.001] }, disgust: { 2: [0, 0.003], 129: [0.002, 0.006], 0: [0, 0.007], 39: [0, 0.008], 13: [0, 0.004], 80: [0, 0.004], 61: [0.004, -0.007], 145: [0, 0.004], 107: [-0.004, -0.006] },
  pucker: { 61: [-0.017, -0.001], 39: [-0.007, 0.003], 91: [-0.008, -0.003], 80: [-0.009, 0.004], 88: [-0.009, -0.004], 13: [0, 0.004], 14: [0, -0.004] }, smirk: { L: true, 61: [0.011, 0.014], 80: [0.005, 0.006], 88: [0.005, 0.006], 39: [0.004, 0.006], 91: [0.004, 0.005], 50: [0.005, 0.009], 105: [0, 0.011], 70: [0, 0.009] } };

let gotova;
/** { kom, fp: mjesta, fd: pomaci za 11 osjećaja jedan za drugim, uv }. */
export function glava() {
  if (gotova) return gotova;
  const T = {};
  for (const n of PREDNJE) { const x = Math.abs(TACKE[n * 3]) * K, z = VRH - naSlici(n)[1] * VISINA; T[n] = { p: [x, 0.045 + TACKE[n * 3 + 2] * K * 0.88, z], u: x * SIRINA }; }
  for (const [n, [x, y, z, u]] of Object.entries(OSTALE)) T[n] = { p: [x, y, z], u: u === undefined ? x * SIRINA : u - 0.5 };
  const fp = [], uv = [], pomak = Object.values(OSJECAJ).map(() => []);
  const ugao = (n, s, us = s, uvStalno) => {
    const { p, u } = T[n];
    fp.push(p[0] * s, p[1], p[2]); uv.push(...(uvStalno ?? [0.5 - u * us, RED(p[2])]));
    Object.values(OSJECAJ).forEach((o, k) => { const d = (!o.L || s < 0) && o[n]; pomak[k].push(...(d ? [d[0] * s, 0, d[1]] : [0, 0, 0])); });
  };
  for (const s of [1, -1]) for (const t of PLOHE) t.forEach((n) => ugao(n, s));
  // potiljak ide preko sredine, pa obje strane uzimaju isti rub slike
  for (const [a, b] of [['T4', 'B1'], ['B1', 'B2'], ['B2', 'B3']]) for (const [n, s] of [[a, 1], [b, 1], [b, -1], [a, 1], [b, -1], [a, -1]]) ugao(n, s, 1);
  for (const [n, s] of [['V', 1], ['T4', 1], ['T4', -1], ['D', 1], ['B3', 1], ['B3', -1]]) ugao(n, s, 1);
  const PUCI = Object.keys(OSJECAJ).indexOf('pucker'); // unutrašnjost usta se skupi sa usnama
  const ploca = (tacke, boja, usta) => { for (const i of [0, 1, 2, 0, 2, 3]) { fp.push(...tacke[i].slice(0, 3)); uv.push(...(boja ?? [0.5 - tacke[i][3], RED(tacke[i][2])])); pomak.forEach((q, k) => q.push(usta && k === PUCI ? tacke[i][0] * -0.5 : 0, 0, 0)); } };
  const cetiri = (x, y, z1, z2) => [[-x, y, z1], [x, y, z1], [x, y, z2], [-x, y, z2]];
  ploca(cetiri(0.034, 0.090, 0.036, 0.086), USTA, true); ploca(cetiri(0.026, 0.093, 0.076, 0.088), ZUBI, true);
  for (const s of [1, -1]) { // uši: ravne kutije
    const A = [[0.112, 0.012, 0.180], [0.136, -0.020, 0.190], [0.130, -0.016, 0.142], [0.112, 0.008, 0.130]], B = [[0.110, -0.036, 0.184], [0.110, -0.032, 0.138]], u = (q) => [q[0] * s, q[1], q[2], 0.385 * s];
    ploca(A.map(u), UHO); ploca([A[1], B[0], B[1], A[2]].map(u)); ploca([A[0], A[1], B[0], A[0]].map(u)); ploca([A[3], A[2], B[1], A[3]].map(u));
  }
  return (gotova = { kom: fp.length / 3, fp: new Float32Array(fp), fd: new Float32Array(pomak.flat()), uv: new Float32Array(uv) });
}
