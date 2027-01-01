# uljez

- description: "Uljez": everybody knows the word except one, who only has a hint.
- code: `server/modovi/uljez.js`

## Steps

1. `prica`: everybody holds a finger on the card to see the word, and they talk in a circle. It ends early when all are ready to vote.
2. `glasanje`: vote who the intruder is.
3. `pogadjanje`: the intruder gets one try at the word. Skipped when the intruder is not connected.
4. `otkrivanje`, then the next round. `server/modovi/uljez.js#brojRundi` says how many.

## Points

`server/modovi/uljez.js#bodujUljeza`: a right vote pays the voter, escaping pays the intruder. An intruder who guesses the word takes the whole round, and the others get nothing.

The intruder is caught only when they alone have the most votes, `server/modovi/uljez.js#prebroj`.

## Secret

- Who the intruder is and what the word is, until `pogadjanje` and `otkrivanje`. The intruder's phone gets the hint and not the word.
- The hidden card looks the same on every phone, so nobody can see over a shoulder who the intruder is. It is `public/telefon/telefon.js#tajnaKarta`, and it hides itself when the finger lifts or the phone locks.

## Gotchas

- `server/modovi/uljez.js#istaRijec` ignores diacritics and the difference between ijekavica and ekavica, and forgives one typing mistake in longer words. `test/sadrzaj.test.js` checks that no word passes for another one in its pack.
- Removed players drop out of the circle when a round begins.
