# Gida

A Balkan party game for people in one room. One computer runs the server and shows the big screen on a TV, and everybody plays on their own phone over the home Wi-Fi. Gida holds several separate games that share one room of players.

Read this page, then walk down the map and open only what your task needs. How to work is in `.claude/skills/gida/SKILL.md`. How to change these pages is in `.claude/skills/gida-docs/SKILL.md`.

## Map

Each line says what is on a page and what is not. Working on one game means this page and that game's page. Leave the other games closed.

- [games](docs/games.md): What every game must provide, and every place a new game is registered. Excludes the rules of a single game.
  - [sklepaj](docs/games/sklepaj.md): "Sklepaj ga": three players draw one figure without seeing each other's part.
  - [uljez](docs/games/uljez.md): "Uljez": everybody knows the word except one, who only has a hint.
  - [kosamja](docs/games/kosamja.md): "Ko sam ja?": a player asks questions to find out who they are.
  - [zacini](docs/games/zacini.md): "Začini!": answer a situation using somebody else's word.
  - [majstor](docs/games/majstor.md): "Majstor i šegrt": one starts a drawing, another finishes it, the rest guess.
  - [selo](docs/games/selo.md): "Selo priča": vote who would do it, hear the defence, pass judgement.
  - [fajront](docs/games/fajront.md): "Fajront": hidden roles, a killing every night and a vote every day. Excludes "Uljez".
  - [dvadeset](docs/games/dvadeset.md): "20 u 2": a model writes questions about a player's topic, and the host judges the spoken answers.
- [content](docs/content.md): Questions, words, topics and the two packs. Excludes text on buttons and instructions, which is on screens and games.
- [drawing](docs/drawing.md): Paper, strokes, tools and replaying a drawing. Excludes who draws what, which is on the game's page.
- [screens](docs/screens.md): How the big screen and the phones draw what the server sends, their look and sound. Excludes what a game sends.
- [room](docs/room.md): Joining, the host, timers, pause, connection, photos and serving files. Excludes the steps inside a game.

## Rules for every task

1. **The server decides, browsers only show.** Points, turns, timers and secrets live in `server/`. A browser sends a wish and draws the view it gets.
2. **A secret never leaves the server early.** Whatever a view contains can be read on that device, even when it is not drawn. Hiding something in CSS or in browser code is not hiding it.
3. **Never trust a message from a phone.** Check type, length, step and sender on the server. Clean text with `server/pomocno.js#ocisti`.
4. **A game knows nothing about other games.** What two games need goes into a shared file.
5. **Everybody can lose the connection at any moment.** A locked phone must not stop the game, and coming back must show the right view.
6. **It works without internet and without a build step.** Plain JavaScript modules. No CDN, no external fonts or images. A new library needs a yes from the person you work for.
7. **Game text is Bosnian, ijekavica, Latin script.** Names in the code and comments are Bosnian too, without diacritics in names. These pages are in English.
8. **It fits every group size** from `server/soba.js#NAJMANJE` to `server/soba.js#NAJVISE`, on the TV and on a small phone.

## Words in the code

| Word | Meaning |
|---|---|
| `soba` | The room: players, timer, current game |
| `mod` | One of the games |
| `korak` | The current step of a game |
| `stanje` | What the current game remembers. Also the type of the message that carries a view |
| `prikaz` | The view one device gets. `vrsta` is its kind |
| `igrac`, `ucesnici` | A player, and the ids of those who were there when the game began |
| `domacin` | The host: the first connected player |
| `ekran`, `telefon` | The big screen, the phone |
| `sadrzaj`, `paket` | Content, and the pack it comes from |
| `veza` | The connection, or whether a player has one |
| `boduj`, `bodovi` | Give points, points |

## How it fits together

```
phone ─ message ─> server/index.js ─> Soba.primi ─> the game's primi ─ changes ─> stanje
timer, skip, everybody done ─> Soba.dalje ─> the game's istekloVrijeme ─> next korak
every change ─> prikazEkran for the TV, prikazIgrac for each phone ─> PRIKAZI[vrsta] draws it
```

| File | The one thing it owns |
|---|---|
| `server/index.js` | Web server, connections, who may send what |
| `server/soba.js` | The room: players, host, timer, start and end of a game |
| `server/modovi/` | One file for each game: its steps, rules and points |
| `server/sadrzaj/` | One file for each game: its questions and words |
| `server/crtez.js` | Checking strokes |
| `server/proba.js` | The test mode: computer players, only loaded with `--test` |
| `server/imena.js` | Recordings of players' names, from the voice program or the robot |
| `server/pitanja.js` | Asking Claude for questions about a topic |
| `server/robot.js` | The robot voice |
| `server/pomocno.js` | Shuffling, cleaning text, safe key lookup |
| `public/ekran/` | The big screen |
| `public/telefon/` | The phone |
| `public/zajednicko/` | What both share: colours, fonts, connection, drawing, sound, avatars, names of the games |
| `test/pravila.test.js` | Rules and secrets of the room and the games |
| `test/partija.test.js` | Whole games over a real connection with simulated players |
| `test/sadrzaj.test.js` | The content packs are complete |

## Run and check

```
npm install                                  once
npm start                                    prints the addresses of the big screen and the phones
node server/index.js --test fajront          opens one player who is already in that game with computer players
node --test                                  after every change in the code
node .claude/skills/gida-docs/check.mjs      after every change in these pages, or a new game
```

Use `node --test` and not `npm test`: that script passes Node a folder, which Node 22 refuses.
