# kosamja

- description: "Ko sam ja?": a player asks questions to find out who they are.
- code: `server/modovi/kosamja.js`

## Steps

1. `smisljanje`: everybody makes up a character for somebody else. `server/modovi/kosamja.js#dodijeli` makes the circle. Who does not manage gets one from the content.
2. `pitanja`: one player asks questions out loud. It ends with a confirmed guess, with "dalje", or when time runs out.
3. `otkrivanje`, then the next in line.

Who did not guess goes to the end of the line. It is an endless game: over when everybody has guessed or when the host ends it, and the points stay.

## Points

`server/modovi/kosamja.js#bodoviZaPogodak`: a guess pays a fixed part and more for the time left. The author of the character gets points too.

## Secret

The player whose turn it is never gets their own character, and the TV does not get it either, because they can see the TV. After a turn without a guess it stays secret, since they will be asked again.

## Gotchas

- The author confirms the guess. When the author is not connected, any other player can.
- Losing the connection does not cost a turn, because phones often lock in this game. Being removed does.
- Messages in `pitanja` carry `redni`, the number of the turn, so a late tap does not count for the next player.
- At the end everybody learns their character, through `naKraju`.
