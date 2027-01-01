# drawing

- description: Paper, strokes, tools and replaying a drawing. Excludes who draws what, which is on the game's page.

A drawing is a list of strokes, never a picture. The phone sends each stroke when the finger lifts, the server checks and keeps it, and each device draws the list itself.

## A stroke

`{ a, b, d, t }`:

- `a`: the tool, `kanta`, `kocka`, `krug` or `trougao`. Without it the stroke is a free line. The eraser is a white line.
- `b`: the colour, its place in `public/zajednicko/crtez.js#BOJE_OLOVKE`.
- `d`: the thickness.
- `t`: whole numbers x, y, x, y. The paper is always 1000 wide, whatever the screen.

## Where it is

- `server/crtez.js#ocistiPotez` checks a stroke, `server/crtez.js#dodajPotez` adds it within the limits.
- `public/zajednicko/crtez.js#potez` draws one stroke, `public/zajednicko/crtez.js#odigraj` replays a drawing, `public/zajednicko/crtez.js#figura` draws a whole figure from `sklepaj`.
- `public/telefon/telefon.js#crtanje` is the paper on the phone, with tools, undo and handing in.

## In a game

The messages are `potez`, `ponisti` and `gotovo`. For the first two `primi` returns `false`: the phone has already drawn it, and nobody else needs a new view. The view begins with `crtaj`, which gives the phone its drawing layout, and carries `potezi`, so the drawing is there again after a lost connection.

## Gotchas

- Limits and the number of colours are written on the server and in the browser: `server/crtez.js` and `public/zajednicko/crtez.js`. Change both.
- A new tool needs its number of coordinates in `server/crtez.js#DUZINA`, its drawing in `potez` and its button in `public/telefon/telefon.js#ALATI`.
- The bucket fills by pixels. It only looks the same everywhere because every paper has the same inner size, so never scale the canvas itself, only its CSS.
- The phone does not redraw when only `potezi`, `tudji` or `viri` change, or the paper would reset under the finger.
- When time runs out, the unfinished stroke is still sent, by `naKrajuVremena`.
- Fingers slide off the paper and come back, and Android sometimes forgets to report a lifted finger. Try a change on a real phone.
