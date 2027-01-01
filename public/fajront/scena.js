// Kafana uživo: ljudi za stolom, noć, smrti i pokazivanje uloge. Šta se dešava kaže server, ovdje se samo crta.
import { h } from '/zajednicko/dom.js';
import { Crtac, uzmi, citac, perspektiva, kutije } from './svijet.js';
import { pokret, vrijednosti, skok, naMeti } from './kadrovi.js';
import { prizor as nadjiPrizor } from './uloge.js';
import { sasij, kljucOdijela } from './odijela.js';
import { glava, naSlici, RED } from './glava.js';
import { JEDAN, NULA, mix, ss, zbir, izmedju, mul, niz, na, rot, raste, tacka, mjesto, poza, pomijesaj, sjedi, spava, OPUSTEN, DUH } from './tijelo.js';

const OSJECAJI = ['blink', 'wide', 'up', 'anger', 'sad', 'smile', 'open', 'teeth', 'disgust', 'pucker', 'smirk'];
const LICE = [{ anger: 0.35 }, { sad: 0.5 }, { up: 0.5 }, { smirk: 0.8 }, { anger: 0.5 }, { disgust: 0.4 }, { smile: 0.5 }, { smile: 0.7 }];
const KAPIJA = [4.42, 0.95, 0];
const DAN = { kljuc: [0.62, 0.36, 0.25], gore: [0.022, 0.012, 0.013], dolje: [0.015, 0.007, 0.007] };
const NOC = { kljuc: [0.10, 0.16, 0.33], gore: [0.018, 0.028, 0.066], dolje: [0.008, 0.011, 0.025] };
const VANI = { kljuc: [0.62, 0.84, 1.3], gore: [0.15, 0.21, 0.36], dolje: [0.08, 0.11, 0.19] };
const SVIJECE = [[-0.62, 0, 1.2, 0.42], [0.62, 0, 1.2, 0.42], [-1.45, 2.2, 1.97, 0.2], [1.45, 2.2, 1.97, 0.2], [3.36, 2.2, 1.97, 0.2], [5.62, 2.2, 1.97, 0.2]];
const SVIJECE_PLAMEN = SVIJECE.map(([x, y]) => [x, y]);
const red = (m) => [0, 1, 2, 3].flatMap((c) => m.map((r) => r[c])); // iz Blendera dolaze po redovima
const slucajno = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
/** Doktor, đavo i policajac imaju svoje odijelo; svi ostali, i dok se uloga ne zna, nose ono što su izabrali. */
const model = ({ odijelo }, uloga) => `tijelo_${uloga && uloga !== 'civil' ? uloga : odijelo.kroj}`;

const slike = new Map();
/** Slika na glavi jedne osobe, boja njene kože i kose. Bez slike je jedno od osam izmišljenih lica. */
function slikaZa(crtac, lik, izgled) {
  const put = typeof izgled === 'string' ? `/slika/${izgled}-glava.jpg` : `/fajront/glava${lik}.jpg`;
  if (!slike.has(put)) {
    const p = (async () => {
      const slika = new Image();
      slika.src = put;
      await slika.decode();
      const { width: w, height: v } = slika, platno = h('canvas', { width: w, height: v }), c = platno.getContext('2d', { willReadFrequently: true });
      c.drawImage(slika, 0, 0);
      const boja = (x, y) => { const d = c.getImageData(Math.round(x * w) - 2, Math.round(y * v) - 2, 5, 5).data, z = [0, 0, 0]; for (let q = 0; q < d.length; q += 4) for (let k = 0; k < 3; k++) z[k] += d[q + k] / 6375; return z; };
      const obrazi = [50, 280].map((n) => boja(...naSlici(n)));
      return { slika: crtac.slika(platno), koza: obrazi[0].map((q, k) => (q + obrazi[1][k]) / 2), kosa: boja(0.5, RED(0.332)) };
    })();
    p.catch(() => slike.delete(put));
    slike.set(put, p);
  }
  return slike.get(put);
}
/** Jedna osoba: tijelo je zajedničko za sve u istom odijelu, a lice je njeno. */
/** Pomaci kamere, od najmanjeg: [stepeni oko mete, metara gore]. */
const POMACI = [0, 0.25, 0.5, 0.8].flatMap((g) => [0, 20, -20, 40, -40].map((u) => [u, g])).sort((a, b) => Math.abs(a[0]) / 60 + a[1] - Math.abs(b[0]) / 60 - b[1]);
const okoloMete = ({ oko, cilj }, ugao, gore) => { const u = (ugao * Math.PI) / 180, x = oko[0] - cilj[0], y = oko[1] - cilj[1]; return [cilj[0] + x * Math.cos(u) - y * Math.sin(u), cilj[1] + x * Math.sin(u) + y * Math.cos(u), oko[2] + gore]; };
/** Koliko je tačka daleko od duži između a i b. */
const odDuzi = (p, a, b) => { const d = b.map((q, i) => q - a[i]), u = Math.max(0, Math.min(1, d.reduce((n, q, i) => n + q * (p[i] - a[i]), 0) / d.reduce((n, q) => n + q * q, 0))); return Math.hypot(...p.map((q, i) => q - a[i] - d[i] * u)); };

