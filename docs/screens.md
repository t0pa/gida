# screens

- description: How the big screen and the phones draw what the server sends, their look and sound. Excludes what a game sends.

Both devices work the same way. A message `stanje` comes in, and `PRIKAZI[prikaz.vrsta]` returns the elements for the middle of the page. The big screen is `public/ekran/ekran.js`, the phone is `public/telefon/telefon.js`.

Elements are made with `public/zajednicko/dom.js#h`: `h('div.klasa', { onclick }, 'tekst', dijete)`. Text always goes in as text. The `svg` property takes markup and is only for our own drawings, never for anything a player wrote.

## A new view

1. Add a function under its `vrsta` on the device that gets it.
2. On the phone, a view with little on it is centred when its `vrsta` is in `public/telefon/telefon.js#SREDINA`.
3. On the TV, the header shows a counter from the fields `runda` and `rundi`, or `redni` and `ukupno`.
4. Use what is there first: `cekaj` for waiting, `ishod` for points and a line of text, `glas` for picking a player, and `pisanje` for a text field with a counter.

## When it redraws

- The middle is rebuilt only when the view or the step changes. A rebuild throws away what somebody is typing, so a view with a field must not carry anything that changes while others play.
- When the same view can come twice in a row, give it `runda` or `redni`, or the second one keeps the state of the first.
- The clock runs by itself in elements with `data-sat`. Do not send the remaining time in a view.

## Look

- Colours and fonts are in `public/zajednicko/stil.css`. Shrikhand is for headings, Sofia Sans for everything else. Each game has its own background colour, the rest of the palette is shared.
- The TV is sized in `rem`, which grows with the window, and nothing scrolls. It is read from a sofa: few words, large.
- Lists of players or answers have a tighter layout for big groups, the classes `puno` and `krcato`.
- The avatars and Gida are drawn in `public/zajednicko/likovi.js`. There are as many avatars as places in the room.
- Animations stop for people who asked their device for less motion. Drawings then appear at once.

## Sound

All sound comes from one place: the newest big screen open on the computer that runs the server. `server/index.js` marks it with `zvuk`, so phones and other screens never overlap it. Effects are synthesised by `public/zajednicko/zvuk.js`. Recordings of a narrator are played by `public/zajednicko/glas.js`, from the fields `glas` and `snimci` of the message, and only "Fajront" has them. A step with a recording plays no effect. The deaths in "Fajront" have no sound. A browser stays silent until somebody clicks or presses a key on that page. A step that reveals something plays its own sound when its name is in the list in `public/ekran/ekran.js`, at the end of the file.

## Gotchas

- The security header blocks inline styles, inline scripts and anything from another address. Set a style from code on the element, `e.style`.
- The page is served over plain HTTP. Browser features that need HTTPS do not work on the phones.
- That includes the one that keeps the screen on, so `public/zajednicko/budan.js` plays a silent black video from the first touch. A phone that locks at night would miss its turn.
- The host has the same controls on the TV and in the menu on the phone. A new control goes on both.
