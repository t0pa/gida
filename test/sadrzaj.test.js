import test from 'node:test';
import assert from 'node:assert/strict';
import { situacije, rezervneRijeci } from '../server/sadrzaj/zacini.js';
import { pitanja } from '../server/sadrzaj/selo.js';
import { istaRijec } from '../server/modovi/uljez.js';
import { zadaci } from '../server/sadrzaj/majstor.js';

for (const paket of ['porodicno', 'odrasli']) {
  test(`sadržaj je potpun: ${paket}`, () => {
    for (const s of [situacije, pitanja, zadaci]) assert.equal(s[paket].length, 40);
    for (const s of [situacije, pitanja]) assert.equal(new Set(s[paket]).size, 40);
    for (const g of zadaci[paket]) { assert.equal(g.length, 4); assert.equal(new Set(g).size, 4); }
  });
}
test('rezervnih riječi ima za punu sobu', () => assert.ok(new Set(rezervneRijeci).size >= 24));

test('sadržaj novih igara', async () => {
  const { rijeci } = await import('../server/sadrzaj/uljez.js');
  const { teme } = await import('../server/sadrzaj/sklepaj.js');
  const { pitanja: opsta } = await import('../server/sadrzaj/dvadeset.js');
  const { likovi } = await import('../server/sadrzaj/kosamja.js');
  for (const paket of ['porodicno', 'odrasli']) {
    assert.equal(new Set(rijeci[paket].map((r) => r[0])).size, 40);
    assert.ok(rijeci[paket].every(([r, t]) => r && t && r !== t));
    for (const [i, x] of rijeci[paket].entries()) {
      assert.ok(!istaRijec(x[1], x), `trag odaje riječ: ${x[0]}`);
      rijeci[paket].forEach((y, j) => assert.ok(i === j || !istaRijec(y[0], x), `${y[0]} prolazi kao ${x[0]}`));
    }
    assert.equal(new Set(teme[paket]).size, 12);
    assert.equal(new Set(likovi[paket]).size, 40);
    assert.equal(new Set(opsta[paket].map((x) => x.pitanje)).size, 60);
    assert.ok(opsta[paket].every((x) => x.pitanje.endsWith('?') && x.odgovor));
  }
});
