import { ocisti, promijesaj } from '../pomocno.js';
import { TEZINE } from '../../public/zajednicko/modovi.js';
import { pitanja as opsta } from '../sadrzaj/dvadeset.js';

export const PITANJA = 20, RUNDA_S = 120;
const TEMA_S = 60, NAJAVA_S = 60, REZULTAT_S = 20;
const cekaj = (tekst) => ({ vrsta: 'cekaj', tekst });
const uSobi = (soba, id) => soba.igraci.some((p) => p.id === id);
const tacnih = (s) => s.ocjene.filter(Boolean).length;

/** Ko čita i ocjenjuje: domaćin, a ako je on na redu ili nije u igri, prvi drugi igrač na vezi. Samo on vidi odgovor. */
export function voditelj(soba) {
  const s = soba.stanje, moze = (p) => p && p.veza && p.id !== s.naRedu && s.ucesnici.includes(p.id);
  return moze(soba.domacin) ? soba.domacin.id : soba.igraci.find(moze)?.id ?? null;
}
/** Naruči pitanja čim igrač pošalje temu, da su gotova dok dođe na red. */
function naruci(soba, id) {
  const s = soba.stanje, { tema, tezine } = s.teme[id];
  const gotovo = (pitanja) => { if (soba.stanje !== s) return; s.teme[id].pitanja = pitanja; soba.naPromjenu(); };
  if (!soba.pisiPitanja) return gotovo(null);
  soba.pisiPitanja(tema, soba.paket, tezine, () => soba.stanje === s && uSobi(soba, id)).then(gotovo, () => gotovo(null));
}
/** undefined: još se pišu, null: nisu uspjela */
const spremna = (s, id) => s.teme[id].pitanja !== undefined;
function sljedeci(soba) {
  const s = soba.stanje;
  s.red = s.red.filter((id) => uSobi(soba, id));
  const id = s.red.find((x) => spremna(s, x)) ?? s.red[0]; // ko ima pitanja ide prvi, da se ne čeka
  if (!id) return soba.kraj();
  s.red = s.red.filter((x) => x !== id);
  Object.assign(s, { naRedu: id, runda: s.runda + 1, ocjene: [], krenuli: false });
  soba.naKorak('najava', NAJAVA_S);
}

