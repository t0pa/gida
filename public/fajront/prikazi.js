// Ekrani igre Fajront. Veliki ekran i telefon gledaju u istu kafanu, a telefon u njoj još i bira.
import { h } from '/zajednicko/dom.js';
import { ULOGE } from './uloge.js';
import { kafana, ucitajUnaprijed } from './scena.js';

const imeUloge = (u) => ULOGE[u].ime;
const TEKST = {
  oblacenje: () => 'Obucite se i slikajte na telefonu',
  podjelaUloga: () => 'Pogledajte svoju ulogu na telefonu',
  jutro: (p) => (p.uloga ? imeUloge(p.uloga) : p.zrtva ? `${p.zrtva.ime} se više ne budi` : 'Noćas niko nije umro'),
  mojPrizor: (p) => p.sto.find((x) => x.id === p.prizor.meta).ime,
  ubijen: (p) => (p.uloga ? 'Sad si duh' : ''),
  dan: () => 'Ko je đavo?',
  koJeDjavo: () => 'Glasajte na telefonu',
  osuda: (p) => (p.osudjen ? `Presuda: ${p.osudjen.ime}` : Object.keys(p.glasovi).length ? 'Izjednačeno. Danas niko ne umire.' : 'Niko nije glasao. Danas niko ne umire.'),
  smrt: (p) => (p.uloga ? imeUloge(p.uloga) : p.zrtva.ime),
  pobjeda: (p) => (p.pobjednik === 'djavo' ? 'Đavo je pobijedio' : 'Đavo je mrtav. Ekipa je pobijedila!'),
  uloga: (p) => imeUloge(p.uloga),
  meta: (p) => p.pitanje,
  mojDan: () => 'Ko je đavo?',
  glas: (p) => (p.izabran ? 'Glas je predat' : p.pitanje),
  mojDuh: () => 'Sad si duh',
};

/** Vraća elemente scene. s je cijelo stanje sa servera, a protekne koliko je korak star u sekundama. */
export function fajront(s, { posalji, proteklo, javi }) {
  const p = s.prikaz, k = kafana(), natpis = {};
  if (p.vrsta === 'spavaj') return () => [h('div.spavaj')];
  (p.provjere ?? []).forEach((x) => { natpis[x.id] = x.djavo ? 'đavo!' : 'nije đavo'; });
  if (p.vrsta === 'osuda') Object.assign(natpis, p.glasovi);
  if (p.vrsta === 'pobjeda') p.sto.forEach((x) => { natpis[x.id] = imeUloge(x.uloga); });
  s.igraci.forEach((x) => { if (!x.veza) natpis[x.id] = 'bez veze'; else if (x.gotov && s.ja === undefined) natpis[x.id] = '✓'; });
  const ja = p.sto.find((x) => x.id === s.ja);
  const osnovno = {
    sto: p.sto, natpis, pauza: s.pauza, vrijeme: () => proteklo() + ((p.smrt ?? p.prizor)?.od ?? 0), naGresku: javi, prizor: p.prizor, smrt: p.smrt && { ...p.smrt, uloga: p.uloga },
    gledajU: p.vrsta === 'osuda' ? p.osudjen?.id : p.vrsta === 'jutro' ? p.zrtva?.id : null,
    nacin: p.prizor ? 'prizor' : { meta: 'noc', smrt: 'smrt', uloga: 'uloga' }[p.vrsta] ?? 'sto',
    ko: ja && { ...ja, uloga: p.uloga },
    biraj: ['meta', 'glas'].includes(p.vrsta) ? p.lica.map((x) => x.id) : null, izabran: p.izabran,
    naIzbor: (za) => posalji({ tip: p.vrsta, za }),
  };
  k.postavi(osnovno);
  ucitajUnaprijed(p.sto, p.ucitaj && [p.ucitaj]);
  return () => {
    const naslov = h('h2', {}, TEKST[p.vrsta](p)), dugmad = [];
    if (p.nalaz !== undefined) naslov.append(h('span.nalaz', { style: `animation-delay:${4.2 - proteklo()}s` }, p.nalaz ? 'je đavo!' : 'nije đavo'));
    if (p.vrsta === 'uloga' || p.vrsta === 'mojDan') dugmad.push(p.spreman ? h('p', {}, 'Čekamo ostale') : h('button.glavno', { onclick: () => posalji({ tip: 'spreman' }) }, p.vrsta === 'uloga' ? 'Znam ko sam' : 'Možemo glasati'));
    if (p.vrsta === 'mojDan') {
      const moja = h('button', { type: 'button' }, 'Moja uloga');
      const pokazi = (da) => { naslov.textContent = da ? imeUloge(p.uloga) : TEKST.mojDan(); k.postavi(da ? { ...osnovno, nacin: 'uloga' } : osnovno); };
      moja.addEventListener('pointerdown', () => pokazi(true));
      for (const x of ['pointerup', 'pointercancel', 'pointerleave', 'blur', 'keyup']) moja.addEventListener(x, () => k.st.nacin === 'uloga' && moja.isConnected && pokazi(false));
      moja.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') pokazi(true); });
      moja.addEventListener('contextmenu', (e) => e.preventDefault());
      dugmad.push(moja);
    }
    return [k.element, h(`div.podnatpis.${p.vrsta}`, {}, ['smrt', 'jutro'].includes(p.vrsta) && p.uloga ? h('span.ko', {}, p.zrtva.ime) : null, naslov, dugmad.length ? h('div.radnje', {}, dugmad) : null)];
  };
}
