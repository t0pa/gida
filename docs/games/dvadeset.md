# dvadeset

- description: "20 u 2": a model writes questions about a player's topic, and the host judges the spoken answers.
- code: `server/modovi/dvadeset.js`

## Steps

1. `teme`: everybody except the host writes a topic and picks one or more difficulties. Ends when all have. The questions are ordered at once, so they are usually ready before the first turn.
2. `najava`: who is next and the topic. The host starts the clock once the questions are ready. When time runs out it starts by itself. Whoever has questions ready goes first.
3. `pitanja`: one question at a time, answered out loud. Ends with the last question or when time runs out.
4. `rezultat`: the questions with their answers, then the next in line.

The host at the start runs the quiz and has no turn.

## Points

One for each right answer, added in `istekloVrijeme`. The host decides what counts as right.

## Secret

The answer goes only to the phone of `server/modovi/dvadeset.js#voditelj`, until `rezultat`. The next question is not sent to anyone early.

## Questions

`server/pitanja.js#napraviPisca` runs the Claude Code program of the computer, which is already signed in, so the game needs no key. The room gets it as `pisiPitanja`, and tests start the server without it, so they never call a model.

- The topic is text from a phone. It goes through stdin and never into the command, and the program runs without tools. What comes back is checked in `server/pitanja.js#procitajPitanja`.
- The questions are split evenly over the chosen difficulties by `server/pitanja.js#raspodjela` and go from easy to hard. The names are in `public/zajednicko/modovi.js#TEZINE`, what each one means to the model in `server/pitanja.js#OPIS`.
- When it fails, or a player has no topic, the questions come from `server/sadrzaj/dvadeset.js`, which has no difficulties.
- A cheaper model was tried. It got facts wrong and gave answers away inside the questions.

## Gotchas

- When the host leaves, the next connected player judges, but never the one whose turn it is.
- A locked phone does not end a turn, because answers are spoken. Being removed does.
- `redni` counts through the whole game, so a double tap does not judge the next question too.
