// Nađe lice na slici i od njega napravi sliku za glavu u kafani. Radi jednom po slici, na telefonu onoga ko se slika.
import { TACKE, TROUGLOVI } from './tacke.js';
import { naSlici, RED } from '/fajront/glava.js';

let trazilo;
/** Biblioteka (oko 8 MB) se učita tek kad se neko prvi put slika. */
const spremi = () => (trazilo ??= (async () => {
  const { FaceLandmarker } = await import('./vision_bundle.js'), put = '/zajednicko/lice';
  return FaceLandmarker.createFromOptions({ wasmLoaderPath: `${put}/vision_wasm_internal.js`, wasmBinaryPath: `${put}/vision_wasm_internal.wasm.gz` }, { baseOptions: { modelAssetPath: `${put}/face_landmarker.task.gz`, delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 1 });
})().catch((e) => { trazilo = null; throw e; }));

const platno = (w, h) => { const p = document.createElement('canvas'); p.width = w; p.height = h; return p; };
const izrez = (slika, x, y, a, b, v) => { const p = platno(Math.round(a * v), Math.round(b * v)); p.getContext('2d').drawImage(slika, x, y, a, b, 0, 0, p.width, p.height); return p; };

/** 468 tačaka lica [x, y] na slici, ili null kad lica nema ili gleda u stranu. */
export async function nadjiLice(slika) {
  const t = await spremi(), W = slika.naturalWidth ?? slika.width, H = slika.naturalHeight ?? slika.height, k = Math.min(W, H);
  // lice koje je malo na slici nađe se tek kad se slika isiječe
  for (const [x, y, a, b] of [[0, 0, W, H], [(W - k) / 2, (H - k) / 2, k, k], [W * 0.25, 0, W * 0.5, H * 0.6], [W * 0.25, H * 0.2, W * 0.5, H * 0.6]]) {
    const v = Math.min(1, 1024 / Math.max(a, b)), nadjeno = t.detect(izrez(slika, x, y, a, b, v)).faceLandmarks[0];
    if (!nadjeno) continue;
    const p = nadjeno.slice(0, 468).map((q) => [x + q.x * a, y + q.y * b]), d = (i, j) => Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]), strana = d(4, 234) / d(4, 454);
    return strana > 2.6 || strana < 1 / 2.6 ? null : p;
  }
  return null;
}

/** Kvadrat oko lica, uspravno, za okruglu sliku igrača. */
export function kvadrat(slika, p, S = 320) {
  const [g, d] = [p[10], p[152]], v = Math.hypot(d[0] - g[0], d[1] - g[1]), c = platno(S, S), x = c.getContext('2d');
  x.fillStyle = '#222'; x.fillRect(0, 0, S, S);
  x.translate(S / 2, S * 0.53); x.scale(S / (v * 1.75), S / (v * 1.75)); x.rotate(Math.atan2(d[0] - g[0], d[1] - g[1])); x.translate(-(g[0] + d[0]) / 2, -(g[1] + d[1]) / 2);
  x.drawImage(slika, 0, 0);
  return c;
}

const sred = (a) => { const s = [0, 1, 2].map((k) => a.map((c) => c[k]).sort((x, y) => x - y)); return s.map((c) => c[c.length >> 1]); };
const svj = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, mix = (a, b, u) => a.map((x, k) => x + (b[k] - x) * u), glatko = (x, a, b) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const GORNJE = [162, 21, 54, 103, 67, 109, 10, 338, 297, 332, 284, 251, 389], S = 256;

