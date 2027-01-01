# games

- description: What every game must provide, and every place a new game is registered. Excludes the rules of a single game.
- split: which game is it? One page for each file in `server/modovi/`, and one for each planned game.

A game is an object exported from its file in `server/modovi/`. The room calls it and it never calls the other games. Copy the closest existing game: `server/modovi/uljez.js` for talking and voting, `server/modovi/zacini.js` for writing, `server/modovi/majstor.js` for drawing.

## What a game provides

| Function | Called when | Does |
|---|---|---|
| `pocni(soba)` | The host starts it | Fills `soba.stanje`, which already holds `ucesnici`. The room then shows the instructions |
| `istekloVrijeme(soba)` | Time ran out, the host skipped, or everybody is done | Closes `soba.korak` and starts the next one with `soba.naKorak(name, seconds)`, or ends with `soba.kraj()`. The first call comes with the step `uputstvo` |
| `primi(soba, igrac, poruka)` | A participant sent a message | Returns a text to show that player as an error, `true` when it counted, anything false when nobody needs a new view |
| `gotovi(soba)` | Every view | Ids of players who are done with this step. Everybody sees these marks |
| `sviGotovi(soba)` | After every accepted message, and when somebody leaves | `true` ends the step early. Return `false` in steps that only show something |
| `prikazEkran(soba)` | Every change | The view of the big screen |
| `prikazIgrac(soba, igrac)` | Every change | The view of one phone |
| `naKraju(soba, id)` | The end, optional | A line beside that player in the final table |
| `najmanje` | Optional | The fewest players, when the game needs more than the room does |
| `beskrajna: true` | Optional | The host ends the game and the points stay |

From the room a game uses `soba.izvuci` for content that was not used yet, `soba.boduj` for points, `soba.aktivni` for participants who are connected, `soba.igrac` for a player by id, also a removed one, and `soba.rnd` for chance, so tests can repeat it.

## Adding a game

Choose one id, lowercase without diacritics. The same id is used everywhere.

1. `server/modovi/<id>.js`: the game.
2. `server/sadrzaj/<id>.js`: its content in both packs, if it has any. See `docs/content.md`.
3. `server/soba.js#MODOVI`: import it and add it.
4. `public/zajednicko/modovi.js#MODOVI`: name, short line, three instruction steps and a note. The order here is the order of the buttons. An endless game is also in `public/zajednicko/modovi.js#BESKRAJNE`.
5. `public/ekran/ekran.js#PRIKAZI` and `public/telefon/telefon.js#PRIKAZI`: a function for each new `vrsta`. See `docs/screens.md`.
6. Its colour, twice: `body[data-mod=<id>]` in `public/zajednicko/stil.css` and `.mod.<id>` in `public/ekran/ekran.css`.
7. `test/partija.test.js`: the id in the list of games, and an answer for each new `vrsta` in `test/partija.test.js#odgovor`. A step that only shows something goes into the list of steps the test skips.
8. `test/pravila.test.js`: its points, its secrets, and a player who leaves in the middle. `test/sadrzaj.test.js`: its content.
9. `README.md`: a row in the table of games. `CONTRIBUTING.md`: a line if it has content.
10. `docs/games/<id>.md` and its line in the map. See `.claude/skills/gida-docs/SKILL.md`.

## Gotchas

- All games share one list of `vrsta` names on each device. Reuse one only when the view is the same, as `glas` and `ishod` are.
- Points and rules are also told to players in `public/zajednicko/modovi.js` and `README.md`. Change them together with the code.
- Participants are fixed at the start. Who joins later waits for the next game.
- A removed player stays in `ucesnici`, but is gone from `soba.igraci`. A turn order has to skip them.
- A player id from a phone is only valid when it is in the list you offered. Look up other keys from a phone with `server/pomocno.js#imaKljuc`.
- While the game is paused the room drops all messages to the game.
- A choice before the start, like the direction in `sklepaj`, passes through `Soba.upravljaj` and has a dialog on both devices, listed in `PITAJ`.
- The lobby on the TV has a fixed grid. After adding a game, look whether all buttons still fit.
