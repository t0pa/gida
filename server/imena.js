import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { readFile, mkdir } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { trajanjeMp3 } from './glas.js';
import { robot } from './robot.js';

const korijen = fileURLToPath(new URL('..', import.meta.url));

/** Program koji govori glasom pripovjedača, ili null ako u folderu igre nema modela, pa imena govori robot. Sve je u folderu igre: glas/ i .venv/. */
export async function naredbaZaGlas(dir = korijen) {
  const glas = join(dir, 'glas'), python = join(dir, '.venv', ...(process.platform === 'win32' ? ['Scripts', 'python.exe'] : ['bin', 'python']));
  if (!existsSync(glas)) return null;
  if (!existsSync(join(glas, 'model')) || !readdirSync(glas).some((x) => x.endsWith('.pt'))) throw new Error('u folderu glas/ fali model/ ili .pt datoteka');
  if (!existsSync(python)) throw new Error('fali Python okruženje .venv/, vidi README.md');
  await mkdir(join(dir, '.imena'), { recursive: true });
  return [...(process.platform === 'win32' ? [] : ['nice', '-n', '15']), python, '-X', 'utf8', '-B', join(dir, 'server/pripovjedac/pripovjedac.py'), glas, join(dir, '.imena')];
}

/** Pripovjedač koji izgovara imena dok igrači ulaze, u posebnom programu. Igra ga nikad ne čeka: ko nema svoj snimak, dobije opštu repliku.
 *  Programu se daje jedno po jedno ime. Kad stane ili zapne, pokrene se ponovo, a ime zbog kojeg je dvaput stao se preskoči.
 *  naModel(true / false / null) kaže da li model govori, da li ga je domaćin isključio ili ne radi, ili ga nema. ukljuci(da) ga pali i gasi.
 *  Ime koje program ne izgovori, ili svako kad programa nema, izgovori robot.
 *  naSnimke(igrac, { replika: { put, traje } }) se zove kad je ime gotovo. `datoteke` su snimci koje server daje pod tim putevima. */