/** Slika S x S: sredina je lice izvijeno tako da oči, nos i usta padnu gdje su na glavi, a rubovi su bokovi i potiljak. */
export function slikaGlave(slika, p, M = 128) {
  const W = slika.naturalWidth ?? slika.width, H = slika.naturalHeight ?? slika.height, vis = Math.hypot(p[152][0] - p[10][0], p[152][1] - p[10][1]), gore = [(p[10][0] - p[152][0]) / vis, (p[10][1] - p[152][1]) / vis], desno = [-gore[1], gore[0]];
  const v = Math.min(1, 420 / vis), kopija = izrez(slika, 0, 0, W, H, v), cw = kopija.width, ch = kopija.height, d = kopija.getContext('2d').getImageData(0, 0, cw, ch).data;
  const piksel = (x, y) => { const i = (Math.max(0, Math.min(ch - 1, Math.round(y * v))) * cw + Math.max(0, Math.min(cw - 1, Math.round(x * v)))) * 4; return [d[i], d[i + 1], d[i + 2]]; };
  const oko = (x, y, r = vis * 0.018) => { const z = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) z.push(piksel(x + (a * r) / 2, y + (b * r) / 2)); return sred(z); };
  const od = (n, u, s = 0) => oko(p[n][0] + gore[0] * vis * u + desno[0] * vis * s, p[n][1] + gore[1] * vis * u + desno[1] * vis * s);

  const koza = sred([50, 280, 205, 425, 151, 101, 330].map((n) => od(n, 0)));
  // kosa je ono iznad čela što nije ni koža ni pozadina; ako toga nema, glava je ćelava
  const razlika = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), pozadina = [od(10, 0.55), od(127, 0, -0.45), od(356, 0, 0.45), od(127, 0.4, -0.35), od(356, 0.4, 0.35)], jePozadina = (c) => pozadina.some((q) => razlika(q, c) < 26);
  // blizu čela je pozadina nemoguća, pa se sijeda kosa ispred sivog zida ipak vidi
  const vlasi = [0.08, 0.12, 0.16, 0.2, 0.24].flatMap((u) => [67, 109, 10, 338, 297].map((n) => od(n, u)).filter((c) => razlika(c, koza) > 60 && (u < 0.17 || !jePozadina(c)))), celav = vlasi.length < 5;
  const kosa = celav ? koza.map((q) => q * 0.86) : sred(vlasi.sort((a, b) => razlika(b, koza) - razlika(a, koza)).slice(0, Math.ceil(vlasi.length / 2)));

  // trouglovi: lice po MediaPipe, iznad njega čelo i kosa produženi do vrha glave
  const cilj = p.map((_, n) => naSlici(n).map((x) => x * S)), izvor = [...p], troug = [...TROUGLOVI];
  GORNJE.forEach((n, i) => {
    const doVrha = cilj[n][1] / S * 0.375 / 0.265;
    izvor.push([p[n][0] + gore[0] * vis * doVrha, p[n][1] + gore[1] * vis * doVrha]); cilj.push([cilj[n][0], 0]);
    if (i) { const a = 468 + i - 1; troug.push(GORNJE[i - 1], n, a, n, a + 1, a); }
  });
  const slk = new Float32Array(S * S * 3), ima = new Uint8Array(S * S); // ima: 1 lice, 2 iznad njega
  for (let t = 0; t < troug.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => cilj[troug[t + k]]), [A, B, C] = [0, 1, 2].map((k) => izvor[troug[t + k]]), D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(D) < 1e-6) continue;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= Math.min(S - 1, Math.max(a[1], b[1], c[1])); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= Math.min(S - 1, Math.max(a[0], b[0], c[0])); x++) {
      const X = x + 0.5 - a[0], Y = y + 0.5 - a[1], u = (X * (c[1] - a[1]) - (c[0] - a[0]) * Y) / D, w = ((b[0] - a[0]) * Y - X * (b[1] - a[1])) / D;
      if (u < -1e-3 || w < -1e-3 || u + w > 1.001) continue;
      if (ima[y * S + x] === 1) continue;
      slk.set(piksel(A[0] + (B[0] - A[0]) * u + (C[0] - A[0]) * w, A[1] + (B[1] - A[1]) * u + (C[1] - A[1]) * w), (y * S + x) * 3); if (ima[y * S + x] !== 1) ima[y * S + x] = t < TROUGLOVI.length ? 1 : 2;
    }
  }

  // svjetlo sa jedne strane se ujednači: mutna svjetlina lica i njena slika u ogledalu
  const N = 16, mreza = new Float32Array(N * N), broj = new Float32Array(N * N);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (ima[y * S + x]) { const i = ((y * N) / S | 0) * N + ((x * N) / S | 0), q = (y * S + x) * 3; mreza[i] += svj([slk[q], slk[q + 1], slk[q + 2]]); broj[i]++; }
  const mutno = Array.from({ length: N * N }, (_, i) => { let z = 0, w = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const x = (i % N) + a, y = (i / N | 0) + b; if (x >= 0 && y >= 0 && x < N && y < N && broj[y * N + x]) { const g = Math.exp(-(a * a + b * b) / 3); z += (mreza[y * N + x] / broj[y * N + x]) * g; w += g; } } return w ? z / w : 0; });
  const svjetlina = (x, y) => { const X = Math.min(N - 1.001, Math.max(0, (x / S) * N - 0.5)), Y = Math.min(N - 1.001, Math.max(0, (y / S) * N - 0.5)), i = Y | 0, j = X | 0, f = X - j, g = Y - i, q = (b, a) => mutno[b * N + a]; return (q(i, j) * (1 - f) + q(i, j + 1) * f) * (1 - g) + (q(i + 1, j) * (1 - f) + q(i + 1, j + 1) * f) * g; };
  const pojacaj = Math.min(1.5, Math.max(0.8, 165 / Math.max(60, svj(koza)))) ** 0.5; // tamna ili presvijetla slika samo malo prema sredini
  const ujednaci = (c, x, y) => { const a = svjetlina(x, y), b = svjetlina(S - 1 - x, y), g = (a && b ? Math.min(1.6, Math.max(0.65, ((a + b) / 2 / a) ** 0.9)) : 1) * pojacaj; return c.map((q) => q * g); };

  const kzb = koza.map((q) => q * pojacaj), ksb = kosa.map((q) => q * pojacaj);
  // ivica lica po redovima: brada i zulufi se nastave na bok glave
  const rubovi = [0, 1].map((s) => (s ? [251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400] : [21, 162, 127, 234, 93, 132, 58, 172, 136, 150, 149, 176]).map((n) => { const m = [p[n][0] + (p[4][0] - p[n][0]) * 0.13, p[n][1] + (p[4][1] - p[n][1]) * 0.05], [cx, cy] = cilj[n]; return [cy, ujednaci(oko(...m), cx, cy)]; }));
  const ivica = (s, y) => { const r = rubovi[s]; if (y <= r[0][0]) return r[0][1]; for (let i = 1; i < r.length; i++) if (y <= r[i][0]) return mix(r[i - 1][1], r[i][1], (y - r[i - 1][0]) / Math.max(1e-3, r[i][0] - r[i - 1][0])); return r[r.length - 1][1]; };
  const kraj = Array.from({ length: S }, (_, y) => { let a = S, b = -1; for (let x = 0; x < S; x++) if (ima[y * S + x]) { a = Math.min(a, x); b = x; } return [a, b]; });
  const izlaz = platno(S, S), g = izlaz.getContext('2d'), im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x + 0.5) / S, vv = (y + 0.5) / S, s = u > 0.5 ? 1 : 0, iz = Math.abs(u - 0.5), i = y * S + x, z = 0.345 - vv * 0.375, unutra = s ? kraj[y][1] - x : x - kraj[y][0];
    const crta = Math.sin(x * 1.7 + Math.sin(y * 0.05) * 3) * 0.05 + 1; // pramenovi
    // bok: kosa iznad uha i iza njega, inače koža sa ivice lica
    const kos = Math.max(glatko(z, 0.196, 0.212), glatko(iz, 0.425, 0.445) * glatko(z, 0.05, 0.085));
    let bok = mix(mix(ivica(s, y), kzb, glatko(iz, 0.345, 0.40) * 0.8), ksb.map((q) => q * 0.9 * crta), kos);
    if (z < 0.02) bok = ivica(s, y).map((q) => q * 0.7);
    let c = bok;
    if (ima[i] && !(ima[i] === 2 && jePozadina([slk[i * 3], slk[i * 3 + 1], slk[i * 3 + 2]]))) { c = mix(bok, ujednaci([slk[i * 3], slk[i * 3 + 1], slk[i * 3 + 2]], x, y), glatko(unutra, S * 0.012, S * 0.06)); c = mix(c, ksb.map((q) => q * 0.95 * crta), glatko(z, 0.300, 0.322)); }
    if (vv > RED(-0.012) && u < 0.09) c = [44, 14, 16];
    if (vv > RED(-0.012) && u >= 0.10 && u < 0.24) c = [214, 204, 186];
    if (vv > RED(-0.012) && u >= 0.26 && u < 0.36) c = kzb.map((q) => q * 0.72);
    im.data.set([...c, 255], i * 4);
  }
  g.putImageData(im, 0, 0);
  const mala = platno(M, M), m = mala.getContext('2d'); m.imageSmoothingQuality = 'high'; m.drawImage(izlaz, 0, 0, M, M);
  return mala;
}
