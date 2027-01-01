import { h, sat, cvaraka } from '/zajednicko/dom.js';
import { veza } from '/zajednicko/veza.js';
import { lik, gida, milje } from '/zajednicko/likovi.js';
import { MODOVI, PAKETI, BESKRAJNE, opisTezina } from '/zajednicko/modovi.js';
import { odigraj, figura } from '/zajednicko/crtez.js';
import { fajront } from '/fajront/prikazi.js';
import * as zvuk from '/zajednicko/zvuk.js';
import * as glas from '/zajednicko/glas.js';

const $ = (id) => document.getElementById(id);
let s = null, kljuc = '', stariKorak = '', brojIgraca = 0, tiho = false, kliknuto = false, dubina = 0;
const casovnik = sat((n) => { if (s?.faza === 'igra' && !['uputstvo', 'smrt', 'otkrice'].includes(s.korak) && n <= 5 && n > 0) zvucni('otkucaj'); });
const upravljaj = (radnja, o = {}) => ws.posalji({ tip: 'upravljaj', radnja, ...o });
const zvucni = (ime) => { if (s?.zvuk) zvuk.pusti(ime); };
// Preglednik ne pušta zvuk dok neko ne klikne na stranicu, pa do tada dugme nudi „Uključi zvuk“.
for (const x of ['pointerdown', 'pointerup', 'keydown']) addEventListener(x, () => { zvuk.probudi(); glas.otkljucaj(); });
addEventListener('click', () => { if (!kliknuto) { kliknuto = true; if (s) nacrtaj(); } });
function prebaciZvuk() { if (!kliknuto) return; tiho = !tiho; zvuk.utisaj(tiho); glas.utisaj(tiho); nacrtaj(); }

function javi(tekst) { $('poruka').textContent = tekst; $('poruka').hidden = false; clearTimeout(javi.t); javi.t = setTimeout(() => { $('poruka').hidden = true; }, 3500); }
function pitaj(tekst, da, radnja) {
  const d = $('potvrda');
  d.replaceChildren(h('p', {}, tekst), h('div', {}, h('button', { onclick: () => { d.close(); radnja(); } }, da), h('button', { onclick: () => d.close() }, 'Odustani')));
  d.showModal();
}
function pitajSmjer() {
  const d = $('potvrda');
  const pocni = (odozdo) => () => { d.close(); upravljaj('pocni', { mod: 'sklepaj', odozdo }); };
  d.replaceChildren(h('p', {}, 'Odakle se crta?'), h('div', {}, h('button', { onclick: pocni(false) }, 'Od glave prema dolje'), h('button', { onclick: pocni(true) }, 'Od nogu prema gore'), h('button', { onclick: () => d.close() }, 'Odustani')));
  d.showModal();
}
function pitajUloge() {
  const d = $('potvrda');
  const pitaj = (pitanje, da, ne, dalje) => d.replaceChildren(h('p', {}, pitanje), h('div', {}, h('button', { onclick: () => dalje(true) }, da), h('button', { onclick: () => dalje(false) }, ne), h('button', { onclick: () => d.close() }, 'Odustani')));
  pitaj('Kad neko umre, vidi li se koja je to uloga?', 'Pokaži ulogu', 'Ostaje tajna', (pokaziUloge) => pitaj('Kad đavo noću ubije, vidi li žrtva ko je to bio?', 'Vidi mu lice', 'Vidi samo crnu sjenu', (pokaziUbicu) => { d.close(); upravljaj('pocni', { mod: 'fajront', pokaziUloge, pokaziUbicu }); }));
  d.showModal();
}
const PITAJ = { sklepaj: pitajSmjer, fajront: pitajUloge };
/** Likovi stanu u jedan red do osam, a poslije u dva; CSS iz ovoga računa širinu. */
function galerija(likovi, ...djeca) {
  const e = h(`div.galerija${likovi.length > 8 ? '.puno' : ''}`, {}, ...djeca);
  e.style.setProperty('--n', likovi.length > 8 ? Math.ceil(likovi.length / 2) : likovi.length);
  return e;
}
const lice = (n) => h('div.lik', { svg: lik(n) });

