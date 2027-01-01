import { h, sat, cvaraka } from '/zajednicko/dom.js';
import { veza } from '/zajednicko/veza.js';
import { lik, gida } from '/zajednicko/likovi.js';
import { MODOVI, PAKETI, BESKRAJNE, TEZINE, opisTezina } from '/zajednicko/modovi.js';
import { BOJE_OLOVKE, GUMICA, NAJVISE_POTEZA, NAJVISE_KANTI, pripremi, potez, figura, uzmiRub, pokaziRub } from '/zajednicko/crtez.js';
import { fajront } from '/fajront/prikazi.js';
import { garderoba } from '/fajront/garderoba.js';
import { budan } from '/zajednicko/budan.js';

for (const x of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(x, budan, true); // snimak smije krenuti tek poslije dodira
const $ = (id) => document.getElementById(id);
const pamti = { uzmi: (k) => { try { return localStorage.getItem(`gida-${k}`); } catch { return null; } }, stavi: (k, v) => { try { v ? localStorage.setItem(`gida-${k}`, v) : localStorage.removeItem(`gida-${k}`); } catch { /* privatni prozor */ } } };
let ormar = null, s = null, kljuc = '', token = pamti.uzmi('token'), naKrajuVremena = null;
const casovnik = sat();
setInterval(() => { if (naKrajuVremena && casovnik.preostalo() < 500) { const f = naKrajuVremena; naKrajuVremena = null; f(); } }, 80);

function javi(tekst, trajno) { $('poruka').textContent = tekst; $('poruka').hidden = false; clearTimeout(javi.t); if (!trajno) javi.t = setTimeout(() => { $('poruka').hidden = true; }, 3500); }
const posalji = (o) => ws.posalji(o) || (javi('Nema veze. Pokušavam ponovo.'), false);
const upravljaj = (radnja, o = {}) => posalji({ tip: 'upravljaj', radnja, ...o });
const lice = (n, klasa = '') => h(`div.lik${klasa}`, { svg: lik(n) });
const forma = (naSlanje, ...djeca) => h('form', { onsubmit: (e) => { e.preventDefault(); naSlanje(new FormData(e.target)); } }, ...djeca);
const dugme = (tekst) => h('button.glavno', { type: 'submit' }, tekst);

function ulaz() {
  s = null; ormar = null; kljuc = 'ulaz'; naKrajuVremena = null;
  casovnik.postavi(null);
  document.body.dataset.mod = '';
  if ($('meni').open) $('meni').close();
  $('vrh').replaceChildren(h('span.ime', {}, 'Gida'));
  $('scena').className = '';
  $('scena').replaceChildren(h('div.gida', { svg: gida }), forma((f) => { pamti.stavi('ime', f.get('ime')); pamti.stavi('rod', f.get('rod')); posalji({ tip: 'udji', kod: f.get('kod'), ime: f.get('ime'), rod: f.get('rod') }); },
    h('label', {}, 'Kod sa velikog ekrana', h('input.kod', { name: 'kod', maxLength: 4, required: true, autocomplete: 'off', autocapitalize: 'characters', spellcheck: false, value: new URLSearchParams(location.search).get('kod') ?? '' })),
    h('label', {}, 'Tvoj nadimak', h('input', { name: 'ime', maxLength: 14, required: true, autocomplete: 'nickname', value: pamti.uzmi('ime') ?? '' })),
    h('div.rod', { role: 'group', 'aria-label': 'Muško ili žensko' }, [['m', 'Muško'], ['z', 'Žensko']].map(([v, t]) => h('label', {}, h('input', { type: 'radio', name: 'rod', value: v, required: true, checked: pamti.uzmi('rod') === v }), t))), dugme('Uđi u igru')));
}

// Kamera preko polja za datoteku radi i bez HTTPS-a. Polje stoji van scene, jer se scena
// može ponovo iscrtati dok je kamera otvorena.
let slikaNaCekanju = null;
const kamera = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
  const d = kamera.files[0];
  kamera.value = '';
  if (!d) return;
  slikaNaCekanju = await procitajLice(d);
  if (!slikaNaCekanju) return;
  if (s) posaljiSliku(); // inače ide čim se veza vrati
} });
kamera.setAttribute('capture', 'user');
document.body.append(kamera);
function posaljiSliku() { if (slikaNaCekanju && ws.posalji({ tip: 'slika', ...slikaNaCekanju })) slikaNaCekanju = null; }
/** Sam nađe lice na slici. Na server idu samo kvadrat oko lica i slika za 3D glavu, bez lokacije iz originala. Vraća null ako igrač odustane. */
async function procitajLice(datoteka) {
  const d = $('meni'), url = URL.createObjectURL(datoteka), slika = new Image();
  const kaze = (naslov, ...dugmad) => { d.replaceChildren(h('h2', { role: 'status' }, naslov), h('div.izbori', {}, dugmad)); if (!d.open) d.showModal(); };
  const opet = (naslov) => { kaze(naslov, h('button', { onclick: () => { d.close(); kamera.click(); } }, 'Druga slika'), h('button', { onclick: () => d.close() }, 'Odustani')); return null; };
  let odustao = false;
  try {
    kaze('Tražim lice…', h('button', { onclick: () => { odustao = true; d.close(); } }, 'Odustani'));
    slika.src = url;
    try { await slika.decode(); } catch { return opet('Ova slika ne može da se otvori. Probaj drugu.'); }
    let lice, tacke;
    try { lice = await import('/zajednicko/lice/lice.js'); tacke = await lice.nadjiLice(slika); } catch (e) { console.error(e); return odustao ? null : opet('Traženje lica nije uspjelo na ovom telefonu. Probaj ponovo.'); }
    if (odustao) return null;
    if (!tacke) return opet('Na slici se ne vidi lice. Slikaj se izbliza i gledaj pravo u kameru.');
    const jpeg = (p, najvise) => { for (const q of [0.92, 0.85, 0.7, 0.5, 0.3]) { const t = p.toDataURL('image/jpeg', q).split(',')[1]; if (t.length <= najvise) return t; } throw new Error('prevelika'); };
    const gotovo = { slika: jpeg(lice.kvadrat(slika, tacke), 45000), glava: jpeg(lice.slikaGlave(slika, tacke), 14000) };
    d.close();
    return gotovo;
  } finally { URL.revokeObjectURL(url); }
}
const profil = (ja) => [lice(ja.izgled, '.veliki'), h('div.profil', {}, h('button', { onclick: () => kamera.click() }, typeof ja.izgled === 'string' ? 'Slikaj se ponovo' : 'Slikaj se'), typeof ja.izgled === 'string' && h('button', { onclick: () => posalji({ tip: 'slika', slika: null }) }, 'Vrati crtež'))];

