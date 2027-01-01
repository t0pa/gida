import { ULOGE } from '../public/fajront/uloge.js';
import { UDAR } from '../public/fajront/animacije.js';
import { BOJE, SESIRI, kljucOdijela, sasij } from '../public/fajront/odijela.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Soba, NAJVISE, procitajSliku } from '../server/soba.js';
import { lik } from '../public/zajednicko/likovi.js';
import { bodujRundu, podijeliRijeci } from '../server/modovi/zacini.js';
import { izaberiOptuzenog, presudi } from '../server/modovi/selo.js';
import { parovi, bodujCrtez } from '../server/modovi/majstor.js';
import { ocistiPotez, dodajPotez, NAJVISE_KANTI } from '../server/crtez.js';
import { brojRundi as rundeSela } from '../server/modovi/selo.js';
import { podjela, spoji, bodujLika } from '../server/modovi/sklepaj.js';
import { prebroj, vrijemePrice, istaRijec, bodujUljeza } from '../server/modovi/uljez.js';
import { podijeliUloge, zrtvaNoci, prebroj as prebrojFajront, pobjednik, sjedala, REPLIKE } from '../server/modovi/fajront.js';
import { dodijeli } from '../server/modovi/kosamja.js';
import { trajanjeMp3, ucitajGlas } from '../server/glas.js';
import { kucneAdrese } from '../server/index.js';

const soba = (n) => { const s = new Soba(); const ig = Array.from({ length: n }, (_, i) => s.udji({ kod: s.kod, ime: `Igrač ${i}`, rod: 'm' }).igrac); return { s, ig }; };
const zapocni = (t, n, mod) => { const x = soba(n); t.after(() => clearTimeout(x.s.tajmer)); x.s.upravljaj({ radnja: 'pocni', mod }); return x; };

test('začini: čvarci, bonus i dupla runda', () => {
  assert.deepEqual(bodujRundu([{ cvarci: 2 }, { cvarci: 1 }], 1).map((o) => o.bodovi), [400, 100]);
  assert.deepEqual(bodujRundu([{ cvarci: 2 }, { cvarci: 2 }], 2).map((o) => o.bodovi), [800, 800]);
  assert.deepEqual(bodujRundu([{ cvarci: 0 }], 1).map((o) => o.bodovi), [0]);
});
test('začini: riječ je tuđa', () => {
  const d = podijeliRijeci([{ autor: 'a', rijec: '1' }, { autor: 'b', rijec: '2' }, { autor: 'c', rijec: '3' }], ['a', 'b']);
  assert.deepEqual(d, { a: '2', b: '1' });
});
test('selo: izjednačenje i presuda', () => {
  assert.equal(izaberiOptuzenog({ a: 'b', b: 'a' }, () => 0.99), 'a');
  assert.equal(izaberiOptuzenog({}), null);
  assert.equal(presudi({ a: 'slobodan', b: 'kriv' }).slobodan, true);
  assert.equal(presudi({}).slobodan, false);
});
test('majstor: parovi za svaki broj igrača', () => {
  for (let n = 3; n <= NAJVISE; n++) {
    const p = parovi(Array.from({ length: n }, (_, i) => i));
    assert.equal(new Set(p.map((x) => x.majstor)).size, n);
    assert.equal(new Set(p.map((x) => x.segrt)).size, n);
    assert.ok(p.every((x) => x.majstor !== x.segrt));
  }
});
test('majstor: bodovi i potezi', () => {
  assert.deepEqual(bodujCrtez({ majstor: 'm', segrt: 's', tacan: 1, odgovori: { s: 1, x: 1, y: 0 } }), { s: 300, m: 200, x: 200 });
  assert.ok(ocistiPotez({ b: 9, d: 90, t: [0, 1000] }));
  assert.ok(ocistiPotez({ a: 'krug', b: 0, d: 4, t: [0, 0, 9, 9] }));
  for (const p of [null, { b: 10, d: 9, t: [1, 1] }, { b: 0, d: 91, t: [1, 1] }, { a: 'toString', b: 0, d: 9, t: [1, 1] }, { a: 'kanta', b: 0, d: 9, t: [1, 1, 2, 2] }, { a: 'kocka', b: 0, d: 9, t: [1, 1] }]) assert.equal(ocistiPotez(p), null);
  const potezi = [];
  for (let i = 0; i < 50; i++) dodajPotez(potezi, { a: 'kanta', b: 1, d: 9, t: [1, 1] });
  assert.equal(potezi.length, NAJVISE_KANTI);
  for (const t of [[1], [1, 1001], [1, 'x'], [1.5, 2], []]) assert.equal(ocistiPotez({ b: 0, d: 9, t }), null);
});
test('ulazak: kod, dupli nadimak, puna soba, povratak', () => {
  const { s, ig } = soba(NAJVISE);
  assert.equal(ig.length, 15);
  assert.deepEqual(ig.map((p) => p.izgled).sort((a, b) => a - b), ig.map((_, i) => i));
  assert.ok(ig.every((p) => lik(p.izgled).includes('<svg')));
  assert.match(s.udji({ kod: 'XXXX', ime: 'A' }).greska, /kod/);
  assert.match(s.udji({ kod: s.kod, ime: 'Ana', rod: '__proto__' }).greska, /muško ili žensko/);
  assert.match(s.udji({ kod: s.kod, ime: 'igrač 1', rod: 'm' }).greska, /zauzet/);
  assert.match(s.udji({ kod: s.kod, ime: 'Novi', rod: 'z' }).greska, /puna/);
  s.prekid(ig[2]);
  assert.equal(s.udji({ token: ig[2].token }).igrac, ig[2]);
  assert.ok(ig[2].veza);
});
const jpeg = (n = 200) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(n, 7), Buffer.from([0xff, 0xd9])]).toString('base64');
test('profilna slika: prima samo JPEG, mijenja se i briše', (t) => {
  for (const x of [undefined, 5, '', '<svg>', Buffer.alloc(300, 1).toString('base64'), jpeg(40000)]) assert.equal(procitajSliku(x), null);
  const { s, ig } = soba(3);
  t.after(() => clearTimeout(s.tajmer));
  const [a, b] = ig;
  assert.match(s.postaviSliku(a, 'nije slika', jpeg()), /ne može/);
  for (const glava of [undefined, 'nije slika', jpeg(12000)]) assert.match(s.postaviSliku(a, jpeg(), glava), /ne može/); // bez slike za glavu ne prolazi ni prva
  assert.equal(a.izgled, 0);
  s.postaviSliku(a, jpeg(), jpeg());
  const prva = a.izgled;
  assert.match(prva, /^[0-9a-f]{24}$/);
  assert.ok(lik(prva).includes(`/slika/${prva}.jpg`));
  s.postaviSliku(a, jpeg(), jpeg());
  assert.ok(!s.slike.has(prva) && s.slike.size === 1);
  assert.equal(s.udji({ kod: s.kod, ime: 'Novi', rod: 'z' }).igrac.izgled, 3); // crtež 0 i dalje pripada prvom
  s.upravljaj({ radnja: 'pocni', mod: 'selo' });
  assert.match(s.postaviSliku(b, jpeg(), jpeg()), /u toku/);
  s.upravljaj({ radnja: 'lobi' });
  s.postaviSliku(a, null);
  assert.equal(a.izgled, 0);
  s.postaviSliku(b, jpeg(), jpeg());
  s.izbaci(b.id);
  assert.equal(s.slike.size, 0);
});
test('povratak usred igre čuva bodove i prikaz', (t) => {
  const { s, ig } = zapocni(t, 3, 'zacini');
  s.dalje();
  ig[1].bodovi = 500;
  s.prekid(ig[1]);
  s.udji({ token: ig[1].token });
  assert.equal(s.zaIgraca(ig[1]).prikaz.vrsta, 'rijeci');
  assert.equal(ig[1].bodovi, 500);
});
test('nedozvoljeni unosi se odbijaju', (t) => {
  const { s, ig } = zapocni(t, 3, 'selo');
  s.dalje();
  s.dalje();
  assert.match(s.primi(ig[0], { tip: 'glas', za: ig[0].id }), /sebe/);
  assert.match(s.primi(ig[0], { tip: 'glas', za: '__proto__' }), /Izaberi/);
  s.primi(ig[0], { tip: 'glas', za: ig[1].id });
  s.primi(ig[0], { tip: 'glas', za: ig[2].id });
  assert.equal(s.stanje.glasovi[ig[0].id], ig[1].id);
  s.upravljaj({ radnja: 'pocni', mod: 'constructor' });
  assert.equal(s.modId, 'selo');
});
test('tajne ne cure prije otkrivanja', (t) => {
  const { s, ig } = zapocni(t, 4, 'majstor');
  s.dalje();
  ig.forEach((p) => s.primi(p, { tip: 'potez', potez: { b: 0, d: 9, t: [1, 1] } }));
  s.dalje();
  for (const p of ig) {
    const c = s.stanje.crtezi.find((x) => x.segrt === p.id);
    assert.ok(!JSON.stringify(s.zaIgraca(p)).includes(c.ponude[c.tacan]));
  }
  s.dalje();
  for (const v of [s.zaEkran(), ...ig.map((p) => s.zaIgraca(p))]) { assert.equal(v.prikaz.tacan, undefined); assert.ok(!JSON.stringify(v).includes(ig[0].token)); }
});
test('pauza zaustavlja vrijeme, izbacivanje otključava rundu', (t) => {
  const { s, ig } = zapocni(t, 4, 'zacini');
  s.dalje();
  s.upravljaj({ radnja: 'pauza' });
  assert.ok(s.preostalo() > 59000 && s.pauza);
  s.primi(ig[0], { tip: 'rijeci', rijeci: ['a', 'b'] });
  assert.deepEqual(s.stanje.ubaceno, {});
  s.upravljaj({ radnja: 'pauza' });
  ig.slice(0, 3).forEach((p) => s.primi(p, { tip: 'rijeci', rijeci: ['a', 'b'] }));
  s.izbaci(ig[3].id);
  assert.equal(s.korak, 'pisanje');
});
test('pitanja se ne ponavljaju dok ima novih', () => {
  const { s } = soba(1); s.modId = 'selo';
  const sadrzaj = { porodicno: Array.from({ length: 12 }, (_, i) => `p${i}`) };
  assert.equal(new Set([...s.izvuci(sadrzaj, 6), ...s.izvuci(sadrzaj, 6)]).size, 12);
  assert.equal(new Set(s.izvuci(sadrzaj, 6)).size, 6);
});
test('kućna mreža ima prednost nad virtuelnom', () => {
  const a = (address) => [{ address, family: 'IPv4', internal: false }];
  assert.deepEqual(kucneAdrese({ 'vEthernet (WSL)': a('172.20.0.1'), 'Wi-Fi': a('192.168.1.5') }), ['192.168.1.5', '172.20.0.1']);
});