export function pokreniImena({ naSnimke, naModel = () => {}, jeTu = () => true, javi = console.log, naredba = naredbaZaGlas, rokStarta = 120e3, rokImena = 180e3, odmor = 2000 }) {
  const red = [], datoteke = new Map(), gotova = new Map();
  let p = null, samoRobot = false, tura = 0, spreman = false, sada = null, padova = 0, ugaseno = false, rok, greske = '', broj = 0;

  /** Zapamti snimke pod adresama iz kojih se ne vidi ni čije su ni šta govore. */
  const zapamti = (kljuc, zvuci, vrsta) => {
    const snimci = {};
    for (const [replika, { b, traje }] of Object.entries(zvuci)) { const put = `/ime/${randomBytes(12).toString('hex')}.${vrsta}`; datoteke.set(put, b); snimci[replika] = { put, traje }; }
    gotova.set(kljuc, snimci);
    return snimci;
  };
  const robotski = ({ igrac, kljuc: ime }) => {
    if (ugaseno || !jeTu(igrac)) return;
    const kljuc = `robot/${ime}`;
    try {
      let snimci = gotova.get(kljuc);
      if (!snimci) { const zvuci = robot(igrac); if (!zvuci) return javi(`  Ime „${igrac.ime}“ nema slova, pa se ne izgovara.`); snimci = zapamti(kljuc, zvuci, 'wav'); }
      daj(igrac, snimci);
    } catch (e) { javi(`  Ime „${igrac.ime}“ nije uspjelo: ${e.message}`); }
  };
  const ugasi = () => { ugaseno = true; red.length = 0; sada = null; clearTimeout(rok); p?.kill('SIGKILL'); };
  /** Programa nema ili ne radi: imena od sada govori robot, i ona koja čekaju. */
  const stani = (zasto, iskljucio = false) => {
    if (ugaseno || samoRobot) return;
    samoRobot = true; spreman = false; tura++; clearTimeout(rok); p?.kill('SIGKILL'); p = null;
    naModel(zasto || iskljucio ? false : null);
    javi(iskljucio ? '  Model glasa je isključen, pa imena izgovara robot.' : zasto ? `  Model glasa ne radi, pa imena izgovara robot: ${zasto}` : '  Nema modela glasa (folder glas/), pa imena izgovara robot.');
    const cekaju = [...(sada && !sada.odgovoreno ? [sada] : []), ...red.splice(0)]; sada = null;
    cekaju.forEach(robotski);
  };
  const cekaj = (ms, sta) => { clearTimeout(rok); rok = setTimeout(() => { greske = `${sta} predugo traje`; p?.kill('SIGKILL'); }, ms); rok.unref(); };
  const daj = (igrac, snimci) => { try { if (!ugaseno && jeTu(igrac)) naSnimke(igrac, snimci); } catch (e) { javi(`  Ime „${igrac.ime}“ nije stiglo do igre: ${e.message}`); } };
  function sljedece() {
    if (!spreman || sada || ugaseno || samoRobot) return;
    while (red.length && !sada) {
      const z = red.shift(), vec = gotova.get(z.kljuc);
      if (vec) daj(z.igrac, vec); else if (jeTu(z.igrac)) sada = z; // ko je otišao, ne treba mu ime
    }
    if (!sada) return;
    sada.id = ++broj;
    cekaj(rokImena, `ime „${sada.igrac.ime}“`);
    p.stdin.write(`${JSON.stringify({ id: sada.id, ime: sada.igrac.ime, rod: sada.igrac.rod })}\n`);
  }
  async function primi(tekst) {
    let o; try { o = JSON.parse(tekst); } catch { return; } // biblioteke znaju ispisati i svašta drugo
    if (o?.spreman) { spreman = true; clearTimeout(rok); javi('  Pripovjedač je spreman da izgovara imena.'); return sljedece(); }
    if (!sada || sada.odgovoreno || o?.id !== sada.id) return;
    const z = sada, { igrac } = z, t = tura;
    z.odgovoreno = true; // dok se čita snimak, isti odgovor se ne prima ponovo
    clearTimeout(rok);
    try {
      if (o.greska) throw new Error(o.greska);
      const zvuci = {};
      for (const [replika, put] of Object.entries(o.snimci)) {
        const b = await readFile(put), traje = trajanjeMp3(b);
        if (!traje) throw new Error(`${put} nije mp3`);
        zvuci[replika] = { b, traje };
      }
      const snimci = zapamti(z.kljuc, zvuci, 'mp3');
      padova = 0;
      javi(`  Ime „${igrac.ime}“ je izgovoreno za ${o.traje} s.`);
      if (t === tura) daj(igrac, snimci); else robotski(z); // isključen dok se snimak čitao
    } catch (e) { javi(`  Ime „${igrac.ime}“ nije uspjelo, pa ga govori robot: ${e.message}`); robotski(z); }
    if (sada === z) sada = null;
    sljedece();
  }
  function palo(ovaj, zasto) {
    if (ovaj !== p || ugaseno || samoRobot) return;
    clearTimeout(rok);
    p = null; spreman = false;
    const z = sada; sada = null;
    if (z && !z.odgovoreno) { if (z.pao) { javi(`  Ime „${z.igrac.ime}“ se preskače, pa ga govori robot.`); robotski(z); } else { z.pao = true; red.push(z); } } // na kraj reda, da ostali ne čekaju
    // pad zbog imena se ne broji, jer se to ime preskoči; broji se program koji pada sam od sebe
    if ((!z || z.odgovoreno) && ++padova > 5) return stani(`program je stao ${padova} puta zaredom. ${zasto}`);
    javi(`  Program pripovjedača je stao i pokreće se ponovo. ${zasto}`);
    setTimeout(start, odmor * Math.max(1, padova), tura).unref();
  }
  async function start(t) {
    if (ugaseno || t !== tura) return; // u međuvremenu je isključen
    try {
      const n = await (typeof naredba === 'function' ? naredba() : naredba); // uvijek poslije `return`, da onaj ko nas je pozvao bude spreman za naModel
      if (ugaseno || t !== tura) return;
      if (!n) return stani();
      naModel(true);
      const ovaj = spawn(n[0], n.slice(1), { stdio: ['pipe', 'pipe', 'pipe'] });
      p = ovaj; greske = '';
      cekaj(rokStarta, 'pokretanje');
      ovaj.on('error', (e) => { if (ovaj !== p) return; if (e.code === 'ENOENT') stani(e.message); else palo(ovaj, e.message); });
      ovaj.stdin.on('error', () => {}); // kad program stane, javi se „close“
      ovaj.stderr.on('data', (d) => { greske = (greske + d).slice(-600); });
      ovaj.on('close', (kod) => palo(ovaj, `(${kod ?? 'prekinut'}) ${greske.trim().split('\n').at(-1)}`));
      createInterface({ input: ovaj.stdout }).on('line', (t) => { if (ovaj === p) primi(t); });
    } catch (e) { if (t === tura) stani(e.message); }
  }
  start(tura);
  return {
    datoteke,
    trazi(igrac) { if (ugaseno) return; const z = { igrac, kljuc: `${igrac.rod}/${igrac.ime.toLocaleLowerCase('bs')}` }; if (samoRobot) return robotski(z); red.push(z); sljedece(); },
    /** Poslije ovoga za svakog igrača opet pozovi trazi. */
    ukljuci(da) { if (ugaseno) return; if (!da) stani('', true); else if (samoRobot) { samoRobot = false; padova = 0; start(++tura); } },
    ugasi,
  };
}
