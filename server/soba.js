import { randomBytes, randomInt } from 'node:crypto';
import { ocisti, promijesaj, imaKljuc } from './pomocno.js';
import { KROJEVI, SESIRI, BOJE, kljucOdijela } from '../public/fajront/odijela.js';
import zacini from './modovi/zacini.js';
import majstor from './modovi/majstor.js';
import selo from './modovi/selo.js';
import sklepaj from './modovi/sklepaj.js';
import uljez from './modovi/uljez.js';
import kosamja from './modovi/kosamja.js';
import fajront from './modovi/fajront.js';
import dvadeset from './modovi/dvadeset.js';

export const MODOVI = { sklepaj, uljez, kosamja, selo, zacini, majstor, fajront, dvadeset };
export const PAKETI = ['porodicno', 'odrasli'];
export const NAJMANJE = 3; // igra može tražiti više, poljem `najmanje`
export const NAJVISE = 15; // toliko ima i avatara u public/zajednicko/likovi.js
const NAJMANJE_ZA = Object.fromEntries(Object.entries(MODOVI).filter(([, m]) => m.najmanje).map(([id, m]) => [id, m.najmanje]));
const SLOVA = 'ABCDEFGHJKLMNPRSTUVZ';
const UPUTSTVO_S = 14;

/** Telefon šalje smanjen JPEG kao base64. Vraća Buffer ili null. */
export function procitajSliku(tekst, najvise = 48000) {
  if (typeof tekst !== 'string' || tekst.length > najvise || !/^[A-Za-z0-9+/]+={0,2}$/.test(tekst)) return null;
  const b = Buffer.from(tekst, 'base64');
  return b.length > 100 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff && b.at(-2) === 0xff && b.at(-1) === 0xd9 ? b : null;
}

export class Soba {
  constructor({ naPromjenu = () => {}, naUlazak = () => {}, naModelGlasa = () => {}, pisiPitanja = null, rnd = Math.random } = {}) {
    this.kod = Array.from({ length: 4 }, () => SLOVA[randomInt(SLOVA.length)]).join('');
    this.naPromjenu = naPromjenu;
    this.naUlazak = naUlazak;
    this.naModelGlasa = naModelGlasa;
    this.pisiPitanja = pisiPitanja; // (tema, paket, tezine, treba) => 20 pitanja; null kad nema ko da ih piše
    this.modelGlasa = null; // da li imena igrača govori model; null ako ga na računaru nema
    this.rnd = rnd;
    this.igraci = [];
    this.arhiva = new Map(); // i izbačeni, da stari rezultati runde imaju ime
    this.slike = new Map(); // profilna slika i ista ta slika za 3D glavu, samo u memoriji: nestaju kad se igra ugasi
    this.faza = 'lobi';
    this.paket = 'porodicno';
    this.modId = null;
    this.stanje = null;
    this.korak = null;
    this.pauza = false;
    this.tajmer = null;
    this.rok = 0;
    this.trajanje = 0;
    this.ostalo = 0;
    this.iskoristeno = new Set();
    this.brojac = 0;
    this.predajaPoslije = 5000; // ms; „Sklepaj ga“ ne prima crtež odmah, zbog slučajnog dodira
  }

  get mod() { return this.modId ? MODOVI[this.modId] : null; }
  get domacin() { return this.igraci.find((p) => p.veza) ?? this.igraci[0] ?? null; }
  igrac(id) { return this.arhiva.get(id); }
  /** Učesnici tekuće igre koji su trenutno na vezi. */
  aktivni() { return this.igraci.filter((p) => p.veza && this.stanje?.ucesnici.includes(p.id)); }

  // --- ulazak i izlazak ---
  udji({ kod, ime, rod, token }) {
    if (token) {
      const stari = this.igraci.find((p) => p.token === token);
      if (stari) { stari.veza = true; this.naPromjenu(); return { igrac: stari }; }
      if (!ime) return { greska: 'Nisi više u ovoj sobi. Upiši kod i nadimak.', ponovo: true };
    }
    if (String(kod ?? '').trim().toUpperCase() !== this.kod) return { greska: 'Taj kod ne postoji. Pogledaj kod na velikom ekranu.' };
    const cisto = ocisti(ime, 14);
    if (!cisto) return { greska: 'Upiši nadimak.' };
    if (rod !== 'm' && rod !== 'z') return { greska: 'Izaberi muško ili žensko.' };
    if (this.igraci.some((p) => p.ime.toLocaleLowerCase('bs') === cisto.toLocaleLowerCase('bs'))) return { greska: 'Taj nadimak je zauzet. Izaberi drugi.' };
    if (this.igraci.length >= NAJVISE) return { greska: `Soba je puna (${NAJVISE} igrača).` };
    const crtez = Array.from({ length: NAJVISE }, (_, n) => n).find((n) => !this.igraci.some((p) => p.crtez === n));
    const igrac = { id: `i${++this.brojac}`, token: randomBytes(16).toString('hex'), ime: cisto, rod, crtez, izgled: crtez, lik: crtez % 8, odijelo: this.slobodnoOdijelo(), bodovi: 0, pobjede: 0, veza: true };
    this.igraci.push(igrac);
    this.arhiva.set(igrac.id, igrac);
    this.naUlazak(igrac);
    this.naPromjenu();
    return { igrac };
  }