class Osoba {
  constructor(sc, x) { this.sc = sc; this.id = x.id; this.w = Array(11).fill(0); }
  /** x: { lik, izgled, odijelo } */
  async obuci(x, uloga) {
    const ime = model(x, uloga), svoje = ime.endsWith(x.odijelo.kroj), odijelo = svoje ? `${ime}/${kljucOdijela(x.odijelo)}` : ime, kljuc = `${odijelo}/${x.lik}/${x.izgled}`;
    if (this.kljuc === kljuc) return;
    this.kljuc = kljuc;
    const [o, sesir] = await Promise.all([uzmi(ime), svoje && x.odijelo.sesir !== 'bez' ? uzmi(`sesir_${x.odijelo.sesir}`) : null]), slika = await slikaZa(this.sc.crtac, x.lik, x.izgled);
    if (this.kljuc !== kljuc) return;
    this.o = o; this.slika = slika.slika;
    this.koza = uloga === 'djavo' ? null : slika.koza; this.kosa = slika.kosa;
    if (this.sasiveno) this.sc.crtac.baci(this.sasiveno); // kombinacija ima mnogo, pa se svaka baca čim se svuče
    this.sasiveno = svoje ? this.sc.crtac.mreza(sasij(x.odijelo, o.v, sesir?.v)) : null;
    this.tijelo = this.sasiveno ?? this.sc.tijelo(ime, () => o.v);
    const g = glava(), kapa = !!sesir || uloga === 'policajac';
    this.mjesta = kapa ? g.fp.map((q, n) => (n % 3 === 2 ? Math.min(q, 0.274) : q)) : g.fp; // šešir sjedne, a tjeme ne viri kroz njega
    if (!this.lice) {
      this.bajtovi = new Uint8Array(g.kom * 20); this.f = new Float32Array(this.bajtovi.buffer);
      for (let n = 0; n < g.kom; n++) this.bajtovi.set([g.uv[n * 2] * 255, g.uv[n * 2 + 1] * 255, 0, 7, 3], n * 20 + 12);
      this.lice = this.sc.crtac.mreza({ bajtovi: this.bajtovi, kom: g.kom }, true);
    }
    this.staro = null; this.obuceno = kljuc;
  }
  osjecaj(w) {
    const { fd, kom } = glava();
    if (this.staro && w.every((x, i) => Math.abs(x - this.staro[i]) < 0.008)) return;
    this.staro = [...w];
    for (let n = 0; n < kom; n++) for (let k = 0; k < 3; k++) this.f[n * 5 + k] = this.mjesta[n * 3 + k];
    w.forEach((x, i) => { if (x > 0.005) { const g = Math.min(1.6, x), od = i * kom * 3; for (let n = 0; n < kom; n++) for (let k = 0; k < 3; k++) this.f[n * 5 + k] += fd[od + n * 3 + k] * g; } });
    this.sc.crtac.osvjezi(this.lice, this.bajtovi);
  }
  stvari(kosti, w, { duh = false, providno = 0, ton, obris, crn } = {}) {
    if (!this.o) return [];
    this.osjecaj(w);
    const z = { kosti, duh, providno, obris };
    return [{ ...z, mreza: this.tijelo, koza: this.koza, kosa: this.kosa, ton: crn && [0, 0, 0] }, { ...z, mreza: this.lice, slika: this.slika, ton: (crn ? [0, 0, 0] : ton ?? [1, 1, 1]).map((x, i) => x * this.o.tint[i]) }];
  }
  baci() { for (const m of [this.lice, this.sasiveno]) if (m) this.sc.crtac.baci(m); this.sasiveno = this.lice = this.o = null; this.kljuc = ''; }
}

