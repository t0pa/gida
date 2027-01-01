---
name: gida
description: Work on Gida, the Balkan party game with a TV and phones. Use for adding a new game to it, changing the rules, points or steps of a game, adding questions or words, changing the big screen, the phone, the drawing or the connection, for bugs in any of it, and for questions about how it works.
---

# Working on Gida

Read `AGENTS.md` first: the rules, the words used in the code and the map. This page is only how to work.

## Read only what the task needs

1. Say in one sentence what is being changed.
2. Walk down the map by its descriptions and open the page that covers it. For one game that is only its own page, and the pages it names under "also read".
3. Open another page when the work really reaches it. Never read all of them to be safe.

| Task | Pages after `AGENTS.md` |
|---|---|
| Change how points work in one game | that game |
| Make a new game | `docs/games.md`, then its own page, then `docs/screens.md` for its views |
| Add questions | `docs/content.md` |
| A button looks wrong on the phone | `docs/screens.md` |
| Players drop out | `docs/room.md` |

## Order of work

1. **Look at what is there.** `git status`, since somebody else may be working here, and then the closest existing game or view.
2. **Decide it in every state.** The lobby, the instructions, each step, pause, the end, a player who joins late, one who locks the phone, one who is removed, the smallest and the largest group, the TV and the phone.
3. **Build only what was asked for.** What players would see and nobody asked for is left out or asked about first.
4. **Change it in the file that owns it.** A game's rule goes in the game. No `if` about one game in shared code.
5. **Write the test with it.** Points as plain functions, secrets by looking through every view, and the whole game in `test/partija.test.js`.
6. **Run `node --test`.**
7. **Play it.** `npm start`, the big screen in one window and phones in others, each in its own browser profile, because the token is kept in the browser and a second window with the same one takes over the player. Look at the changed step on the TV and in the width of a phone. Drawing and touch need a real phone.
8. **Update the docs in the same change,** with `.claude/skills/gida-docs/SKILL.md`.
9. **Say what was tested and what was only read.**

## A new game

Before code, write its page with `status: planned`: the steps, what ends each one, points, and what is secret from whom. Those four are the game. Show it to the person you work for. Then follow "Adding a game" in `docs/games.md`.

## Text

- Bosnian, ijekavica, short and spoken. It talks to a friend: "Ubaci dvije riječi u lonac."
- An error says what to do: "Upiši nadimak."
- Avoid forms that need the gender of a player. Existing text writes "igrač: Ana" or talks to "ti".
- Numbers change the word: `public/zajednicko/dom.js#cvaraka` shows how.