  nosiNeko(odijelo, osim) { return this.igraci.some((p) => p !== osim && kljucOdijela(p.odijelo) === kljucOdijela(odijelo)); }
  slobodnoOdijelo() {
    const sve = Object.keys(KROJEVI).flatMap((kroj) => Object.keys(SESIRI).flatMap((sesir) => Object.keys(BOJE).map((boja) => ({ kroj, sesir, boja }))));
    return promijesaj(sve).find((o) => !this.nosiNeko(o));
  }
  /** Odijelo koje igrač nosi u kafani. Vraća tekst greške ili undefined. */
  obuci(igrac, o) {
    if (this.faza === 'igra' && this.stanje.ucesnici.includes(igrac.id) && !this.mod.presvlacenje?.(this)) return 'Igra je u toku. Možeš se presvući poslije nje.';
    if (!o || ![[KROJEVI, o.kroj], [SESIRI, o.sesir], [BOJE, o.boja]].every(([izbor, k]) => typeof k === 'string' && imaKljuc(izbor, k))) return 'To odijelo ne postoji.';
    const novo = { kroj: o.kroj, sesir: o.sesir, boja: o.boja };
    if (this.nosiNeko(novo, igrac)) return 'Već neko nosi baš to. Promijeni šešir ili boju.';
    igrac.odijelo = novo;
    this.naPromjenu();
  }

  /** Profilna slika igrača; null vraća crtež. Vraća tekst greške ili undefined. */
  postaviSliku(igrac, tekst, tekstGlave) {
    if (this.faza === 'igra' && !this.mod.presvlacenje?.(this)) return 'Igra je u toku. Sliku možeš promijeniti poslije nje.';
    const slika = tekst === null ? null : procitajSliku(tekst), glava = slika && procitajSliku(tekstGlave, 14000);
    if (tekst !== null && !glava) return 'Ta slika ne može. Probaj ponovo.';
    this.slike.delete(igrac.izgled);
    igrac.izgled = igrac.crtez;
    if (slika) {
      igrac.izgled = randomBytes(12).toString('hex');
      this.slike.set(igrac.izgled, { slika, glava });
    }
    this.naPromjenu();
  }

  prekid(igrac) {
    igrac.veza = false;
    this.provjeriGotove();
    this.naPromjenu();
  }

  izbaci(id) {
    const p = this.igraci.find((x) => x.id === id);
    if (!p) return;
    p.veza = false;
    this.slike.delete(p.izgled);
    p.izgled = p.crtez;
    this.igraci = this.igraci.filter((x) => x !== p);
    this.provjeriGotove();
    this.naPromjenu();
  }

  // --- kontrole domaćina ---
  upravljaj(p) {
    switch (p.radnja) {
      case 'paket':
        if (this.faza === 'igra' || !PAKETI.includes(p.paket)) return;
        this.paket = p.paket;
        break;
      case 'modelGlasa': // može i usred igre
        if (this.modelGlasa === null || typeof p.ukljucen !== 'boolean' || p.ukljucen === this.modelGlasa) return;
        this.modelGlasa = p.ukljucen;
        this.naModelGlasa(p.ukljucen);
        break;
      case 'pocni': {
        if (this.faza === 'igra' || typeof p.mod !== 'string' || !imaKljuc(MODOVI, p.mod)) return;
        const prisutni = this.igraci.filter((x) => x.veza);
        const treba = MODOVI[p.mod].najmanje ?? NAJMANJE;
        if (prisutni.length < treba) return `Treba bar ${treba} igrača.`;
        this.igraci.forEach((x) => { x.bodovi = 0; });
        this.modId = p.mod;
        this.faza = 'igra';
        this.stanje = { ucesnici: prisutni.map((x) => x.id), odozdo: p.odozdo === true, pokaziUloge: p.pokaziUloge === true, pokaziUbicu: p.pokaziUbicu === true };
        this.mod.pocni(this);
        this.naKorak('uputstvo', UPUTSTVO_S);
        if (this.mod.bezUputstva) this.mod.istekloVrijeme(this);
        break;
      }
      case 'preskoci':
        if (this.faza !== 'igra' || this.pauza) return;
        this.dalje();
        return;
      case 'pauza':
        if (this.faza !== 'igra') return;
        this.pauza ? this.nastavi() : this.zaustavi();
        break;
      case 'zavrsi':
        if (this.faza !== 'igra' || !this.mod.beskrajna) return;
        this.kraj();
        break;
      case 'izbaci': this.izbaci(p.id); return;
      case 'lobi': this.uLobi(); break;
      default: return;
    }
    this.naPromjenu();
  }

