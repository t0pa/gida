import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { naredbaZaGlas, pokreniImena } from '../server/imena.js';
import { glasovi, izgovori, robot } from '../server/robot.js';
import { pokreniServer } from '../server/index.js';

const mapa = mkdtempSync(join(tmpdir(), 'gida-imena-')), mp3 = join(mapa, 'a.mp3'), los = join(mapa, 'los.mp3'), broj = join(mapa, 'broj');
writeFileSync(mp3, Buffer.concat(Array.from({ length: 50 }, () => { const b = Buffer.alloc(144); b.set([0xff, 0xf3, 0x44, 0xc0]); return b; })));
writeFileSync(los, 'nije mp3');
test.after(() => rmSync(mapa, { recursive: true, force: true }));
/** Lažni pripovjedač: ime kaže šta će se pokvariti. */
const LAZNI = `
const fs = require('fs'); fs.appendFileSync(${JSON.stringify(broj)}, 'x');
console.log('Loading weights'); console.log('{pokvareno'); console.log('null'); console.log(JSON.stringify({ spreman: true }));
require('readline').createInterface({ input: process.stdin }).on('line', (l) => {
  const { id, ime } = JSON.parse(l), kazi = (o) => console.log(JSON.stringify({ id, ...o }));
  if (ime.trim() === 'Pad') process.exit(3);
  if (ime === 'Zastoj') return;
  if (ime === 'Greska') return kazi({ greska: 'ne zna' });
  if (ime === 'Los') return kazi({ snimci: { presuda: ${JSON.stringify(los)} } });
  if (ime === 'Nema') return kazi({ snimci: { presuda: '/nema/ga.mp3' } });
  if (ime === 'Prazno') return kazi({});
  kazi({ id: -5, snimci: {} }); kazi({ snimci: { presuda: ${JSON.stringify(mp3)} }, traje: 1 }); kazi({ snimci: { presuda: ${JSON.stringify(mp3)} }, traje: 1 });
});`;
const LAZNA = [process.execPath, '-e', LAZNI], postavke = { odmor: 5, rokImena: 400, rokStarta: 5000 };
const dok = async (uslov, ms = 20000) => { const kraj = Date.now() + ms; while (!uslov()) { assert.ok(Date.now() < kraj, 'predugo traje'); await new Promise((r) => setTimeout(r, 10)); } };
const osoba = (ime, rod = 'm') => ({ ime, rod });