function pitajSmjer() {
  const d = $('meni');
  const pocni = (odozdo) => () => { d.close(); upravljaj('pocni', { mod: 'sklepaj', odozdo }); };
  d.replaceChildren(h('h2', {}, 'Odakle se crta?'), h('div.izbori', {}, h('button', { onclick: pocni(false) }, 'Od glave prema dolje'), h('button', { onclick: pocni(true) }, 'Od nogu prema gore'), h('button', { onclick: () => d.close() }, 'Odustani')));
  d.showModal();
}
function pitajUloge() {
  const d = $('meni');
  const pitaj = (pitanje, da, ne, dalje) => d.replaceChildren(h('h2', {}, pitanje), h('div.izbori', {}, h('button', { onclick: () => dalje(true) }, da), h('button', { onclick: () => dalje(false) }, ne), h('button', { onclick: () => d.close() }, 'Odustani')));
  pitaj('Kad neko umre, vidi li se koja je to uloga?', 'Pokaži ulogu', 'Ostaje tajna', (pokaziUloge) => pitaj('Kad đavo noću ubije, vidi li žrtva ko je to bio?', 'Vidi mu lice', 'Vidi samo crnu sjenu', (pokaziUbicu) => { d.close(); upravljaj('pocni', { mod: 'fajront', pokaziUloge, pokaziUbicu }); }));
  d.showModal();
}
const PITAJ = { sklepaj: pitajSmjer, fajront: pitajUloge };
const izborModa = (n) => h('div.izbori', {}, Object.entries(MODOVI).map(([id, m]) => { const fali = n < (s.najmanjeZa[id] ?? s.najmanje); return h('button', { disabled: fali, onclick: () => (PITAJ[id] ? PITAJ[id]() : upravljaj('pocni', { mod: id })) }, h('span', {}, h('strong', {}, m.ime), h('br'), fali ? `Treba bar ${s.najmanjeZa[id]} igrača` : m.kratko)); }));
const dugmeModela = (f = (x) => x) => (s.modelGlasa === null || (s.faza === 'igra' && s.mod !== 'fajront') ? [] : [h('button', { onclick: f(() => upravljaj('modelGlasa', { ukljucen: !s.modelGlasa })) }, s.modelGlasa ? 'Isključi model glasa' : 'Uključi model glasa')]);
const izborPaketa = () => h('div.izbori.dva', { role: 'group', 'aria-label': 'Paket pitanja' }, Object.entries(PAKETI).map(([id, ime]) => h('button', { 'aria-pressed': String(s.paket === id), onclick: () => upravljaj('paket', { paket: id }) }, ime)));

function pisanje({ najvise, polje, natpis, provjera, slanje }) {
  const brojac = h('div.brojac', {}, `0 / ${najvise}`);
  let upozoren = false;
  const t = h('textarea', { name: 't', maxLength: najvise, required: true, placeholder: polje, 'aria-label': polje, oninput: () => { brojac.textContent = `${t.value.length} / ${najvise}`; upozoren = false; } });
  return forma(() => { const u = !upozoren && provjera?.(t.value); if (u) { upozoren = true; return javi(u); } posalji(slanje(t.value)); }, t, brojac, dugme(natpis));
}