test('selo: broj rundi, svoja pitanja ulaze, prazna se dopunjavaju, nema prognoze', (t) => {
  assert.deepEqual([3, 4, 5, 6, 7, 8].map(rundeSela), [6, 8, 6, 6, 7, 8]);
  const { s, ig } = zapocni(t, 3, 'selo');
  s.dalje();
  s.primi(ig[0], { tip: 'pitanja', pitanja: ['Moje A?', '  ', 'Višak?'] });
  s.primi(ig[1], { tip: 'pitanja', pitanja: [] });
  assert.equal(s.korak, 'pitanja');
  s.primi(ig[2], { tip: 'pitanja', pitanja: ['Moje B?', 'Moje C?'] });
  assert.equal(s.korak, 'glasanje');
  assert.equal(s.stanje.pitanja.length, 6);
  for (const x of ['Moje A?', 'Moje B?', 'Moje C?']) assert.ok(s.stanje.pitanja.includes(x));
  assert.ok(!s.stanje.pitanja.includes('Višak?'));
  assert.ok(!s.zaIgraca(ig[0]).prikaz.lica.some((l) => l.id === ig[0].id));
  s.primi(ig[0], { tip: 'glas', za: ig[1].id }); s.primi(ig[2], { tip: 'glas', za: ig[1].id }); s.primi(ig[1], { tip: 'glas', za: ig[0].id });
  s.dalje();
  ig.forEach((p) => s.primi(p, { tip: 'presuda', presuda: 'kriv' }));
  assert.deepEqual(ig.map((p) => p.bodovi), [100, 0, 100]);
});
test('sklepaj: svaki dio crta neko drugi', () => {
  for (let n = 3; n <= NAJVISE; n++) {
    const p = podjela(Array.from({ length: n }, (_, i) => i));
    for (const d of ['glava', 'trup', 'noge', 'kum']) assert.equal(new Set(p.map((l) => l[d])).size, n);
    assert.ok(p.every((l) => new Set([l.glava, l.trup, l.noge]).size === 3));
  }
  assert.deepEqual(bodujLika({ glava: 'a', trup: 'b', noge: 'c', kum: 'a' }, 2), { a: 600, b: 200, c: 200 });
});
test('sklepaj: sljedeći vidi samo rub', (t) => {
  assert.deepEqual(spoji({ glava: [], trup: [{ b: 0, d: 9, t: [5, 6] }], noge: [] }), [{ b: 0, d: 9, o: 800, v: 800, t: [5, 806] }]);
  const { s, ig } = zapocni(t, 3, 'sklepaj');
  s.dalje();
  ig.forEach((p) => s.primi(p, { tip: 'potez', potez: { b: 0, d: 9, t: [333, 111, 333, 222] } }));
  s.primi(ig[0], { tip: 'potez', potez: { b: 0, d: 9, t: [1, 900] } });
  assert.equal(s.stanje.likovi.find((l) => l.glava === ig[0].id).crtez.glava.length, 1);
  const rub = '1'.repeat(17500);
  s.primi(ig[0], { tip: 'rub', rub }); s.primi(ig[0], { tip: 'rub', rub: 'x'.repeat(17500) }); s.primi(ig[1], { tip: 'rub', rub: '12' });
  s.dalje();
  assert.equal(ig.filter((p) => s.zaIgraca(p).prikaz.viri === rub).length, 1);
  for (const p of ig) assert.ok(!JSON.stringify(s.zaIgraca(p)).includes('333'));
});
test('sklepaj odozdo: noge, trup, glava, a rub ide dalje', (t) => {
  const { s, ig } = soba(3);
  t.after(() => clearTimeout(s.tajmer));
  s.upravljaj({ radnja: 'pocni', mod: 'sklepaj', odozdo: true });
  s.dalje();
  assert.equal(s.korak, 'noge');
  assert.equal(s.zaIgraca(ig[0]).prikaz.viri, null);
  const rub = '2'.repeat(17500);
  s.primi(ig[0], { tip: 'rub', rub });
  s.dalje();
  assert.equal(s.korak, 'trup');
  const l = s.stanje.likovi.find((x) => x.noge === ig[0].id);
  assert.equal(s.zaIgraca(s.igrac(l.trup)).prikaz.viri, rub);
  s.dalje(); assert.equal(s.korak, 'glava');
  s.dalje(); assert.equal(s.korak, 'kumovanje');
});
test('sklepaj: nema predaje u prvih pet sekundi, ni na jednom dijelu', (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  const { s, ig } = zapocni(t, 3, 'sklepaj');
  s.dalje();
  for (const dio of ['glava', 'trup', 'noge']) {
    assert.equal(s.korak, dio);
    t.mock.timers.tick(4900);
    assert.match(s.primi(ig[0], { tip: 'gotovo' }), /Polako/);
    assert.deepEqual(s.stanje.gotovi, []);
    t.mock.timers.tick(200);
    ig.forEach((p) => assert.equal(s.primi(p, { tip: 'gotovo' }), undefined));
  }
  assert.equal(s.korak, 'kumovanje');
});
test('uljez: riječ, trag i brojanje glasova', (t) => {
  assert.ok(prebroj({ a: 'u', b: 'u', u: 'a' }, 'u').uhvacen);
  assert.ok(!prebroj({ a: 'u', u: 'a' }, 'u').uhvacen);
  assert.ok(!prebroj({}, 'u').uhvacen);
  assert.deepEqual([vrijemePrice(3), vrijemePrice(8)], [75, 150]);
  const { s, ig } = zapocni(t, 5, 'uljez');
  s.dalje();
  const [rijec, trag] = s.stanje.rijeci[0];
  for (const p of ig) {
    const v = s.zaIgraca(p).prikaz, ja = p.id === s.stanje.uljez;
    assert.equal(v.rijec, ja ? undefined : rijec);
    assert.equal(v.trag, ja ? trag : undefined);
  }
  assert.ok(!JSON.stringify(s.zaEkran().prikaz).includes(`"${rijec}"`) && !('uljez' in s.zaEkran().prikaz));
  ig.forEach((p) => s.primi(p, { tip: 'spreman' }));
  assert.equal(s.korak, 'glasanje');
});
test('uljez: poređenje riječi i bodovi', () => {
  for (const [a, r] of [[' Snijeg ', ['snijeg', '']], ['sneg', ['snijeg', '']], ['papuce', ['papuče', '']], ['traktro', ['traktor', '', ['traktro']]], ['Nogomet', ['fudbal', '', ['nogomet']]], ['momacko vece', ['momačko veče', '']]]) assert.ok(istaRijec(a, r), a);
  for (const [a, r] of [['', ['šah', '']], ['?!', ['šah', '']], ['čaj', ['šah', '']], ['kosa', ['koza', '']], ['zgrada', ['škola', '']]]) assert.ok(!istaRijec(a, r), a);
  const glasovi = { a: 'u', b: 'a', u: 'a' };
  assert.deepEqual(bodujUljeza({ glasovi, uljez: 'u', uhvacen: true, pogodio: false }), { a: 200 });
  assert.deepEqual(bodujUljeza({ glasovi, uljez: 'u', uhvacen: false, pogodio: false }), { a: 200, u: 400 });
  assert.deepEqual(bodujUljeza({ glasovi, uljez: 'u', uhvacen: true, pogodio: true }), { u: 600 });
});
test('uljez: zadnja šansa', (t) => {
  const { s, ig } = zapocni(t, 3, 'uljez');
  const doPogadjanja = () => { s.dalje(); s.dalje(); const u = s.igrac(s.stanje.uljez), o = ig.filter((p) => p !== u); o.forEach((p) => s.primi(p, { tip: 'glas', za: u.id })); s.primi(u, { tip: 'glas', za: o[0].id }); return [u, o]; };
  let [u, o] = doPogadjanja();
  const rijec = s.stanje.rijeci[0][0];
  assert.equal(s.korak, 'pogadjanje');
  assert.ok(!JSON.stringify([s.zaEkran(), s.zaIgraca(u)]).includes(rijec)); // riječ se još ne otkriva
  s.primi(o[0], { tip: 'rijec', tekst: rijec });
  assert.equal(s.korak, 'pogadjanje');
  s.primi(u, { tip: 'rijec', tekst: rijec.toUpperCase() });
  assert.equal(s.korak, 'otkrivanje');
  assert.equal(u.bodovi, 600);
  assert.deepEqual(o.map((p) => p.bodovi), [0, 0]);
  ig.forEach((p) => { p.bodovi = 0; });
  [u, o] = doPogadjanja();
  s.prekid(u); // uljez ode: runda ide dalje po glasovima
  assert.equal(s.korak, 'otkrivanje');
  assert.equal(u.bodovi, 0);
  assert.deepEqual(o.map((p) => p.bodovi), [200, 200]);
});
test('ko sam ja: krug, tajna, pogodak i dalje', (t) => {
  for (let i = 0; i < 50; i++) { const m = dodijeli(['a', 'b', 'c', 'd']); assert.ok(Object.entries(m).every(([a, b]) => a !== b)); assert.equal(new Set(Object.values(m)).size, 4); }
  const { s, ig } = zapocni(t, 3, 'kosamja');
  s.dalje();
  ig.forEach((p) => s.primi(p, { tip: 'lik', tekst: `Tajni${p.id}` }));
  assert.equal(s.korak, 'pitanja');
  const st = s.stanje;
  const autorOd = (p) => s.igrac(Object.keys(st.meta).find((a) => st.meta[a] === p.id));
  const naRedu = s.igrac(st.naRedu), autor = autorOd(naRedu);
  const treci = ig.find((p) => p !== naRedu && p !== autor);
  const lik = st.likovi[naRedu.id];
  assert.ok(!JSON.stringify([s.zaIgraca(naRedu), s.zaEkran()]).includes(lik));
  assert.equal(s.zaIgraca(naRedu).prikaz.autor, autor.ime);
  assert.equal(s.zaIgraca(treci).prikaz.lik, lik);
  s.primi(naRedu, { tip: 'pogodak', redni: 0 }); s.primi(treci, { tip: 'pogodak', redni: 0 }); s.primi(treci, { tip: 'dalje', redni: 0 });
  assert.equal(s.korak, 'pitanja');
  s.prekid(naRedu);
  assert.equal(s.korak, 'pitanja');
  s.udji({ token: naRedu.token });

  // „Dalje“ i istek vremena ne otkrivaju lika; igrač ide na začelje
  s.primi(naRedu, { tip: 'dalje', redni: 0 });
  assert.equal(s.korak, 'otkrivanje');
  assert.ok(!JSON.stringify([s.zaIgraca(naRedu), s.zaEkran()]).includes(lik));
  s.dalje(); s.dalje(); s.dalje(); s.dalje(); s.dalje();
  assert.equal(s.korak, 'pitanja');
  assert.equal(st.naRedu, naRedu.id);

  // sada svi pogađaju redom, pa se igra sama završava
  s.primi(autor, { tip: 'pogodak', redni: 3 });
  assert.equal(s.zaEkran().prikaz.lik, lik);
  assert.deepEqual([naRedu.bodovi, autor.bodovi, treci.bodovi], [320, 100, 0]);
  s.dalje();
  for (const redni of [4, 5]) {
    assert.notEqual(st.naRedu, naRedu.id);
    s.primi(autorOd(s.igrac(st.naRedu)), { tip: 'pogodak', redni });
    s.dalje();
  }
  assert.equal(s.faza, 'kraj');
  assert.ok(s.prikaz(null).poredak.every((r) => r.lik && r.bodovi === 420));
});
test('ko sam ja: vrti se bez kraja dok domaćin ne završi, a bodovi ostaju', (t) => {
  const { s, ig } = zapocni(t, 3, 'kosamja');
  s.dalje(); s.dalje();
  for (let i = 0; i < 60; i++) s.dalje();
  assert.equal(s.faza, 'igra');
  ig[0].bodovi = 300;
  s.upravljaj({ radnja: 'zavrsi' });
  assert.equal(s.faza, 'kraj');
  assert.equal(s.poredak[0].bodovi, 300);
  s.upravljaj({ radnja: 'pocni', mod: 'uljez' });
  s.upravljaj({ radnja: 'zavrsi' });
  assert.equal(s.faza, 'igra');
});
test('ko sam ja: izbacivanje igrača na redu ne zaustavlja krug', (t) => {
  const { s } = zapocni(t, 4, 'kosamja');
  s.dalje(); s.dalje();
  const id = s.stanje.naRedu;
  s.izbaci(id);
  s.dalje();
  for (let i = 0; i < 12; i++) { assert.notEqual(s.stanje.naRedu, id); s.dalje(); }
});
test('zacini: petnaest igrača i prazan lonac, svako dobije drugu riječ u sve tri runde', (t) => {
  const { s, ig } = zapocni(t, NAJVISE, 'zacini');
  s.dalje(); s.dalje();
  const sve = [];
  for (let r = 0; r < 3; r++) { sve.push(...ig.map((p) => s.stanje.rijeci[p.id])); s.dalje(); s.dalje(); }
  assert.equal(new Set(sve).size, 45);
});

