// Od prizora iz animacije.js i sekunde pravi pokret: kosti, lice, kameru i svjetlo.
import { mix, ss, izmedju, niz, na, rot, tacka, unutra, poza, pomijesaj, spava, OPUSTEN, SJEDI } from './tijelo.js';

const puni = new WeakMap();
/** Kadar nasljeđuje sve što je pisalo u prethodnima. */
const nasljedi = (niz_) => { if (!puni.has(niz_)) { let p = {}; puni.set(niz_, niz_.map(([t, k]) => [t, typeof k === 'object' ? (p = { ...p, ...k }) : k])); } return puni.get(niz_); };
function izmedjuKadrova(niz_, t) {
  const k = nasljedi(niz_);
  let i = 0;
  while (i < k.length - 1 && k[i + 1][0] <= t) i++;
  const j = Math.min(i + 1, k.length - 1);
  return { a: k[i][1], b: k[j][1], u: i === j ? 0 : ss(t, k[i][0], k[j][0]) };
}
const spoji = (x, y, u) => (typeof x === 'number' && typeof y === 'number' ? mix(x, y, u) : Array.isArray(x) && Array.isArray(y) ? izmedju(x, y, u) : x ?? y);
export function vrijednosti(niz_, t) {
  if (!niz_) return {};
  const { a, b, u } = izmedjuKadrova(niz_, t);
  return Object.fromEntries(Object.keys({ ...a, ...b }).map((k) => [k, spoji(a[k], b[k], u)]));
}
/** Vrijednost koja skoči, a ne klizi: broj svijeća, prazna slika. */
export const skok = (niz_, t) => niz_?.reduce((v, [od, x]) => (od <= t ? x : v), niz_[0][1]);

/** m je stolica od koje se mjeri, k broj sjedala, tacke su mjesta na meti po imenu. */
export function pokret(niz_, t, sat, { m, k, sjedi, tacke = {} }) {
  const { a, b, u } = izmedjuKadrova(niz_, t), nula = [0, 0, 0];
  const v = (q, x, n) => (q.san ? n : q[x] ?? n);
  const kor = izmedju(v(a, 'kor', nula), v(b, 'kor', nula), u), okret = mix(v(a, 'okret', 0), v(b, 'okret', 0), u), nagib = mix(v(a, 'nagib', 0), v(b, 'nagib', 0), u);
  const korijen = niz(m, na(...kor), rot('Z', okret), rot('X', nagib)), gdje = (p) => (typeof p === 'string' ? tacke[p] : p && tacka(m, p));
  const cijela = (q) => {
    if (q.san) return { ...OPUSTEN, ...spava(k, sat) };
    const z = { ...OPUSTEN, ...(sjedi && SJEDI), ...q };
    for (const x of ['R', 'L']) z[x] = q[x] ? unutra(korijen, gdje(q[x]) ?? tacka(korijen, OPUSTEN[x])) : OPUSTEN[x];
    return z;
  };
  const q = { ...pomijesaj(cijela(a), cijela(b), Math.max(u, 1e-6)) }, ga = !a.san && gdje(a.gleda), gb = !b.san && gdje(b.gleda);
  q.curl = (u < 0.5 ? cijela(a) : cijela(b)).curl;
  const gleda = ga && gb ? izmedju(ga, gb, u) : ga || gb || null;
  if (gleda) q.calm = 0.9 * ((ga ? 1 - u : 0) + (gb ? u : 0));
  const la = a.san ? { blink: 1 } : a.lice ?? {}, lb = b.san ? { blink: 1 } : b.lice ?? {};
  return { korijen, kosti: poza(korijen, q, gleda), lice: Object.fromEntries(Object.keys({ ...la, ...lb }).map((x) => [x, mix(la[x] ?? 0, lb[x] ?? 0, u)])), drzi: a.drzi };
}
/** Mjesta na onome kome se radi. */
export const naMeti = (kosti) => ({ glava: tacka(kosti[3], [0, -0.04, 0.27]), vrat: tacka(kosti[3], [0.075, 0.0, 0.01]), rame: tacka(kosti[0], [0.2, 0, 0.5]) });