  // --- faze i tajmer ---
  naKorak(korak, sekundi) {
    this.korak = korak;
    this.trajanje = this.ostalo = sekundi * 1000;
    this.pokreniTajmer();
  }
  pokreniTajmer() {
    clearTimeout(this.tajmer);
    this.rok = Date.now() + this.ostalo;
    this.tajmer = setTimeout(() => this.dalje(), this.ostalo);
  }
  zaustavi() { this.ostalo = this.preostalo(); this.pauza = true; clearTimeout(this.tajmer); }
  nastavi() { this.pauza = false; this.pokreniTajmer(); }
  preostalo() { return this.pauza ? this.ostalo : Math.max(0, this.rok - Date.now()); }

  dalje() {
    clearTimeout(this.tajmer);
    this.mod.istekloVrijeme(this);
    this.naPromjenu();
  }

  provjeriGotove() {
    if (this.faza !== 'igra' || this.pauza || this.korak === 'uputstvo') return false;
    if (!this.mod.sviGotovi(this)) return false;
    this.dalje();
    return true;
  }

  /** Poruka igrača za tekući mod. Vraća tekst greške ili undefined. */
  primi(igrac, poruka) {
    if (this.faza !== 'igra' || this.pauza || !this.stanje.ucesnici.includes(igrac.id)) return;
    const r = this.mod.primi(this, igrac, poruka);
    if (typeof r === 'string') return r;
    if (r && !this.provjeriGotove()) this.naPromjenu();
  }

  kraj() {
    clearTimeout(this.tajmer);
    const u = this.igraci.filter((p) => this.stanje.ucesnici.includes(p.id));
    const vrh = Math.max(0, ...u.map((p) => p.bodovi));
    if (vrh > 0) u.filter((p) => p.bodovi === vrh).forEach((p) => { p.pobjede++; });
    this.poredak = u.sort((a, b) => b.bodovi - a.bodovi).map((p) => ({ id: p.id, bodovi: p.bodovi, prvi: vrh > 0 && p.bodovi === vrh, lik: this.mod.naKraju?.(this, p.id) }));
    this.faza = 'kraj';
    this.korak = null;
    this.stanje = null;
    this.pauza = false;
  }

  uLobi() {
    clearTimeout(this.tajmer);
    Object.assign(this, { faza: 'lobi', modId: null, stanje: null, korak: null, pauza: false });
  }

  boduj(id, n) { const p = this.igrac(id); if (p) p.bodovi += n; }

  /** Uzmi n stavki koje večeras još nisu bile na redu. */
  izvuci(sadrzaj, n) {
    const sve = sadrzaj[this.paket];
    const kljuc = (x) => `${this.modId}/${this.paket}/${sve.indexOf(x)}`;
    let slobodne = sve.filter((x) => !this.iskoristeno.has(kljuc(x)));
    let izbor = promijesaj(slobodne, this.rnd).slice(0, n);
    if (izbor.length < n) { // potrošeno sve: kreni iznova
      sve.forEach((x) => this.iskoristeno.delete(kljuc(x)));
      slobodne = sve.filter((x) => !izbor.includes(x));
      izbor = izbor.concat(promijesaj(slobodne, this.rnd).slice(0, n - izbor.length));
    }
    izbor.forEach((x) => this.iskoristeno.add(kljuc(x)));
    return izbor;
  }

  // --- prikazi ---
  zajednicko() {
    const gotovi = this.faza === 'igra' && this.korak !== 'uputstvo' ? this.mod.gotovi(this) : [];
    return {
      tip: 'stanje', faza: this.faza, mod: this.modId, korak: this.korak, paket: this.paket, modelGlasa: this.modelGlasa, pauza: this.pauza,
      preostalo: this.faza === 'igra' ? this.preostalo() : null, trajanje: this.trajanje,
      domacin: this.domacin?.id ?? null, najmanje: NAJMANJE, najmanjeZa: NAJMANJE_ZA,
      igraci: this.igraci.map((p) => ({ id: p.id, ime: p.ime, izgled: p.izgled, lik: p.lik, odijelo: p.odijelo, bodovi: p.bodovi, pobjede: p.pobjede, veza: p.veza, gotov: gotovi.includes(p.id) })),
    };
  }
  prikaz(igrac) {
    if (this.faza === 'lobi') return { vrsta: 'lobi' };
    if (this.faza === 'kraj') return { vrsta: 'kraj', poredak: this.poredak.map((r) => ({ ...r, ime: this.igrac(r.id).ime, izgled: this.igrac(r.id).izgled })) };
    if (igrac && !this.stanje.ucesnici.includes(igrac.id)) return { vrsta: 'cekaj', tekst: 'Igra je u toku. Ulaziš od sljedeće.' };
    if (this.korak === 'uputstvo') return { vrsta: 'uputstvo' };
    return igrac ? this.mod.prikazIgrac(this, igrac) : this.mod.prikazEkran(this);
  }
  zaEkran() { return { ...this.zajednicko(), ...this.dodatno(null), kod: this.kod, prikaz: this.prikaz(null) }; }
  /** Igra može dodati ili sakriti nešto i van prikaza, npr. preostalo vrijeme. */
  dodatno(igrac) { return this.faza === 'igra' && this.korak !== 'uputstvo' ? this.mod.omotnica?.(this, igrac) : null; }
  zaIgraca(p) { return { ...this.zajednicko(), ...this.dodatno(p), ja: p.id, prikaz: this.prikaz(p) }; }
}