/** Gruba provjera: dovoljan je isti početak riječi, zbog padeža. */
const golo = (x) => x.toLocaleLowerCase('bs').replaceAll('đ', 'd').normalize('NFD').replace(/\p{M}/gu, '');
const imaRijec = (tekst, rijec) => golo(rijec).split(' ').some((r) => golo(tekst).split(/[^\p{L}\p{N}]+/u).some((x) => x.startsWith(r.slice(0, 3))));

const ikona = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ALATI = [
  ['olovka', 'Olovka', '<path d="M4 20l1-5L16 4l4 4L9 19z"/>'],
  ['kanta', 'Kanta: popuni', '<path d="M4 12l8-8 8 8-8 8z"/><path d="M4 12h16" /><path d="M21 16v4"/>'],
  ['kocka', 'Kocka', '<rect x="4" y="4" width="16" height="16"/>'],
  ['krug', 'Krug', '<circle cx="12" cy="12" r="8.5"/>'],
  ['trougao', 'Trougao', '<path d="M12 4l9 16H3z"/>'],
  ['gumica', 'Gumica', '<path d="M8 20l-5-5L14 4l7 7-9 9zM8 9l8 8M8 20h13"/>'],
];
let alatke = { alat: 'olovka', b: 0, d: 14 }; // pamti se između crteža

