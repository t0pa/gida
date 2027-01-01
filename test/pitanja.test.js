import test from 'node:test';
import assert from 'node:assert/strict';
import { napraviPisca, procitajPitanja, raspodjela } from '../server/pitanja.js';

const niz = (n) => Array.from({ length: n }, (_, i) => ({ pitanje: `Pitanje ${i}?`, odgovor: `${i}` }));
const izlaz = (pitanja) => JSON.stringify({ is_error: false, structured_output: { teska: pitanja } });
/** Lažni Claude: tema sa stdin kaže šta će se desiti. */
const LAZNI = `let t = ''; process.stdin.on('data', (d) => { t += d; }).on('end', () => {
  if (t === 'pad') process.exit(3);
  if (t === 'svasta') return console.log('nije json');
  if (t === 'prijava') { console.log(JSON.stringify({ is_error: true, result: 'Nisi prijavljen' })); process.exit(1); }
  console.log(JSON.stringify({ structured_output: { teska: Array.from({ length: 23 }, (_, i) => ({ pitanje: t + ' ' + i, odgovor: 'x' })) } }));
});`;

test('pitanja: uzima se tačno 20, bez duplih, praznih i predugih', () => {
  assert.equal(procitajPitanja(izlaz(niz(23)), ['teska']).length, 20);
  const r = procitajPitanja(izlaz([null, { pitanje: '', odgovor: 'x' }, { pitanje: 'Pitanje 0?', odgovor: '0' }, { pitanje: 7, odgovor: 7 }, { pitanje: 'a'.repeat(999), odgovor: 'b'.repeat(999) }, ...niz(20)]), ['teska']);
  assert.equal(new Set(r.map((x) => x.pitanje)).size, 20);
  assert.ok(r.every((x) => x.pitanje.length <= 200 && x.odgovor.length <= 80));
  for (const x of [izlaz(niz(19)), izlaz('tekst'), '{}', 'nije json', JSON.stringify({ is_error: true, result: 'ne može' })]) assert.throws(() => procitajPitanja(x, ['teska']));
});
test('pitanja: tema ide kroz stdin, a greška se javi i ne koči ostale', async () => {
  const poruke = [], pisi = napraviPisca({ naredbaZa: () => [process.execPath, '-e', LAZNI], javi: (x) => poruke.push(x) });
  const r = await Promise.allSettled(['pad', 'svasta', 'prijava', '"; echo šta & --help', 'Čuk'].map((x) => pisi(x, 'porodicno', ['teska'])));
  assert.deepEqual(r.map((x) => x.status), ['rejected', 'rejected', 'rejected', 'fulfilled', 'fulfilled']);
  assert.equal(r[3].value[0].pitanje, '"; echo šta & --help 0');
  assert.equal(r[4].value.length, 20);
  assert.ok(poruke.some((x) => x.includes('Nisi prijavljen')));
});
test('pitanja: bez programa se ne pokušava ponovo, a prekinuta igra ne troši ništa', async () => {
  let pokrenuto = 0;
  const bez = napraviPisca({ naredbaZa: () => { pokrenuto++; return ['nema-tog-programa']; }, javi: () => {} });
  await assert.rejects(bez('x', 'porodicno', ['teska']), /nema programa/);
  assert.equal(pokrenuto, 1);
  await assert.rejects(bez('x', 'porodicno', ['teska'], () => false), /prekinuta/);
  assert.equal(pokrenuto, 1);
});
test('pitanja: težine se dijele jednako, ostatak ide težim, a kad jedne fali dopune je ostale', () => {
  assert.deepEqual(raspodjela(['teska']), { teska: 20 });
  assert.deepEqual(raspodjela(['teska', 'srednja']), { srednja: 10, teska: 10 });
  assert.deepEqual(raspodjela(['lagana', 'srednja', 'teska']), { lagana: 6, srednja: 7, teska: 7 });
  const od = (t, n) => Array.from({ length: n }, (_, i) => ({ pitanje: `${t} ${i}?`, odgovor: 'x' }));
  const broj = (l, s, t) => procitajPitanja(JSON.stringify({ structured_output: { teska: od('t', t), lagana: od('l', l), srednja: od('s', s) } }), ['lagana', 'srednja', 'teska']).map((x) => x.tezina[0]).join('');
  assert.equal(broj(8, 9, 9), 'l'.repeat(6) + 's'.repeat(7) + 't'.repeat(7));
  assert.equal(broj(9, 9, 5), 'l'.repeat(8) + 's'.repeat(7) + 't'.repeat(5));
});
