// Matrice i lutka. Prenos iz Blendera: isti nazivi dijelova, ista koljena i laktovi, metri i stepeni.
const R = Math.PI / 180;
export const mix = (a, b, u) => a + (b - a) * u;
export const ss = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
export const zbir = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const izmedju = (a, b, u) => a.map((x, i) => mix(x, b[i], u));
const minus = (a, b) => zbir(a, b, -1);
const puta = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kros = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const duzina = (a) => Math.hypot(a[0], a[1], a[2]);
const jedinica = (a) => { const d = duzina(a) || 1; return [a[0] / d, a[1] / d, a[2] / d]; };
const granice = (x, a) => Math.max(-a, Math.min(a, x));

/** Matrice su po kolonama, kako ih prima WebGL. */
export const JEDAN = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export const NULA = Array(16).fill(0);
export function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 16; c += 4) for (let r = 0; r < 4; r++) o[c + r] = a[r] * b[c] + a[r + 4] * b[c + 1] + a[r + 8] * b[c + 2] + a[r + 12] * b[c + 3];
  return o;
}
export const niz = (...m) => m.reduce(mul);
export const na = (x = 0, y = 0, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const raste = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
export function rot(osa, st) {
  const c = Math.cos(st * R), s = Math.sin(st * R);
  if (osa === 'X') return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
  if (osa === 'Y') return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}
export const baza = (x, y, z, p) => [...x, 0, ...y, 0, ...z, 0, ...p, 1];
export const tacka = (m, p) => [0, 1, 2].map((r) => m[r] * p[0] + m[r + 4] * p[1] + m[r + 8] * p[2] + m[r + 12]);
export const smjer = (m, p) => [0, 1, 2].map((r) => m[r] * p[0] + m[r + 4] * p[1] + m[r + 8] * p[2]);
/** Tačka svijeta u mjerama krutog dijela. */
export const unutra = (m, p) => { const d = minus(p, [m[12], m[13], m[14]]); return [0, 4, 8].map((c) => m[c] * d[0] + m[c + 1] * d[1] + m[c + 2] * d[2]); };
export const mjesto = (m) => [m[12], m[13], m[14]];
/** Mjesto, kvaternion i veličina u matricu. */
export function izTRS(v) {
  const [px, py, pz, , , , , a, b, c] = v, n = Math.hypot(v[3], v[4], v[5], v[6]) || 1, x = v[3] / n, y = v[4] / n, z = v[5] / n, w = v[6] / n;
  return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, px, py, pz, 1];
}
function duz(a, b) {
  let z = minus(b, a);
  const d = Math.max(duzina(z), 1e-5);
  z = z.map((q) => q / d);
  const y = jedinica(kros(z, Math.abs(z[0]) > 0.98 ? [0, 1, 0] : [1, 0, 0]));
  return baza(kros(y, z), y, z.map((q) => q * d), a);
}
/** Lakat ili koljeno, i pravi kraj kad je cilj predaleko. */
function savij(a, b, l1, l2, pol) {
  let d = minus(b, a);
  const dalj = Math.min(Math.max(duzina(d), 1e-4), (l1 + l2) * 0.999), k = (l1 * l1 - l2 * l2 + dalj * dalj) / (2 * dalj);
  d = jedinica(d);
  const s = jedinica(zbir(pol, d, -puta(pol, d)));
  return [zbir(zbir(a, d, k), s, Math.sqrt(Math.max(0, l1 * l1 - k * k))), zbir(a, d, dalj)];
}

