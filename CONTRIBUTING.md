# Kako doprinijeti

*English below.*

- **Greška ili ideja?** Otvori [issue](https://github.com/t0pa/gida/issues/new/choose).
- **Sitna izmjena** (pitanje, riječ, tipfeler, popravka)? Odmah pošalji pull request.
- **Veća izmjena** (nova igra, novo pravilo, novi izgled)? Prvo otvori issue da se dogovorimo.

## Pull request

1. Napravi fork i novu granu.
2. Pokreni `npm install`, pa `npm start`, i probaj izmjenu.
3. Pokreni `npm test`. Isti testovi se pokreću i na GitHubu.
4. Pošalji pull request prema grani `main` i ukratko napiši šta se mijenja.

## Sadržaj

Pišemo ijekavicom i latinicom. Imamo dva paketa: **porodični** i **18+**, jer u nekim igrama Gida sama daje sadržaj. Nalazi se u `server/sadrzaj/`:

- **Selo priča** (`selo.js`): gotova pitanja, ako ih igrači ne pišu sami
- **Začini!** (`zacini.js`): situacije
- **Majstor i šegrt** (`majstor.js`): zadaci za crtanje
- **Uljez** (`uljez.js`): riječi i tragovi
- **Sklepaj ga** (`sklepaj.js`): teme za likove
- **20 u 2** (`dvadeset.js`): opšte znanje, kad Claude ne može napisati pitanja
- **Ko sam ja?** (`kosamja.js`): rezervni likovi, kad neko ne stigne smisliti svog

Slanjem izmjene pristaješ da bude objavljena pod licencom [MIT](LICENSE).

## In English

Open an issue for bugs and ideas. For small fixes, send a pull request straight away; for bigger changes, open an issue first. Fork the repo, make a branch, run `npm test`, and open a pull request against `main`. The game's text is in Bosnian (ijekavica, Latin script) and comes in two packs, family and 18+. Contributions are published under the MIT license.
