# fajront

- description: "Fajront": hidden roles, a killing every night and a vote every day. Excludes "Uljez".
- code: `server/modovi/fajront.js`

The name is a working title. The id appears wherever a game is registered, and in the folder `public/fajront/`.

## Steps

1. `garderoba`: everybody picks an outfit and takes a photo on their phone, and the TV shows them at the table. No role is sent yet. There is no instruction screen before it. Ends when all who are connected are done.
2. `uloga`: everybody sees their own 3D character dressed for the role, with the role under it. Ends when all are ready.
3. The night is a queue of steps, `server/modovi/fajront.js#noc`. The narrator says that everybody goes to sleep, then for each role in `BUDE_SE`: `prica` wakes it, `noc` is its pick, `prizor` is its scene, `prica` sends it back to sleep. The last `prica` wakes everybody. Civilians and the dead sleep all night.
4. `noc` ends when the called player picked, or after its time. `prizor` always lasts `public/fajront/animacije.js#UDAR`, and the kill stops at the strike, because the doctor may have saved the victim.
5. `jutro`: when somebody died, the victim sees the whole kill, and everybody else sees the body at the table and the ghost that rises. Otherwise it says that nobody died. It does not say whether the doctor saved somebody.
6. `otkrice`, only when the host chose it before the start: the same death goes on, and the role of the dead player is sent and shown.
7. `dan`: talking. Ends when all the living are ready to vote.
8. `glasanje`, then `osuda` with the votes. A tie or no votes: nobody dies. Otherwise `smrt`: the executioner comes and everybody watches, also with `otkrice`. Then the next night.
9. `pobjeda`: all roles.

`server/modovi/fajront.js#pobjednik` decides the end. The town wins when the devil is dead or removed, and the devil wins with one other player left alive. It is asked before every night and day, and when a player is removed.

## Points

Everybody on the winning side gets the same, also the dead ones, `server/modovi/fajront.js#pobjeda`.

## Roles and their scenes

`public/fajront/uloge.js#ULOGE` holds one object for each role: name, question and `animacije`. The server and the browser read the same file. `noc` is what the role sees at night, `sebe` when they picked themselves, `jutro` what the target sees in the morning.

A scene is an object of keyframes in `public/fajront/animacije.js`, and the format is explained at its top. Places are measured from the chair of the target, so one scene works for every chair. To add one, write the object and put it in the role. `test/pravila.test.js` checks its shape.

## Outfits

In the step `garderoba`, `public/fajront/garderoba.js` lets a player pick one of eight cuts, a hat and a colour from pictures of their own character. The pictures are drawn one per frame by the same code that draws the game. The choices are listed in `public/fajront/odijela.js`. `server/soba.js` checks the pick, keeps it as `odijelo` of the player, gives everybody a random free one on joining, and refuses one that somebody else wears. The phone remembers the last pick and sends it after joining a new room.

- A body is `tijelo_<cut>.bin.gz`, without a head, and a hat is `sesir_<hat>.bin.gz`. They are exported in marker colours, which `public/fajront/odijela.js#sasij` paints and joins into one mesh. A new colour is only an entry in `BOJE`, a new hat needs a model too.
- The devil, the doctor and the cop have their own models, `tijelo_<role>.bin.gz`, and show their costume only when the role may be seen.

## Narrator

`server/modovi/fajront.js#REPLIKE` lists every fixed line. Its recording is `public/fajront/glas/<name>.mp3`, and more versions are `<name>-2.mp3` and so on, picked at random. `server/glas.js` reads the folder when a game begins and measures the recordings, so a step lasts at least as long as its line. A night line without a recording is a short pause. When the server starts it prints the lines without a recording and the files it does not recognise.

A new line is an entry in `REPLIKE` and its name as the last argument of `korak`. Only the big screen plays it, with `public/zajednicko/glas.js`. The phones stay silent and are not sent `glas` or `snimci`.

**Names.** When a player joins, `server/imena.js` asks the voice program `server/pripovjedac/pripovjedac.py` for the name. The name is spoken once, alone, and joined behind recorded beginnings: "Noćas je umro... Bakir." So it always stands last and in the nominative, and only the beginning needs the gender, `rod`, which the player picks with the nickname. The lines are `noc-smrt`, `presuda` and both `pobjeda-` lines. The general recording plays while a name is not ready, and the console says why a name failed.