test('fajront: uloge, noć, glasanje i pobjeda', () => {
  for (let n = 4; n <= NAJVISE; n++) {
    const u = Object.values(podijeliUloge(Array.from({ length: n }, (_, i) => `i${i}`)));
    for (const x of ['djavo', 'doktor', 'policajac']) assert.equal(u.filter((y) => y === x).length, 1);
    assert.equal(u.filter((y) => y === 'civil').length, n - 3);
  }
  const uloge = { a: 'djavo', b: 'doktor', c: 'policajac', d: 'civil' }, zivi = ['a', 'b', 'c', 'd'];
  assert.equal(zrtvaNoci({ mete: { a: 'd', b: 'c', d: 'b' }, uloge, zivi }), 'd');
  assert.equal(zrtvaNoci({ mete: { a: 'd', b: 'd' }, uloge, zivi }), null);
  assert.equal(zrtvaNoci({ mete: { b: 'c', c: 'a', d: 'c' }, uloge, zivi }), null);
  assert.equal(zrtvaNoci({ mete: { a: 'd', b: 'd' }, uloge, zivi: ['a', 'c', 'd'] }), 'd'); // mrtav doktor ne spašava
  assert.equal(prebrojFajront({ a: 'd', b: 'd', c: 'a' }, zivi).osudjen, 'd');
  assert.equal(prebrojFajront({ a: 'd', b: 'a' }, zivi).osudjen, null);
  assert.equal(prebrojFajront({}, zivi).osudjen, null);
  assert.equal(pobjednik(zivi, uloge), null);
  assert.equal(pobjednik(['b', 'c', 'd'], uloge), 'ekipa');
  assert.equal(pobjednik(['a', 'd'], uloge), 'djavo');
});
const fajront = (t, n, pokaziUloge = false, pokaziUbicu = false) => {
  const x = soba(n);
  t.after(() => clearTimeout(x.s.tajmer));
  assert.equal(x.s.upravljaj({ radnja: 'pocni', mod: 'fajront', pokaziUloge, pokaziUbicu }), undefined);
  assert.equal(x.s.korak, 'garderoba');
  x.s.dalje();
  const ko = (u) => x.ig.find((p) => x.s.stanje.uloge[p.id] === u);
  return { ...x, djavo: ko('djavo'), doktor: ko('doktor'), policajac: ko('policajac'), civili: x.ig.filter((p) => x.s.stanje.uloge[p.id] === 'civil') };
};
/** Svi glasaju za jednog, sve do njegove smrti. Uz presudu se već zna koji snimak treba skinuti. */
const osudi = (s, p) => { s.korak = 'glasanje'; s.stanje.glasovi = { [s.stanje.zivi.find((id) => id !== p.id)]: p.id }; s.dalje(); assert.equal(s.zaEkran().prikaz.ucitaj, `${s.stanje.smrt}_${s.stanje.sjedi[p.id]}`); s.dalje(); };
/** Preskače pripovjedača i prizore dok ne dođe red na tu ulogu. */
const doReda = (s, uloga) => { while (!(s.korak === 'noc' && s.stanje.budi === uloga)) s.dalje(); };
const doJutra = (s) => { while (s.korak !== 'jutro') s.dalje(); };
test('fajront: traži četiri igrača', () => {
  const { s } = soba(3);
  assert.match(s.upravljaj({ radnja: 'pocni', mod: 'fajront' }), /bar 4/);
  assert.equal(s.faza, 'lobi');
});
test('fajront: svako ima svoje sjedalo, a ista smrt se ne ponavlja dok ne prođu ostale', (t) => {
  for (let n = 4; n <= NAJVISE; n++) assert.equal(new Set(sjedala(n)).size, n);
  const { s, ig } = fajront(t, 15);
  assert.equal(new Set(s.zaEkran().prikaz.sto.map((x) => x.mjesto)).size, 15);
  const vidjene = [];
  for (const p of ig.slice(0, 5)) { osudi(s, p); assert.equal(s.korak, 'smrt'); vidjene.push(s.stanje.smrt); }
  assert.equal(new Set(vidjene).size, 5);
});
test('fajront: tajne, mrtvi ćute, tok jedne partije', (t) => {
  const { s, ig, djavo, doktor, policajac, civili } = fajront(t, 6);
  const uloge = /djavo|doktor|policajac|civil/;
  const cisto = () => { const { prizor, ...v } = s.zaEkran().prikaz; assert.ok(!uloge.test(JSON.stringify(v)), JSON.stringify(v)); assert.ok(!prizor || !('glumac' in prizor)); };
  assert.equal(s.korak, 'uloga'); // bez uputstva, pravo u kafanu
  for (const p of ig) {
    const v = s.zaIgraca(p).prikaz;
    assert.equal(v.uloga, s.stanje.uloge[p.id]);
    assert.equal('provjere' in v, p === policajac);
  }
  cisto();
  ig.forEach((p) => s.primi(p, { tip: 'spreman' }));
  const zrtva = civili[0], izbor = { doktor: doktor.id, djavo: zrtva.id, policajac: djavo.id };
  const crno = { korak: 'noc', preostalo: null, trajanje: null, prikaz: { vrsta: 'spavaj' } };
  const spavaju = (budan) => { for (const v of [s.zaEkran(), ...ig.filter((p) => p !== budan).map((p) => s.zaIgraca(p))]) { for (const k in crno) assert.deepEqual(v[k], crno[k]); assert.ok(v.igraci.every((x) => !x.gotov)); } };
  assert.equal(s.korak, 'prica');
  spavaju();
  for (const uloga of ['doktor', 'djavo', 'policajac']) {
    const p = { doktor, djavo, policajac }[uloga];
    s.dalje();
    assert.equal(s.korak, 'prica'); // „budi se“, svi još žmire
    spavaju();
    assert.equal(s.primi(p, { tip: 'meta', za: izbor[uloga] }), undefined);
    assert.equal(s.stanje.mete[p.id], undefined);
    s.dalje();
    assert.equal(s.korak, 'noc');
    spavaju(p);
    assert.equal(s.zaIgraca(p).prikaz.vrsta, 'meta');
    assert.ok(s.zaIgraca(p).preostalo > 0);
    for (const x of ig) if (x !== p) s.primi(x, { tip: 'meta', za: p.id }); // ko nije na redu, ne bira
    assert.equal(s.korak, 'noc');
    if (p !== doktor) assert.match(s.primi(p, { tip: 'meta', za: p.id }), /drugog/);
    assert.match(s.primi(p, { tip: 'meta', za: '__proto__' }), /Izaberi/);
    s.primi(p, { tip: 'meta', za: izbor[uloga] });
    assert.equal(s.korak, 'prizor');
    spavaju(p);
    const v = s.zaIgraca(p).prikaz;
    assert.equal(v.vrsta, 'mojPrizor');
    assert.equal(v.prizor.uloga, uloga);
    assert.equal(v.prizor.glumac.id, p.id);
    assert.equal(v.prizor.meta, izbor[uloga]);
    assert.equal(v.prizor.kad, p === doktor ? 'sebe' : 'noc');
    assert.equal(v.nalaz, p === policajac ? true : undefined); // policajac sazna odmah, jer do jutra može umrijeti
    s.dalje();
    assert.equal(s.korak, 'prica');
    spavaju();
  }
  s.dalje();
  assert.equal(s.korak, 'prica'); // svanulo je
  spavaju();
  s.dalje();
  assert.equal(s.korak, 'jutro');
  cisto();
  const mrtvi = () => s.zaEkran().prikaz.sto.filter((x) => x.mrtav).map((x) => x.id);
  assert.deepEqual(mrtvi(), []);
  const { prizor: vidi, vrsta } = s.zaIgraca(zrtva).prikaz;
  assert.equal(vrsta, 'ubijen');
  assert.deepEqual(vidi, { ...s.zaEkran().prikaz.prizor, glumac: null }); // vidi ubistvo, ali ne i ko je to bio
  for (const p of ig) if (p !== zrtva) assert.deepEqual(s.zaIgraca(p).prikaz, s.zaEkran().prikaz);
  cisto();
  s.dalje();
  assert.equal(s.korak, 'dan'); // uloga mrtvog ostaje tajna, pa nema koraka „otkrice“
  assert.deepEqual(mrtvi(), [zrtva.id]);
  cisto();
  assert.deepEqual(s.zaIgraca(policajac).prikaz.provjere, [{ id: djavo.id, ime: djavo.ime, djavo: true }]);
  assert.equal(s.zaIgraca(zrtva).prikaz.vrsta, 'mojDuh');
  for (const p of ig) if (p !== policajac) assert.ok(!JSON.stringify({ ...s.zaIgraca(p).prikaz, uloga: 0 }).match(uloge));
  const zivi = ig.filter((p) => p !== zrtva);
  zivi.forEach((p) => s.primi(p, { tip: 'spreman' }));
  assert.equal(s.korak, 'glasanje');
  s.primi(zrtva, { tip: 'glas', za: djavo.id });
  assert.deepEqual(s.stanje.glasovi, {});
  assert.match(s.primi(doktor, { tip: 'glas', za: zrtva.id }), /Izaberi/);
  zivi.forEach((p) => s.primi(p, { tip: 'glas', za: p === djavo ? doktor.id : djavo.id }));
  assert.equal(s.korak, 'osuda');
  cisto();
  s.dalje(); s.dalje();
  assert.equal(s.korak, 'pobjeda');
  assert.equal(s.zaEkran().prikaz.pobjednik, 'ekipa');
  assert.equal(djavo.bodovi, 0);
  assert.ok([zrtva, doktor, policajac].every((p) => p.bodovi === 100));
  s.dalje();
  assert.equal(s.faza, 'kraj');
  assert.equal(s.zaEkran().prikaz.poredak.find((r) => r.id === djavo.id).lik, 'Đavo');
});
test('fajront: uloga mrtvog se pošalje tek kad umre, dok ista smrt još traje', (t) => {
  const { s, djavo, civili } = fajront(t, 6, true);
  doReda(s, 'djavo');
  s.primi(djavo, { tip: 'meta', za: civili[0].id });
  doJutra(s);
  assert.equal(s.korak, 'jutro');
  assert.ok(!JSON.stringify(s.zaEkran().prikaz).includes('civil'));
  const prije = s.zaEkran().prikaz.prizor;
  s.dalje();
  const p = s.zaEkran().prikaz;
  assert.equal(p.uloga, 'civil');
  assert.deepEqual({ ...p.prizor, od: 0 }, prije);
  assert.ok(p.prizor.od > 4 && !p.sto.some((x) => x.mrtav));
  s.dalje();
  assert.equal(s.korak, 'dan');
  osudi(s, civili[1]); // isto važi i kad se neko objesi danju
  assert.ok(!JSON.stringify(s.zaEkran().prikaz).includes('civil'));
  const od = s.zaEkran().prikaz.smrt;
  s.dalje();
  assert.deepEqual({ ...s.zaEkran().prikaz.smrt, od: 0 }, od);
  assert.equal(s.zaEkran().prikaz.uloga, 'civil');
});
test('fajront: žrtva vidi ubicu samo kad domaćin to izabere, a spašeni ne vidi ništa', (t) => {
  const { s, ig, djavo, civili } = fajront(t, 6, false, true);
  doReda(s, 'djavo');
  s.primi(djavo, { tip: 'meta', za: civili[0].id });
  doJutra(s);
  assert.equal(s.zaIgraca(civili[0]).prikaz.prizor.glumac.id, djavo.id);
  for (const p of ig) if (p !== civili[0]) assert.ok(!('glumac' in s.zaIgraca(p).prikaz.prizor));
  const b = fajront(t, 6);
  doReda(b.s, 'doktor');
  b.s.primi(b.doktor, { tip: 'meta', za: b.civili[0].id });
  doReda(b.s, 'djavo');
  b.s.primi(b.djavo, { tip: 'meta', za: b.civili[0].id });
  doJutra(b.s);
  assert.equal(b.s.korak, 'jutro');
  for (const p of b.ig) assert.ok(!b.s.zaIgraca(p).prikaz.prizor);
});
test('fajront: svaka uloga ima prizore, a noću svi traju jednako', () => {
  for (const [id, u] of Object.entries(ULOGE)) {
    assert.ok(u.ime && u.pitanje && Object.keys(u.animacije.noc).length, id);
    for (const [ime, a] of Object.entries(u.animacije).flatMap(([, x]) => Object.entries(x))) {
      assert.ok(a.traje >= UDAR && a.traje < 20 && a.kamera && a.glumac, `${id}/${ime}`);
      for (const dio of ['kamera', 'svjetlo', 'meta', 'glumac', 'gori', 'prazna']) if (a[dio]) assert.ok(a[dio][0][0] === 0 && a[dio].every(([x], i) => !i || x > a[dio][i - 1][0]), `${ime}/${dio}: kadrovi idu redom od nule`);
    }
  }
});
test('fajront: izbačen đavo završava igru, a telefon bez veze je ne koči', (t) => {
  const a = fajront(t, 5);
  doReda(a.s, 'doktor');
  a.s.prekid(a.doktor); // zaključan telefon: red ga čeka do kraja vremena, a kad se vrati, bira
  assert.equal(a.s.korak, 'noc');
  a.s.udji({ token: a.doktor.token });
  assert.equal(a.s.zaIgraca(a.doktor).prikaz.vrsta, 'meta');
  a.s.dalje(); a.s.dalje(); // nije izabrao
  assert.equal(a.s.korak, 'prica');
  const b = fajront(t, 5);
  b.s.dalje();
  b.s.izbaci(b.djavo.id);
  assert.equal(b.s.korak, 'pobjeda');
  assert.equal(b.s.stanje.pobjednik, 'ekipa');
});