const gusto = (n) => (n > 12 ? '.puno.krcato' : n > 6 ? '.puno' : '');
const PRIKAZI = {
  lobi() {
    const n = s.igraci.filter((p) => p.veza).length, dosta = n >= s.najmanje, fali = (id) => n < (s.najmanjeZa[id] ?? s.najmanje);
    return [
      h('div.ulaz', {}, h('div.gida', { svg: gida }), h('div', {}, h('h1', {}, 'Gida'), h('p', {}, 'Igra za ekipu, dnevnu sobu i pun sto.')),
        h('div.karta', {}, h('img', { src: `/qr.svg?a=${encodeURIComponent(s.adresa)}`, alt: 'QR kod za ulazak' }), h('div.kod', {}, s.kod), h('div.adresa', {}, s.adresa.replace('http://', '')))),
      s.kontrola ? h('div.izbor', {}, Object.entries(MODOVI).map(([id, m]) => h(`button.mod.${id}`, { disabled: fali(id), onclick: () => (PITAJ[id] ? PITAJ[id]() : upravljaj('pocni', { mod: id })) }, h('span.natpis', {}, m.ime), dosta && fali(id) ? `Treba bar ${s.najmanjeZa[id]} igrača` : m.kratko)),
        h('div.paketi', { role: 'group', 'aria-label': 'Paket pitanja' }, Object.entries(PAKETI).map(([id, ime]) => h('button', { 'aria-pressed': String(s.paket === id), onclick: () => upravljaj('paket', { paket: id }) }, ime)))) : null,
      !dosta && h('p', {}, `Skeniraj kod telefonom. Treba bar ${s.najmanje} igrača.`),
    ];
  },
  uputstvo() { const m = MODOVI[s.mod]; return [h('h2', {}, m.kratko), h('ol.koraci', {}, m.koraci.map((k) => h('li', {}, k))), h('p', {}, m.napomena)]; },
  lonac: () => [h('div.lonac', { svg: LONAC }), h('h2', {}, 'Ubacite po dvije riječi u lonac'), h('p', {}, 'Što čudnije, to bolje. Neko drugi će morati da ih upotrijebi.')],
  pisanje: (p) => [h('h2', {}, p.situacija), h('p', {}, 'Pišite odgovor na telefonu. Ne zaboravite svoju riječ.')],
  odgovori: (p) => [h('h2.manji', {}, p.situacija), h(`div.odgovori${gusto(p.odgovori.length)}`, {}, p.odgovori.map((o) => h('div.listic', {}, o.tekst, h('small', {}, `začin: ${o.rijec}`))))],
  rezultat: (p) => [h('h2.manji', {}, p.situacija), p.odgovori.length ? h(`div.odgovori${gusto(p.odgovori.length)}`, {}, p.odgovori.map((o) => h(`div.listic${o.najbolji ? '.najbolji' : ''}`, {}, o.tekst, h('small', {}, `${o.ime}: ${cvaraka(o.cvarci)}, +${o.bodovi}`)))) : h('p', {}, 'Niko nije odgovorio. Lonac je zagorio.')],
  crtanje: (p) => (p.ko === 'majstor' ? [h('h2', {}, 'Majstori crtaju'), h('p', {}, 'Požurite, zove vas već drugi posao.')] : [h('h2', {}, 'Majstori su otišli. Šegrti završavaju!'), h('p', {}, 'Šta god da je, dovršite ga samouvjereno.')]),
  pogadjanje: (p) => [h('div.crtez', {}, h('canvas', { 'aria-label': 'Crtež' }), h('div', {}, h('h2', {}, 'Šta je ovo trebalo biti?'), h('ul.ponude', {}, p.ponude.map((t) => h('li', {}, t)))))],
  otkrivanje: (p) => [h('div.crtez', {}, h('canvas', { 'aria-label': 'Crtež' }), h('div', {}, h('ul.ponude', {}, p.ponude.map((t, i) => h(`li${i === p.tacan ? '.tacan' : ''}`, {}, t, h('small', {}, p.birali[i].join(', ') || 'niko')))), h('p', {}, `Majstor: ${p.majstor}, šegrt: ${p.segrt}`)))],
  dio: (p) => [h('h2', {}, `${['Prvo', 'Papir ide dalje. Sad', 'Još jednom dalje. Sad'][p.koji]} ${p.dio}!`), h('p', {}, `Tema: ${p.tema}`)],
  kumovanje: () => [h('h2', {}, 'Likovi su gotovi. Kumovi biraju ime!'), h('p', {}, 'Pogledajte svoje kumče na telefonu.')],
  izlozba: (p) => [h('div.izlozba', {}, figura(p.lik, 3500), h('div', {}, h('h2', {}, p.lik.ime), h('p', {}, `Glava: ${p.glava}`), h('p', {}, `Trup: ${p.trup}`), h('p', {}, `Noge: ${p.noge}`), h('p', {}, `Kum: ${p.kum}`)))],
  galerija: (p) => [h('h2.manji', {}, p.likovi[0].glasova === undefined ? 'Ko je najljepši? Glasajte na telefonu' : 'Selo je izabralo ljepotana'), galerija(p.likovi, p.likovi.map((l, i) => h(`figure${l.glasova && l.glasova === p.likovi[0].glasova ? '.najbolji' : ''}`, {}, figura(l), h('figcaption', {}, l.ime, l.glasova === undefined ? null : h('small', {}, `glasova: ${l.glasova}`)))))],
  prica: (p) => [h('h2', {}, 'Neko među vama nema pojma'), h(`ol.krug${p.krug.length > 8 ? '.puno' : ''}`, {}, p.krug.map((l) => h('li', {}, lice(l.izgled), l.ime))), h('p', {}, `Počinje ${p.krug[0].ime}, pa redom. Glasanje kreće kad svi budu spremni.`)],
  glasanjeUljez: () => [h('h2', {}, 'Ko je uljez?'), h('p', {}, 'Glasajte na telefonu. Bez došaptavanja.')],
  zadnjaSansa: (p) => [h('div.optuzeni', {}, lice(p.uljez.izgled), p.uljez.ime), h('div.pecat', {}, p.uhvacen ? 'Uhvaćen uljez!' : 'Uljez se izvukao!'), h('h2.manji', {}, 'Zadnja šansa: koja je bila riječ?'), h('p', {}, 'Ako uljez pogodi, uzima sve bodove runde. Ne pomažite!')],
  uljezOtkriven: (p) => [h('div.optuzeni', {}, lice(p.uljez.izgled), p.uljez.ime), h('div.pecat', {}, p.pogodio ? 'Uljez uzima sve!' : p.uhvacen ? 'Uhvaćen uljez!' : 'Uljez se izvukao!'), h('h2.manji', {}, p.pokusaj && !p.pogodio ? `Riječ: ${p.rijec}. Uljez je rekao: ${p.pokusaj}` : `Riječ: ${p.rijec}`), h('div.glasovi', {}, p.glasovi.map((g) => h('span', {}, `${g.ime}: ${g.n}`)))],
  teme: () => [h('h2', {}, 'Koja je tvoja tema?'), h('p', {}, 'Film, serija, sport, historija, geografija... Upišite na telefonu ono što najbolje znate.')],
  najava: (p) => [h('div.optuzeni', {}, lice(p.izgled), p.ime), h('h2', {}, p.rezerva ? 'Opšte znanje' : p.tema), !p.rezerva && h('p', {}, `Izbor: ${opisTezina(p.tezine)}`), h('p', {}, p.rezerva ? 'Pitanja za temu nema, pa pitamo svašta. Domaćin pokreće sat.' : p.spremno ? 'Pitanja su spremna. Domaćin pokreće sat.' : 'Claude piše pitanja...')],
  brzoPitanje: (p) => [h('p', {}, `${p.ime}, ${p.tema}: ${p.broj}. pitanje od ${p.od}`), h('h2.brzo', {}, p.pitanje), h('div.niz', { role: 'img', 'aria-label': `Tačno: ${p.tacno}` }, Array.from({ length: p.od }, (_, i) => h(`span${i < p.ocjene.length ? (p.ocjene[i] ? '.da' : '.ne') : ''}`)))],
  brziRezultat: (p) => [h('h2', {}, `${p.ime}: ${p.tacno} od ${p.od}`), h('ol.odgovoreno', {}, p.pitanja.map((x) => h(`li${x.tacno ? '.da' : '.ne'}`, {}, h('span', {}, x.pitanje), h('strong', {}, x.odgovor))))],
  smisljanje: () => [h('h2', {}, 'Smislite lika za osobu na telefonu'), h('p', {}, 'Glumac, pjevač, junak iz crtanog, komšija. Neka ga svi znaju.')],
  celo: (p) => [h('div.celo', {}, lice(p.izgled), h('div.papiric', {}, '?')), h('h2', {}, `${p.ime} pita: ko sam ja?`), h('p', {}, `Odgovarajte samo sa da ili ne. Lika smislio igrač: ${p.autor}`)],
  celoOtkriveno: (p) => [h('div.celo', {}, lice(p.izgled), h('div.papiric', {}, p.pogodak ? p.lik : '?')), h('h2', {}, p.pogodak ? 'Pogodak!' : 'Još ne zna!'), h('p', {}, p.pogodak ? `Lika smislio igrač: ${p.autor}` : `${p.ime} se vraća na red kasnije.`)],
  pisanjePitanja: (p) => [h('h2', {}, 'Napišite pitanja o ekipi'), h('p', {}, `Svako može napisati ${p.poIgracu === 1 ? 'jedno pitanje' : 'dva pitanja'}. Što ostane prazno, smisliće Gida.`)],
  pitanje: (p) => [h('h2', {}, p.pitanje), h('p', {}, 'Glasajte na telefonu.')],
  optuzba: (p) => [h('h2.manji', {}, p.pitanje), h('div.optuzeni', {}, lice(p.optuzeni.izgled), p.optuzeni.ime), h('div.glasovi', {}, p.glasovi.map((g) => h('span', {}, `${g.ime}: ${g.n}`))), h('p', {}, 'Optuženi upravo piše odbranu.')],
  presuda: (p) => [h('h2.manji', {}, p.pitanje), h('div.optuzeni', {}, lice(p.optuzeni.izgled), p.optuzeni.ime), h('blockquote', {}, p.odbrana ?? 'Optuženi se brani ćutanjem.'), h('p', {}, 'Selo, presudite.')],
  ishod: (p) => [h('div.optuzeni', {}, lice(p.optuzeni.izgled), p.optuzeni.ime), h('div.pecat', {}, p.slobodan ? 'Slobodan!' : 'Kriv!'), h('p', {}, `Za slobodu: ${p.za}. Za krivicu: ${p.protiv}.`)],
  kraj: (p) => {
    const prvi = p.poredak.filter((r) => r.prvi).map((r) => r.ime);
    return [h(`div.kraj${p.poredak.length > 8 ? '.puno' : ''}`, {}, h('div.gida', { svg: gida }), h('div', {}, h('h2', {}, prvi.length > 1 ? 'Pobjeda se dijeli!' : prvi.length ? `Pobjeda: ${prvi[0]}` : 'Danas niko nije pobijedio'),
      h('ol', {}, p.poredak.map((r) => h(`li${r.prvi ? '.prvi' : ''}`, {}, lice(r.izgled), h('span', {}, r.ime, r.lik ? h('small', {}, r.lik) : null), h('span', {}, String(r.bodovi)))))))];
  },
};
const LONAC = '<svg viewBox="0 0 240 200" aria-hidden="true"><path d="M80 44q-14-16 0-34M120 44q-14-16 0-34M160 44q-14-16 0-34" fill="none" stroke="#fffdf7" stroke-width="8" stroke-linecap="round"/><path d="M34 84H8v28h26M206 84h26v28h-26" fill="none" stroke="#2a1330" stroke-width="12"/><path d="M30 70h180v84q0 38-38 38H68q-38 0-38-38z" fill="#fffdf7" stroke="#2a1330" stroke-width="8"/><path d="M34 104h172v24H34z" fill="#ffc531"/><rect x="20" y="54" width="200" height="22" rx="8" fill="#ffc531" stroke="#2a1330" stroke-width="8"/></svg>';