function crtanje(p) {
  const visina = p.visina ?? 1000;
  const platno = h('canvas', { 'aria-label': 'Papir za crtanje' });
  const moji = [...p.potezi];
  const predajeDalje = p.vrsta === 'crtajDio' && p.dio !== (p.odozdo ? 'glava' : 'noge');
  let c, tekuci = null, prst = null, podloga = null, zakljucano = false, rubTajmer;
  const sve = () => { c = pripremi(platno, visina); [...p.tudji, ...moji].forEach((x) => potez(c, x)); };
  const saljiRub = () => { clearTimeout(rubTajmer); if (predajeDalje && c) ws.posalji({ tip: 'rub', rub: uzmiRub(platno, visina, p.provirak, p.odozdo) }); };
  const upisi = (x) => { moji.push(x); posalji({ tip: 'potez', potez: x }); clearTimeout(rubTajmer); rubTajmer = setTimeout(() => platno.isConnected && saljiRub(), 200); };
  const zavrsi = () => {
    if (!tekuci) return;
    const x = tekuci;
    tekuci = null;
    if (x.a) {
      const [x1, y1, x2, y2] = x.t;
      if (Math.hypot(x2 - x1, y2 - y1) < 25) x.t = [Math.max(0, x1 - 110), Math.max(0, y1 - 110), Math.min(1000, x1 + 110), Math.min(visina, y1 + 110)]; // samo dodir
      c.drawImage(podloga, 0, 0);
      potez(c, x);
    }
    upisi(x);
  };
  const tacka = (e) => { const r = platno.getBoundingClientRect(); return [[(e.clientX - r.left) / r.width, 1000], [(e.clientY - r.top) / r.height, visina]].map(([n, v]) => Math.max(0, Math.min(v, Math.round(n * v)))); };
  const dodaj = ([x, y]) => {
    const t = tekuci.t, n = t.length;
    if (tekuci.a) { t[2] = x; t[3] = y; c.drawImage(podloga, 0, 0); potez(c, tekuci); return; }
    if (Math.hypot(x - t[n - 2], y - t[n - 1]) < 4) return;
    t.push(x, y);
    potez(c, { ...tekuci, t: t.slice(-4) });
    if (t.length >= 1800) { const { b, d } = tekuci; upisi(tekuci); tekuci = { b, d, t: [x, y] }; }
  };
  // Prst se prati na cijelom papiru, i na tuđoj traci iznad linije. Crta se samo dok je na svom dijelu.
  let zadnje = null; // zadnji položaj prsta u mjerama platna, i kad je van njega
  const mjesto = (e) => { const r = platno.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 1000, ((e.clientY - r.top) / r.height) * visina]; };
  const unutra = ([x, y]) => x >= 0 && x <= 1000 && y >= 0 && y <= visina;
  /** Tačka na ivici platna između mjesta unutra i mjesta vani. */
  const ivica = ([x1, y1], [x2, y2]) => {
    const k = Math.min(1, ...[[x1, x2, 1000], [y1, y2, visina]].map(([a, b, v]) => (b < 0 ? a / (a - b) : b > v ? (v - a) / (b - a) : 1)));
    return [[x1 + (x2 - x1) * k, 1000], [y1 + (y2 - y1) * k, visina]].map(([n, v]) => Math.max(0, Math.min(v, Math.round(n))));
  };
  const zapocni = (t) => {
    if (moji.length >= NAJVISE_POTEZA) { prst = null; return javi('Papir je pun. Poništi nešto ili predaj crtež.'); }
    const { alat, d } = alatke, b = alat === 'gumica' ? GUMICA : alatke.b;
    if (alat === 'olovka' || alat === 'gumica') { tekuci = { b, d, t }; potez(c, tekuci); return; }
    podloga ??= document.createElement('canvas');
    podloga.width = 1000; podloga.height = visina;
    podloga.getContext('2d').drawImage(platno, 0, 0);
    tekuci = { a: alat, b, d, t: [...t, ...t] };
  };
  const pomjeri = (e) => {
    if (prst === null || zakljucano || s.pauza) return;
    const m = mjesto(e), prije = zadnje;
    zadnje = m;
    if (tekuci?.a) return dodaj(tacka(e)); // oblik se samo zaustavi na ivici
    if (unutra(m)) {
      if (!tekuci) zapocni(ivica(m, prije));
      if (tekuci) dodaj(tacka(e));
    } else if (tekuci) { dodaj(ivica(prije, m)); zavrsi(); } // čeka da se prst vrati
  };
  const naDodir = (e) => {
    if (zakljucano || s.pauza || !c || (prst !== null && !e.isPrimary)) return;
    e.preventDefault();
    zavrsi(); // ako je telefon zaboravio javiti da je prošli prst dignut
    zadnje = mjesto(e);
    if (alatke.alat === 'kanta') {
      prst = null;
      if (!unutra(zadnje)) return;
      if (moji.length >= NAJVISE_POTEZA) return javi('Papir je pun. Poništi nešto ili predaj crtež.');
      if (moji.filter((x) => x.a === 'kanta').length >= NAJVISE_KANTI) return javi('Kanta je prazna. Poništi nešto ili nastavi olovkom.');
      upisi({ a: 'kanta', b: alatke.b, d: alatke.d, t: tacka(e) });
      return sve(); // iznova, da popuni isto kao na velikom ekranu
    }
    prst = e.pointerId;
    try { e.currentTarget.setPointerCapture(prst); } catch { /* prst je već dignut */ }
    if (unutra(zadnje)) zapocni(tacka(e));
  };
  const pratiPrst = (papir) => {
    papir.addEventListener('pointerdown', naDodir);
    papir.addEventListener('pointermove', (e) => {
      if (e.pointerId !== prst) return;
      const svi = tekuci?.a ? [] : e.getCoalescedEvents?.() ?? [];
      (svi.length ? svi : [e]).forEach(pomjeri);
    });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) papir.addEventListener(k, (e) => { if (e.pointerId === prst) { zavrsi(); prst = null; } });
  };
  naKrajuVremena = () => { zavrsi(); saljiRub(); zakljucano = true; };

  const tackica = h('span.tackica');
  const klizac = h('input', { type: 'range', min: 4, max: 90, value: alatke.d, 'aria-label': 'Debljina', oninput: () => { alatke.d = +klizac.value; osvjezi(); } });
  const alati = ALATI.map(([id, ime, d]) => h('button', { type: 'button', 'aria-label': ime, title: ime, svg: ikona(d), onclick: () => { alatke.alat = id; osvjezi(); } }));
  const boje = BOJE_OLOVKE.map(([boja, ime], i) => { const x = h('button', { type: 'button', 'aria-label': ime, title: ime, onclick: () => { alatke.b = i; if (alatke.alat === 'gumica') alatke.alat = 'olovka'; osvjezi(); } }); x.style.backgroundColor = boja; return x; });
  const osvjezi = () => {
    alati.forEach((x, i) => x.setAttribute('aria-pressed', String(ALATI[i][0] === alatke.alat)));
    boje.forEach((x, i) => x.setAttribute('aria-pressed', String(i === alatke.b && alatke.alat !== 'gumica')));
    const px = Math.max(3, (alatke.d * (platno.clientWidth || 350)) / 1000);
    tackica.style.width = tackica.style.height = `${px}px`;
    tackica.style.backgroundColor = BOJE_OLOVKE[alatke.alat === 'gumica' ? GUMICA : alatke.b][0];
  };
  osvjezi();
  sve();
  requestAnimationFrame(osvjezi); // tačkica traži pravu širinu papira

  let gore, papir = h('div.papir.kvadrat', {}, platno);
  if (p.vrsta === 'crtajDio') {
    const viri = p.viri !== null && h('canvas.viri', { 'aria-label': 'Rub prethodnog crteža' });
    if (viri) pokaziRub(viri, p.viri);
    platno.classList.add('dio');
    const pregib = predajeDalje && h('div.pregib', {}, h('span', {}, 'Moraš preći liniju'));
    if (pregib) pregib.style.height = `${(100 * p.provirak) / visina}%`;
    const list = h('div.list', {}, platno, pregib || null);
    papir = h(`div.papir${p.odozdo ? '.odozdo' : ''}`, {}, ...(p.odozdo ? [list, viri || null] : [viri || null, list]));
    gore = h('div.zadatak', {}, h('h2', {}, { glava: 'Crtaj glavu', trup: 'Trup i ruke', noge: 'Crtaj noge' }[p.dio]), h('p', {}, `Tema: ${p.tema}`));
  }
  pratiPrst(papir);
  const predaj = h('button.glavno', { onclick: () => { zavrsi(); saljiRub(); posalji({ tip: 'gotovo' }); } });
  const otkljucaj = () => {
    const ceka = Math.ceil(((p.predajaPoslije ?? 0) - (s.trajanje - casovnik.preostalo())) / 1000);
    predaj.disabled = ceka > 0;
    predaj.textContent = ceka > 0 ? `Predaj crtež (${ceka})` : 'Predaj crtež';
    if (ceka > 0) setTimeout(() => predaj.isConnected && otkljucaj(), 150);
  };
  setTimeout(otkljucaj); // tek kad je dugme na stranici
  predaj.disabled = !!p.predajaPoslije;
  predaj.textContent = 'Predaj crtež';
  return [gore ?? (p.ko === 'majstor' ? h('div.zadatak', {}, h('p', {}, 'Nacrtaj:'), h('h2', {}, p.zadatak)) : h('div.zadatak', {}, h('h2', {}, `${p.majstor} ne odgovara na telefon. Dovrši posao!`))), papir,
    h('div.alati', { role: 'group', 'aria-label': 'Alati' }, alati, h('button', { type: 'button', 'aria-label': 'Poništi', title: 'Poništi', svg: ikona('<path d="M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 11h-3"/>'), onclick: () => { if (!tekuci && !zakljucano && moji.pop()) { posalji({ tip: 'ponisti' }); sve(); saljiRub(); } } })),
    h('div.boje', { role: 'group', 'aria-label': 'Boje' }, boje),
    h('div.debljina', {}, h('span.kutija', {}, tackica), klizac),
    predaj];
}

