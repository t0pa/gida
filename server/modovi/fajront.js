import { readFileSync } from 'node:fs';
import { promijesaj } from '../pomocno.js';
import { ucitajGlas } from '../glas.js';
import { ULOGE } from '../../public/fajront/uloge.js';
import { UDAR } from '../../public/fajront/animacije.js';

/** Snimljeni pokreti svake smrti: ime -> sjedalo žrtve -> [koliko traje, kad se smije reći uloga], u sekundama. Preglednik ih uživo stavlja na prave igrače. */
export const SMRTI = JSON.parse(readFileSync(new URL('../../public/fajront/smrti.json', import.meta.url)));
/** Sjedala 0 do 7 su iza stola, a 8 do 14 ispred njega, leđima prema ekranu. */
const SJEDALA = { 4: [1, 3, 4, 6], 5: [1, 2, 4, 5, 6], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] };
const NAPRIJED = [8, 9, 10, 11, 12, 13, 14];
export const sjedala = (n) => SJEDALA[n] ?? [0, 1, 2, 3, 4, 5, 6, 7, ...NAPRIJED].slice(0, n);
/** Poslije ubistva još ovoliko sekundi: duh se digne iz tijela i sjedne. */
const DUH_S = 4.5;
/** Kojim redom pripovjedač noću budi uloge. Ko nije ovdje, spava cijelu noć. */
const BUDE_SE = ['doktor', 'djavo', 'policajac'];
/** Šta pripovjedač govori. Snimak je public/fajront/glas/<naziv>.mp3; nova replika se doda ovdje i pusti kroz `korak`. */
export const REPLIKE = {
  garderoba: 'Obucite se i slikajte.', uloga: 'Pogledajte ko ste. Nikome ne pokazujte.',
  noc: 'Pada noć. Svi zatvorite oči.',
  'doktor-budi': 'Doktor se budi.', 'doktor-spava': 'Doktor ide spavati.',
  'djavo-budi': 'Đavo se budi.', 'djavo-spava': 'Đavo ide spavati.',
  'policajac-budi': 'Policajac se budi.', 'policajac-spava': 'Policajac ide spavati.',
  svanulo: 'Svanulo je. Otvorite oči.',
  'noc-smrt': 'Neko se više ne budi.', 'noc-mir': 'Noćas niko nije umro.',
  dan: 'Ko je đavo?', glasanje: 'Vrijeme je za glasanje.', presuda: 'Presuda je pala.', 'nema-presude': 'Danas niko ne umire.', smrt: 'Krvnik dolazi.',
  'bio-civil': 'Bio je to civil.', 'bio-doktor': 'Bio je to doktor.', 'bio-policajac': 'Bio je to policajac.',
  'pobjeda-djavo': 'Đavo je pobijedio.', 'pobjeda-ekipa': 'Đavo je mrtav. Ekipa je pobijedila.',
};
const glas = () => ucitajGlas('fajront/glas', REPLIKE);
/** Replika bez snimka je pauza od ovoliko sekundi, a poslije snimka se sačeka još malo. */
const BEZ_SNIMKA_S = 2, PREDAH_S = 0.4;
/** Mrtvog doktora ili policajca pripovjedač i dalje zove, pa se čeka kao da neko bira. */
const PRAZNO_S = [4, 12];
const NOC = ['prica', 'noc', 'prizor'];
/** Dovoljno i za slikanje. Prije toga se ide dalje čim su svi gotovi. */
const GARDEROBA_S = 180;
export const vrijemeRazgovora = (zivih) => 30 + 15 * zivih;

/** Jedan đavo, jedan doktor, jedan policajac, a svi ostali su civili. */
export function podijeliUloge(ids, rnd = Math.random) {
  return Object.fromEntries(promijesaj(ids, rnd).map((id, i) => [id, ['djavo', 'doktor', 'policajac'][i] ?? 'civil']));
}
/** Koga đavo ubije te noći; null ako nije birao, ako je doktor pogodio ili ako meta više nije u igri. */
export function zrtvaNoci({ mete, uloge, zivi }) {
  const meta = (uloga) => mete[zivi.find((id) => uloge[id] === uloga)];
  const z = meta('djavo');
  return z && z !== meta('doktor') && zivi.includes(z) ? z : null;
}
/** Ispada samo onaj ko sam ima najviše glasova. */
export function prebroj(glasovi, zivi) {
  const broj = {};
  for (const za of Object.values(glasovi)) if (zivi.includes(za)) broj[za] = (broj[za] ?? 0) + 1;
  const vrh = Math.max(0, ...Object.values(broj));
  const prvi = Object.keys(broj).filter((k) => broj[k] === vrh);
  return { broj, osudjen: prvi.length === 1 ? prvi[0] : null };
}
/** Đavo pobjeđuje kad ostane sa samo još jednim živim. */
export function pobjednik(zivi, uloge) {
  if (!zivi.some((id) => uloge[id] === 'djavo')) return 'ekipa';
  return zivi.length <= 2 ? 'djavo' : null;
}

