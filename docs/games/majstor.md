# majstor

- description: "Majstor i šegrt": one starts a drawing, another finishes it, the rest guess.
- code: `server/modovi/majstor.js`
- also read: `docs/drawing.md`

## Steps

1. `majstor`: everybody starts a drawing of their own task.
2. `segrt`: everybody finishes the drawing of somebody else, without knowing the task.
3. `pogadjanje`: the TV replays one drawing, and all but its master pick one of the offered answers.
4. `otkrivanje`, then the next drawing. Empty drawings are skipped.

`server/modovi/majstor.js#parovi` pairs them in a circle: everybody is master once and apprentice once.

## Points

`server/modovi/majstor.js#bodujCrtez`: a right answer pays the one who guessed, the master and the apprentice.

## Secret

- The task, for the apprentice while drawing. They get the master's strokes and the master's name.
- Which answer is right, until `otkrivanje`. `test/pravila.test.js` checks both.

## Gotchas

- The apprentice also guesses, but is not paid twice for their own right answer.
- Any of the answers in a group can become the task, so each one has to be drawable.