class Kafana {
  constructor() {
    this.platno = h('canvas', { 'aria-hidden': 'true' });
    this.natpisi = h('div.natpisi');
    this.strelice = [-1, 1].map((s) => h(`button.strelica${s > 0 ? '.desno' : ''}`, { type: 'button', hidden: true, 'aria-label': s < 0 ? 'Pogledaj lijevo' : 'Pogledaj desno', onclick: () => { this.pogled = Math.max(-1, Math.min(1, this.pogled + s * 0.7)); } }, s < 0 ? '‹' : '›'));
    this.crno = h('div.crno');
    this.element = h('div.svijet', {}, this.platno, this.natpisi, ...this.strelice, this.crno);
    this.osobe = new Map(); this.tijela = new Map(); this.dugmad = new Map();
    this.noc = 0; this.pogled = 0; this.st = { sto: [], nacin: 'sto' };
    this.platno.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); }); // token vraća igrača na isto mjesto
    this.element.addEventListener('pointerdown', (e) => { this.vuce = { x: e.clientX, p: this.pogled }; this.povuceno = false; });
    addEventListener('pointermove', (e) => { if (!this.vuce) return; if (Math.abs(e.clientX - this.vuce.x) > 10) this.povuceno = true; this.pogled = Math.max(-1, Math.min(1, this.vuce.p - ((e.clientX - this.vuce.x) / innerWidth) * 2)); });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { this.vuce = null; });
    this.spremno = this.pocni();
    this.spremno.catch((e) => { console.error(e); this.greska = true; this.element.classList.add('bez3d'); this.element.prepend(h('p', { role: 'alert' }, 'Ovaj preglednik ne može prikazati kafanu. Probaj noviji Chrome, Edge ili Safari.')); this.osvjeziDugmad(); });
    this.korak = this.korak.bind(this);
  }
  async pocni() {
    this.crtac = new Crtac(this.platno, { fino: innerWidth > 1100 });
    this.mrtva = await uzmi('soba');
    this.mjesta = this.mrtva.seats.map(red);
    this.krila = this.mrtva.hinge.map(([m, s]) => [red(m), s]);
    // plamenovi po svijećama, da se mogu gasiti jedna po jedna
    const f = this.mrtva.flame, p = new Float32Array(f.bajtovi.slice().buffer), grupe = SVIJECE_PLAMEN.map(() => []);
    for (let i = 0; i < f.kom; i += 3) { const d = SVIJECE_PLAMEN.map(([x, y]) => Math.hypot(p[i * 5] - x, p[i * 5 + 1] - y)); grupe[d.indexOf(Math.min(...d))].push(f.bajtovi.slice(i * 20, i * 20 + 60)); }
    this.plamen = grupe.map((g) => { const b = new Uint8Array(g.length * 60); g.forEach((x, i) => b.set(x, i * 60)); return this.crtac.mreza({ bajtovi: b, kom: g.length * 3 }); });
    this.praznaSlika = this.crtac.mreza(kutije([[[0, 2.262, 2.13], [0.62, 0.002, 0.8], [34, 40, 38]]]));
    this.fenjer = this.crtac.mreza(kutije([[[0, 0, -0.02], [0.11, 0.015, 0.012], [40, 34, 34]], [[0, 0, -0.07], [0.1, 0.1, 0.02], [40, 34, 34]], [[0, 0, -0.27], [0.12, 0.12, 0.025], [40, 34, 34]], [[0, 0, -0.17], [0.065, 0.065, 0.13], [255, 104, 66], 14], ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [[x * 0.048, y * 0.048, -0.17], [0.01, 0.01, 0.19], [40, 34, 34]]), ...[-1, 1].map((x) => [[x * 0.05, 0, -0.045], [0.01, 0.012, 0.05], [40, 34, 34]])]));
    this.soba = Object.fromEntries(['room', 'flame', 'bars', 'sky', 'leaf0', 'leaf1', 'chair'].map((k) => [k, this.crtac.mreza(this.mrtva[k])]));
  }
  /** Male slike glavnog lika u drugom odijelu, po jedna u svakom kadru. popis: { platno, odijelo, kadar } */
  async slikaj(popis) {
    const red = this.zaSliku = [];
    await Promise.all(popis.map(async (x) => { const [o, sesir] = await Promise.all([uzmi(model(x)), x.odijelo.sesir === 'bez' ? null : uzmi(`sesir_${x.odijelo.sesir}`)]); red.push({ ...x, o, sesir }); })).catch((e) => { if (this.zaSliku === red) this.pukni(e); });
  }
  slicica({ platno, odijelo, kadar, o, sesir, kad }) {
    const g = this.glavna, mreza = this.crtac.mreza(sasij(odijelo, o.v, sesir?.v)), [z, dz, fov] = kadar === 'glava' ? [1.8, 1.5, 24] : kadar === 'trup' ? [1.36, 2.2, 32] : [0.86, 4.2, 21], [x, y] = KAPIJA;
    const kosti = poza(niz(na(...KAPIJA), rot('Z', 180 - 16)), { ...OPUSTEN, R: [0.25, 0.06, 0.86], L: [-0.25, 0.06, 0.86], lean: 0 }, null);
    const [tijelo, lice] = g.stvari(kosti, OSJECAJI.map((k) => (k === 'smile' ? 0.4 : 0))), w = Math.min(platno.width, this.platno.width), v = Math.min(platno.height, this.platno.height);
    this.crtac.crtaj([{ ...tijelo, mreza }, lice], { oko: [x, y - dz, z + 0.08], cilj: [x, y, z], fov }, { ...DAN, gore: [0.12, 0.08, 0.08], tacke: [{ p: [x - 0.9, y - 1.9, 2.3], i: 2.2, c: [1, 0.86, 0.76] }, { p: [x + 1.2, y - 1.4, 1.2], i: 0.9, c: [1, 0.7, 0.6] }] }, { width: w, height: v }, [0.13, 0.045, 0.055]);
    platno.getContext('2d').drawImage(this.platno, 0, this.platno.height - v, w, v, 0, 0, platno.width, platno.height);
    this.crtac.baci(mreza);
    kad();
  }
  tijelo(ime, mreza) { if (!this.tijela.has(ime)) this.tijela.set(ime, this.crtac.mreza(mreza())); return this.tijela.get(ime); }

  /** nacin: sto, noc, smrt, uloga. sto: ko gdje sjedi. vrijeme: koliko je korak odmakao u sekundama. */
  async postavi(st) {
    const prije = this.st;
    this.st = st;
    this.osvjeziDugmad();
    if (st.nacin !== prije.nacin || !st.ko?.garderoba !== !prije.ko?.garderoba) {
      this.pogled = 0;
      if (prije.nacin === 'smrt' || prije.nacin === 'uloga' || st.nacin === 'uloga') this.zatamni();
      this.odKamere = this.kamera; this.pocetakNacina = performance.now();
    }
    if (st.gledajU && st.gledajU !== prije.gledajU) this.pokazi(st.gledajU);
    cancelAnimationFrame(this.petlja); // uvijek samo jedna petlja, i kad se scena više puta skine i vrati
    this.petlja = requestAnimationFrame(this.korak);
    try { await this.spremno; } catch { return; }
    for (const [id, o] of this.osobe) if (!st.sto.some((x) => x.id === id)) { o.baci(); this.osobe.delete(id); }
    for (const x of st.sto) {
      if (!this.osobe.has(x.id)) this.osobe.set(x.id, new Osoba(this, x));
      this.osobe.get(x.id).obuci(x, x.uloga).catch((e) => this.pukni(e));
    }
    if (st.nacin === 'uloga') {
      this.glavna ??= new Osoba(this, { id: 'glavna' });
      this.glavna.obuci(st.ko, st.ko.uloga).catch((e) => this.pukni(e));
    }
    if (st.nacin === 'prizor') {
      const { glumac: g, meta } = st.prizor, z = st.sto.find((x) => x.id === meta);
      if (g !== undefined) { this.glumac ??= new Osoba(this, {}); this.glumac.obuci(g ?? { ...z, lik: 0, izgled: 0 }, st.prizor.uloga).catch((e) => this.pukni(e)); }
      if (st.prizor.kad === 'jutro') { this.duh ??= new Osoba(this, {}); this.duh.obuci(z).catch((e) => this.pukni(e)); }
    }
    if (st.nacin === 'smrt') {
      const ime = `${st.smrt.ime}_${st.smrt.mjesto}`;
      if (this.snimak?.ime !== ime || this.snimak.id !== st.smrt.id) {
        const [o, k] = await Promise.all([uzmi(ime), uzmi('krvnik')]).catch((e) => { this.pukni(e); return []; });
        if (o && this.st.nacin === 'smrt') {
          if (this.snimak) this.crtac.baci(this.snimak.mreza);
          this.snimak = { ime, id: st.smrt.id, o, krvnik: this.tijelo('krvnik', () => k.v), mreza: this.crtac.mreza(o.v), duh: new Osoba(this, {}), uloga: new Osoba(this, {}) };
          const z = st.sto.find((x) => x.id === st.smrt.id);
          this.snimak.duh.obuci(z).catch((e) => this.pukni(e));
          if (o.people.r) this.snimak.uloga.obuci(z, 'djavo').catch((e) => this.pukni(e));
        }
      }
    } else if (this.snimak) { for (const k of ['duh', 'uloga']) this.snimak[k].baci(); this.crtac.baci(this.snimak.mreza); this.snimak = null; }
  }
  /** Na uspravnom telefonu ne stanu svi, pa kamera ode do te osobe. */
  async pokazi(id) {
    try { await this.spremno; } catch { return; }
    const x = this.st.sto.find((y) => y.id === id);
    if (x && innerWidth < innerHeight * 0.9) this.pogled = Math.max(-1, Math.min(1, this.mjesta[x.mjesto][12] / 1.6));
  }
  pukni(e) { console.error(e); this.st.naGresku?.('Kafana se nije učitala do kraja. Osvježi stranicu.'); }
  /** Animacija iz koda, a ne iz CSS-a: ona iz CSS-a krene ispočetka kad god se scena ponovo stavi na stranicu, pa bi svaki glas zacrnio sto. */
  zatamni() { this.zavjesa?.cancel(); this.zavjesa = this.crno.animate([{ opacity: 1 }, { opacity: 1, offset: 0.25, easing: 'ease-out' }, { opacity: 0 }], { duration: 900 }); }

  osvjeziDugmad() {
    const { sto, biraj, naIzbor, izabran, natpis = {} } = this.st, vidi = !['uloga', 'smrt', 'prizor'].includes(this.st.nacin);
    const novi = JSON.stringify([sto.map((x) => [x.id, x.ime, x.mrtav]), biraj, izabran, natpis, vidi]);
    if (novi === this.kljucDugmadi) return;
    this.kljucDugmadi = novi; this.dugmad.clear();
    if (vidi) for (const x of sto) {
      const moze = !!biraj?.includes(x.id) && !izabran, e = h(`${moze ? 'button' : 'div'}.osoba${x.mrtav ? '.duh' : ''}${izabran === x.id ? '.izabran' : ''}`, moze ? { type: 'button', onclick: () => { if (!this.povuceno) naIzbor(x.id); } } : {}, h('span', {}, x.ime, natpis[x.id] ? h('small', {}, natpis[x.id]) : null));
      this.dugmad.set(x.id, e);
    }
    this.natpisi.replaceChildren(...this.dugmad.values());
  }

  /** Vodoravni ugao je mjeren za široki ekran. Uspravan telefon odreže nešto sa strane, ali ne i ljude. */
  ugao(fov, omjer, drzi = 0.8) { const t = Math.tan((fov * Math.PI) / 360); return (Math.atan(Math.max(t / 1.778, (t * (omjer > 1.2 ? 1 : drzi)) / omjer)) * 360) / Math.PI; }
  ciljKamere(omjer) {
    const { nacin, sto } = this.st, uspravno = omjer < 0.9;
    if (nacin === 'uloga' && this.st.ko.garderoba) { // ispod lika su slike za biranje, a na širokom ekranu desno od njega
      const [x, y] = KAPIJA;
      return uspravno ? { oko: [x - 0.25, y - 3.0, 1.4], cilj: [x, y, 0.5], fov: this.ugao(50, omjer, 0.62) * 1.25 } : { oko: [x - 0.25, y - 4.1, 1.4], cilj: [x + 0.8, y, 1.0], fov: this.ugao(52, omjer, 0.62) };
    }
    if (nacin === 'uloga') { const [x, y] = KAPIJA; return { oko: [x - 0.25, y - (uspravno ? 3.0 : 4.1), 1.4], cilj: [x, y, uspravno ? 0.82 : 0.84], fov: this.ugao(uspravno ? 50 : 62, omjer, 0.62) }; }
    const naprijed = sto.some((x) => x.mjesto > 7), a = this.pogled * 0.6, r = naprijed ? 5.0 : 4.6;
    // na uspravnom telefonu stane pet ljudi, a do ostalih se prevuče prstom
    if (uspravno) return { oko: [this.pogled * 0.9, naprijed ? -4.3 : -3.7, naprijed ? 2.7 : 2.15], cilj: [this.pogled * 0.95, 0.4, 0.86], fov: (Math.atan(0.41 / omjer) * 360) / Math.PI };
    return { oko: [Math.sin(a) * r, -Math.cos(a) * r + 0.35, naprijed ? 2.75 : 2.1], cilj: [this.pogled * 0.5, 0.35, naprijed ? 0.85 : 0.98], fov: this.ugao(61, omjer) };
  }

  korak(sad) {
    if (!this.element.isConnected) return;
    this.petlja = requestAnimationFrame(this.korak);
    // crta se svako N-to osvježenje ekrana, oko 60 puta u sekundi, da razmak između slika bude uvijek isti
    const razmak = sad - (this.prosli ?? 0);
    this.prosli = sad;
    if (razmak > 2 && razmak < 40) this.ekran = Math.min((this.ekran ?? 40) * 1.002, razmak);
    const svako = Math.max(1, Math.round(16.7 / (this.ekran ?? 16.7))) * (this.slab ? 2 : 1);
    this.brojac = (this.brojac ?? 0) + 1;
    if (!this.soba || this.brojac % svako) return;
    const proslo = sad - (this.zadnji ?? sad), dt = Math.min(0.1, proslo / 1000);
    this.zadnji = sad; this.sat = (this.sat ?? 0) + (this.st.pauza ? 0 : dt);
    const c = this.platno, k = Math.min(devicePixelRatio || 1, this.ostrina ?? 1.5), W = Math.round(c.clientWidth * k), H = Math.round(c.clientHeight * k);
    if (!W || !H) return;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    // slab telefon prvo dobija manje tačaka, pa tek onda duplo manje slika
    if (proslo < 250) this.kasni = mix(this.kasni ?? 1, proslo / (svako * (this.ekran ?? 16.7)), 0.03);
    if (this.kasni > 1.4) { this.kasni = 1; if ((this.ostrina ?? 1.5) > 0.8) this.ostrina = (this.ostrina ?? 1.5) * 0.8; else this.slab = true; }
    this.nacrtaj(dt, W / H);
  }

  /** Koliko je prizor odmakao. Teče samo, a server ga tek blago ispravlja, pa poruke i prelaz u drugi dio smrti ne trzaju sliku. */
  teci(dt) {
    const { st } = this, k = st.smrt ?? st.prizor, kljuc = k && `${st.nacin}/${k.ime}/${k.id ?? k.meta}/${k.kad ?? ''}`, cilj = k ? st.vrijeme() : 0;
    if (kljuc !== this.kljucVremena || Math.abs(cilj - this.vrijeme) > 0.6) { this.kljucVremena = kljuc; this.vrijeme = cilj; } else if (!st.pauza) this.vrijeme += dt + (cilj - this.vrijeme - dt) * Math.min(1, dt * 1.5);
    return this.vrijeme;
  }
  nacrtaj(dt, omjer) {
    const vrijeme = this.teci(dt);
    const { st, sat: t } = this, stvari = [], tacke = [], glave = new Map();
    const pr = st.nacin === 'prizor' ? this.prizor(t, omjer) : null;
    this.san = st.nacin === 'noc' || !!pr?.san;
    this.noc = mix(this.noc, this.san ? 1 : 0, 1 - Math.exp(-dt * 2.2));
    const N = pr?.svjetlo.mrak ?? this.noc, gori = pr?.gori ?? 6, sv = (k) => izmedju(DAN[k], NOC[k], N);
    SVIJECE.slice(0, gori).forEach(([x, y, z, i], n) => tacke.push({ p: [x, y, z], i: i * (1 - N) * (0.94 + 0.06 * Math.sin(t * 11 + n * 5) * Math.sin(t * 7.3 + n)), c: [1, 0.36, 0.16] }));
    tacke.push({ p: [0, 0, 2.3], i: 0.45 * (1 - N), c: [1, 0.5, 0.32] }, { p: [3.5, -1.7, 2.8], i: 0.7 * (1 - N), c: [1, 0.55, 0.38] });
    if (N > 0.02) tacke.push({ p: [-2.25, 1.8, 1.9], i: 1.3 * N, c: [0.4, 0.58, 1] }, { p: [0.4, -2.4, 2.6], i: 1.5 * N, c: [0.36, 0.5, 1] });

    const s = st.nacin === 'smrt' && this.snimak, ts = s ? Math.min(s.o.end, vrijeme) : 0, f = s ? citac(s.o, ts * s.o.fps) : null;
    let kamera = this.ciljKamere(omjer), kapija = 0;
    if (s) kapija = f.niz(s.o.gate)[0];
    stvari.push({ mreza: this.soba.room, sjena: false }, { mreza: this.soba.sky, sjena: false, ton: izmedju([1, 1, 1], [0.22, 0.32, 0.5], N) });
    if (N < 0.5) this.plamen.slice(0, gori).forEach((m) => stvari.push({ mreza: m, sjena: false }));
    if (!s || f.vidi(s.o.bars)) stvari.push({ mreza: this.soba.bars, sjena: false });
    this.krila.forEach(([m, sx], i) => stvari.push({ mreza: this.soba[`leaf${i}`], matrica: mul(m, rot('Z', -sx * kapija)), sjena: false }));

    const uSnimku = new Set();
    let mete = null;
    if (s) {
      const o = s.o, djavo = st.smrt.uloga === 'djavo', kosti = (p, uvijek) => { const k = o.people[p].b.map((b) => (b && (uvijek || f.vidi(b.v)) ? f.matrica(b.t) : NULA)); while (k.length < 30) k.push(NULA); const e = f.niz(o.people[p].e); [0, 1].forEach((i) => { if (e[16 + i] > 0.5) { k[24 + i] = k[10 + 6 * i]; k[10 + 6 * i] = NULA; } }); return { k, w: e.slice(0, 11), oci: e.slice(11, 13), ton: e.slice(13, 16) }; };
      const v = kosti('v', o.people.r && !djavo), x = kosti('x'), g = kosti('g'), z = this.osobe.get(s.id);
      uSnimku.add(s.id);
      if (z) stvari.push(...z.stvari(v.k, v.w, { ton: v.ton }));
      stvari.push({ mreza: s.krvnik, kosti: x.k });
      if (g.k[3] !== NULA) stvari.push(...s.duh.stvari(g.k, g.w, { duh: true, providno: 1 }));
      if (o.people.r && djavo) { const r = kosti('r'); if (r.k[3] !== NULA) stvari.push(...s.uloga.stvari(r.k, r.w)); }
      for (const p of Object.keys(o.people)) if (/^\d+$/.test(p)) { const ko = st.sto.find((q) => q.mjesto === +p); if (ko && !ko.mrtav) { const b = kosti(p); uSnimku.add(ko.id); stvari.push(...this.osobe.get(ko.id).stvari(b.k, b.w)); } }
      o.props.forEach((p) => { if (f.vidi(p.v)) stvari.push({ mreza: s.mreza, od: p.a, kom: p.n, matrica: f.matrica(p.t), koza: z?.koza }); });
      for (const l of o.lights) { const [a, b, c, e] = f.niz(l.t); if (e > 0.4 && (djavo || !o.people.r)) tacke.push({ p: [a, b, c], i: e / 45, c: l.c }); }
      stvari.push({ mreza: this.soba.chair, matrica: f.matrica(o.own) });
      const [ax, ay, az, bx, by, bz, fov] = f.niz(o.cam);
      kamera = { oko: [ax, ay, az], cilj: [bx, by, bz], fov: this.ugao(fov, omjer, 0.62) };
      const glava = (q) => (q.k[3] === NULA ? null : tacka(q.k[3], [0, 0, 0.17]));
      mete = { talk: null, gate: [4.42, 2.3, 1.5], x: glava(x), v: glava(v), g: glava(g) ?? glava(v), b: f.niz(o.beast) };
    }

    if (pr) { stvari.push(...pr.stvari); tacke.push(...pr.tacke); pr.zauzeti.forEach((id) => uSnimku.add(id)); kamera = pr.kamera ?? kamera; }
    if (st.nacin === 'uloga') {
      const g = this.glavna;
      if (g?.o) {
        const d = (performance.now() - this.pocetakNacina) / 1000, u = ss(d, 0, 1.6), korijen = niz(na(...KAPIJA), rot('Z', 180 + 200 * (1 - u) + 7 * Math.sin(t * 0.6) + this.pogled * 170));
        const djavo = st.ko.uloga === 'djavo', q = djavo ? { R: [0.42, 0.24, 1.04 + 0.02 * Math.sin(t * 2)], L: [-0.42, 0.24, 1.04], pR: [0.3, 1, 0.25], pL: [-0.3, 1, 0.25], lean: 3 } : { R: [0.25, 0.06, 0.86], L: [-0.25, 0.06, 0.86], lean: Math.sin(t * 1.4) * 0.7 };
        const w = OSJECAJI.map((k) => ({ ...(djavo ? { anger: 1, teeth: 0.8 } : { smile: 0.4 }), blink: (t * 0.31) % 1 < 0.035 ? 1 : 0 })[k] ?? 0);
        stvari.push(...g.stvari(poza(korijen, { ...OPUSTEN, ...q }, this.pogled ? null : zbir(KAPIJA, [-0.2, -3, 1.5])), w));
        tacke.push({ p: [KAPIJA[0] - 0.9, KAPIJA[1] - 1.9, 2.3], i: 1.5, c: djavo ? [1, 0.4, 0.3] : [1, 0.8, 0.68] }, { p: [KAPIJA[0] + 1.0, KAPIJA[1] + 0.5, 2.2], i: 0.7, c: djavo ? [1, 0.1, 0.05] : [0.45, 0.6, 1] });
      }
    }

    const omjeri = 1 - Math.exp(-dt * (N > 0.5 ? 2.5 : 4.5));
    for (const x of st.sto) {
      const o = this.osobe.get(x.id), m = this.mjesta[x.mjesto], k = x.mjesto;
      if (!(s && x.id === s.id)) stvari.push({ mreza: this.soba.chair, matrica: m });
      glave.set(x.id, tacka(m, [0, 0.05, 1.32]));
      if (!o?.o || uSnimku.has(x.id)) { if (o) o.q = null; continue; }
      const cilj = this.gdjeGleda(x, t, s, ts, mete);
      const q = this.san ? (x.mrtav ? DUH : spava(k, t)) : x.mrtav ? { ...DUH, lean: 1 + Math.sin(t * 1.1 + k) } : sjedi(m, k, t, o.gleda ?? cilj);
      o.gleda = o.gleda ? izmedju(o.gleda, cilj, 1 - Math.exp(-dt * 5)) : cilj;
      o.q = o.q ? pomijesaj(o.q, q, omjeri) : pomijesaj(q, q, 0.5);
      o.q.curl = q.curl ?? 20;
      const kosti = poza(m, o.q, o.gleda), w = this.osjecaji(x, t, s, f);
      o.w = o.w.map((a, i) => mix(a, w[i], 1 - Math.exp(-dt * (i === 0 ? 27 : 8.6))));
      const oznaka = st.izabran === x.id ? [0.9, 0.05, 0.04] : null;
      stvari.push(...o.stvari(kosti, o.w, { duh: x.mrtav, providno: x.mrtav ? 1 : 0, obris: oznaka }));
      if (x.mrtav) tacke.push({ p: tacka(m, [0, 0.35, 1.2]), i: 0.10, c: [0.25, 0.5, 1] });
      glave.set(x.id, tacka(kosti[3], [0, 0, 0.17]));
    }

    if (st.ko?.garderoba && this.zaSliku?.length && this.glavna?.o && this.glavna.obuceno === this.glavna.kljuc && this.glavna.kljuc.endsWith(`/${st.ko.izgled}`)) this.slicica(this.zaSliku.shift());
    this.kamera = this.vodi(kamera, dt, s || (pr?.kamera && !pr.zuri), s ? ts : st.nacin === 'prizor' ? vrijeme : 0);
    if (st.nacin === 'uloga') this.kamera = kamera;
    this.crtac.crtaj(stvari, this.kamera, this.kamera.oko[0] > 20 ? { ...VANI, vani: true, tacke: [...tacke, { p: [39.2, -0.6, 6.4], i: 1.6, c: [1, 0.5, 0.3] }, { p: [42.5, -4.5, 4], i: 3.5, c: [0.55, 0.72, 1] }] } : { kljuc: sv('kljuc'), gore: sv('gore'), dolje: sv('dolje'), tacke });
    this.smjesti(glave, omjer);
  }
  /** Noćni prizor uloge, ili ujutro ono što je od njega ostalo. */
  prizor(sat, omjer) {
    const { st } = this, p = st.prizor, a = nadjiPrizor(p.uloga, p.kad, p.ime), ts = this.vrijeme, jutro = p.kad === 'jutro', cijeli = p.glumac !== undefined, t = cijeli ? Math.min(ts, a.traje) : a.traje;
    const x = st.sto.find((q) => q.id === p.meta), y = st.sto.find((q) => q.id === p.glumac?.id), o = this.osobe.get(p.meta), z = { stvari: [], tacke: [], zauzeti: [], svjetlo: {}, san: cijeli ? !jutro || ts < a.traje : ts < 1.2 };
    const lice = (l) => OSJECAJI.map((k) => l[k] ?? 0), mm = this.mjesta[x.mjesto], mg = y && this.mjesta[y.mjesto];
    let tacke = { glava: tacka(mm, [0, 0.05, 1.3]) };
    if (a.meta) {
      const v = pokret(a.meta, t, sat, { m: mm, k: x.mjesto, sjedi: true });
      tacke = naMeti(v.kosti); z.zauzeti.push(x.id);
      if (o?.o) { z.stvari.push(...o.stvari(v.kosti, lice(v.lice))); }
    }
    if (cijeli) {
      const sjedi = a.kod === 'glumac', m = sjedi ? mg : mm, g = this.glumac, v = pokret(a.glumac, t, sat, { m, k: y?.mjesto ?? 0, sjedi, tacke }), nepoznat = p.glumac === null;
      if (y && !jutro) z.zauzeti.push(y.id);
      if (g?.o && !(jutro && ts >= a.traje)) z.stvari.push(...g.stvari(v.kosti, lice(v.lice), nepoznat ? { crn: true, obris: [0.08, 0.006, 0.005] } : {}));
      if (v.drzi === 'fenjer') { const r = tacka(v.kosti[9], [0, 0, 0.09]); z.stvari.push({ mreza: this.fenjer, matrica: na(...r), sjena: false }); z.tacke.push({ p: [r[0], r[1], r[2] - 0.17], i: 0.55, c: [1, 0.46, 0.27] }); }
      z.svjetlo = vrijednosti(a.svjetlo, t); z.gori = skok(a.gori, t);
      const { p: gdje, i, boja } = z.svjetlo;
      if (i > 0.01) z.tacke.push({ p: tacka(m, gdje), i, c: boja });
      if (skok(a.prazna, t)) z.stvari.push({ mreza: this.praznaSlika, sjena: false });
      const [ugao, gore] = this.sPogledom(a, m, [p.meta, y?.id]);
      const kam = (q, u) => ({ oko: u ? q.oko : tacka(m, okoloMete(q, ugao, gore)), cilj: u ? q.cilj : tacka(m, q.cilj), fov: this.ugao(q.fov, omjer, 0.62) });
      if (a.uSobi && t < a.uSobi) z.kamera = kam(vrijednosti(a.kamera, t), true);
      else if (a.uSobi) { // prelaz iz mjera sobe u mjere stolice
        const i2 = a.kamera.findIndex(([q]) => q > a.uSobi), [t1, k1] = a.kamera[i2 - 1], [t2, k2] = a.kamera[i2], w = ss(t, t1, t2), A = kam(k1, true), B = kam(k2);
        z.kamera = t >= t2 ? kam(vrijednosti(a.kamera, t)) : { oko: izmedju(A.oko, B.oko, w), cilj: izmedju(A.cilj, B.cilj, w), fov: mix(A.fov, B.fov, w) };
      } else z.kamera = kam(vrijednosti(a.kamera, t));
      if (jutro && ts >= a.traje) { z.svjetlo = {}; z.gori = 6; }
    }
    if (!cijeli || (jutro && ts > a.traje)) { // tijelo na stolu gledaju svi
      const c = this.ciljKamere(omjer), g = tacka(mm, [0, 0.4, 1.05]);
      z.kamera = { oko: izmedju(c.oko, g, 0.16), cilj: izmedju(c.cilj, g, 0.45), fov: c.fov * 0.86 }; z.zuri = true;
    }
    const d = ts - a.traje - 0.5;
    if (jutro && d > 0 && this.duh?.o) {
      const visina = 0.42 * ss(d, 0, 1.7) - 0.42 * ss(d, 2.1, 3.5) - 0.3 * (1 - ss(d, 0, 1.2)), r = ss(d, 2.3, 3.5), q = { ...DUH, R: izmedju([0.27, 0.08, 0.5], DUH.R, r), L: izmedju([-0.27, 0.08, 0.5], DUH.L, r), pR: izmedju([0.1, 0.2, -1], DUH.pR, r), pL: izmedju([-0.1, 0.2, -1], DUH.pL, r), lean: mix(30, 2, ss(d, 0, 1.5)) };
      z.stvari.push(...this.duh.stvari(poza(niz(mm, na(0, 0.12 * (1 - ss(d, 0, 1.5)), visina)), q, null), lice({ sad: 0.8 }), { duh: true, providno: Math.min(1, d / 0.8) }));
      z.tacke.push({ p: tacka(mm, [0, 0.35, 1.3 + visina]), i: 0.16, c: [0.25, 0.5, 1] });
    }
    return z;
  }
  /** Koliko kameru prizora okrenuti oko mete i podići, da joj ničija glava ne stoji na putu, a da ostane ispred mete i u sobi. Vrijedi za cijeli prizor. */
  sPogledom(a, m, glumci) {
    if (this.pogledZa === this.kljucVremena) return this.pomakKamere;
    const glave = this.st.sto.filter((x) => !glumci.includes(x.id)).map((x) => tacka(poza(this.mjesta[x.mjesto], x.mrtav ? DUH : spava(x.mjesto, 0), null)[3], [0, 0, 0.2])).concat((a.smeta ?? []).map((q) => tacka(m, q)));
    const kadrovi = a.kamera.filter(([t]) => !(t <= a.uSobi)).map(([t]) => vrijednosti(a.kamera, t));
    const slobodno = ([ugao, gore]) => Math.min(...kadrovi.flatMap((q) => { const o = okoloMete(q, ugao, gore), oko = tacka(m, o); if (o[1] < 0.75 || Math.abs(oko[0]) > 2.9 || oko[1] > 1.9) return -1; return [0.1, -0.3].flatMap((z) => { const cilj = tacka(m, zbir(q.cilj, [0, 0, z])); return glave.map((g) => odDuzi(g, oko, izmedju(oko, cilj, 0.8))); }); }), 9);
    let naj = -2;
    for (const p of POMACI) { const d = slobodno(p); if (d > naj + 0.02) { naj = d; this.pomakKamere = p; } if (d > 0.42) break; }
    this.pogledZa = this.kljucVremena;
    return this.pomakKamere;
  }
  /** Kamera uvijek klizi. Smrt počinje odande gdje je kamera bila. */
  vodi(c, dt, s, ts) {
    const p = this.kamera;
    if (!p) return c;
    const spoji = (a, b, u) => ({ oko: izmedju(a.oko, b.oko, u), cilj: izmedju(a.cilj, b.cilj, u), fov: mix(a.fov, b.fov, u) });
    if (s) { const u = this.odKamere ? ss((performance.now() - this.pocetakNacina) / 1000, 0, 1.4) : 1; return ts > 2 || u >= 1 ? c : spoji(this.odKamere, c, u); }
    return spoji(p, c, 1 - Math.exp(-dt * (this.vuce ? 12 : 2.6)));
  }
  gdjeGleda(x, t, s, ts, mete) {
    const m = this.mjesta[x.mjesto], k = x.mjesto, ostali = this.st.sto.filter((y) => y.id !== x.id);
    const razgovor = () => { if (!ostali.length) return [0, -3, 1.3]; const e = Math.floor(t / 3.1 + slucajno(k, 1)); const y = ostali[Math.floor(slucajno(k + 1, e) * ostali.length)]; return tacka(this.mjesta[y.mjesto], [0, 0.05, 1.32]); };
    if (s && mete) {
      const kas = 0.04 * ((k * 5) % 7), L = s.o.look, i = L.reduce((n, q, j) => (q[0] + kas <= ts ? j : n), 0), ko = L[i][1];
      const c = Array.isArray(ko) ? ko : ko === 'down' ? tacka(m, [0, 0.75, 0.76]) : typeof ko === 'number' ? tacka(this.mjesta[ko], [0, 0.05, 1.32]) : mete[ko];
      return c ?? razgovor();
    }
    const osudjen = this.st.gledajU && this.st.sto.find((y) => y.id === this.st.gledajU);
    if (osudjen && osudjen.id !== x.id) return tacka(this.mjesta[osudjen.mjesto], [0, 0.05, 1.32]);
    return razgovor();
  }
  osjecaji(x, t, s, f) {
    const k = x.mjesto, tr = (t * 0.27 + k * 0.29) % 1 < 0.035 ? 1 : 0;
    if (this.san && !x.mrtav) return OSJECAJI.map((q) => (q === 'blink' ? 1 : 0));
    if (x.mrtav) return OSJECAJI.map((q) => ({ sad: 0.8, blink: tr })[q] ?? 0);
    if (s) { const i = (Math.min(f.i, s.o.moods - 1) * 8 + (k % 8)) * 11; return OSJECAJI.map((_, n) => s.o.mood[i + n] / 150); }
    const uplasen = this.st.gledajU === x.id;
    return OSJECAJI.map((q) => (uplasen ? { wide: 0.9, sad: 0.9, open: 0.2 } : { ...LICE[k % 8], blink: tr })[q] ?? 0);
  }
  /** Dugme leži preko osobe, a ime je pod njom. */
  smjesti(glave, omjer) {
    const W = this.platno.clientWidth, H = this.platno.clientHeight, vp = perspektiva(this.kamera.oko, this.kamera.cilj, this.kamera.fov, omjer);
    const na2d = (p) => { const w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15]; return [((vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) / w * 0.5 + 0.5) * W, (0.5 - (vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) / w * 0.5) * H, w]; };
    const van = [false, false];
    for (const x of this.st.sto) {
      const e = this.dugmad.get(x.id), m = this.mjesta[x.mjesto];
      if (!e) continue;
      const [cx, gore, w] = na2d(tacka(m, [0, 0, 1.72])), [, dolje] = na2d(tacka(m, [0, 0.1, x.mjesto > 7 ? 0.55 : 0.92])), s = Math.max(44, (0.62 / w) * vp[5] * H * 0.5);
      if (cx < s * 0.3) van[0] = true; else if (cx > W - s * 0.3) van[1] = true;
      const novo = `translate(${Math.round(cx - s / 2)}px,${Math.round(gore)}px)`, vis = Math.round(Math.max(44, dolje - gore));
      if (e.mjesto === novo + vis) continue;
      e.mjesto = novo + vis;
      e.style.transform = novo; e.style.width = `${Math.round(s)}px`; e.style.height = `${vis}px`;
    }
    this.strelice.forEach((e, i) => { const skrij = omjer >= 0.9 || !van[i] || (i ? this.pogled >= 1 : this.pogled <= -1); if (e.hidden !== skrij) e.hidden = skrij; });
  }
}
let jedna = null;
/** Jedna kafana po stranici: platno se samo premješta kad se scena iscrta iznova. */
export const kafana = () => (jedna ??= new Kafana());
export const ucitajUnaprijed = (sto, jos = []) => { kafana(); sto.forEach((x) => uzmi(model(x)).catch(() => {})); ['krvnik', 'tijelo_djavo', ...jos].forEach((i) => uzmi(i).catch(() => {})); };
