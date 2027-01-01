"""Pripovjedač govori imena igrača i stalne replike. Radi samo na procesoru.

pripovjedac.py <glas/> <mapa za imena>                   čita {"id","ime","rod"} po redovima, a za svako ime vrati putanje gotovih snimaka
pripovjedac.py <mapa glasa> <mapa za mp3> --replike      čita jedan JSON {ime replike: tekst} i snimi sve koje još nema

Ime se izgovori jednom, samo, pa se iza pauze doda na snimljeni početak: „Noćas je umro... Bakir.“ Tako je ime uvijek na kraju rečenice i u nominativu.
Sve se govori samo jednom."""
import json, os, re, sys, time, unicodedata
os.environ.update(CUDA_VISIBLE_DEVICES='', HF_HUB_OFFLINE='1')
from pathlib import Path
import numpy as np, soundfile as sf, torch
from omnivoice import OmniVoice
from omnivoice.models.omnivoice import VoiceClonePrompt

OVDJE, HZ, KORAK = Path(__file__).resolve().parent, 24000, 240
POCECI = {'umro-m': 'Noćas je umro...', 'umro-z': 'Noćas je umrla...', 'osudjen-m': 'Na smrt je osuđen...', 'osudjen-z': 'Na smrt je osuđena...', 'bio': 'Đavo je bio...'}
PAUZA = 0.45


def bez_kvaka(t):
    """José je Jose, ali č, ć, š i ž ostaju."""
    return ''.join(c if c in 'čćšžČĆŠŽ' else ''.join(x for x in unicodedata.normalize('NFD', c) if not unicodedata.combining(x)) for c in unicodedata.normalize('NFC', t))


class Pripovjedac:
    def __init__(s, mapa):
        torch.set_num_threads(max(2, min(8, (os.cpu_count() or 4) // 2)))
        z = torch.load(next(mapa.glob('*.pt')), map_location='cpu', weights_only=True)
        s.glas = VoiceClonePrompt(ref_audio_tokens=z['ref_audio_tokens'], ref_text=z['ref_text'], ref_rms=z['ref_rms'])
        s.model = OmniVoice.from_pretrained(str(mapa / 'model'), device_map='cpu', dtype=torch.float32, attn_implementation='sdpa').eval().requires_grad_(False)

    @torch.inference_mode()
    def reci(s, tekst, koraka):
        torch.manual_seed(471); np.random.seed(471)
        a = np.asarray(s.model.generate(text=tekst, language='bs', voice_clone_prompt=s.glas, num_step=koraka, postprocess_output=False)[0], np.float32).reshape(-1)
        if not np.isfinite(a).all() or abs(a).max() < .001: raise ValueError('snimak je prazan')
        return uredi(a)


def uredi(a):
    """Bez tišine na krajevima, i uvijek jednako glasno."""
    n = len(a) // KORAK; g = np.sqrt((a[:n * KORAK].reshape(n, KORAK) ** 2).mean(1)); g = 20 * np.log10(g / g.max() + 1e-9)
    od, do = np.flatnonzero(g > -32)[0], np.flatnonzero(g > -42)[-1] + 1
    a = a[max(0, od - 5) * KORAK:(do + 6) * KORAK].copy(); rub = min(3 * KORAK, len(a) // 2)
    a[:rub] *= np.linspace(0, 1, rub); a[-rub:] *= np.linspace(1, 0, rub)
    glasno = np.sqrt((a[abs(a) > abs(a).max() * .05] ** 2).mean())
    return a * min(.1 / glasno, .95 / abs(a).max())


def pisi(put, a):
    dio = put.with_suffix('.dio'); sf.write(dio, np.concatenate([a, np.zeros(HZ // 10, np.float32)]), HZ, format='MP3'); dio.replace(put)


def replike(p, mapa, tekstovi):
    zadaci = [(mapa / f'{k}.mp3', t) for k, t in tekstovi.items()] + [(OVDJE / f'{k}.wav', t) for k, t in POCECI.items()]
    for put, t in zadaci:
        if put.exists(): continue
        t0 = time.time(); a = p.reci(t, 32)
        pisi(put, a) if put.suffix == '.mp3' else sf.write(put, a, HZ)
        if put.stem in ('pobjeda-djavo', 'pobjeda-ekipa'): sf.write(OVDJE / f'{put.stem}.wav', a, HZ)   # početak na koji se dodaje ime
        print(f'{time.time() - t0:.0f}s {put.name}: {t}', flush=True)


def imena(p, mapa):
    # svaki model ima svoju mapu, da novi ne govori imena starim glasom
    m = (Path(sys.argv[1]) / 'model/model.safetensors').stat(); mapa = mapa / f'{m.st_size:x}-{int(m.st_mtime):x}'; mapa.mkdir(exist_ok=True)
    pocetak = {k: sf.read(OVDJE / f'{k}.wav', dtype='float32')[0] for k in POCECI}
    kraj = {k: sf.read(OVDJE / f'{k}.wav', dtype='float32')[0] for k in ('pobjeda-djavo', 'pobjeda-ekipa')}
    tisina = np.zeros(int(PAUZA * HZ), np.float32)
    print(json.dumps({'spreman': True}), flush=True)
    for red in sys.stdin:
        q = json.loads(red)
        try: van = ime_igraca(p, mapa, q['ime'], q['rod'], pocetak, kraj, tisina)
        except Exception as e: van = {'greska': f'{type(e).__name__}: {e}'}
        print(json.dumps({'id': q['id'], **van}), flush=True)


def ime_igraca(p, mapa, upisano, rod, pocetak, kraj, tisina):
    # samo slova: „Baki99“ je Baki
    t0, tekst = time.time(), ' '.join(w.capitalize() for w in re.findall(r'[^\W\d_]+', bez_kvaka(upisano)))
    datoteka = re.sub(r'\W', '_', tekst.lower())
    if len(datoteka) < 2: return {'greska': 'nema šta da se izgovori'}
    wav, ime = mapa / f'{datoteka}.wav', None
    if wav.exists():
        try: ime = sf.read(wav, dtype='float32')[0]
        except Exception: wav.unlink()   # oštećen, pa se kaže ponovo
    if ime is None:
        ime = p.reci(tekst + '.', 16); dio = mapa / f'{datoteka}.dio'; sf.write(dio, ime, HZ, format='WAV'); dio.replace(wav)
    van = {}
    for k, dijelovi in {'noc-smrt': [pocetak[f'umro-{rod}']], 'presuda': [pocetak[f'osudjen-{rod}']], **{k: [v, pocetak['bio']] for k, v in kraj.items()}}.items():
        put = mapa / f'{datoteka}-{rod}-{k}.mp3'
        pisi(put, np.concatenate([y for d in dijelovi for y in (d, tisina)] + [ime])); van[k] = str(put)
    return {'snimci': van, 'traje': round(time.time() - t0, 1)}


if __name__ == '__main__':
    mapa = Path(sys.argv[2]); mapa.mkdir(parents=True, exist_ok=True); p = Pripovjedac(Path(sys.argv[1]).expanduser())
    replike(p, mapa, json.load(sys.stdin)) if '--replike' in sys.argv else imena(p, mapa)