const GLAVA = mul(na(0, -0.005, -0.045), raste(1.13));
export const OPUSTEN = { R: [0.25, 0.06, 0.86], L: [-0.25, 0.06, 0.86], fR: [0.1, 0, 0], fL: [-0.1, 0, 0], lean: 0, twist: 0, crouch: 0, head: [0, 0, 0], pR: [0, 0.3, -1], pL: [0, 0.3, -1], oR: [0.5, -0.35, -1], oL: [-0.5, -0.35, -1], curl: 20, calm: 0.9 };
export const pomijesaj = (a, b, u) => (u <= 0 ? a : u >= 1 ? b : Object.fromEntries(Object.keys(OPUSTEN).map((k) => { const x = a[k] ?? OPUSTEN[k], y = b[k] ?? OPUSTEN[k]; return [k, Array.isArray(x) ? izmedju(x, y, u) : mix(x, y, u)]; })));
/** Dvadeset četiri kosti: trup, kukovi, vrat, glava, ramena, dvije ruke po šest, dvije noge po tri. */
export function poza(korijen, q0, gleda) {
  const q = { ...OPUSTEN, ...q0 }, k = Array(30).fill(NULA), sv = (p) => tacka(korijen, p), sm = (p) => smjer(korijen, p);
  const kuk = mul(korijen, na(0, 0, 0.93 - q.crouch)), trup = niz(kuk, rot('Z', q.twist), rot('X', -q.lean)), vrat = mul(trup, na(0, 0.01, 0.6));
  k[0] = trup; k[1] = kuk;
  let [yaw, pitch] = q.head;
  if (gleda) {
    const d = unutra(mul(vrat, na(0, 0, 0.17)), gleda);
    yaw += q.calm * granice((Math.atan2(-d[0], d[1]) / R) * 0.8, 65);
    pitch += q.calm * granice((Math.atan2(d[2], Math.hypot(d[0], d[1])) / R) * 0.75, 45);
  }
  k[2] = k[3] = niz(vrat, rot('Z', yaw), rot('X', pitch), rot('Y', q.head[2]), GLAVA);
  [1, -1].forEach((s, i) => {
    const a = tacka(trup, [s * 0.2, 0, 0.47]), [e, w] = savij(a, sv(i ? q.L : q.R), 0.31, 0.29, sm(i ? q.oL : q.oR)), n = 6 + 6 * i;
    k[4 + i] = na(...a); k[n] = duz(a, e); k[n + 1] = duz(e, w); k[n + 2] = na(...e);
    const z = jedinica(sm(i ? q.pL : q.pR)), x = Math.abs(z[2]) < 0.8 ? sm([0, 0, 1]) : sm([s, 0, 0]), y = jedinica(kros(z, x)), m = baza(kros(y, z), y, z, w), saka = q.curl > 54;
    k[n + 3] = m;
    k[n + 4] = niz(m, na(0, 0, 0.081), rot('X', saka ? 14 : q.curl * 0.8));
    k[n + 5] = mul(m, saka ? niz(na(0.03, -0.016, 0.04), rot('Z', 30), rot('X', 52), rot('Y', -12)) : niz(na(0.033, -0.004, 0.024), rot('Y', 38), rot('X', 14)));
    if (saka) { k[24 + i] = k[n + 4]; k[n + 4] = NULA; }
    const ka = tacka(kuk, [s * 0.09, 0, -0.02]), [ko, st] = savij(ka, zbir(sv(i ? q.fL : q.fR), sm([0, 0, 0.08])), 0.42, 0.42, sm([s * 0.1, 1, 0])), g = 18 + 3 * i, dolje = zbir(st, sm([0, 0, -0.08]));
    k[g] = duz(ka, ko); k[g + 1] = duz(ko, st); k[g + 2] = [...korijen.slice(0, 12), ...dolje, 1];
  });
  return k;
}

export const SJEDI = { crouch: 0.43, fR: [0.11, 0.4, 0], fL: [-0.11, 0.4, 0] };
const RUKE = [[[-0.08, 0.44, 0.84], [0.1, 0.46, 0.8], [-1, 0.15, 0], [1, 0.15, 0], 14], [[0.05, 0.5, 0.785], [-0.05, 0.51, 0.8], [-0.6, 0.8, 0], [0.6, 0.8, 0], 30], [[0.2, 0.5, 0.79], [-0.2, 0.52, 0.79], [0, 1, 0], [0, 1, 0], 70], [[0.06, 0.46, 0.79], [-0.05, 0.48, 0.8], [-0.8, 0.5, 0], [0.8, 0.5, 0], 25], [[0.24, 0.48, 0.8], [-0.24, 0.48, 0.8], [0, 1, 0], [0, 1, 0], 78], [[0.06, 0.44, 0.8], [-0.06, 0.44, 0.8], [-0.6, 0.7, 0.2], [0.6, 0.7, 0.2], 50], [[0.17, 0.5, 0.775], [-0.1, 0.34, 0.8], [-0.4, 1, 0], [0.9, 0.4, 0], 20], [[0.07, 0.34, 0.7], [-0.07, 0.35, 0.7], [-0.6, 0.8, 0], [0.6, 0.8, 0], 30]];
/** Kako ko sjedi dok gleda u tačku svijeta. */
export function sjedi(m, k, t, gleda) {
  const d = unutra(m, gleda), tw = granice((Math.atan2(-d[0], d[1]) / R) * 0.45, 48), w = Math.sin(t * 1.1 + k * 1.9), r = RUKE[k % 8];
  return { ...SJEDI, R: r[0], L: r[1], pR: r[2], pL: r[3], curl: r[4], lean: [2, 5, -1, 3, 4, 1, -3, 2][k % 8] + 1.2 * w, twist: tw, head: [0, -2, 1.5 * w] };
}
/** Glava na stolu, ili zavaljen u stolici. */
export function spava(k, t) {
  const s = k % 8 < 4 ? 1 : -1, d = Math.sin(t * 1.2 + k * 1.7);
  if ([2, 3, 5].includes(k % 8)) return { ...SJEDI, R: [0.17, 0.36, 0.6], L: [-0.13, 0.38, 0.6], pR: [-0.7, 0.7, 0], pL: [0.7, 0.7, 0], lean: -6 + 0.7 * d, head: [s * 12, -4, s * (26 + 3 * (k % 3))], calm: 0 };
  return { ...SJEDI, R: [0.1 + 0.05 * (k % 2), 0.66, 0.775], L: [-0.12, 0.6 + 0.05 * (k % 3), 0.775], pR: [-0.9, 0.5, 0], pL: [0.9, 0.5, 0], oR: [1, 0.1, 0.1], oL: [-1, 0.1, 0.1], lean: 57 + 2 * (k % 3) + 0.8 * d, head: [-s * 70, 10, s * 30], calm: 0 };
}
/** Duh sjedi za svojim mjestom, ruke su mu na stolu. */
export const DUH = { ...SJEDI, R: [0.17, 0.43, 0.80], L: [-0.17, 0.43, 0.80], pR: [-0.3, 1, 0], pL: [0.3, 1, 0], lean: 2 };