/** Tajna je na ekranu samo dok je prst na karti. Dok je sakrivena, svaka karta izgleda isto, a crvena je tek kad se otkrije. */
function tajnaKarta(crvena, tajna) {
  const karta = h('button.tajna', { type: 'button' });
  const pokazi = (da) => {
    karta.classList.toggle('jeste', da && crvena);
    karta.replaceChildren(...(da
      ? tajna
      : [h('strong', {}, 'Drži da vidiš'), h('span', {}, 'Kad pustiš prst, sakrije se.')]));
  };
  karta.addEventListener('pointerdown', (e) => { if (!e.isPrimary) return; try { karta.setPointerCapture(e.pointerId); } catch { /* prst je već dignut */ } pokazi(true); });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture', 'keyup', 'blur']) karta.addEventListener(k, () => pokazi(false));
  karta.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') pokazi(true); });
  karta.addEventListener('contextmenu', (e) => e.preventDefault()); // dugi dodir na Androidu
  sakrijTajnu = () => pokazi(false);
  pokazi(false);
  return karta;
}
let sakrijTajnu = () => {};
document.addEventListener('visibilitychange', () => sakrijTajnu());
addEventListener('blur', () => sakrijTajnu());

const PRIKAZI = {
  lobi() {
    const ja = s.igraci.find((p) => p.id === s.ja);
    if (s.domacin !== s.ja) return [...profil(ja), h('h2', {}, `${ja.ime}, u igri si!`), h('p', {}, 'Čekamo da domaćin izabere igru.')];
    const n = s.igraci.filter((p) => p.veza).length;
    return [...profil(ja), h('h2', {}, 'Ti si domaćin'), h('p', {}, n < s.najmanje ? `Prijavljeno: ${n}. Treba bar ${s.najmanje} igrača.` : 'Kad svi uđu, izaberi igru.'), izborPaketa(), h('div.izbori', {}, dugmeModela()), n >= s.najmanje && izborModa(n)];
  },
  uputstvo: () => [h('h2', {}, MODOVI[s.mod].ime), ...MODOVI[s.mod].koraci.map((k) => h('p', {}, k))],
  cekaj: (p) => [lice(s.igraci.find((x) => x.id === s.ja).izgled, '.veliki'), h('h2', {}, p.tekst)],
  rijeci: () => [h('h2', {}, 'Ubaci dvije riječi u lonac'), forma((f) => posalji({ tip: 'rijeci', rijeci: f.getAll('r') }), h('label', {}, 'Prva riječ', h('input', { name: 'r', maxLength: 18, required: true, autocomplete: 'off' })), h('label', {}, 'Druga riječ', h('input', { name: 'r', maxLength: 18, required: true, autocomplete: 'off' })), dugme('Ubaci u lonac'))],
  odgovor: (p) => [h('h2', {}, p.situacija), h('div.zacin', {}, 'Tvoj začin', h('strong', {}, p.rijec)), pisanje({ najvise: 110, polje: 'Tvoj odgovor', natpis: 'Pošalji odgovor', provjera: (t) => !imaRijec(t, p.rijec) && `Ne vidim riječ „${p.rijec}“. Dodaj je ili pošalji još jednom.`, slanje: (tekst) => ({ tip: 'odgovor', tekst }) })],
  cvarci(p) {
    const r = {};
    const ostalo = () => p.ukupno - Object.values(r).reduce((a, n) => a + n, 0);
    const naslov = h('h2'), slanje = h('button.glavno', { onclick: () => posalji({ tip: 'cvarci', raspodjela: r }) }, 'Podijeli čvarke');
    const redovi = p.odgovori.map((o) => {
      const broj = h('output', {}, '0');
      const mijenjaj = (n) => { const novo = (r[o.i] ?? 0) + n; if (novo < 0 || (n > 0 && !ostalo())) return; r[o.i] = novo; broj.textContent = novo; red.classList.toggle('ima', novo > 0); osvjezi(); };
      const red = h('div.stavka', {}, h('span', {}, o.tekst), h('div.kom', {}, h('button', { 'aria-label': 'Oduzmi čvarak', onclick: () => mijenjaj(-1) }, '−'), broj, h('button', { 'aria-label': 'Dodaj čvarak', onclick: () => mijenjaj(1) }, '+')));
      return red;
    });
    const osvjezi = () => { naslov.textContent = ostalo() ? `Imaš još ${cvaraka(ostalo())}` : 'Sve je podijeljeno'; slanje.disabled = ostalo() > 0; };
    osvjezi();
    return [naslov, ...redovi, slanje];
  },
  crtaj: crtanje,
  crtajDio: crtanje,
  kumuj: (p) => [h('h2', {}, 'Čestitamo, kume! Kako se zove?'), h('div.okvir', {}, figura(p.lik)), forma((f) => posalji({ tip: 'ime', tekst: f.get('t') }), h('input', { name: 't', maxLength: 32, required: true, autocomplete: 'off', placeholder: 'Ime kumčeta', 'aria-label': 'Ime kumčeta' }), dugme('Daj mu ime'))],
  birajLika: (p) => [h('h2', {}, 'Ko je najljepši?'), h('div.likovi', {}, p.likovi.map((l) => h('button', { onclick: () => posalji({ tip: 'lik', izbor: l.i }) }, figura(l), l.ime)))],
  tajna: (p) => [tajnaKarta(p.uljez, [h('span', {}, p.uljez ? 'Ti si uljez (impostor). Tvoj trag:' : 'Tajna riječ:'), h('strong', {}, p.uljez ? p.trag : p.rijec), h('span', {}, p.uljez ? 'Pravi se da znaš riječ i slušaj šta drugi pričaju.' : 'Opisuj je tako da te ekipa prepozna, a uljez ne shvati.')]), p.prvi && h('p', {}, h('strong', {}, 'Ti počinješ krug.')),
    p.spreman ? h('p', {}, 'Zabilježeno. Glasamo kad svi budu spremni.') : h('button.glavno', { onclick: () => posalji({ tip: 'spreman' }) }, 'Možemo glasati')],
  pogodiRijec: (p) => [h('h2', {}, p.uhvacen ? 'Uhvaćen si! Imaš još jednu šansu.' : 'Izvukao si se! Možeš uzeti sve.'), h('p', {}, 'Koju riječ su svi imali? Imaš jedan pokušaj, a pogodak nosi sve bodove runde.'), h('p', {}, 'Tvoj trag: ', h('strong', {}, p.trag)), forma((f) => posalji({ tip: 'rijec', tekst: f.get('t') }), h('input', { name: 't', maxLength: 30, required: true, autocomplete: 'off', 'aria-label': 'Tajna riječ' }), dugme('To je ta riječ'))],
  smisli: (p) => [h('h2', {}, `Ko će biti ${p.za}?`), h('p', {}, 'Upiši poznatu osobu, lika ili nekog koga cijela ekipa zna.'), forma((f) => posalji({ tip: 'lik', tekst: f.get('t') }), h('input', { name: 't', maxLength: 40, required: true, autocomplete: 'off', 'aria-label': 'Ime lika ili osobe' }), dugme('Zalijepi na čelo'))],
  upisiTemu: () => [h('h2', {}, 'Koja je tvoja tema?'), h('p', {}, 'Nešto što dobro znaš: film, serija, predmet, sport, historija... Dobićeš 20 pitanja o tome.'), forma((f) => posalji({ tip: 'tema', tekst: f.get('t'), tezine: f.getAll('tezina') }), h('input', { name: 't', maxLength: 50, required: true, autocomplete: 'off', placeholder: 'Npr. Geografija Balkana', 'aria-label': 'Tema' }), h('fieldset', {}, h('legend', {}, 'Kakva pitanja želiš?'), h('div.rod.tezine', {}, Object.entries(TEZINE).map(([v, t]) => h('label', {}, h('input', { type: 'checkbox', name: 'tezina', value: v, checked: true }), t))), h('p', {}, 'Možeš izabrati više težina. Pitanja se dijele jednako.')), dugme('To je moja tema'))],
  vodi: (p) => [h('p', {}, `Na redu: ${p.ime}`), h('h2', {}, p.rezerva ? 'Opšte znanje' : p.tema), !p.rezerva && h('p', {}, `Izbor: ${opisTezina(p.tezine)}`), h('p', {}, p.spremno ? 'Čitaj pitanja naglas i ocjenjuj odgovore. Sat kreće kad pritisneš dugme.' : 'Claude piše pitanja. Obično traje do pola minute.'), h('button.glavno', { disabled: !p.spremno, onclick: () => posalji({ tip: 'kreni', runda: p.runda }) }, p.spremno ? 'Kreni' : 'Pišem pitanja...')],
  ocijeni: (p) => { const ocjena = (tacno) => () => posalji({ tip: 'ocjena', tacno, redni: p.redni }); return [h('p', {}, `${p.broj}. od ${p.od}, tačno: ${p.tacno}`), h('h2.citaj', {}, p.pitanje), h('div.zacin.tacan', {}, p.odgovor), h('div.ocjena', {}, h('button.ne', { onclick: ocjena(false) }, 'Netačno'), h('button.da', { onclick: ocjena(true) }, 'Tačno'))]; },
  pitaj: (p) => [h('div.papiric', {}, '?'), h('h2', {}, 'Ko si ti?'), h('p.autor', {}, 'Lika ti je dao igrač: ', h('strong', {}, p.autor)), h('p', {}, 'Pitaj ekipu pitanja na koja mogu reći da ili ne. Pogađaj naglas.'), h('button.glavno', { onclick: () => posalji({ tip: 'dalje', redni: p.redni }) }, 'Dalje, za sad ne znam')],
  znam: (p) => [h('p', {}, `${p.ime} je:`), h('div.papiric', {}, p.lik), h('p', {}, p.mojLik ? 'Ovo je tvoj lik. Potvrdi kad padne tačan odgovor.' : `Odgovaraj samo sa da ili ne. Lika smislio igrač: ${p.autor}`), p.potvrda && h('button.glavno', { onclick: () => posalji({ tip: 'pogodak', redni: p.redni }) }, 'Pogođeno!')],
  napisiPitanja: (p) => [h('h2', {}, 'Ko bi od vas...?'), h('p', {}, 'Napiši pitanje na koje je odgovor neko iz ekipe. Ne mora, praznine popunjava Gida.'), forma((f) => posalji({ tip: 'pitanja', pitanja: f.getAll('t') }), ...Array.from({ length: p.koliko }, (_, i) => h('label', {}, p.koliko > 1 ? `${i + 1}. pitanje` : 'Tvoje pitanje', h('textarea.nisko', { name: 't', maxLength: 100, placeholder: 'Ko bi...' }))), dugme('Predaj'))],
  pogodi: (p) => [h('h2', {}, p.segrt ? 'Tvoj završni rad. Ali šta je to?' : 'Šta je ovo trebalo biti?'), h('div.izbori', {}, p.ponude.map((t, izbor) => h('button', { onclick: () => posalji({ tip: 'pogodi', izbor }) }, t)))],
  glas: (p) => [h('h2', {}, p.pitanje), h('div.izbori.dva', {}, p.lica.map((l) => h('button', { onclick: () => posalji({ tip: 'glas', za: l.id }) }, lice(l.izgled), l.ime)))],
  odbrana: (p) => [h('h2', {}, 'Selo je izabralo tebe!'), h('p', {}, p.pitanje), pisanje({ najvise: 120, polje: 'Tvoja odbrana u jednoj rečenici', natpis: 'Iznesi odbranu', slanje: (tekst) => ({ tip: 'odbrana', tekst }) })],
  presuda: (p) => [h('p', {}, p.pitanje), h('h2', {}, `Optužba tereti: ${p.ime}`), h('div.zacin', {}, p.odbrana ?? 'Optuženi se brani ćutanjem.'), h('div.izbori', {}, h('button', { onclick: () => posalji({ tip: 'presuda', presuda: 'slobodan' }) }, 'Slobodan, vjerujem'), h('button', { onclick: () => posalji({ tip: 'presuda', presuda: 'kriv' }) }, 'Kriv, znamo se'))],
  ishod: (p) => [h('div.bodovi', {}, `+${p.bodovi}`), h('h2', {}, p.tekst)],
  kraj(p) {
    const i = p.poredak.findIndex((r) => r.id === s.ja), r = p.poredak[i];
    const mjesto = r && p.poredak.filter((x) => x.bodovi > r.bodovi).length + 1;
    return [h('h2', {}, !r ? 'Igra je završena' : r.prvi ? 'Pobjeda je tvoja!' : `${mjesto}. mjesto`), r && h('div.bodovi', {}, String(r.bodovi)), r?.lik && h('p', {}, 'Tvoj lik: ', h('strong', {}, r.lik)), s.domacin === s.ja ? h('button.glavno', { onclick: () => upravljaj('lobi') }, 'Izaberi novu igru') : h('p', {}, 'Domaćin bira šta se igra dalje.')];
  },
};
const SREDINA = ['vodi', 'pitaj', 'znam', 'tajna', 'uputstvo', 'cekaj', 'ishod', 'kraj'];

