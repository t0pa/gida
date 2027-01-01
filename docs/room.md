# room

- description: Joining, the host, timers, pause, connection, photos and serving files. Excludes the steps inside a game.

`server/soba.js` is the room and knows nothing about connections. `server/index.js` connects it to browsers. One server has one room, and everything is in memory: stopping the server forgets it.

## Joining and coming back

- A player joins with the code, a nickname and `rod` (`m` or `z`, for the narrator) and gets a token, which the phone keeps. With the token they come back into the same place with the same points.
- A token opened in a second window takes over, and the first window is told so.
- `veza` says whether a player is connected. Phones that lock often do not close the connection, so the server pings them.
- Removed players leave `igraci` and stay in `arhiva`, so earlier results still have a name.

## The host

The first connected player is the host, so it moves on when they leave. A big screen opened on the computer that runs the server has the same power, and one opened on another device can only watch. All controls are in `Soba.upravljaj`.

## Phases and time

`faza` is `lobi`, `igra` or `kraj`. Inside a game, `Soba.naKorak` sets the step and its seconds, and `Soba.dalje` ends it. Pause keeps the remaining time. A game never sets its own timers.

## Messages

- From a browser: `ekran`, `udji`, `upravljaj`, `slika`, `obuci`, and whatever the current game accepts.
- To a browser: `stanje` with the view, `dobrodosao`, `greska`, `izbacen`, `zamijenjen`.
- The server leaves out a view that has not changed, and `public/zajednicko/veza.js` puts the last one back. Code that reads messages without it, such as a test, has to do the same.

## Photos

The phone finds the face with MediaPipe Face Landmarker, which is in `public/zajednicko/lice/` with its licence, about 7 MB loaded with the first photo. It needs no internet and the photo leaves the phone only for our server. Without a face, or with one turned to the side, the phone asks for another picture. The phone sends two small JPEGs without the location: a square round the face for the avatar, and the picture for the 3D head. `server/soba.js#procitajSliku` checks both, and one without the other is refused. It is kept in memory and served under a random name. `izgled` of a player is a number for an avatar and a text for a photo.

## Serving files

- Only `public/` is served, and only the types in `server/index.js#TIPOVI`. A new kind of file, such as a recording or a model, has to be added there.
- Files ending in `.gz` are sent with `Content-Encoding: gzip`, so the browser unpacks them.
- `server/index.js#ZAGLAVLJA` allows only our own address.
- A message from a browser has a size limit, `maxPayload`. Larger ones close the connection.
- Only pages from this server may open a connection. That check stops other websites from reaching into the home network.

## Test mode

`server/index.js` started with `--test` uses the fixed code `server/proba.js#KOD` and opens one player who joins from the link without the form. Computer players follow and the game named after the flag starts by itself (`--test uljez`, without a name it is "Fajront"). They only know how to play "Fajront". A new `vrsta` that needs an answer goes into `server/proba.js#potez`.

## Gotchas

- A computer with virtual networks or a VPN has several addresses. `server/index.js#kucneAdrese` guesses the right one, and the host can switch.
- When the port is taken the server tries the next ones, so read the address it prints.
- On a phone the address has no HTTPS, see `docs/screens.md`.