test('imena: jedno pokvareno ime ne smeta ostalima, ni kad program padne ili se zaledi, i njega govori robot', async (t) => {
  const dobili = new Map(), poruke = [];
  const g = pokreniImena({ ...postavke, naredba: LAZNA, javi: (x) => poruke.push(x), naSnimke: (p, s) => dobili.set(p.ime, s) });
  t.after(g.ugasi);
  ['Ana', 'Pad', 'Pad ', ' Pad', 'Zastoj', 'Greska', 'Los', 'Nema', 'Prazno', 'Mujo', 'Suljo'].forEach((x) => g.trazi(osoba(x)));
  await dok(() => dobili.size === 11 && ['Pad', 'Pad ', ' Pad', 'Zastoj'].every((x) => poruke.some((m) => m.includes(`„${x}“ se preskače`))));
  assert.deepEqual([...dobili].filter(([, s]) => s.presuda.put.endsWith('.mp3')).map(([x]) => x).sort(), ['Ana', 'Mujo', 'Suljo']);
  for (const x of ['Greska', 'Los', 'Nema', 'Prazno']) assert.ok(poruke.some((m) => m.includes(`„${x}“ nije uspjelo`)), x);
  const { put, traje } = dobili.get('Ana').presuda;
  assert.ok(traje > 0 && g.datoteke.has(put) && !/ana|presuda/i.test(put));
  g.trazi(osoba('Haso')); // i poslije svega radi
  await dok(() => dobili.has('Haso'));
});
test('imena: isto ime se govori jednom, a ko je otišao ne dobija ništa', async (t) => {
  const dobili = [], otisao = osoba('Ode');
  const g = pokreniImena({ ...postavke, naredba: LAZNA, javi: () => {}, jeTu: (p) => p !== otisao, naSnimke: (p, s) => dobili.push([p, s]) });
  t.after(g.ugasi);
  g.trazi(otisao); g.trazi(osoba('Ana')); g.trazi(osoba('ana'));
  await dok(() => dobili.length === 2);
  assert.equal(dobili[0][1], dobili[1][1]);
  assert.equal(g.datoteke.size, 1);
});
test('imena: bez modela, sa pokvarenim postavkama ili sa programom koji stalno pada, imena govori robot i to se kaže', async () => {
  for (const [naredba, sta] of [[async () => null, /Nema modela glasa/], [['nema-tog-programa'], /ENOENT/], [async () => { throw new Error('pokvarene postavke'); }, /pokvarene postavke/], [[process.execPath, '-e', 'process.exit(1)'], /6 puta zaredom/]]) {
    const poruke = [], dobili = new Map(), g = pokreniImena({ ...postavke, naredba, javi: (x) => poruke.push(x), naSnimke: (p, s) => dobili.set(p.ime, s) });
    g.trazi(osoba('Ana')); // čeka dok se ne zna da programa nema
    await dok(() => dobili.has('Ana'));
    assert.ok(poruke.some((x) => /govori robot|izgovara robot/.test(x) && sta.test(x)), String(sta));
    g.trazi(osoba('Mujo')); g.trazi(osoba('🔥'));
    assert.deepEqual([...dobili.keys()], ['Ana', 'Mujo']);
    const { put, traje } = dobili.get('Ana')['noc-smrt'];
    assert.match(put, /^\/ime\/[0-9a-f]{24}\.wav$/);
    assert.ok(traje > 1.5 && g.datoteke.get(put).length === 44 + Math.round(traje * 24000) * 2);
    g.ugasi(); g.ugasi(); g.trazi(osoba('Suljo'));
    assert.ok(!dobili.has('Suljo'));
  }
});
test('imena: domaćin isključi i uključi model glasa, i imena se svima promijene, i usred igre', async (t) => {
  const srv = await pokreniServer({ port: 0, imena: { ...postavke, naredba: LAZNA, javi: () => {} } }), { soba } = srv;
  t.after(() => srv.zatvori());
  const vrsta = (p) => p.snimci?.presuda.put.split('.').at(-1), svi = (x) => soba.igraci.every((p) => vrsta(p) === x);
  ['Ana', 'Mujo', 'Suljo', 'Haso'].forEach((ime) => soba.udji({ kod: soba.kod, ime, rod: 'm' }));
  await dok(() => soba.modelGlasa === true && svi('mp3'));
  assert.equal(soba.zaIgraca(soba.igraci[0]).modelGlasa, true);
  for (const x of ['ne', undefined, 0]) { soba.upravljaj({ radnja: 'modelGlasa', ukljucen: x }); assert.equal(soba.modelGlasa, true); }
  writeFileSync(broj, '');
  soba.upravljaj({ radnja: 'modelGlasa', ukljucen: false });
  assert.ok(soba.modelGlasa === false && svi('wav'));
  assert.equal((await fetch(`http://localhost:${srv.port}${soba.igraci[0].snimci.presuda.put}`)).headers.get('content-type'), 'audio/wav');
  assert.equal(vrsta(soba.udji({ kod: soba.kod, ime: 'Novi', rod: 'z' }).igrac), 'wav');
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(readFileSync(broj, 'utf8'), ''); // isključen program se ne pokreće ponovo
  soba.upravljaj({ radnja: 'pocni', mod: 'fajront' });
  soba.upravljaj({ radnja: 'modelGlasa', ukljucen: true });
  await dok(() => svi('mp3'));
  for (const x of [false, true, false, true, false]) soba.upravljaj({ radnja: 'modelGlasa', ukljucen: x });
  await new Promise((r) => setTimeout(r, 300));
  assert.ok(soba.modelGlasa === false && svi('wav'));
});
test('imena: kad modela nema, nema se šta ni uključiti', async (t) => {
  const srv = await pokreniServer({ port: 0, imena: { ...postavke, naredba: async () => null, javi: () => {} } });
  t.after(() => srv.zatvori());
  await new Promise((r) => setTimeout(r, 30));
  srv.soba.upravljaj({ radnja: 'modelGlasa', ukljucen: true });
  assert.equal(srv.soba.modelGlasa, null);
});
test('imena: model i Python se traže samo u folderu igre', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gida-glas-')), win = process.platform === 'win32';
  try {
    assert.equal(await naredbaZaGlas(dir), null);
    mkdirSync(join(dir, 'glas'));
    await assert.rejects(naredbaZaGlas(dir), /model/);
    mkdirSync(join(dir, 'glas/model')); writeFileSync(join(dir, 'glas/glas.pt'), '');
    await assert.rejects(naredbaZaGlas(dir), /\.venv/);
    const bin = join(dir, '.venv', win ? 'Scripts' : 'bin'), python = join(bin, win ? 'python.exe' : 'python');
    mkdirSync(bin, { recursive: true }); writeFileSync(python, '');
    const n = await naredbaZaGlas(dir);
    assert.ok(n.includes(python) && n.includes(join(dir, 'glas')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('robot: slovo je glas, a svako ime sa slovima se može izgovoriti', () => {
  const g = (x) => glasovi(x).map((r) => r.join(' ')).join(' | ');
  assert.equal(g('Ljilja Đurđa'), 'ĺ i ĺ a | đ u r đ a');
  assert.equal(g('Džemal'), 'ǆ e m a l'); assert.equal(g('Њuša'), 'ń u š a'); assert.equal(g('José99'), 'j o s e');
  assert.equal(g('Annie'), 'a n i e'); assert.equal(g('BMW'), 'b ə m ə v ə'); assert.equal(g('Krk'), 'k r k'); assert.equal(g('7'), 's e d a m');
  assert.equal(izgovori('🔥 !'), null);
  for (const x of ['abcčćddžđefghijklljmnnjoprsštuvzž', 'Q w X y', 'ßøæœ', 'a', 'r', 'Ђорђе', '0123456789', 'W'.repeat(20)]) {
    const z = izgovori(x);
    assert.ok(z.length > 2000 && z.every((v) => Number.isFinite(v) && Math.abs(v) <= 0.96), x);
  }
  assert.notDeepEqual(robot({ ime: 'Ana', rod: 'm' }).presuda.b, robot({ ime: 'Ana', rod: 'z' }).presuda.b);
  assert.deepEqual(Object.keys(robot({ ime: 'Ana', rod: 'z' })).sort(), ['noc-smrt', 'pobjeda-djavo', 'pobjeda-ekipa', 'presuda']);
});
test('imena: greška u igri kad ime stigne ne ruši server ni ostala imena', async (t) => {
  const dobili = [], poruke = [];
  const g = pokreniImena({ ...postavke, naredba: LAZNA, javi: (x) => poruke.push(x), naSnimke: (p) => { if (p.ime === 'Ana') throw new Error('puklo'); dobili.push(p.ime); } });
  t.after(g.ugasi);
  g.trazi(osoba('Ana')); g.trazi(osoba('Mujo'));
  await dok(() => dobili.length);
  assert.ok(poruke.some((x) => x.includes('puklo')));
});
test('imena: gašenje ne ostavlja program i ne pokreće ga ponovo', async () => {
  writeFileSync(broj, '');
  const dobili = [], g = pokreniImena({ ...postavke, naredba: LAZNA, javi: () => {}, naSnimke: (p) => dobili.push(p) });
  g.trazi(osoba('Ana'));
  await dok(() => dobili.length);
  g.trazi(osoba('Zastoj')); g.ugasi();
  await new Promise((r) => setTimeout(r, 900));
  assert.equal(readFileSync(broj, 'utf8'), 'x');
});
test('imena: server radi dok se pripovjedač ruši, i daje snimak čim je gotov', async (t) => {
  const srv = await pokreniServer({ port: 0, imena: { ...postavke, naredba: LAZNA, javi: () => {} } });
  t.after(() => srv.zatvori());
  const udji = (ime) => srv.soba.udji({ kod: srv.soba.kod, ime, rod: 'z' }).igrac;
  udji('Pad'); udji('Zastoj');
  const ana = udji('Ana'); udji('Mujo');
  srv.soba.upravljaj({ radnja: 'pocni', mod: 'fajront' }); // igra ne čeka imena
  assert.equal(srv.soba.faza, 'igra');
  await dok(() => ana.snimci);
  const r = await fetch(`http://localhost:${srv.port}${ana.snimci.presuda.put}`);
  assert.equal(r.headers.get('content-type'), 'audio/mpeg');
  assert.equal((await r.arrayBuffer()).byteLength, readFileSync(mp3).length);
  assert.equal((await fetch(`http://localhost:${srv.port}/ime/000000000000000000000000.mp3`)).status, 404);
  assert.ok(existsSync(mp3));
});
