# content

- description: Questions, words, topics and the two packs. Excludes text on buttons and instructions, which is on screens and games.

Each file in `server/sadrzaj/` belongs to the game of the same name and exports an object with two packs: `porodicno` for families and `odrasli` for 18+.

| File | One entry is |
|---|---|
| `server/sadrzaj/selo.js` | A question whose answer is one of the players: "Ko bi..." |
| `server/sadrzaj/zacini.js` | A situation to answer. Also `rezervneRijeci`, words for a pot that is not full, shared by both packs |
| `server/sadrzaj/majstor.js` | Four similar tasks. Any of them can be the one to draw, the others are decoys |
| `server/sadrzaj/uljez.js` | The word, the hint for the intruder, and other names that also count as right |
| `server/sadrzaj/sklepaj.js` | A topic for all figures of a round |
| `server/sadrzaj/dvadeset.js` | A question of general knowledge with its only answer, used when there are no questions about the topic. Both packs use the same list |
| `server/sadrzaj/kosamja.js` | A character everybody knows. Both packs use the same list |

## Writing

- Ijekavica, Latin script, with diacritics.
- Things everybody in a Balkan living room knows. It should be funny when read out loud from a TV.
- A family question must be fine with children and grandparents in the room.
- A hint in `uljez` is wide enough to bluff with and does not give the word away.
- Decoys in `majstor` are close enough to be mistaken for the task when drawn badly.

## Gotchas

- `test/sadrzaj.test.js` fixes how many entries most lists have and that none repeats. Adding an entry means replacing one or raising that number for both packs.
- `Soba.izvuci` does not repeat an entry until the pack is used up or the server stops. It remembers entries by their place in the list, so it needs the original list and not a copy with other objects.
- `rezervneRijeci` has to be enough for a full room that puts nothing in the pot, for all rounds.