const ime = (soba, id) => ({ id, ime: soba.igrac(id).ime });
const izgled = (soba, id) => { const { izgled, lik, odijelo } = soba.igrac(id); return { izgled, lik, odijelo }; };
/** Živi koji nisu izbačeni iz sobe. */
const zivi = (soba) => soba.stanje.zivi.filter((id) => soba.igraci.some((p) => p.id === id));
/** Ko gdje sjedi, isto za sve. Uloge su unutra tek na kraju igre. */
const sto = (soba, uloge) => {
  const s = soba.stanje;
  return s.ucesnici.filter((id) => id === s.zrtva || soba.igraci.some((p) => p.id === id)).map((id) => ({ ...ime(soba, id), ...izgled(soba, id), mjesto: s.sjedi[id], mrtav: !s.zivi.includes(id), ...(uloge && { uloga: s.uloge[id] }) }));
};
const tijelo = (s, od) => ({ uloga: 'djavo', kad: 'jutro', ime: s.ubistvo, meta: s.zrtva, od });
/** Ko radi u prizoru, u svom liku. */
const glumac = (soba, id) => ({ id, ...izgled(soba, id) });
const krajIgre = (soba) => pobjednik(zivi(soba), soba.stanje.uloge);

function pobjeda(soba) {
  const s = soba.stanje;
  s.pobjednik = krajIgre(soba);
  s.ucesnici.filter((id) => (s.uloge[id] === 'djavo') === (s.pobjednik === 'djavo')).forEach((id) => soba.boduj(id, 100));
  korak(soba, 'pobjeda', 15, `pobjeda-${s.pobjednik}`, drzi(s, 'djavo'));
}
const SKIDANJE_MS = 4000; // tek gotovo ime veliki ekran još skida, pa bi počelo od pola
/** Novi korak uz repliku. Traje bar koliko i njen snimak. Ako je ko umro i pripovjedač zna njegovo ime, kaže ga umjesto opšte replike. */
function korak(soba, ime, sekundi, replika, ko) {
  const s = soba.stanje, p = ko && soba.igrac(ko), saImenom = p && !(Date.now() - p.snimciOd < SKIDANJE_MS) && p.snimci?.[replika], snimci = saImenom ? [saImenom] : s.glas[replika];
  const snimak = snimci?.[Math.floor(soba.rnd() * snimci.length)];
  s.govori = snimak && { put: snimak.put, n: (s.brojGlasova = (s.brojGlasova ?? 0) + 1) };
  soba.naKorak(ime, Math.max(sekundi, snimak ? snimak.traje + PREDAH_S : 0));
}
const drzi = (s, uloga) => s.ucesnici.find((id) => s.uloge[id] === uloga);
/** Ko je noću budan i gleda u telefon. */
const budan = (soba) => { const s = soba.stanje, id = ['noc', 'prizor'].includes(soba.korak) ? drzi(s, s.budi) : null; return id && zivi(soba).includes(id) ? id : null; };
/** Noć je red koraka: replika, pa za svaku ulogu poziv, izbor, prizor i spavanje. */
function sljedeceNocu(soba) {
  const s = soba.stanje, k = s.red.shift();
  if (!k) return svanulo(soba);
  s.budi = k.budi;
  if (k.replika) return korak(soba, 'prica', s.glas[k.replika] ? 0 : BEZ_SNIMKA_S, k.replika);
  if (k.korak === 'prizor') { izaberiPrizor(soba, budan(soba)); return korak(soba, 'prizor', UDAR); }
  korak(soba, 'noc', zivi(soba).includes(drzi(s, k.budi)) ? 45 : PRAZNO_S[0] + soba.rnd() * (PRAZNO_S[1] - PRAZNO_S[0]));
}
function svanulo(soba) {
  const s = soba.stanje;
  s.zrtva = zrtvaNoci({ mete: s.mete, uloge: s.uloge, zivi: zivi(soba) });
  s.danju = false;
  const meta = s.mete[drzi(s, 'policajac')];
  if (meta && !s.provjere.includes(meta)) s.provjere.push(meta);
  jutro(soba);
}
function noc(soba) {
  if (krajIgre(soba)) return pobjeda(soba);
  const s = soba.stanje;
  // kad se uloge mrtvih otkrivaju, svi znaju da te uloge nema, pa je ne treba ni zvati
  const zovu = BUDE_SE.filter((u) => !s.pokaziUloge || s.zivi.includes(drzi(s, u)));
  const red = [{ replika: 'noc' }, ...zovu.flatMap((budi) => [{ replika: `${budi}-budi` }, { korak: 'noc', budi }, { korak: 'prizor', budi }, { replika: `${budi}-spava` }]), { replika: 'svanulo' }];
  Object.assign(s, { noc: s.noc + 1, mete: {}, prizori: {}, zrtva: null, red });
  sljedeceNocu(soba);
}
function dan(soba) {
  if (krajIgre(soba)) return pobjeda(soba);
  soba.stanje.spremni = [];
  korak(soba, 'dan', vrijemeRazgovora(zivi(soba).length), 'dan');
}
const poslijeSmrti = (soba) => (soba.stanje.danju ? noc(soba) : dan(soba));
/** Umiranje traje u jednom komadu, ali se uloga mrtvog šalje tek u drugom dijelu. */
function umire(soba, ime, traje, otkrice, replika) {
  const s = soba.stanje;
  s.otkrice = s.pokaziUloge ? otkrice : traje;
  korak(soba, ime, s.otkrice, replika, s.zrtva);
  if (!s.pokaziUloge) { s.ostatak = 0; return; }
  // uloga se kaže na vrijeme i kad snimak govori duže
  const cijelo = Math.max(traje, soba.trajanje / 1000);
  s.ostatak = cijelo - s.otkrice;
  soba.naKorak(ime, s.otkrice);
}
const jedan = (soba, a) => { const k = Object.keys(a ?? {}); return k[Math.floor(soba.rnd() * k.length)]; };
/** Ko je noću birao, na svom telefonu gleda prizor svoje uloge. */
function izaberiPrizor(soba, id) {
  const s = soba.stanje, za = id && s.mete[id];
  if (!za || !zivi(soba).includes(za)) return;
  const a = ULOGE[s.uloge[id]].animacije, kad = za === id && a.sebe ? 'sebe' : 'noc';
  s.prizori[id] = { uloga: s.uloge[id], kad, ime: jedan(soba, a[kad]), meta: za };
}
/** Ujutro žrtva vidi isti prizor do kraja, a ostali samo tijelo. */
function jutro(soba) {
  const s = soba.stanje;
  if (!s.zrtva) return korak(soba, 'jutro', 6, 'noc-mir');
  s.ubica = Object.keys(s.prizori).find((id) => s.uloge[id] === 'djavo');
  const { ime: nocni } = s.prizori[s.ubica], sve = ULOGE.djavo.animacije.jutro;
  s.ubistvo = Object.hasOwn(sve, nocni) ? nocni : jedan(soba, sve);
  const { traje } = sve[s.ubistvo];
  umire(soba, 'jutro', traje + DUH_S, traje, 'noc-smrt');
}
/** Bira se već uz presudu, da uređaji skinu snimak prije nego što zatreba. */
function izaberiSmrt(soba) {
  const s = soba.stanje;
  const mjesto = s.sjedi[s.zrtva], bacac = zivi(soba).some((id) => s.sjedi[id] === 2);
  s.smrt = s.smrti.find((x) => SMRTI[x][mjesto] && (x !== 'stolica' || bacac)); // stolicu baca onaj sa sjedala 2
  s.smrti = [...s.smrti.filter((x) => x !== s.smrt), s.smrt]; // ista se ponavlja tek kad prođu ostale
}
function smrt(soba) {
  const s = soba.stanje, [traje, otkrice] = SMRTI[s.smrt][s.sjedi[s.zrtva]];
  umire(soba, 'smrt', traje + 1.5, otkrice, 'smrt');
}