function meni() {
  const d = $('meni');
  const radi = (f) => () => { f(); d.close(); };
  const izbaci = (p) => { let siguran = false; return h('button', { onclick: (e) => { if (!siguran) { siguran = true; e.currentTarget.textContent = `Dodirni opet da izbaciš: ${p.ime}`; } else { upravljaj('izbaci', { id: p.id }); d.close(); } } }, `Izbaci: ${p.ime}`); };
  const beskrajna = BESKRAJNE.includes(s.mod);
  let siguran = false;
  d.replaceChildren(h('h2', {}, 'Domaćin'), h('div.izbori', {}, ...(s.faza === 'igra' ? [
    h('button', { onclick: radi(() => upravljaj('pauza')) }, s.pauza ? 'Nastavi igru' : 'Pauza'),
    ...(s.pauza ? [] : [h('button', { onclick: radi(() => upravljaj('preskoci')) }, 'Preskoči ovaj dio')]),
    h('button', { onclick: (e) => { if (siguran) { upravljaj(beskrajna ? 'zavrsi' : 'lobi'); d.close(); } siguran = true; e.currentTarget.textContent = beskrajna ? 'Dodirni opet da završiš igru za sve' : 'Dodirni opet da prekineš igru'; } }, beskrajna ? 'Završi igru' : 'Prekini igru')] : []),
  ...dugmeModela(radi), ...s.igraci.filter((p) => p.id !== s.ja).map(izbaci), h('button', { onclick: () => d.close() }, 'Zatvori')));
  d.showModal();
}

