---
name: gida-docs
description: How to update the docs of Gida - AGENTS.md, the pages in docs/ and the skills. Use after adding or changing a game, a step, points, a file or a rule in Gida, when a page turns out to be wrong or missing something, when somebody corrects you and it should be remembered, and before adding, splitting, moving or renaming a page.
---

# Updating the docs

The docs are a tree of small pages. An agent reads `AGENTS.md`, walks down the map by the descriptions, and stops when it knows enough. A change is good when that walk still works: the agent finds the page, and finds nothing on it that belongs to another task.

## Where a fact goes

1. Say the fact in one line.
2. Does every task need it? `AGENTS.md`. This is rare.
3. Is it about how to work, not how Gida works? The skill `gida`. About these docs? This skill.
4. Otherwise start at the top of the map and take the child whose description covers it. Repeat. Stop at the lowest page that still covers all of it.
5. Search all pages for it first. When it is already there, change it there. One fact has one home, and other pages point to it.

A fact about one game goes on that game's page, even when it was found while fixing something else. When it holds for two games it goes on the page above or on the shared page, and leaves both.

## After a change in the code

| Changed | Update |
|---|---|
| Steps, points or secrets of a game | Its page |
| What the room asks of every game, or a new place to register one | `docs/games.md` |
| A new game | Its page, its line in the map, `status: planned` removed once it can be played |
| A game removed or renamed | Its page, the map, and every page that names it |
| A new shared file | The table of files in `AGENTS.md` and the page of its topic |
| A limit that is written in two places | The gotcha that says so |

Nothing to update is a fine result. Do not write that something was changed: that is in git.

## The tree

- One split question for each parent, written as `split:`. The children are its answers and never overlap. The top of the map asks: what are you changing?
- The description says what is in, and what is out when it could be confused with another page. It has to be enough to choose by.
- The description on the page and the line in the map are the same text.
- A page is made when a kind of task has its own rules or gotchas. Less than that is a line on its parent.
- Pages that are always read together are one page. A page where most tasks need only half of it is two.
- Split by moving the text. Do not rewrite it on the way, or rules get lost.

## The page of a game

The file is `docs/games/<id>.md`, with the id from the code. Always in this shape:

- `description:` one line. `code:` its file. `also read:` a shared page it cannot do without, if there is one.
- `## Steps`: each step by its name in the code, what happens, and what ends it early or skips it.
- `## Points`: who is paid for what, and the function that does it.
- `## Secret`: what must not be known, by whom, until when.
- `## Gotchas`: one line each. What a careful reader of the code would still get wrong.

A game without code has `status: planned` in place of `code:`, and is free in its headings: what is decided, what it meets in the existing code, what is open. Only what a person decided counts as decided. An idea of an agent is open or stays out.

## Writing

- Before each line: is it still true after somebody adds a game, a question or a player? If not, leave it out.
- No numbers that are in the code: seconds, points, limits, how many of something. Name the constant or function that holds it.
- Point to code as `path#name`, such as `server/soba.js#NAJVISE`. Never by line number. The check finds names that no longer exist.
- Write the reason when the code cannot show it. Do not retell what the code says plainly.
- Only what you saw in the code or tried. No guesses, no "probably".
- No history, no dates, nobody's name, no paths outside this repo, no secrets. The repo is public.
- Plain English, short sentences. Game text and names from the code stay Bosnian.

## When somebody corrects you

Fix the thing, then ask what general rule was broken, and write that on the page where the next agent would have needed it. Leave out the case it came from. One remark about one screen is not yet a rule for all of them.

## Ask first

- The fact fits no page, or fits two.
- A page directly under the top would be added, removed or renamed.
- A split question would change.
- A rule in `AGENTS.md` would be added, weakened or removed.
- The docs and the code disagree and you cannot tell which one is meant.

## Check

```
node .claude/skills/gida-docs/check.mjs
```

It fails when the map and the files differ, a description differs from its line in the map, a parent has no split question, a game has no page, a page of a game lacks a heading, or a path or name in the text does not exist. A change is done when it prints `OK`.

It cannot judge meaning. So take two real tasks, one that the change is about and one that it is not. Walk the map by descriptions only. The first must land on the page you changed, and the second must not need it.
