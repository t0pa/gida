// Robot koji izgovara imena kad nema modela glasa. Računa zvuk sam, slovo po slovo, pa radi na svakom računaru, bez interneta i bez ijedne biblioteke.
// Bosanski se čita kako se piše, pa je svako slovo jedan glas: rezonancije usta (F1, F2, F3), zujanje glasnica i šum.
import { readFileSync } from 'node:fs';

const HZ = 24000, PAUZA = 0.45, VISINA = 112;
// F: rezonancije, g: glasnice, s: šum i njegova visina i širina, d: dah kroz usta, ms: trajanje
const SAMOGLASNICI = { a: [730, 1250, 2500], e: [500, 1800, 2550], i: [290, 2250, 2950], o: [480, 900, 2500], u: [320, 720, 2350], ə: [500, 1400, 2450] };
const ZVONKI = { m: [250, 950, 2200, 0.4, 75], n: [250, 1600, 2500, 0.4, 70], ń: [250, 2150, 2850, 0.4, 85], l: [350, 1250, 2700, 0.55, 65], ĺ: [300, 2050, 2800, 0.5, 80], j: [270, 2250, 3000, 0.6, 65], v: [300, 1000, 2250, 0.4, 60] };
const STRUJNI = { s: [6500, 2200, 0.32, 0, 1700], z: [6500, 2200, 0.16, 0.35, 1700], š: [3000, 1200, 0.36, 0, 1850], ž: [3000, 1200, 0.18, 0.35, 1850], f: [5000, 6000, 0.1, 0, 1100], h: [1600, 1200, 0.2, 0, 1500] };
const PRASKAVI = { p: [900, 1500, 900, 0], b: [900, 1500, 900, 1], t: [4300, 2500, 1750, 0], d: [4300, 2500, 1750, 1], k: [1900, 900, 1800, 0], g: [1900, 900, 1800, 1] };
const SLIVENI = { c: ['s', 0], č: ['š', 0], ć: ['ś', 0], ǆ: ['š', 1], đ: ['ś', 1] };
const CIRILICA = Object.fromEntries([...'абвгдђежзијклљмнњопрстћуфхцчџш'].map((c, i) => [c, 'a b v g d đ e ž z i j k l lj m n nj o p r s t ć u f h c č dž š'.split(' ')[i]]));
const CIFRE = ['nula', 'jedan', 'dva', 'tri', 'četiri', 'pet', 'šest', 'sedam', 'osam', 'devet'], STRANA = { q: 'k', w: 'v', x: 'ks', y: 'i', ß: 's', ø: 'o', æ: 'e', œ: 'e', ł: 'l', ı: 'i' };

/** Riječi rastavljene na glasove. Naglasci se skidaju, a č, ć, š, ž i đ ostaju. Prazno ako nema šta da se izgovori. */
export function glasovi(ime) {
  const slova = [...ime.normalize('NFC').toLowerCase()].map((c) => CIRILICA[c] ?? (CIFRE[c] && !/\p{L}/u.test(ime) ? ` ${CIFRE[c]} ` : 'čćšžđ'.includes(c) ? c : c.normalize('NFD').replace(/\p{M}/gu, '').replace(/./gu, (z) => STRANA[z] ?? z))).join('');
  return slova.split(/[^a-zčćšžđ]+/).filter(Boolean).map((r) => {
    const g = [...r.replaceAll('dž', 'ǆ').replaceAll('lj', 'ĺ').replaceAll('nj', 'ń').replace(/(.)\1+/gu, '$1')];
    return g.some((x) => SAMOGLASNICI[x]) || g.includes('r') ? g : g.flatMap((x) => [x, 'ə']); // „BMW“ se sriče
  });
}

function odsjecci(rijeci) {
  const van = [], dodaj = (ms, F, o = {}) => van.push({ ms, F, g: 0, s: 0, sf: 3000, sb: 1500, d: 0, ...o });
  rijeci.forEach((r, n) => {
    if (n) dodaj(90, SAMOGLASNICI.ə);
    const zadnji = r.findLastIndex((x) => SAMOGLASNICI[x]), prvi = r.findIndex((x) => SAMOGLASNICI[x]);
    r.forEach((x, i) => {
      const susjed = SAMOGLASNICI[r[i + 1]] ?? SAMOGLASNICI[r[i - 1]] ?? SAMOGLASNICI.ə;
      const strujanje = (q, ms) => { const [sf, sb, s, g, F2] = q === 'ś' ? [3900, 1300, 0.34, 0, 2100] : STRUJNI[q]; dodaj(ms, [300, F2, 2600], { s, sf, sb, g }); };
      const zatvor = (F2, zvucan, ms = 80) => dodaj(ms, [220, F2, 2500], { g: zvucan ? 0.16 : 0, tup: true });
      if (SAMOGLASNICI[x]) dodaj(x === 'ə' ? 90 : (i === prvi ? 175 : 135) + (i === zadnji ? 40 : 0), SAMOGLASNICI[x], { g: 1 });
      else if (ZVONKI[x]) { const [a, b, c, g, ms] = ZVONKI[x]; dodaj(ms, [a, b, c], { g }); }
      else if (x === 'r') { const slog = !SAMOGLASNICI[r[i - 1]] && !SAMOGLASNICI[r[i + 1]]; for (let k = 0; k < (slog || i === r.length - 1 ? 3 : 2); k++) { dodaj(28, [350, 1450, 2000], { g: 0.05, tup: true }); dodaj(slog ? 50 : 34, [500, 1400, 2100], { g: 0.8, tup: true }); } }
      else if (STRUJNI[x]) x === 'h' ? dodaj(85, susjed, { d: 0.35 }) : strujanje(x, 105);
      else if (PRASKAVI[x]) { const [sf, sb, F2, zv] = PRASKAVI[x], usne = 'pb'.includes(x); zatvor(F2, zv); dodaj(zv ? 14 : 28, [300, F2, 2500], { s: usne ? 0.25 : 'kg'.includes(x) ? 0.8 : 0.5, sf: 'kg'.includes(x) ? Math.max(1200, susjed[1] + 150) : sf, sb, g: zv ? 0.3 : 0, tup: true }); if (!zv) dodaj(26, susjed, { d: 0.22 }); }
      else { const [q, zv] = SLIVENI[x]; zatvor(1900, zv, 55); strujanje(q, zv ? 60 : 85); if (zv) van.at(-1).g = 0.35; }
    });
  });
  dodaj(70, van.at(-1).F);
  return van;
}