function nacrtaj() {
  const p = s.prikaz, ja = s.igraci.find((x) => x.id === s.ja), gazda = s.domacin === s.ja;
  document.body.dataset.mod = s.faza === 'igra' ? s.mod : '';
  if (p.vrsta !== 'garderoba') ormar = null;
  else ormar ??= garderoba({ javi, slikaj: () => kamera.click(), gotovo: () => posalji({ tip: 'spreman' }), obuci: (odijelo) => { if (posalji({ tip: 'obuci', odijelo })) pamti.stavi('odijelo', JSON.stringify(odijelo)); } });
  ormar?.osvjezi(s);
  const kafana = s.faza === 'igra' && s.mod === 'fajront' && p.vrsta !== 'cekaj' && !ormar && fajront(s, { posalji, javi, proteklo: () => (s.trajanje - casovnik.preostalo()) / 1000 });
  $('vrh').replaceChildren(lice(ja.izgled), h('span.ime', {}, s.faza === 'lobi' ? ja.ime : `${ja.ime}, ${ja.bodovi}`), ...(gazda ? [h('button', { onclick: meni }, 'Meni')] : []), ...(s.faza === 'igra' ? [h('span.broj', { 'data-sat': true, role: 'timer' })] : []));
  document.querySelector('.zavjesa')?.remove();
  if (s.pauza) document.body.append(h('div.zavjesa', {}, 'Pauza'));
  const { potezi, tudji, viri, ...bitno } = p;
  const novi = JSON.stringify([bitno, s.faza === 'igra' ? s.korak : [s.igraci.map((x) => [x.id, x.veza, x.izgled]), s.paket, s.modelGlasa, s.domacin]]);
  if (novi === kljuc) return;
  kljuc = novi;
  naKrajuVremena = null;
  if (ws) $('poruka').hidden = true;
  $('scena').className = SREDINA.includes(p.vrsta) || (p.vrsta === 'lobi' && !gazda) ? 'sredina' : p.vrsta.startsWith('crtaj') ? 'crta' : '';
  $('scena').replaceChildren(...(ormar ? ormar.elementi : kafana ? kafana() : PRIKAZI[p.vrsta](p)).filter(Boolean));
  scrollTo(0, 0);
}

