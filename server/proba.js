// Proba bez telefona: `node server/index.js --test`. U običnoj igri se ova datoteka ne učitava.
import { WebSocket } from 'ws';

export const KOD = 'TEST';
const IMENA = { Tarik: 'm', Lejla: 'z', Mirsad: 'm', Vesna: 'z', Dino: 'm', Azra: 'z' }, BOTOVA = Object.keys(IMENA).length;
const neko = (a) => a[Math.floor(Math.random() * a.length)];
const potez = (p) => {
  if ((['garderoba', 'uloga', 'mojDan'].includes(p.vrsta)) && !p.spreman) return { tip: 'spreman' };
  if ((p.vrsta === 'meta' || p.vrsta === 'glas') && !p.izabran) return { tip: p.vrsta, za: neko(p.lica).id };
  return null;
};

function bot(port, ime, rod) {
  const w = new WebSocket(`ws://localhost:${port}`);
  const salji = (o) => { if (w.readyState === 1) w.send(JSON.stringify(o)); };
  let prikaz, zadnji = '';
  w.on('error', () => {});
  w.on('open', () => salji({ tip: 'udji', kod: KOD, ime, rod }));
  w.on('message', (m) => {
    const s = JSON.parse(m);
    if (s.tip === 'greska') return console.log(`  ${ime}: ${s.tekst}`);
    if (s.tip !== 'stanje') return;
    prikaz = s.prikaz ??= prikaz; // server izostavi prikaz koji se nije promijenio
    const k = JSON.stringify([s.faza, s.korak, prikaz, s.pauza]);
    if (s.pauza || k === zadnji) return;
    zadnji = k;
    const o = potez(prikaz);
    if (o) setTimeout(() => salji(o), 800 + Math.random() * 2500);
  });
}

/** Igra se bira zastavicom: `--test fajront`. Čim se otvori stranica igrača, botovi uđu i ta igra počne sama.
 *  Botovi znaju odgovarati samo u igri Fajront; ostale igre idu dalje kad istekne vrijeme. */
export function pokreniProbu({ soba, port }, mod = 'fajront') {
  soba.kod = KOD;
  let usli = false;
  const ceka = setInterval(() => {
    if (!soba.igraci.length) return;
    if (!usli) { usli = true; Object.entries(IMENA).forEach(([ime, rod]) => bot(port, ime, rod)); }
    if (soba.igraci.length <= BOTOVA) return;
    clearInterval(ceka);
    soba.upravljaj({ radnja: 'pocni', mod, pokaziUloge: true });
    if (mod !== 'fajront') return;
    // civil noću samo spava, pa onaj ko proba uvijek dobije ulogu koja se budi
    const { uloge, ucesnici } = soba.stanje, ja = soba.igraci[0].id, zamjena = neko(ucesnici.filter((id) => uloge[id] !== 'civil'));
    [uloge[ja], uloge[zamjena]] = [uloge[zamjena], uloge[ja]];
    soba.naPromjenu();
  }, 50);
  return `http://localhost:${port}/?kod=${KOD}&ime=Bakir&rod=m`;
}
