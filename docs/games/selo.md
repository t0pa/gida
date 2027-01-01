# selo

- description: "Selo priča": vote who would do it, hear the defence, pass judgement.
- code: `server/modovi/selo.js`

## Steps

1. `pitanja`: everybody may write their own questions about the group. Empty ones are filled from the content.
2. `glasanje`: vote who would do it. Without any vote the round is over.
3. `odbrana`: the accused writes one sentence. It ends early when they lose the connection during it.
4. `presuda`: all others decide, free or guilty.
5. `ishod`, then the next question. `server/modovi/selo.js#brojRundi` says how many.

## Points

Set in `istekloVrijeme`: an accused who goes free is paid. When they are guilty, everybody who accused them is paid.

## Secret

Who voted for whom is not in any view. The TV shows only how many votes each one got. After a guilty verdict the points still give the accusers away.

## Gotchas

- A tie in the vote is decided by chance, `server/modovi/selo.js#izaberiOptuzenog`.
- A tie in the judgement frees the accused, but no votes at all do not, `server/modovi/selo.js#presudi`.
- Written questions are mixed with the others and shown without their author.