test('fajront: mrtvu ulogu pripovjedač i dalje zove, osim kad se uloge mrtvih otkrivaju', (t) => {
  for (const otkriva of [false, true]) {
    const { s, ig, doktor } = fajront(t, 6, otkriva);
    s.stanje.zivi = s.stanje.zivi.filter((id) => id !== doktor.id);
    s.dalje();
    assert.equal(s.stanje.red.some((k) => k.budi === 'doktor'), !otkriva);
    if (otkriva) continue;
    doReda(s, 'doktor');
    assert.ok(s.trajanje >= 4000 && s.trajanje <= 12000);
    for (const p of ig) assert.deepEqual([s.zaIgraca(p).prikaz, s.zaIgraca(p).trajanje], [{ vrsta: 'spavaj' }, null]);
    s.primi(doktor, { tip: 'meta', za: ig.find((p) => p !== doktor).id });
    assert.deepEqual(s.stanje.mete, {});
    s.dalje();
    assert.equal(s.korak, 'prizor'); // i prazan prizor traje, da se ne čuje razlika
  }
});
test('fajront: snimak ide samo na veliki ekran, a korak čeka da se izgovori', (t) => {
  const { s, ig } = fajront(t, 5);
  s.stanje.glas = { noc: [{ put: '/fajront/glas/noc.mp3', traje: 6 }] };
  const tihi = () => ig.forEach((p) => { const v = s.zaIgraca(p); assert.ok(!('snimci' in v) && !('glas' in v)); });
  assert.deepEqual(s.zaEkran().snimci, ['/fajront/glas/noc.mp3']);
  tihi();
  s.dalje();
  assert.equal(s.trajanje, 6400);
  assert.equal(s.zaEkran().glas.put, '/fajront/glas/noc.mp3');
  tihi();
  s.dalje();
  assert.equal(s.trajanje, 2000); // bez snimka je kratka pauza
  assert.equal(s.zaEkran().glas, undefined);
});
test('glas: trajanje mp3 i spisak onih koji fale', () => {
  const okvir = Buffer.alloc(417); okvir.set([0xff, 0xfb, 0x90, 0x00]); // 128 kb/s, 44.1 kHz
  const id3 = Buffer.concat([Buffer.from('ID3'), Buffer.from([3, 0, 0, 0, 0, 1, 0]), Buffer.alloc(128, 0xff)]);
  assert.ok(Math.abs(trajanjeMp3(Buffer.concat([id3, ...Array(100).fill(okvir)])) - 100 * 1152 / 44100) < 0.03);
  assert.equal(trajanjeMp3(Buffer.from('nije zvuk')), 0);
  assert.deepEqual(ucitajGlas('nema-te-mape', { a: '', b: '' }), { snimci: {}, fale: ['a', 'b'], neispravne: [] });
  assert.deepEqual(ucitajGlas('fajront/glas', REPLIKE).neispravne, []);
});

