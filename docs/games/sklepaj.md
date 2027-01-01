# sklepaj

- description: "Sklepaj ga": three players draw one figure without seeing each other's part.
- code: `server/modovi/sklepaj.js`
- also read: `docs/drawing.md`

## Steps

1. `glava`, `trup`, `noge`: everybody draws one part of a different figure. The host can turn the order around, then it begins with `noge`.
2. `kumovanje`: the godparent of each figure gives it a name.
3. `izlozba`: the TV shows the figures one by one.
4. `glasanje`: everybody votes for a figure.
5. `rezultat`, then the next round, up to `server/modovi/sklepaj.js#RUNDI`.

`server/modovi/sklepaj.js#podjela` decides who does what. The second round goes around the circle the other way, so nobody continues the same person twice.

## Points

`server/modovi/sklepaj.js#bodujLika`: each vote pays everybody who drew the figure, and the godparent more.

## Secret

The next one drawing gets only the edge of the part before, never its strokes. The phone that drew it makes that edge as a picture, `public/zajednicko/crtez.js#uzmiRub`, and the server checks its form with `server/modovi/sklepaj.js#ispravanRub`.

## Gotchas

- With three players the one who drew the head is also the godparent.
- The godparent cannot vote for their own figure.
- A part cannot be handed in during the first seconds, `predajaPoslije` in the room, because of accidental touches. Tests set it to 0.
- The size of a part is `server/modovi/sklepaj.js#VISINA`, and the whole figure is `public/zajednicko/crtez.js#VISINA_LIKA`. They change together, and so do the edge size in `public/zajednicko/crtez.js#RUB` and in `ispravanRub`.
