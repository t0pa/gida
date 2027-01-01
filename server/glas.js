import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const BITRATE = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
const UZORAKA = [44100, 48000, 32000];
/** Koliko mp3 traje u sekundama, sabrano okvir po okvir. Nula ako to nije mp3. */
export function trajanjeMp3(b) {
  let i = b.length > 10 && b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | (b[9] & 127)) : 0;
  let s = 0;
  while (i + 4 <= b.length) {
    const v = (b[i + 1] >> 3) & 3, sloj = (b[i + 1] >> 1) & 3, f = UZORAKA[(b[i + 2] >> 2) & 3];
    const kb = BITRATE[v === 3 ? 1 : 2][b[i + 2] >> 4];
    if (b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0 || v === 1 || sloj !== 1 || !f || !kb) { i++; continue; }
    const hz = f / { 3: 1, 2: 2, 0: 4 }[v], uzoraka = v === 3 ? 1152 : 576;
    s += uzoraka / hz;
    i += Math.floor(uzoraka / 8 * kb * 1000 / hz) + ((b[i + 2] >> 1) & 1);
  }
  return s;
}

/** Snimci pripovjedača iz jedne mape u public/. Replika „noc“ je noc.mp3, a još i noc-2.mp3, noc-3.mp3 ako ih ima.
 *  Vraća snimke po replici, replike bez snimka i datoteke koje ne pripadaju nijednoj replici ili nisu mp3. */
export function ucitajGlas(mapa, replike) {
  const dir = fileURLToPath(new URL(`../public/${mapa}/`, import.meta.url));
  let datoteke = [];
  try { datoteke = readdirSync(dir).filter((x) => !x.startsWith('.')).sort(); } catch (e) { if (e.code !== 'ENOENT') console.error(`  Mapa ${dir} se ne može pročitati: ${e.message}`); } // bez mape fale sve replike, i to se ispiše
  const snimci = {}, neispravne = [];
  for (const d of datoteke) {
    const ime = d.match(/^(.+?)(-\d+)?\.mp3$/)?.[1];
    let traje = 0;
    try { if (ime && Object.hasOwn(replike, ime)) traje = trajanjeMp3(readFileSync(dir + d)); } catch { /* ne može se pročitati, pa ide među neispravne */ }
    if (traje) (snimci[ime] ??= []).push({ put: `/${mapa}/${encodeURIComponent(d)}`, traje }); else neispravne.push(d);
  }
  return { snimci, fale: Object.keys(replike).filter((r) => !snimci[r]), neispravne };
}