export default {
  najmanje: 4,
  bezUputstva: true,
  /** Slika i odijelo se u toku igre mijenjaju samo dok traje garderoba. */
  presvlacenje: (soba) => soba.korak === 'garderoba',
  glas,
  replike: REPLIKE,
  pocni(soba) {
    const s = soba.stanje;
    Object.assign(s, { glas: glas().snimci, uloge: podijeliUloge(s.ucesnici, soba.rnd), zivi: [...s.ucesnici], sjedi: Object.fromEntries(promijesaj(s.ucesnici, soba.rnd).map((id, i) => [id, sjedala(s.ucesnici.length)[i]])), smrti: promijesaj(Object.keys(SMRTI), soba.rnd), noc: 0, spremni: [], mete: {}, glasovi: {}, provjere: [], zrtva: null, danju: false });
  },
  istekloVrijeme(soba) {
    const s = soba.stanje;
    if (soba.korak === 'pobjeda') return soba.kraj();
    // izbacivanje može završiti igru usred svakog od ovih koraka
    if (['uputstvo', 'garderoba', 'uloga', ...NOC, 'dan', 'glasanje'].includes(soba.korak) && krajIgre(soba)) return pobjeda(soba);
    switch (soba.korak) {
      case 'uputstvo': return korak(soba, 'garderoba', GARDEROBA_S, 'garderoba');
      case 'garderoba': s.spremni = []; return korak(soba, 'uloga', 40, 'uloga');
      case 'uloga': return noc(soba);
      case 'prica': case 'noc': case 'prizor': return sljedeceNocu(soba);
      case 'dan': s.glasovi = {}; return korak(soba, 'glasanje', 45, 'glasanje');
      case 'glasanje':
        s.ishod = prebroj(s.glasovi, zivi(soba));
        s.zrtva = s.ishod.osudjen;
        s.danju = true;
        if (s.zrtva) izaberiSmrt(soba);
        return korak(soba, 'osuda', 7, s.zrtva ? 'presuda' : 'nema-presude', s.zrtva);
      case 'osuda': return s.zrtva ? smrt(soba) : noc(soba);
      case 'jutro': if (!s.zrtva) return dan(soba);
      // falls through
      case 'smrt': if (s.ostatak > 0) return korak(soba, 'otkrice', s.ostatak, `bio-${s.uloge[s.zrtva]}`); // ista smrt ide dalje, a uloga se tek sad šalje
      // falls through
      case 'otkrice':
        s.zivi = s.zivi.filter((id) => id !== s.zrtva);
        return poslijeSmrti(soba);
    }
  },
  primi(soba, igrac, p) {
    const s = soba.stanje;
    const id = igrac.id;
    const ziv = s.zivi.includes(id);
    if (p.tip === 'spreman' && (['garderoba', 'uloga'].includes(soba.korak) || (soba.korak === 'dan' && ziv)) && !s.spremni.includes(id)) { s.spremni.push(id); return true; }
    if (!ziv) return;
    if (p.tip === 'meta' && soba.korak === 'noc' && budan(soba) === id && !s.mete[id]) {
      if (!zivi(soba).includes(p.za)) return 'Izaberi igrača.';
      if (p.za === id && s.uloge[id] !== 'doktor') return 'Izaberi nekog drugog.';
      s.mete[id] = p.za;
      return true;
    }
    if (p.tip === 'glas' && soba.korak === 'glasanje' && !s.glasovi[id]) {
      if (!zivi(soba).includes(p.za)) return 'Izaberi igrača.';
      if (p.za === id) return 'Za sebe se ne glasa.';
      s.glasovi[id] = p.za;
      return true;
    }
  },
  gotovi(soba) {
    const s = soba.stanje;
    return { garderoba: s.spremni, uloga: s.spremni, dan: s.spremni, glasanje: Object.keys(s.glasovi) }[soba.korak] ?? [];
  },
  sviGotovi(soba) {
    if (!['garderoba', 'uloga', ...NOC, 'dan', 'glasanje'].includes(soba.korak)) return false;
    if (krajIgre(soba)) return true;
    if (NOC.includes(soba.korak)) return soba.korak === 'noc' && !!soba.stanje.mete[budan(soba)];
    const a = soba.aktivni().filter((p) => soba.stanje.zivi.includes(p.id));
    const g = this.gotovi(soba);
    return a.length > 0 && a.every((p) => g.includes(p.id));
  },
  prikazEkran(soba) {
    const s = soba.stanje;
    const z = { sto: sto(soba) }, zrtva = s.zrtva && ime(soba, s.zrtva);
    switch (soba.korak) {
      case 'garderoba': return { vrsta: 'oblacenje', ...z };
      case 'uloga': return { vrsta: 'podjelaUloga', ...z };
      case 'prica': case 'noc': case 'prizor': return { vrsta: 'spavaj' };
      case 'jutro': return { vrsta: 'jutro', ...z, zrtva, ...(zrtva && { prizor: tijelo(s, 0) }) };
      case 'dan': return { vrsta: 'dan', ...z, dan: s.noc };
      case 'glasanje': return { vrsta: 'koJeDjavo', ...z, dan: s.noc };
      case 'osuda': return { vrsta: 'osuda', ...z, dan: s.noc, osudjen: zrtva, glasovi: s.ishod.broj, ...(zrtva && { ucitaj: `${s.smrt}_${s.sjedi[s.zrtva]}` }) };
      case 'smrt': return { vrsta: 'smrt', ...z, zrtva, smrt: { ime: s.smrt, id: s.zrtva, mjesto: s.sjedi[s.zrtva], od: 0 } };
      case 'otkrice': if (!s.danju) return { vrsta: 'jutro', ...z, zrtva, uloga: s.uloge[s.zrtva], prizor: tijelo(s, s.otkrice) };
        return { vrsta: 'smrt', ...z, zrtva, uloga: s.uloge[s.zrtva], smrt: { ime: s.smrt, id: s.zrtva, mjesto: s.sjedi[s.zrtva], od: s.otkrice } };
      default: return { vrsta: 'pobjeda', sto: sto(soba, true), pobjednik: s.pobjednik };
    }
  },
  prikazIgrac(soba, igrac) {
    const s = soba.stanje;
    const id = igrac.id;
    const uloga = s.uloge[id];
    // ono što svi smiju vidjeti isto je na telefonu i na velikom ekranu
    const v = this.prikazEkran(soba);
    if (NOC.includes(soba.korak) && (budan(soba) !== id || (soba.korak === 'prizor' && !s.prizori[id]))) return v; // spava: crn ekran
    if (soba.korak === 'prizor') return { vrsta: 'mojPrizor', sto: sto(soba), prizor: { ...s.prizori[id], od: 0, glumac: glumac(soba, id) }, ...(uloga === 'policajac' && { nalaz: s.uloge[s.prizori[id].meta] === 'djavo' }) };
    if (v.vrsta === 'jutro' && v.prizor && id === s.zrtva) return { ...v, vrsta: 'ubijen', prizor: { ...v.prizor, glumac: s.pokaziUbicu ? glumac(soba, s.ubica) : null } }; // bez tog izbora ni telefon žrtve ne zna ko je
    if (soba.korak === 'garderoba') return { vrsta: 'garderoba', spreman: s.spremni.includes(id) }; // uloga se još ne šalje
    if (!['uloga', 'noc', 'dan', 'glasanje'].includes(soba.korak)) return v;
    if (!s.zivi.includes(id)) return { vrsta: 'mojDuh', sto: sto(soba) };
    const z = { sto: sto(soba), runda: s.noc, uloga, ...(uloga === 'policajac' && { provjere: s.provjere.map((x) => ({ ...ime(soba, x), djavo: s.uloge[x] === 'djavo' })) }) };
    const lica = (svi) => zivi(soba).filter((x) => svi || x !== id).map((x) => ime(soba, x));
    if (soba.korak === 'noc') return { vrsta: 'meta', ...z, pitanje: ULOGE[uloga].pitanje, lica: lica(uloga === 'doktor'), izabran: s.mete[id] ?? null };
    if (soba.korak === 'glasanje') return { vrsta: 'glas', ...z, pitanje: 'Ko je đavo?', lica: lica(false), izabran: s.glasovi[id] ?? null };
    return { vrsta: soba.korak === 'dan' ? 'mojDan' : 'uloga', ...z, spreman: s.spremni.includes(id) };
  },
  /** Uz svaki prikaz. Ko noću spava, ne vidi ni koji je korak ni koliko traje, jer bi mrtve uloge odale trajanje. */
  omotnica(soba, igrac) {
    const s = soba.stanje, spava = NOC.includes(soba.korak) && (!igrac || budan(soba) !== igrac.id);
    return {
      ...(spava && { korak: 'noc', preostalo: null, trajanje: null }),
      ...(!igrac && { snimci: [...(['garderoba', 'uloga'].includes(soba.korak) ? Object.values(s.glas).flat() : []), ...s.ucesnici.flatMap((x) => Object.values(soba.igrac(x).snimci ?? {}))].map((x) => x.put) }), // sva imena odjednom, da se iz skidanja ne vidi ko je na redu; zvuk pušta samo veliki ekran
      ...(!igrac && s.govori && { glas: { ...s.govori, od: soba.trajanje - soba.preostalo() } }),
    };
  },
  naKraju: (soba, id) => ULOGE[soba.stanje.uloge[id]].ime,
};