test('garderoba: svako ima svoje odijelo, bira se slobodno, a tuđe i izmišljeno ne može', (t) => {
  const { s, ig } = soba(15);
  t.after(() => clearTimeout(s.tajmer));
  assert.equal(new Set(ig.map((p) => kljucOdijela(p.odijelo))).size, 15);
  const [a, b] = ig, prije = a.odijelo;
  assert.match(s.obuci(a, { ...b.odijelo }), /neko nosi/);
  for (const x of [null, 'odijelo', {}, { ...prije, sesir: '__proto__' }, { ...prije, boja: ['bordo'] }, { ...prije, kroj: 'krvnik' }]) assert.match(s.obuci(a, x), /ne postoji/);
  assert.deepEqual(a.odijelo, prije);
  const slobodno = Object.keys(BOJE).flatMap((boja) => Object.keys(SESIRI).map((sesir) => ({ kroj: 'haljina', sesir, boja }))).find((o) => !s.nosiNeko(o));
  assert.equal(s.obuci(a, { ...slobodno, visak: 1 }), undefined);
  assert.deepEqual(a.odijelo, slobodno);
  assert.equal(s.obuci(a, slobodno), undefined);
  s.upravljaj({ radnja: 'pocni', mod: 'fajront' });
  assert.deepEqual(s.zaEkran().prikaz.sto.find((x) => x.id === a.id).odijelo, slobodno);
  assert.equal(s.korak, 'garderoba'); // prvo se svi obuku i slikaju, a uloge još niko ne zna
  for (const p of [null, ...ig]) {
    const { snimci, ...v } = p ? s.zaIgraca(p) : s.zaEkran();
    assert.equal(!snimci, !!p);
    assert.ok(!/djavo|doktor|policajac|civil|"uloga/.test(JSON.stringify(v)));
  }
  const jpeg = Buffer.concat([Buffer.from([255, 216, 255]), Buffer.alloc(200, 7), Buffer.from([255, 217])]).toString('base64');
  assert.equal(s.obuci(a, prije), undefined);
  assert.equal(s.postaviSliku(a, jpeg, jpeg), undefined);
  assert.equal(typeof s.zaEkran().prikaz.sto.find((x) => x.id === a.id).izgled, 'string');
  s.prekid(b); // zaključan telefon ne koči ostale
  ig.filter((p) => p !== b).forEach((p) => s.primi(p, { tip: 'spreman' }));
  assert.equal(s.korak, 'uloga');
  assert.equal(s.stanje.spremni.length, 0);
  assert.match(s.obuci(a, slobodno), /u toku/);
  assert.match(s.postaviSliku(a, jpeg, jpeg), /u toku/);
});
test('garderoba: znakovi na modelu postaju izabrane boje, a ostalo se ne dira', () => {
  const ugao = (...c) => { const b = new Uint8Array(20); b.set(c, 12); return b; };
  const v = (...u) => ({ bajtovi: Uint8Array.from(u.flatMap((x) => [...x])), kom: u.length });
  const { bajtovi, kom } = sasij({ kroj: 'odijelo', sesir: 'slamnati', boja: 'plava' }, v(ugao(125, 0, 0), ugao(250, 0, 250), ugao(224, 181, 160)), v(ugao(250, 0, 0), ugao(0, 250, 0)));
  const boje = Array.from({ length: kom }, (_, i) => [...bajtovi.slice(i * 20 + 12, i * 20 + 15)]);
  assert.deepEqual(boje, [BOJE.plava.kaput.map((x) => x / 2), BOJE.plava.kravata, [224, 181, 160], SESIRI.slamnati.boja, BOJE.plava.traka]);
});

test('fajront: pripovjedač kaže ime mrtvog, a skidaju se sva imena, da se ne vidi ko je na redu', (t) => {
  const { s, ig } = soba(5);
  t.after(() => clearTimeout(s.tajmer));
  s.upravljaj({ radnja: 'pocni', mod: 'fajront' });
  s.stanje.glas = { 'noc-smrt': [{ put: '/opsta.mp3', traje: 2 }], presuda: [{ put: '/presuda.mp3', traje: 2 }] };
  ig.slice(0, 4).forEach((p, i) => { p.snimci = { presuda: { put: `/ime/${i}.mp3`, traje: 9 } }; }); // petom ime još nije gotovo
  const skida = s.zaEkran().snimci;
  for (let i = 0; i < 4; i++) assert.ok(skida.includes(`/ime/${i}.mp3`));
  const presudi = (p) => { s.korak = 'glasanje'; s.stanje.glasovi = { [ig.find((x) => x !== p).id]: p.id }; s.dalje(); };
  presudi(ig[1]);
  assert.equal(s.zaEkran().glas.put, '/ime/1.mp3');
  assert.ok(s.trajanje >= 9000); // korak čeka da se ime izgovori
  presudi(ig[4]);
  assert.equal(s.zaEkran().glas.put, '/presuda.mp3');
  Object.assign(ig[2], { snimciOd: Date.now() }); // tek je gotovo, ekran ga još nema
  presudi(ig[2]);
  assert.equal(s.zaEkran().glas.put, '/presuda.mp3');
});

const kviz = (t, n) => {
  const x = soba(n), narudzbe = [];
  t.after(() => clearTimeout(x.s.tajmer));
  x.s.pisiPitanja = (tema, paket, tezine, treba) => new Promise((ok, ne) => narudzbe.push({ tema, tezine, treba, ok: () => ok(Array.from({ length: 20 }, (_, i) => ({ pitanje: `${tema} P${i}`, odgovor: `TAJNA${i}` }))), ne }));
  x.s.upravljaj({ radnja: 'pocni', mod: 'dvadeset' });
  x.s.dalje();
  return { ...x, narudzbe, mir: () => new Promise((r) => setTimeout(r, 1)) };
};
test('20 u 2: odgovor vidi samo domaćin, on ocjenjuje, a tačan nosi bod', async (t) => {
  const { s, ig, narudzbe, mir } = kviz(t, 4), [d, a, b, c] = ig;
  assert.equal(s.zaIgraca(d).prikaz.vrsta, 'cekaj'); // domaćin vodi i nema temu
  s.primi(d, { tip: 'tema', tekst: 'Moja', tezine: ['srednja'] });
  assert.match(s.primi(a, { tip: 'tema', tekst: ' ', tezine: ['srednja'] }), /Upiši/);
  s.primi(a, { tip: 'tema', tekst: 'Fudbal', tezine: ['srednja'] });
  assert.match(s.primi(b, { tip: 'tema', tekst: 'fudbal', tezine: ['srednja'] }), /već neko/);
  s.primi(b, { tip: 'tema', tekst: 'Film', tezine: ['srednja'] });
  narudzbe[1].ok(); await mir();
  s.primi(c, { tip: 'tema', tekst: 'Rim', tezine: ['srednja'] });
  assert.deepEqual(narudzbe.map((x) => x.tema), ['Fudbal', 'Film', 'Rim']);
  assert.equal(s.korak, 'najava');
  assert.equal(s.stanje.naRedu, b.id); // čija su pitanja gotova, ide prvi
  s.primi(a, { tip: 'kreni', runda: 1 });
  assert.equal(s.korak, 'najava');
  s.primi(d, { tip: 'kreni', runda: 1 });
  assert.deepEqual([s.korak, s.trajanje], ['pitanja', 120000]);
  assert.equal(s.zaIgraca(d).prikaz.odgovor, 'TAJNA0');
  for (const v of [s.zaEkran(), s.zaIgraca(a), s.zaIgraca(b), s.zaIgraca(c)]) assert.ok(!JSON.stringify(v).includes('TAJNA'));
  assert.ok(!/P1|TAJNA1/.test(JSON.stringify([s.zaEkran(), s.zaIgraca(d)]))); // ni sljedeće pitanje se ne šalje unaprijed
  for (const p of [b, a]) s.primi(p, { tip: 'ocjena', redni: 0, tacno: true });
  s.primi(d, { tip: 'ocjena', redni: 0, tacno: 'da' });
  assert.equal(s.stanje.ocjene.length, 0);
  s.primi(d, { tip: 'ocjena', redni: 0, tacno: true });
  s.primi(d, { tip: 'ocjena', redni: 0, tacno: true }); // dvostruki dodir
  assert.equal(s.stanje.ocjene.length, 1);
  for (let i = 1; i < 20; i++) s.primi(d, { tip: 'ocjena', redni: i, tacno: i < 12 });
  assert.equal(s.korak, 'rezultat');
  assert.deepEqual([b.bodovi, a.bodovi, d.bodovi], [12, 0, 0]);
  assert.equal(s.zaEkran().prikaz.pitanja[19].odgovor, 'TAJNA19');
});
test('20 u 2: kad pitanja ne uspiju ili teme nema, pita se opšte znanje', async (t) => {
  const { s, ig, narudzbe, mir } = kviz(t, 3);
  s.primi(ig[1], { tip: 'tema', tekst: 'Rim', tezine: ['srednja'] });
  s.dalje(); // drugi nije stigao upisati temu
  assert.equal(narudzbe.length, 1);
  assert.equal(s.stanje.naRedu, ig[2].id);
  s.primi(ig[0], { tip: 'kreni', runda: 1 });
  assert.equal(s.stanje.pitanja.length, 20);
  s.dalje(); s.dalje();
  assert.equal(s.zaIgraca(ig[0]).prikaz.spremno, false);
  s.primi(ig[0], { tip: 'kreni', runda: 2 }); // još se pišu
  assert.equal(s.korak, 'najava');
  narudzbe[0].ne(new Error('nema mreže')); await mir();
  assert.equal(s.zaIgraca(ig[0]).prikaz.rezerva, true);
  s.primi(ig[0], { tip: 'kreni', runda: 2 });
  assert.equal(s.zaEkran().prikaz.tema, 'Opšte znanje');
  s.dalje(); s.dalje();
  assert.equal(s.faza, 'kraj');
});
test('20 u 2: domaćin ode, igrač na redu izbačen, igra prekinuta', async (t) => {
  const { s, ig, narudzbe, mir } = kviz(t, 4), [d, a, b, c] = ig;
  [a, b, c].forEach((p, i) => s.primi(p, { tip: 'tema', tekst: `T${i}`, tezine: ['srednja'] }));
  narudzbe.forEach((x) => x.ok()); await mir();
  s.dalje();
  const prvi = s.igrac(s.stanje.naRedu);
  s.prekid(prvi); // zaključan telefon ne prekida rundu
  assert.equal(s.korak, 'pitanja');
  s.prekid(d);
  const vode = [a, b, c].filter((p) => s.zaIgraca(p).prikaz.vrsta === 'ocijeni');
  assert.equal(vode.length, 1);
  assert.notEqual(vode[0], prvi);
  s.izbaci(prvi.id);
  assert.equal(s.korak, 'najava');
  assert.notEqual(s.stanje.naRedu, prvi.id);
  assert.equal(narudzbe[0].treba(), prvi !== a);
  s.upravljaj({ radnja: 'lobi' });
  assert.ok(narudzbe.every((x) => !x.treba()));
});
test('20 u 2: igrač bira jednu ili više težina', (t) => {
  const { s, ig, narudzbe } = kviz(t, 4), [, a, b] = ig;
  for (const tezine of [undefined, [], 'teska', ['toString'], {}]) assert.match(s.primi(a, { tip: 'tema', tekst: 'Rim', tezine }), /težinu/);
  s.primi(a, { tip: 'tema', tekst: 'Rim', tezine: ['teska', 'lagana', 'teska', 'x'] });
  s.primi(b, { tip: 'tema', tekst: 'Film', tezine: ['teska'] });
  assert.deepEqual(narudzbe.map((x) => x.tezine), [['lagana', 'teska'], ['teska']]);
});
