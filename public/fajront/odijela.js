// Garderoba igre Fajront. Isti spisak čitaju server i preglednik, a modeli su tijelo_<kroj>.bin.gz i sesir_<šešir>.bin.gz.
export const KROJEVI = { odijelo: 'Kaput', sako: 'Sako', prsluk: 'Prsluk', kecelja: 'Kecelja', bunda: 'Bunda', haljina: 'Haljina', suknja: 'Bluza i suknja', nosnja: 'Nošnja' };
/** boja: šešir koji je uvijek iste boje. Ostali idu uz odijelo. */
export const SESIRI = {
  bez: { ime: 'Bez šešira' }, cilindar: { ime: 'Cilindar' }, polucilindar: { ime: 'Polucilindar' }, kapa: { ime: 'Kapa' }, siroki: { ime: 'Široki šešir' },
  pero: { ime: 'Šeširić sa perom' }, kapica: { ime: 'Kapica', boja: [232, 228, 222] }, slamnati: { ime: 'Slamnati šešir', boja: [214, 196, 176] },
};
export const BOJE = {
  bordo: { ime: 'Bordo', kaput: [104, 26, 38], noge: [44, 38, 44], prsluk: [38, 34, 40], kravata: [232, 228, 220], sesir: [34, 30, 36], traka: [104, 26, 38] },
  zelena: { ime: 'Zelena', kaput: [28, 78, 62], noge: [24, 62, 50], prsluk: [226, 220, 210], kravata: [150, 34, 46], sesir: [24, 58, 48], traka: [150, 34, 46] },
  siva: { ime: 'Siva', kaput: [98, 82, 74], noge: [66, 58, 56], prsluk: [112, 40, 40], kravata: [56, 62, 82], sesir: [62, 48, 44], traka: [36, 28, 28] },
  ljubicasta: { ime: 'Ljubičasta', kaput: [92, 52, 98], noge: [74, 42, 80], prsluk: [228, 222, 214], kravata: [44, 30, 50], sesir: [70, 40, 76], traka: [206, 176, 196] },
  plava: { ime: 'Plava', kaput: [42, 58, 96], noge: [58, 54, 60], prsluk: [186, 184, 180], kravata: [160, 38, 44], sesir: [78, 84, 98], traka: [60, 66, 80] },
  crna: { ime: 'Crna', kaput: [44, 42, 52], noge: [38, 36, 46], prsluk: [232, 228, 222], kravata: [112, 24, 34], sesir: [44, 42, 52], traka: [112, 24, 34] },
  cigla: { ime: 'Cigla', kaput: [120, 58, 44], noge: [46, 42, 46], prsluk: [224, 218, 208], kravata: [34, 30, 36], sesir: [74, 38, 32], traka: [34, 30, 36] },
  tirkiz: { ime: 'Tirkizna', kaput: [38, 96, 112], noge: [32, 80, 94], prsluk: [230, 226, 218], kravata: [150, 34, 46], sesir: [28, 66, 78], traka: [150, 34, 46] },
};
export const kljucOdijela = (o) => `${o.kroj}/${o.sesir}/${o.boja}`;

/** Modeli su obojeni znakovima: crveno je kaput, zeleno noge, plavo prsluk, crveno i plavo zajedno kravata. Na šeširu je crveno šešir, a zeleno traka. */
function oboji(bajtovi, boje) {
  const b = bajtovi.slice();
  for (let i = 12; i < b.length; i += 20) {
    const [r, g, p] = [b[i], b[i + 1], b[i + 2]], c = !g && r && !p ? boje.crveno : !r && g && !p ? boje.zeleno : !r && !g && p ? boje.plavo : r && r === p && !g ? boje.oboje : null;
    if (c) b.set(c.map((x) => Math.round((x * Math.max(r, g, p)) / 250)), i);
  }
  return b;
}
/** Tijelo i šešir u jednoj mreži. */
export function sasij(o, tijelo, sesir) {
  const c = BOJE[o.boja], a = oboji(tijelo.bajtovi, { crveno: c.kaput, zeleno: c.noge, plavo: c.prsluk, oboje: c.kravata });
  if (!sesir) return { bajtovi: a, kom: tijelo.kom };
  const s = oboji(sesir.bajtovi, { crveno: SESIRI[o.sesir].boja ?? c.sesir, zeleno: c.traka }), sve = new Uint8Array(a.length + s.length);
  sve.set(a); sve.set(s, a.length);
  return { bajtovi: sve, kom: tijelo.kom + sesir.kom };
}