/** Link sa kodom, nadimkom i rodom (m ili z) ulazi sam, bez forme. Koristi ga proba, server/proba.js. */
function udjiIzLinka() {
  const p = new URLSearchParams(location.search), kod = p.get('kod'), ime = p.get('ime'), rod = p.get('rod');
  if (kod && ime && rod) ws.posalji({ tip: 'udji', kod, ime, rod });
}
// Nešto se vidi i prije nego što se veza uspostavi.
if (token) { $('scena').className = 'sredina'; $('scena').replaceChildren(h('div.gida', { svg: gida }), h('h2', {}, 'Vraćam te u igru...')); } else ulaz();

const ws = veza({
  naOtvoreno() { $('poruka').hidden = true; if (token) ws.posalji({ tip: 'udji', token }); else { if (kljuc !== 'ulaz') ulaz(); udjiIzLinka(); } },
  naPrekid: () => javi('Veza je prekinuta. Vraćam te u igru.', true),
  naPoruku(m) {
    if (m.tip === 'dobrodosao') { if (m.token !== token && pamti.uzmi('odijelo')) ws.posalji({ tip: 'obuci', odijelo: JSON.parse(pamti.uzmi('odijelo')) }); token = m.token; pamti.stavi('token', token); } else if (m.tip === 'greska') {
      if (m.ponovo) { token = null; pamti.stavi('token', null); ulaz(); udjiIzLinka(); }
      javi(m.tekst);
    } else if (m.tip === 'izbacen') { token = null; pamti.stavi('token', null); ulaz(); javi('Domaćin te je uklonio iz igre.'); } else if (m.tip === 'zamijenjen') { ws.ugasi(); javi('Igra je otvorena u drugom prozoru. Nastavi tamo.', true); } else if (m.tip === 'stanje') { s = m; casovnik.postavi(m.preostalo, m.pauza); nacrtaj(); pripovijedaj(m, javi); posaljiSliku(); }
  },
});