function nacrtaj() {
  const p = s.prikaz;
  const lobi = s.faza === 'lobi';
  document.body.dataset.mod = s.mod && s.faza === 'igra' ? s.mod : '';
  document.body.dataset.faza = s.faza;
  document.body.dataset.prikaz = p.vrsta;
  document.body.classList.toggle('lobi', lobi);
  const d = lobi ? 2 : 1;
  if (d !== dubina) { dubina = d; $('milje').innerHTML = milje(d); }

  $('vrh').replaceChildren(...(s.faza === 'igra' ? [h('div', {}, h('div.natpis', {}, MODOVI[s.mod].ime), p.pogodilo !== undefined ? h('div.runda', {}, `Pogodilo: ${p.pogodilo} od ${p.ukupno}`) : p.runda ? h('div.runda', {}, `Runda ${p.runda} od ${p.rundi}`) : p.redni ? h('div.runda', {}, `Crtež ${p.redni} od ${p.ukupno}`) : p.dan ? h('div.runda', {}, `${p.dan}. dan`) : ''), h('div.broj', { 'data-sat': true, role: 'timer', 'aria-live': 'off' })] : [h('div'), h('div')]));

  const kafana = s.faza === 'igra' && s.mod === 'fajront' && fajront(s, { posalji: () => {}, javi, proteklo: () => (s.trajanje - casovnik.preostalo()) / 1000 });
  const novi = JSON.stringify([p, lobi && [s.igraci.map((x) => x.veza), s.paket, s.adresa, s.kontrola], s.pauza]);
  if (novi !== kljuc) {
    kljuc = novi;
    $('scena').replaceChildren(...(kafana ? kafana() : PRIKAZI[p.vrsta](p)).filter(Boolean), ...(s.pauza ? [h('div.zavjesa', {}, 'Pauza')] : []));
    const platno = $('scena').querySelector('.crtez canvas');
    if (platno) odigraj(platno, p.potezi, p.vrsta === 'pogadjanje' ? 2800 : 0);
  }

  const mjesta = lobi ? Array.from({ length: Math.max(0, s.najmanje - s.igraci.length) }, () => h('div.igrac.mjesto', {}, h('div.lik'), h('span.ime', {}, 'slobodno'))) : [];
  document.body.classList.toggle('mnogo', s.igraci.length > 8);
  $('ekipa').replaceChildren(...s.igraci.map((x) => h(`button.igrac${x.gotov ? '.gotov' : ''}${x.veza ? '' : '.bezveze'}`, { disabled: false, title: s.kontrola ? 'Izbaci igrača' : '', onclick: () => s.kontrola && pitaj(`Izbaciti igrača ${x.ime}?`, 'Izbaci', () => upravljaj('izbaci', { id: x.id })) },
    lice(x.izgled), h('span.ime', {}, x.ime), h('span', {}, !x.veza ? 'bez veze' : lobi ? (x.id === s.domacin ? 'domaćin' : x.pobjede ? `pobjeda: ${x.pobjede}` : '\u00a0') : String(x.bodovi)))), ...mjesta);

  $('kontrole').replaceChildren(...(s.kontrola ? [
    s.faza === 'igra' && h('button', { onclick: () => upravljaj('pauza') }, s.pauza ? 'Nastavi' : 'Pauza'),
    s.faza === 'igra' && !s.pauza && h('button', { onclick: () => upravljaj('preskoci') }, 'Preskoči'),
    s.faza === 'igra' && BESKRAJNE.includes(s.mod) && h('button', { onclick: () => pitaj('Završiti igru za sve? Bodovi ostaju.', 'Završi', () => upravljaj('zavrsi')) }, 'Završi igru'),
    s.faza === 'igra' && !BESKRAJNE.includes(s.mod) && h('button', { onclick: () => pitaj('Prekinuti ovu igru? Bodovi se gube.', 'Prekini', () => upravljaj('lobi')) }, 'Prekini igru'),
    s.faza === 'kraj' && h('button', { onclick: () => upravljaj('lobi') }, 'Izaberi novu igru'),
    s.modelGlasa !== null && (lobi || s.mod === 'fajront') && h('button', { onclick: () => upravljaj('modelGlasa', { ukljucen: !s.modelGlasa }) }, s.modelGlasa ? 'Isključi model glasa' : 'Uključi model glasa'),
    lobi && s.viseAdresa && h('button', { onclick: () => upravljaj('adresa') }, 'Kod ne radi? Druga adresa'),
  ] : []).filter(Boolean), ...(s.zvuk ? [h(`button${kliknuto ? '' : '.upali'}`, { onclick: prebaciZvuk }, tiho || !kliknuto ? 'Uključi zvuk' : 'Isključi zvuk')] : []));
}

const ws = veza({
  naOtvoreno: () => ws.posalji({ tip: 'ekran' }),
  naPrekid: () => javi('Veza sa serverom je prekinuta. Provjeri da li je prozor sa Gidom otvoren.'),
  naPoruku(m) {
    if (m.tip === 'greska') return javi(m.tekst);
    if (m.tip !== 'stanje') return;
    s = m;
    casovnik.postavi(m.preostalo, m.pauza);
    if (m.igraci.length > brojIgraca) zvucni('ulaz');
    brojIgraca = m.igraci.length;
    const korak = `${m.faza}/${m.korak}`;
    if (korak !== stariKorak && !m.glas) zvucni(m.faza === 'kraj' ? 'kraj' : ['rezultat', 'otkrivanje', 'ishod', 'odbrana', 'izlozba', 'jutro', 'otkrice', 'pobjeda'].includes(m.korak) ? 'otkrivanje' : 'faza');
    stariKorak = korak;
    glas.pripovijedaj(m.zvuk ? m : { faza: '' }, javi);
    nacrtaj();
  },
});
