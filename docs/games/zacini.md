# zacini

- description: "Začini!": answer a situation using somebody else's word.
- code: `server/modovi/zacini.js`

## Steps

1. `lonac`: everybody puts two words in the pot, once for the whole game. Missing words come from `server/sadrzaj/zacini.js#rezervneRijeci`.
2. `pisanje`: answer the situation and use the word you were dealt.
3. `glasanje`: everybody splits their čvarci between the answers of others.
4. `rezultat`, then the next round, up to `server/modovi/zacini.js#RUNDI`.

## Points

`server/modovi/zacini.js#bodujRundu`: each čvarak pays, the best answer gets a bonus, and the last round counts double.

## Secret

Who wrote which answer, until `rezultat`. During the vote the views carry the answer and its number, without the author.

## Gotchas

- `server/modovi/zacini.js#podijeliRijeci` gives a word somebody else put in whenever it can.
- Only the phone checks whether the word is in the answer, and it warns once and then lets it through, because of grammatical cases. The server does not check.
- All čvarci have to be given out, and none to yourself.
- With fewer than two answers the vote is skipped.
