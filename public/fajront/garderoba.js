// Garderoba na telefonu, prvi korak igre: lik u 3D i slike istog lika u svemu što može obući. Šta ko nosi pamti server, ovdje se samo bira.
import { h } from '/zajednicko/dom.js';
import { kafana } from './scena.js';
import { KROJEVI, SESIRI, BOJE, kljucOdijela } from './odijela.js';

const DIJELOVI = [['kroj', 'Odijelo', KROJEVI, 'cijeli'], ['sesir', 'Šešir', SESIRI, 'glava'], ['boja', 'Boja', BOJE, 'trup']];

/** Vraća { elementi, osvjezi }. osvjezi se zove na svako novo stanje sa servera. */
export function garderoba({ obuci, slikaj, gotovo, javi }) {
  const k = kafana(), ploca = h('div.garderoba'), slike = new Map();
  let stanje, ja, kljuc = '', otvoreno = 'kroj';
  const novo = (sta, x) => ({ ...ja.odijelo, [sta]: x });
  const zauzeto = (o) => stanje.igraci.some((x) => x.id !== ja.id && kljucOdijela(x.odijelo) === kljucOdijela(o));
  // dugmad ostaju ista cijelo vrijeme, pa slike ne trepere dok stižu nove
  const mreze = DIJELOVI.map(([sta, naslov, izbor]) => h('div.izbor', { role: 'group', 'aria-label': naslov, 'data-sta': sta }, Object.entries(izbor).map(([x, y]) => {
    const platno = h('canvas', { width: 176, height: 176, 'aria-hidden': 'true' }), dugme = h('button', { type: 'button', 'aria-label': y.ime ?? y, onclick: () => obuci(novo(sta, x)) }, platno);
    slike.set(`${sta}/${x}`, { platno, dugme, nacrtano: '' });
    return dugme;
  })));
  const kartice = h('div.kartice', {}, DIJELOVI.map(([sta, naslov]) => h('button', { type: 'button', 'data-sta': sta, onclick: () => { otvoreno = sta; otvori(); } }, naslov)));
  const slikanje = h('button', { type: 'button', onclick: slikaj }), kraj = h('div.kraj', {}, slikanje, h('button.glavno', { type: 'button', onclick: gotovo }, 'Gotovo'));
  const otvori = () => { ploca.dataset.otvoreno = otvoreno; for (const e of kartice.children) e.setAttribute('aria-pressed', String(e.dataset.sta === otvoreno)); };
  otvori();
  ploca.append(kartice, ...mreze, kraj);
  return {
    elementi: [k.element, ploca],
    osvjezi(s) {
      stanje = s; ja = s.igraci.find((x) => x.id === s.ja);
      const novi = JSON.stringify([ja, s.igraci.map((x) => x.odijelo), s.prikaz.spreman]);
      if (novi === kljuc) return;
      kljuc = novi;
      k.postavi({ sto: [], nacin: 'uloga', vrijeme: () => 0, naGresku: javi, ko: { lik: ja.lik, izgled: ja.izgled, odijelo: ja.odijelo, uloga: null, garderoba: true } });
      if (s.prikaz.spreman) return ploca.replaceChildren(h('p', {}, 'Čekamo ostale'));
      slikanje.textContent = typeof ja.izgled === 'string' ? 'Slikaj se ponovo' : 'Slikaj se';
      const popis = [];
      for (const [sta, , izbor, kadar] of DIJELOVI) for (const x of Object.keys(izbor)) {
        const e = slike.get(`${sta}/${x}`), odijelo = novo(sta, x), treba = `${kljucOdijela(odijelo)}/${ja.izgled}`;
        e.dugme.setAttribute('aria-pressed', String(ja.odijelo[sta] === x));
        e.dugme.disabled = zauzeto(odijelo);
        if (e.nacrtano !== treba) popis.push({ platno: e.platno, odijelo, kadar, sta, kad: () => { e.nacrtano = treba; } });
      }
      k.slikaj(popis.sort((a, b) => (b.sta === otvoreno) - (a.sta === otvoreno)));
    },
  };
}