- The big screen downloads the lines of every player, under addresses that say nothing. Otherwise the download would show who is next.
- The game never waits for the program. It gets one name at a time. If it crashes or hangs it is started again, a name that stopped it twice goes to the robot, and after six stops in a row that no name caused all names do. `test/imena.test.js` breaks it in all these ways.
- A finished name is used after 4 seconds, so that the big screen has downloaded it.
- The program runs on the processor only and says each name once.
- The program needs two folders in the root of the game, both outside git: `glas/` with the voice (`model/` and one `.pt` file) and `.venv/` with Python. `server/imena.js#naredbaZaGlas` finds them, and there is no setting and no path outside the game. The `README.md` has the setup. Spoken names are kept in `.imena/`, also not in git.
- Without `glas/`, or when the program does not work or fails on a name, `server/robot.js` says the name. It computes the sound letter by letter in plain JavaScript, so it works on every computer. The console says when the robot takes over and why.
- The host turns the model off and on with the `modelGlasa` message, in the lobby and during the game. Off stops the program. `modelGlasa` in the room is `null` when the computer has no model, and then there is no button.
- Every model keeps its names in its own folder inside `.imena/`, so a new model never speaks with the old voice.
- New fixed lines: the same program with `--replike` records those that have no file yet.

## Secret

- Whose turn it is by name. Everybody but the called player gets the view `spavaj`, a black screen, and `omotnica` hides the step and the remaining time from them.
- That a called role is dead. The narrator still calls it, and the step lasts a random time, unless the host chose to show the roles of the dead.
- Who the devil is, also from the victim. Without the choice `pokaziUbicu` the victim's view has `glumac: null` and the killer is drawn as a black figure.
- What a player picked at night: the scene is only in their own view.
- Roles, until `pobjeda`, or until `otkrice` for a dead player.
- What the cop learned: only on the cop's phone, at the end of the night scene, and from the next morning over the people at the table.

## Gotchas

- The TV and the phones draw the same tavern with WebGL2 and no library: `public/fajront/svijet.js` draws, `public/fajront/tijelo.js` poses a person, `public/fajront/scena.js` is the tavern, `public/fajront/prikazi.js` turns a view into it.
- The room, the outfits and the movements of every death are `.bin.gz` files exported from Blender. A death is recorded for each chair, and `public/fajront/smrti.json` says which exist, for how long, and from which second the role may be told. The server picks only from those, so the file and the recordings change together.
- `public/fajront/scena.js` draws about 60 times a second, on every Nth refresh of the screen, and a slow phone first loses sharpness and then half of the pictures. Anything that moves has to use `dt`.
- The execution is picked with the verdict and sent in `ucitaj`, so that devices download the recording before it starts.
- An upright phone shows about four people. Arrows appear when somebody is outside, and the camera turns to the person in `gledajU`.
- A death starts from the place the step has reached, so it survives a pause and a reload.
- Everybody has the same boxy head, `public/fajront/glava.js`, and only the picture on it differs. The points of its front are points of MediaPipe, so the eyes, nose and mouth of every photo land on the same corners. An expression moves those corners and the picture stretches with them.
- The picture is made once, on the phone that takes the photo, by `public/zajednicko/lice/lice.js#slikaGlave`. `public/fajront/svijet.js` lowers it to 32 shades of each colour. Without a photo it is one of eight made-up faces, `glava<lik>.jpg`, made by the same code. When `public/fajront/glava.js#naSlici` changes, make those eight again.
- In a whole night scene `sPogledom` in `public/fajront/scena.js` turns and raises the camera until no head stands between it and the target. Something else that gets in the way goes into `smeta` of that scene in `public/fajront/animacije.js`.
- The page puts the tavern back in on every message, and a CSS animation then starts again. Animate it from code, as `zatamni` in `public/fajront/scena.js` does.
- A hat flattens the top of the head, so that it does not stick out through the hat.
- A phone locked during the night is not skipped: its turn waits the full time, because the player unlocks it when called.
- Two players alive end the game, so a game with the fewest players can be over after one night and one vote.