const rezonator = () => { let y1 = 0, y2 = 0; return (x, f, b) => { const r = Math.exp((-Math.PI * b) / HZ), B = 2 * r * Math.cos((2 * Math.PI * f) / HZ), C = -r * r, y = (1 - B - C) * x + B * y1 + C * y2; y2 = y1; y1 = y; return y; }; };

/** Ime kao niz uzoraka između -1 i 1, ili null ako nema nijednog slova ni cifre. */
export function izgovori(ime) {
  const rijeci = glasovi(ime);
  if (!rijeci.length) return null;
  const od = odsjecci(rijeci), ukupno = od.reduce((n, x) => n + Math.round((x.ms * HZ) / 1000), 0), van = new Float32Array(ukupno);
  const usta = [0, 1, 2, 3].map(rezonator), sum = rezonator(), sirina = [80, 100, 150, 250], st = { F: [...od[0].F], g: 0, s: 0, d: 0 };
  let faza = 0, sjeme = 7, i = 0, pr = 0;
  for (const x of od) {
    const n = Math.round((x.ms * HZ) / 1000), brzoF = 1 - Math.exp(-1 / (0.014 * HZ)), brzoG = 1 - Math.exp(-1 / ((x.tup ? 0.003 : 0.008) * HZ));
    for (let k = 0; k < n; k++, i++) {
      for (let q = 0; q < 3; q++) st.F[q] += (x.F[q] - st.F[q]) * brzoF;
      for (const q of ['g', 's', 'd']) st[q] += (x[q] - st[q]) * brzoG;
      faza += (VISINA * (1 - 0.14 * (i / ukupno))) / HZ; if (faza >= 1) faza -= 1;
      const puls = faza < 0.4 ? 0.5 * (1 - Math.cos((Math.PI * faza) / 0.4)) : faza < 0.56 ? Math.cos((Math.PI * (faza - 0.4)) / 0.32) : 0; // otvaranje i zatvaranje glasnica
      sjeme = (Math.imul(sjeme, 1664525) + 1013904223) | 0;
      const bijeli = sjeme / 2147483648, izvor = (puls - pr) * 9; pr = puls;
      let y = izvor * st.g + bijeli * st.d * 0.8;
      y = usta[3](usta[2](usta[1](usta[0](y, st.F[0], sirina[0]), st.F[1], sirina[1]), st.F[2], sirina[2]), 3600, sirina[3]);
      van[i] = y + sum(bijeli, x.sf, x.sb) * st.s * 1.6;
    }
  }
  // jednako glasno kao pripovjedač
  const vrh = van.reduce((m, v) => Math.max(m, Math.abs(v)), 0), glasni = van.filter((v) => Math.abs(v) > vrh * 0.05), jacina = Math.min(0.1 / Math.sqrt(glasni.reduce((z, v) => z + v * v, 0) / glasni.length), 0.95 / vrh);
  return van.map((v) => v * jacina);
}

/** Snimljeni početak iz server/pripovjedac: wav, 24 kHz, jedan kanal, 16 bita. */
const pocetak = (ime) => { const b = readFileSync(new URL(`./pripovjedac/${ime}.wav`, import.meta.url)), i = b.indexOf('data', 12, 'latin1'), n = Math.floor(Math.min(b.readUInt32LE(i + 4), b.length - i - 8) / 2); return Int16Array.from({ length: n }, (_, k) => b.readInt16LE(i + 8 + k * 2)); };
function wav(dijelovi) {
  const n = dijelovi.reduce((z, x) => z + x.length, 0), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(HZ, 24); b.writeUInt32LE(HZ * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  let i = 44; for (const x of dijelovi) for (const v of x) { b.writeInt16LE(v, i); i += 2; }
  return { b, traje: n / HZ };
}

/** Iste četiri replike kao u pripovjedac.py: snimljeni početak, pauza, pa ime. Vraća { replika: { b, traje } }, ili null ako se ime ne može izgovoriti. */
export function robot({ ime, rod }) {
  const zvuk = izgovori(ime);
  if (!zvuk) return null;
  const kraj = Int16Array.from(zvuk, (v) => Math.round(v * 32767)), tisina = new Int16Array(PAUZA * HZ), r = rod === 'z' ? 'z' : 'm';
  const spoji = (...x) => wav([...x.flatMap((q) => [pocetak(q), tisina]), kraj]);
  return { 'noc-smrt': spoji(`umro-${r}`), presuda: spoji(`osudjen-${r}`), 'pobjeda-djavo': spoji('pobjeda-djavo', 'bio'), 'pobjeda-ekipa': spoji('pobjeda-ekipa', 'bio') };
}
