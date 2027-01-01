import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { WebSocketServer } from 'ws';
import QRCode from 'qrcode';
import { Soba, MODOVI } from './soba.js';
import { pokreniImena } from './imena.js';
import { napraviPisca } from './pitanja.js';

const JAVNO = resolve(fileURLToPath(new URL('../public', import.meta.url)));
const TIPOVI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.gz': 'application/octet-stream', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8' };
const ZAGLAVLJA = { 'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' ws:; img-src 'self' blob:; media-src 'self' blob:; frame-ancestors 'none'", 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' };

/** IPv4 adrese na kućnoj mreži, najvjerovatnija prva. */
export function kucneAdrese(mreze = networkInterfaces()) {
  const ocjena = ({ ime, address }) => (/virtual|vethernet|vmware|vbox|wsl|docker|hyper-v|tailscale|zerotier|vpn|tun|tap/i.test(ime) ? 10 : 0)
    + (address.startsWith('192.168.') ? 0 : address.startsWith('10.') ? 1 : 2);
  return Object.entries(mreze)
    .flatMap(([ime, lista]) => (lista ?? []).map((a) => ({ ...a, ime })))
    .filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'))
    .sort((a, b) => ocjena(a) - ocjena(b))
    .map((a) => a.address);
}

const jeLokalna = (ip = '') => ip === '::1' || ip.replace('::ffff:', '').startsWith('127.');

export async function pokreniServer({ port = 3000, pokusaja = 10, imena = null, pisiPitanja = null } = {}) {
  const veze = new Map(); // ws -> { uloga, igrac, lokalna }
  const adrese = kucneAdrese();
  if (!adrese.length) adrese.push('localhost');
  let izabrana = 0;
  let stvarniPort = port;
  const adresa = () => `http://${adrese[izabrana]}:${stvarniPort}`;

  const posalji = (ws, o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
  /** Prikaz (npr. svi crteži) može biti velik, pa se šalje samo kad se promijeni. Dopunjava ga public/zajednicko/veza.js. */
  const posaljiStanje = (ws, v, o) => {
    const prikaz = JSON.stringify(o.prikaz);
    if (prikaz === v.prikaz) delete o.prikaz;
    v.prikaz = prikaz;
    posalji(ws, o);
  };
  const osvjezi = () => {
    // Zvuk ide samo sa jednog mjesta: zadnji otvoren veliki ekran na računaru koji vodi igru.
    const zvucnik = [...veze].filter(([, v]) => v.uloga === 'ekran' && v.lokalna).at(-1)?.[0];
    for (const [ws, v] of veze) {
      if (v.uloga === 'ekran') posaljiStanje(ws, v, { ...soba.zaEkran(), adresa: adresa(), viseAdresa: adrese.length > 1, kontrola: v.lokalna, zvuk: ws === zvucnik });
      else if (v.igrac) {
        if (!soba.igraci.includes(v.igrac)) { v.igrac = null; posalji(ws, { tip: 'izbacen' }); } else posaljiStanje(ws, v, soba.zaIgraca(v.igrac));
      }
    }
  };
  const pripovjedac = imena ? pokreniImena({ ...imena, jeTu: (igrac) => soba.igraci.includes(igrac), naSnimke: (igrac, snimci) => { Object.assign(igrac, { snimci, snimciOd: Date.now() }); osvjezi(); }, naModel: (x) => { soba.modelGlasa = x; osvjezi(); } }) : null;
  const soba = new Soba({ pisiPitanja, naPromjenu: osvjezi, naUlazak: (igrac) => pripovjedac?.trazi(igrac), naModelGlasa: (da) => { pripovjedac?.ukljuci(da); soba.igraci.forEach((x) => pripovjedac?.trazi(x)); } });

  const server = http.createServer(async (req, res) => {
    const kraj = (kod, tijelo, tip = 'text/plain; charset=utf-8') => { res.writeHead(kod, { ...ZAGLAVLJA, 'Content-Type': tip }); res.end(tijelo); };
    try {
      if (req.method !== 'GET') return kraj(405, 'Samo GET.');
      const put = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (put === '/qr.svg') return kraj(200, await QRCode.toString(`${adresa()}/?kod=${soba.kod}`, { type: 'svg', margin: 2, errorCorrectionLevel: 'M' }), TIPOVI['.svg']);
      const [, oznaka, zaGlavu] = put.match(/^\/slika\/([0-9a-f]{24})(-glava)?\.jpg$/) ?? [];
      if (oznaka && soba.slike.has(oznaka)) {
        res.writeHead(200, { ...ZAGLAVLJA, 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600' }); // nova slika ima novu oznaku
        return res.end(soba.slike.get(oznaka)[zaGlavu ? 'glava' : 'slika']);
      }
      if (pripovjedac?.datoteke.has(put)) return kraj(200, pripovjedac.datoteke.get(put), TIPOVI[extname(put)]);
      const datoteka = resolve(join(JAVNO, put === '/' ? 'telefon/index.html' : put === '/ekran' ? 'ekran/index.html' : put));
      if (!datoteka.startsWith(JAVNO + sep) || !TIPOVI[extname(datoteka)]) return kraj(404, 'Nema te stranice.');
      const tijelo = await readFile(datoteka);
      const spakovano = extname(datoteka) === '.gz' && { 'Content-Encoding': 'gzip' }; // preglednik ga sam raspakuje
      res.writeHead(200, { ...ZAGLAVLJA, 'Content-Type': datoteka.endsWith('.wasm.gz') ? 'application/wasm' : TIPOVI[extname(datoteka)], ...spakovano });
      res.end(tijelo);
    } catch { kraj(404, 'Nema te stranice.'); }
  });

  // Samo stranice sa ovog servera smiju otvoriti vezu.
  const wss = new WebSocketServer({
    server, maxPayload: 64 * 1024, perMessageDeflate: { threshold: 4096 },
    verifyClient: ({ origin, req }) => { if (!origin) return true; try { return new URL(origin).host === req.headers.host; } catch { return false; } },
  });
  wss.on('error', () => {});

  wss.on('connection', (ws, req) => {
    const v = { uloga: null, igrac: null, lokalna: jeLokalna(req.socket.remoteAddress) };
    veze.set(ws, v);
    ws.ziv = true;
    ws.on('pong', () => { ws.ziv = true; });
    ws.on('error', () => {});
    ws.on('message', (sirovo) => {
      let p;
      try { p = JSON.parse(sirovo); } catch { return; }
      if (!p || typeof p !== 'object') return;
      if (p.tip === 'ekran' && !v.igrac) { v.uloga = 'ekran'; return osvjezi(); }
      if (p.tip === 'udji' && !v.igrac && !v.uloga) {
        const r = soba.udji(p);
        if (r.greska) return posalji(ws, { tip: 'greska', tekst: r.greska, ponovo: r.ponovo });
        for (const [drugi, d] of veze) if (d.igrac === r.igrac) { d.igrac = null; posalji(drugi, { tip: 'zamijenjen' }); }
        v.igrac = r.igrac;
        posalji(ws, { tip: 'dobrodosao', token: r.igrac.token });
        return posaljiStanje(ws, v, soba.zaIgraca(r.igrac));
      }
      const gazda = (v.uloga === 'ekran' && v.lokalna) || (v.igrac && v.igrac === soba.domacin);
      let greska;
      if (p.tip === 'upravljaj') {
        if (!gazda) return;
        if (p.radnja === 'adresa') { izabrana = (izabrana + 1) % adrese.length; return osvjezi(); }
        greska = soba.upravljaj(p);
      } else if (v.igrac && p.tip === 'slika') greska = soba.postaviSliku(v.igrac, p.slika, p.glava);
      else if (v.igrac && p.tip === 'obuci') greska = soba.obuci(v.igrac, p.odijelo);
      else if (v.igrac) greska = soba.primi(v.igrac, p);
      if (greska) posalji(ws, { tip: 'greska', tekst: greska });
    });
    ws.on('close', () => { veze.delete(ws); if (v.igrac) soba.prekid(v.igrac); else if (v.uloga === 'ekran') osvjezi(); }); // zvuk prelazi na ekran koji je ostao
  });

  // Telefon koji se zaključa često ne zatvori vezu, pa je provjeravamo.
  const puls = setInterval(() => { for (const ws of veze.keys()) { if (!ws.ziv) { ws.terminate(); continue; } ws.ziv = false; ws.ping(); } }, 8000);

  for (let i = 0; ; i++) {
    try {
      await new Promise((ok, ne) => { server.once('error', ne); server.listen(port ? port + i : 0, () => { server.off('error', ne); ok(); }); });
      break;
    } catch (e) { if (e.code !== 'EADDRINUSE' || i + 1 >= pokusaja) throw e; }
  }
  stvarniPort = server.address().port;
  return {
    soba, port: stvarniPort, adresa: adresa(),
    ugasiGlas: () => pripovjedac?.ugasi(),
    zatvori: () => { pripovjedac?.ugasi(); clearInterval(puls); clearTimeout(soba.tajmer); for (const ws of veze.keys()) ws.terminate(); wss.close(); return new Promise((r) => server.close(r)); },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const test = process.argv.findIndex((x) => /^--test(=|$)/.test(x));
  const igra = test > 0 && (process.argv[test].split('=')[1] || process.argv[test + 1] || 'fajront');
  if (igra && !Object.hasOwn(MODOVI, igra)) { console.error(`Nema igre „${igra}“. Izaberi: ${Object.keys(MODOVI).join(', ')}`); process.exit(1); }
  const s = await pokreniServer({ port: Number(process.env.PORT) || 3000, imena: {}, pisiPitanja: napraviPisca() });
  for (const x of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(x, () => { s.ugasiGlas(); process.exit(); });
  const ekran = `http://localhost:${s.port}/ekran`;
  const proba = igra ? (await import('./proba.js')).pokreniProbu(s, igra) : null;
  console.log(`\n  GIDA radi!\n\n  Veliki ekran:  ${ekran}\n  Telefoni:      ${s.adresa}\n  Kod sobe:      ${s.soba.kod}\n\n  Za gašenje zatvori ovaj prozor ili pritisni Ctrl+C.\n`);
  for (const [id, m] of Object.entries(MODOVI)) {
    const g = m.glas?.();
    if (g?.fale.length) console.log(`  Pripovjedač (${id}): fali ${g.fale.length} od ${Object.keys(m.replike).length} snimaka u public/${id}/glas/\n${g.fale.map((r) => `    ${`${r}.mp3`.padEnd(22)}${m.replike[r]}`).join('\n')}\n`);
    if (g?.neispravne.length) console.log(`  Ne znam šta je ovo u public/${id}/glas/: ${g.neispravne.join(', ')}\n`);
  }
  const otvori = (url) => {
    if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', url.replaceAll('&', '^&')], { stdio: 'ignore', detached: true }).unref();
    else spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
  };
  if (proba) { console.log(`  Proba, igrač:  ${proba}\n`); otvori(proba); } else if (process.argv.includes('--otvori')) otvori(ekran);
}
