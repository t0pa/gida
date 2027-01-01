<img src="public/zajednicko/logo.svg" alt="Gida: čokanj sa dvije šljive" width="150">

# Gida

Originalna balkanska party igra za 3 do 15 ljudi. Veliki ekran ide na TV ili laptop, a svako igra na svom telefonu.

## Quick start (English)

Gida is a Balkan party game for 3 to 15 people. One computer runs the server and shows the big screen; everyone plays on their own phone. The game itself is in Bosnian.

1. Install [Node.js](https://nodejs.org) 20 or newer.
2. Download this repo (**Code > Download ZIP**, then unzip) or run `git clone https://github.com/t0pa/gida.git`.
3. **Windows:** double-click `pokreni.bat`. **Mac/Linux:** in the game folder, run `npm install`, then `npm start -- --otvori`.
4. Phones join by scanning the QR code. They must be on the **same Wi-Fi** as the computer.

To stop the server, close its window or press Ctrl+C. Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md).

## Pokretanje

1. Instaliraj [Node.js](https://nodejs.org) 20 ili noviji.
2. Skini igru (**Code > Download ZIP**) i raspakuj je.
3. Dvoklikni na `pokreni.bat`. Prvo pokretanje skida dvije male biblioteke i traži internet, a poslije igra radi i bez njega.
4. Otvori se veliki ekran. Prebaci ga na TV (HDMI) i pritisni F11.
5. Igrači se spoje na **isti Wi-Fi**, skeniraju QR kod i upišu nadimak.
6. Igru bira domaćin, na računaru ili na telefonu prvog prijavljenog igrača.

Bez `pokreni.bat`: `npm install`, zatim `npm start`.

## Igre

| Igra | Ukratko |
| --- | --- |
| Sklepaj ga | Jedan crta glavu, drugi trup, treći noge, a niko ne vidi šta je bilo prije. Kum liku daje ime. Domaćin na početku bira da li se crta od glave ili od nogu. |
| Uljez | Svi dobiju riječ, a impostor samo trag. Vidi se samo dok držiš prst na karti. Pričate u krug, pa glasate ko je uljez. Na kraju uljez pogađa riječ: ako uspije, uzima sve bodove runde. |
| Ko sam ja? | Drugi ti smisle lika, a ti pitanjima otkrivaš ko si. Dvije minute po potezu, u krug dok svi ne pogode ili dok domaćin ne završi igru. |
| Začini! | Odgovori na situaciju i ubaci tuđu riječ. Najbolje fore dobijaju čvarke. |
| Majstor i šegrt | Jedan počne crtež i ode, drugi ga završi, a ne zna šta je. Ostali pogađaju. |
| Selo priča | Sami pišete pitanja (ili ih daje Gida) i glasate ko bi to od vas uradio. Optuženi se brani, selo presuđuje. |
| Fajront | Jedan od vas je đavo, jedan doktor, jedan policajac, a ostali su civili. Noću đavo ubija, doktor spašava, policajac provjerava. Danju pričate i glasate. Traži bar četiri igrača. |
| 20 u 2 | Upišeš svoju temu i izabereš težinu (lagana, srednja, teška ili više njih), a Claude napiše 20 pitanja. Imaš dvije minute da odgoviš naglas, bez ponuđenih odgovora. Domaćin čita pitanja, vidi odgovor na telefonu i bira tačno ili netačno. |

Paketi pitanja: **Porodični** i **18+**. Pitanja se ne ponavljaju dok ne potrošite cijeli paket ili ne ugasite igru.

## Probaj Fajront sam

`npm install`, pa `node server/index.js --test fajront`. U pregledniku se otvori jedan igrač, a ostale igra računar. Isto radi za svaku igru, ali računar zna igrati samo Fajront.

## Pitanja u igri 20 u 2

Pitanja piše Claude, model Sonnet, preko programa [Claude Code](https://code.claude.com/docs) na računaru koji vodi igru. Ne treba ti API ključ: instaliraj Claude Code, pokreni `claude` jednom i prijavi se. Jedna tema je jedan kratak upit i troši se iz tvog Claude plana. Za ovu igru računaru treba internet, a teme koje igrači upišu šalju se Claudeu.

Bez Claudea ili interneta igra i dalje radi, ali pita opšte znanje umjesto teme. Zašto pitanja nisu uspjela, piše u prozoru servera.

## Pripovjedač u Fajrontu

Radi odmah, bez podešavanja. Zvuk ide samo sa velikog ekrana na računaru koji vodi igru, a telefoni su tihi. Ako se ništa ne čuje, klikni „Uključi zvuk“ na velikom ekranu. Njegove replike su snimljene i dolaze uz igru, a imena igrača izgovara robot.

Ako hoćeš da i imena govori pravim glasom, treba ti model glasa (oko 3 GB). **Nije u gitu**, nego ga staviš u folder igre:

```
gida/
  glas/          model glasa, git ga ne vidi
    narrator_combo.pt
    model/       config.json, model.safetensors, audio_tokenizer/ ...
  .venv/         Python okruženje, git ga ne vidi
```

Okruženje se napravi jednom, u folderu igre, sa [Pythonom](https://www.python.org) 3.12:

```
python -m venv .venv
.venv/bin/python -m pip install torch==2.8.0 torchaudio==2.8.0 --index-url https://download.pytorch.org/whl/cpu
.venv/bin/python -m pip install omnivoice==0.2.1
```

Na Windowsu umjesto `.venv/bin/python` piši `.venv\Scripts\python`. Na Macu izostavi `--index-url` i adresu.

Igra sama nađe oba foldera, i pri pokretanju piše ko izgovara imena. Domaćin može model isključiti i uključiti dugmetom „Isključi model glasa“, na TV-u ili na telefonu, prije igre i usred Fajronta. Kad je isključen, imena govori robot. Grafička kartica ne treba. Novo ime se pravi oko 20 sekundi na jačem procesoru, a poslije se pamti u folderu `.imena/`.

## Telefon ne može da otvori igru?

- **Windows Firewall:** kad Windows prvi put pita, dozvoli Node.js na *privatnim* mrežama. Ako je prozor već odbijen: Windows sigurnost > Zaštitni zid > Dozvoli aplikaciju > Node.js > Privatno.
- **Gostinski Wi-Fi** često ne dozvoljava uređajima da se vide. Koristite glavnu mrežu ili hotspot sa telefona.
- **Mobilni podaci:** telefon mora biti na Wi-Fi mreži, ne na 4G/5G.
- **Pogrešna adresa:** ako računar ima više mreža, na velikom ekranu pritisni „Kod ne radi? Druga adresa“.

Ako se telefon zaključa ili stranica zatvori, otvori istu adresu ponovo. Vraćaš se u igru sa istim bodovima.

## Doprinos i licenca

Greške i ideje idu u [issues](https://github.com/t0pa/gida/issues), a izmjene kroz pull request. Detalji su u [CONTRIBUTING.md](CONTRIBUTING.md). Kod i sadržaj su pod licencom [MIT](LICENSE). Fontovi Shrikhand i Sofia Sans su pod licencom SIL OFL, priloženom uz njih.