export default {
  pocni(soba) {
    const s = soba.stanje, igraju = s.ucesnici.filter((id) => id !== soba.domacin.id);
    Object.assign(s, { igraju, red: promijesaj(igraju, soba.rnd), teme: {}, naRedu: null, runda: 0, redni: 0, ocjene: [], krenuli: false });
  },
  istekloVrijeme(soba) {
    const s = soba.stanje;
    if (soba.korak === 'uputstvo') return soba.naKorak('teme', TEMA_S);
    if (soba.korak === 'teme') {
      s.red.filter((id) => !s.teme[id]).forEach((id) => { s.teme[id] = { tema: 'Opšte znanje', tezine: [], pitanja: null }; });
      return sljedeci(soba);
    }
    if (soba.korak === 'najava') {
      if (!uSobi(soba, s.naRedu)) return sljedeci(soba);
      const t = s.teme[s.naRedu];
      s.rezerva = !t.pitanja;
      s.pitanja = t.pitanja ?? soba.izvuci(opsta, PITANJA);
      return soba.naKorak('pitanja', RUNDA_S);
    }
    if (soba.korak === 'pitanja' && uSobi(soba, s.naRedu)) {
      soba.boduj(s.naRedu, tacnih(s));
      return soba.naKorak('rezultat', REZULTAT_S);
    }
    return sljedeci(soba);
  },
  primi(soba, igrac, p) {
    const s = soba.stanje, { id } = igrac;
    if (p.tip === 'tema' && soba.korak === 'teme' && s.igraju.includes(id) && !s.teme[id]) {
      const tema = ocisti(p.tekst, 50);
      if (!tema) return 'Upiši temu.';
      const isti = (x) => x.toLocaleLowerCase('bs');
      if (Object.values(s.teme).some((x) => isti(x.tema) === isti(tema))) return 'Tu temu već neko ima. Izaberi drugu.';
      const tezine = Object.keys(TEZINE).filter((t) => Array.isArray(p.tezine) && p.tezine.includes(t));
      if (!tezine.length) return 'Izaberi bar jednu težinu.';
      s.teme[id] = { tema, tezine };
      naruci(soba, id);
      return true;
    }
    if (id !== voditelj(soba)) return;
    if (p.tip === 'kreni' && soba.korak === 'najava' && p.runda === s.runda && spremna(s, s.naRedu)) { s.krenuli = true; return true; }
    if (p.tip === 'ocjena' && soba.korak === 'pitanja' && typeof p.tacno === 'boolean' && p.redni === s.redni && s.ocjene.length < PITANJA) {
      s.ocjene.push(p.tacno);
      s.redni++; // raste kroz cijelu igru, pa dvostruki dodir ne ocijeni i sljedeće pitanje
      return true;
    }
  },
  gotovi(soba) { return soba.korak === 'teme' ? Object.keys(soba.stanje.teme) : []; },
  sviGotovi(soba) {
    const s = soba.stanje;
    if (soba.korak === 'teme') { const a = soba.aktivni().filter((p) => s.igraju.includes(p.id)); return a.length > 0 && a.every((p) => s.teme[p.id]); }
    if (soba.korak === 'najava') return s.krenuli || !uSobi(soba, s.naRedu);
    // Odgovara se naglas, pa zaključan telefon ne prekida rundu.
    if (soba.korak === 'pitanja') return s.ocjene.length >= PITANJA || !uSobi(soba, s.naRedu);
    return false;
  },
  prikazEkran(soba) {
    const s = soba.stanje;
    if (soba.korak === 'teme') return { vrsta: 'teme' };
    const p = soba.igrac(s.naRedu);
    const z = { runda: s.runda, rundi: s.runda + s.red.filter((id) => uSobi(soba, id)).length, ime: p.ime, izgled: p.izgled, tema: s.teme[p.id].tema };
    if (soba.korak === 'najava') return { vrsta: 'najava', ...z, tezine: s.teme[p.id].tezine, spremno: spremna(s, p.id), rezerva: s.teme[p.id].pitanja === null };
    const o = { ...z, tema: s.rezerva ? 'Opšte znanje' : z.tema, tacno: tacnih(s), od: PITANJA };
    if (soba.korak === 'pitanja') return { vrsta: 'brzoPitanje', ...o, broj: Math.min(s.ocjene.length + 1, PITANJA), pitanje: s.pitanja[s.ocjene.length]?.pitanje ?? '', ocjene: s.ocjene };
    return { vrsta: 'brziRezultat', ...o, pitanja: s.ocjene.map((tacno, i) => ({ ...s.pitanja[i], tacno })) };
  },
  prikazIgrac(soba, igrac) {
    const s = soba.stanje, { id } = igrac;
    if (soba.korak === 'teme') {
      if (!s.igraju.includes(id)) return cekaj('Ti vodiš kviz. Igrači biraju teme, a ti ćeš čitati pitanja i ocjenjivati.');
      return s.teme[id] ? cekaj(`Tvoja tema: ${s.teme[id].tema}. Čekamo ostale.`) : { vrsta: 'upisiTemu' };
    }
    const p = soba.igrac(s.naRedu), { tema, pitanja } = s.teme[p.id], vodi = voditelj(soba) === id;
    if (soba.korak === 'najava') {
      if (vodi) return { vrsta: 'vodi', runda: s.runda, ime: p.ime, tema, tezine: s.teme[p.id].tezine, spremno: spremna(s, p.id), rezerva: pitanja === null };
      return cekaj(id === p.id ? 'Ti si na redu! Pripremi se, odgovaraš naglas.' : `Na redu je ${p.ime}. Tema: ${tema}.`);
    }
    if (soba.korak === 'pitanja') {
      if (vodi && s.pitanja[s.ocjene.length]) return { vrsta: 'ocijeni', redni: s.redni, broj: s.ocjene.length + 1, od: PITANJA, ...s.pitanja[s.ocjene.length], tacno: tacnih(s) };
      return cekaj(id === p.id ? 'Odgovaraj naglas! Ne znaš? Reci „dalje“.' : `Odgovara ${p.ime}. Ne pomaži!`);
    }
    return id === p.id ? { vrsta: 'ishod', bodovi: tacnih(s), tekst: `Tačnih odgovora: ${tacnih(s)} od ${PITANJA}` } : cekaj(`${p.ime}: ${tacnih(s)} od ${PITANJA}`);
  },
};
