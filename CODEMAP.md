# Word Games: map of the code

Read this first in any chat that changes the site. It replaces the old "HOW TO ADD A NEW GAME"
comment at the top of the single-file version (split up on 6 Dec 2026).

## How the site works
- Plain HTML, CSS and JavaScript on GitHub Pages (`markjpgunter-boop.github.io/word-games`). No build step:
  the files in this repo are exactly what the iPad loads.
- Mark plays it on the school iPad (Home Screen shortcut), shown on the classroom TV. He judges; the iPad never listens.
- `index.html` = the page's HTML, the list of style files, the `BUILD` line and the list of script files.

## Folders
| Path | What |
|---|---|
| `index.html` | HTML of every screen, `<link>` list (css), `BUILD`, `<script>` list (js) |
| `css/` | one file per part of the site (table below) |
| `js/lib/` | third-party code (QR codes) |
| `js/core/` | the shared app: library, editor, hub, runner, sound, storage, homework, start-up |
| `js/games/` | one file per game (or per small family of games) |
| `pics/<game>/` | pictures used by the code (menu art, maps, scenes, characters). Never put base64 pictures in the code. |
| `voices/` | ElevenLabs MP3s (`CK_VOICE_FILES`, `VOICE_FILES`) |
| `sounds/tug/`, `sounds/balloon/` | Tug of war's and Balloon pop's ElevenLabs effects and music, played by `TugAudio` / `BalAudio` (`makeGameAudio`) |
| `sounds/pegdrop/`, `sounds/marble/` | Peg drop's and Marble race's ElevenLabs effects and music, played by `PegAudio` / `RaceAudio` (`makeGameAudio`) |
| `sounds/quiz/` | Game show quiz's sounds and music (`QuizAudio`); the host's lines are `quizhost|…` in voices/lines.json |
| `sounds/boss/` | Boss battle's ElevenLabs sound effects and music (`music-….mp3`), played by `BossAudio` |
| `fonts/` | self-hosted fonts (Lilita One, Andika) |
| `*.json` + `packs.json` | word-set packs (big; their word pictures are base64 inside the JSON) |
| `eiken.html` | separate Eiken page (older Eiken Quiz, its own question files) |
| `eiken/` | Eiken question banks for Treasure hunt: `eiken-5.json`, `eiken-4.json`, `eiken-3.json` (original questions in the Eiken format, reading texts too; format in `js/games/eiken-kit.js`), and Claude's own word lists `words-5.json`, `words-4.json`, `words-3.json` (topics → words new at each grade; not used by a game yet). `pics.json` = Eiken words that have a clear picture in a class set (grade → [Eiken word, topic, set title, word in that set]), used by the game squares and breaks. No BUILD needed to change them: the game fetches them fresh (and keeps a copy in localStorage) |
| `version.json` | newest BUILD, read by the update bar |
| `tools/bump_build.py` | sets a new BUILD everywhere (see Publishing) |

## The two rules about order
1. **Scripts run in the order listed in `index.html`**, as classic scripts sharing one global scope, the same order
   as the old single file. A file may use anything declared in the files above it. Code that runs *while a file
   loads* (top-level code, `(() => { … })()`, `Games.register(...)` arguments, `forEach` at top level) must not use
   a name declared only in a later file: functions are not hoisted across files. Code inside functions that run
   later (game `init`/`start`, event handlers) can use anything.
2. **Styles apply in the order listed**: a later file wins over an earlier one with the same selector.
   `design-pass.css` deliberately overrides the older styles; put new styles after it.

## Adding a game
1. New file `js/games/<name>.js` starting with `'use strict';` that calls `Games.register({...})`, usually as
   `Games.register((() => { let c, st; … return { id, name, … }; })());`
2. Add `<script src="js/games/<name>.js?v=BUILD">` just before `js/core/art.js` in `index.html`.
3. Styles: new file `css/<name>.css`, linked after `presentation-magic.css`.
4. Put its id in a hub group in `HUB_GROUPS` (`js/core/hub.js`). GrapeSEED unit games use `gsFrom: n`.
5. Menu picture: file in `pics/game-art/<id>.webp`, entry in `GAME_ART` (`js/core/art.js`).

`Games.register` fields: `id, name, icon, blurb` (hub text) · `minItems` · `usable(item)` · `options: [{key, label,
choices: [[value, label], …], def, show}]` (optional `show(go)`: the option appears in the hub panel only when it
returns true, e.g. options for one game mode; the panel redraws when any option changes; `more: true` = the option waits behind "More options") · `allItems` · `teamTricks: false` (no double points or secret scores: for games whose score is a board, a race or a rope; the tricks live in `makeTeams().round(i, n)`, called by `ctx.progress`, settings `O.teamDouble` / `O.teamHide`) · `noTimer` · `noScore` · `listAnswered` · `gsFrom` ·
`hubExtra(set, rerender)` · `init(ctx)` (build the DOM in `ctx.stage`) · `start()` · `destroy()` · `print(p)`
(optional, returns `{sheet, key, instruction}`).

`ctx` helpers: `ctx.set`, `ctx.items` (filtered, shuffled, limited), `ctx.pool` (all valid items),
`ctx.g` (this game's options), `ctx.stage`, `ctx.word(item)`, `ctx.size()` → `{W, H, su}`, `ctx.onResize(fn)`,
`ctx.later(fn, ms)`, `ctx.loop(fn(dt))` (both cancelled for you), `ctx.addScore(n)`, `ctx.progress(i, n)`,
`ctx.record(item, correct, note)`, `ctx.sfx(name)`, `ctx.say(item)`, `ctx.canSpeak`, `ctx.advance(fn)`,
`ctx.stopClock()` (the last answer is in: an ending animation doesn't count and can't be cut off by the timer), `ctx.finish()`, `ctx.teams(n, opt)` (shared team scoreboard; ends on the team winner screen).
Shared helpers: `makeQuestion`, `pickItems`, `questionPrompt`, `fitBox` (`js/core/team-quiz-helpers.js`),
`pickOptions` (`js/core/pick-options.js`), `h()` DOM builder and `$()` (`js/core/utilities.js`).

## Publishing a change
1. Edit the files. Test locally if it's more than a small change: `python3 -m http.server` in the repo, then a
   headless browser; `Runner.start('<game id>', APP.sets.find(s => s.title === '…'))` starts a game directly.
2. `python3 tools/bump_build.py` (new BUILD in `index.html`, every `?v=`, and `version.json`). Without it, the iPad
   isn't offered the update and may keep old copies of the files.
3. Commit and push to `main`. GitHub Pages publishes in a minute or two; check `version.json` on the live site.
A pack-only change (word sets) needs no BUILD: bump the pack's `version` in `packs.json` instead.

## Where everything is
### Styles (`css/`, in load order)
| File | What |
|---|---|
| `css/base.css` | themes, base, buttons, library, today's lesson, editor, hub, game shell |
| `css/image-quiz.css` | Image quiz |
| `css/anagram.css` | Anagram |
| `css/sentence-builder.css` | Sentence builder |
| `css/scene-games.css` | Cafe counter, This or that, A or some, Ch or sh |
| `css/chunk-kit.css` | GrapeSEED chunk games: corner buttons, hand-over |
| `css/pull-the-carrot.css` | Pull the carrot |
| `css/lost-property.css` | Lost property |
| `css/robot-birthday.css` | Silly robot, Birthday table |
| `css/weather-window.css` | Weather window |
| `css/wheres-the-ant.css` | Where's the ant? |
| `css/colour-classroom.css` | Colour the classroom |
| `css/balloon-pop.css` | Balloon pop |
| `css/end-modal-shared.css` | end screen, modal and toast, shared team/question parts |
| `css/spin-the-wheel.css` | Spin the wheel |
| `css/game-show.css` | Game show quiz |
| `css/open-the-box.css` | Open the box |
| `css/tug-of-war.css` | Tug of war |
| `css/jeopardy.css` | Jeopardy board |
| `css/treasure-hunt.css` | Treasure hunt |
| `css/watch-and-memorise.css` | Watch and memorise |
| `css/print.css` | A4 worksheets |
| `css/missing-flash-pairs.css` | What's missing, Quick flash, Memory pairs |
| `css/peek-mystery-shadow-dip.css` | Stop the squares (`sq-…`, id `peek`), Mystery box, Shadow match, Lucky dip |
| `css/hide-and-seek-listen.css` | Hide and seek, Listen and tap |
| `css/sorting-odd-one-out.css` | Sorting, Odd one out |
| `css/spelling-test.css` | Spelling test |
| `css/homework.css` | Homework link and pupil start screen |
| `css/design-pass.css` | Design pass (Dec 2026): fonts, buttons, drawer; overrides the older styles |
| `css/presentation-magic.css` | Presentation and Magic cards |
| `css/spotlight.css` | Spotlight |
| `css/noughts-crosses.css` | Noughts & Crosses |
| `css/hungry-crocodile.css` | Hungry Crocodile |
| `css/spinner-snap.css` | Spinner Snap |
| `css/blurry-picture.css` | Blurry picture |
| `css/name-picker.css` | Name picker (Treasure hunt) |
| `css/secret-guess.css` | Secret guess + The owl |
| `css/beehive-count.css` | Beehive count |
| `css/race-day.css` | Race day |
| `css/guess-blur.css` | Guess who + Sound clue |
| `css/why-because.css` | Why? Because! |
| `css/magic-eyes.css` | Magic eyes |
| `css/peg-drop.css` | Peg drop, the hamster podium (`.ham-…`), the scene and pill that Marble race shares (`.pd-box`, `.pd-msg`), and the question card `.pd-q` / `.pd-card` that many team games use |
| `css/spot-it.css` | Spot it |
| `css/story-dice.css` | Story dice |
| `css/penalty.css` | Penalty shootout |
| `css/baseball.css` | Baseball |
| `css/snakes-ladders.css` | Snakes and ladders |
| `css/bingo.css` | Bingo (caller screen, card check, printed cards in @media print) |
| `css/snow-dig.css` | Snow dig |
| `css/team-letters.css` | Team letters (balloons, word slots; keys reuse `.hc-key`) |
| `css/hoops.css` | Shot choice court + Hoops |
| `css/boxes.css` | Boxes (dots and boxes) |
| `css/marble-race.css` | Marble race |
| `css/claw-machine.css` | Claw machine |
| `css/lava-tower.css` | Lava tower |
| `css/pyramid-climb.css` | Pyramid climb |
| `css/kingdoms.css` | Kingdoms |
| `css/tower-stack.css` | Tallest tower |
| `css/robot-run.css` | Robot run |
| `css/secret-card.css` | Secret card (screen + printed cards) |
| `css/four-in-a-row.css` | Four in a row (question card uses .pd-q from peg-drop.css) |
| `css/eiken-challenges.css` | Treasure hunt's Eiken challenges (Missing word stones, Talk bubbles, Rope bridge, Reading: notice/email/story frames, highlights, printed reading sheets), countdown, star squares, team grade badges, printed number cards |
| `css/eiken-listen.css` | Eiken listening: parrots on the perch, the tent, the picture frame, sound waves (`el-…`, card classes `elc-…`) |
| `css/th-breaks.css` | Treasure hunt's game squares and breaks (`gm-…` classes), the gold token on the map, karaoke song list |
| `css/boss-battle.css` | Boss battle (`bb-…` classes; `bb-tm` = team games, less height); loads last |

### Scripts (`js/`, in load order)
| File | What |
|---|---|
| `js/lib/qrcode.js` | QR code library (MIT) |
| `js/core/utilities.js` | utilities, item and set helpers |
| `js/core/options.js` | settings (`O`, saved in localStorage), `gopt()` game options, `applyTheme()` |
| `js/core/sound-speech.js` | sound effects, iPad voice |
| `js/core/game-fx.js` | (10 Dec 2026) `makeGameAudio(dir, loops)` = recorded effects + looping music for a game (`play`, `music`, `mix` full/soft/low, `open`, `close`); `makeParticles(box)` = confetti, scraps, mud, stars, fireworks on a canvas. Use both for the next games that get a new look |
| `js/core/hamsters.js` | (10 Dec 2026; loaded just before peg-drop.js) the four team hamsters (`HAM_ART`, `pics/hamster/<colour>-<pose>.webp`): `hamBall()` draws one in its ball on a canvas, `hamPodium()` = the podium ending, `hamFit(card)` = words fit the question card, `canvasPics(table)` = picture loader for canvas games |
| `js/core/storage.js` | IndexedDB (`DB`), `cleanSet()`, `SAMPLE` set |
| `js/core/modal-files.js` | modal, toast, import/export |
| `js/core/library.js` | library of word sets |
| `js/core/editor.js` | set editor |
| `js/core/hub.js` | hub: choose a game + options, `HUB_GROUPS`, `HUB_FEATURED`; `HUB_HIDDEN` = games kept in the code but left off the menu (dip, robotrun, snowdig since 9 Dec 2026)) |
| `js/core/runner.js` | `Games` registry, `Runner` (shared game shell) |
| `js/core/end-screens.js` | end screens |
| `js/core/print.js` | printing |
| `js/core/pick-options.js` | pickOptions (answer choices) |
| `js/games/image-quiz.js` | Image quiz |
| `js/games/anagram.js` | Anagram |
| `js/games/spelling.js` | Spelling |
| `js/games/sentence-builder.js` | Sentence builder |
| `js/games/scene-kit.js` | scene games: `SCENES` (cafe, shop, people), shared scene code, A or some |
| `js/games/cafe-counter.js` | Cafe counter |
| `js/games/this-or-that.js` | This one or that one? |
| `js/games/ch-or-sh.js` | Ch or sh? |
| `js/games/balloon-pop.js` | Balloon pop = the Balloon Express (new look 10 Dec 2026; plays as before): `BAL_ART` (`pics/balloon/`), wagon frames as CSS `border-image`, the engine has its own place in the loop, `fitWord()` finds the biggest lettering for a balloon, `ending()` = the funfair where every word rolls past. Voices `bal-…` |
| `js/games/grapeseed-grammar-kit.js` | GrapeSEED grammar games: unlocking (`gsFrom`), `robotSay`, `gsBtn` |
| `js/games/silly-robot.js` | Silly robot (U3) (+ `ROBOT_SVG`) |
| `js/games/birthday-table.js` | Birthday table (U7): option Game = Pass the parcel (default; Marvin Monkey, `PP_ART` in `pics/parcel/`, `PartyMusic` Web Audio tune, voices `u7-pp-*`) or the first Birthday table |
| `js/games/weather-window.js` | Weather window (U7): option "Before the curtains open" = Listen and guess (sound clue + team guesses with the U7 weather pictures) or Just open them; voices `u7-ww-*` |
| `js/games/wheres-the-ant.js` | Where's the ant? (U3) (+ `SCENES.room` pictures); option Answers: the other team answers after a ✓/✗ (`sgSign`) |
| `js/games/colour-the-classroom.js` | Colour the classroom (U3): option Game = Guess the colour (key behind a curtain, default) / Copy the colours / Our colours; voices `u3-cl-*` |
| `js/games/chunk-kit.js` | GrapeSEED chunk games kit: `ChunkVoice` (tries the `CK_VOICE_FILES` name, then voices/lines.json, then a word recording, then the iPad voice), `ckCtl`, `ckHandOver`, `CK_ART` |
| `js/games/pull-the-carrot.js` | Pull the carrot (U4): the story set's pictures cut out (`PC_PICS`, `sgCutout`; `pcUpright` stands the carrot up) on the owl's farm; option Pulling = class taps Pull! / farmer says it |
| `js/games/lost-property.js` | Lost property (U8) |
| `js/core/todays-lesson.js` | Today's lesson (mix several sets) |
| `js/core/team-quiz-helpers.js` | teams (`makeTeams`), `makeQuestion`, `pickItems`, `fitBox`, `art()` |
| `js/games/spin-the-wheel.js` | Spin the wheel |
| `js/games/game-show.js` | Game show quiz, id `gameshow` (TV studio `QUIZ_ART`; prize ladder in steps of 1,000; tap = pick, Final answer! = lock, drum roll, reveal; lifelines 50:50, Ask a friend, ×2; `scores()` runs the numbers up; no team tricks) |
| `js/games/open-the-box.js` | Open the box |
| `js/games/tug-of-war.js` | Tug of war = the Muddy Pull (new look 10 Dec 2026; plays as before): `TUG_TEAMS` (animals front to back, size), `TUG_POSE` (size, feet and fist positions of every pose), `TUG_ART` (`pics/tug/<animal>-<pose>.webp`), one canvas for mud, rope and animals; `rope()` = score → pull, `win()` = the mud ending. Voices `tug-…` |
| `js/games/jeopardy.js` | Jeopardy board |
| `js/games/th-challenges.js` | Treasure hunt's challenges (Dec 2026): `TH_CHALLENGES` registry, `thChallenge(def)`, the word challenges (say, choose, blur, flash, speed, order, unscramble, spell, read), `TH_GATES` + `thStartGate`. How a challenge works is in the comment at the top. A new mini-game for the squares = one new `thChallenge({...})` |
| `js/games/eiken-kit.js` | `EikenKit` + `EK_ART` (`pics/eiken/`): loads the Eiken banks, picks a question for the team's grade and the square's stars (`typeFor`), the Eiken challenges `ekgap` (Missing word), `ektalk` (Talk bubbles), `ekorder` (Rope bridge), `ekread` (Reading: a notice, emails or a story with 2–5 questions one at a time, the words that give each answer highlighted, a map clue in the text via `q.mapClue()` / `q.mapHint`) and the set-sentence ones `sgap`, `sbridge`; countdown "3, 2, 1, show!", thinking time, card fitting (`--k`), `printCards()` (number cards 1–4 in team colours), `printReading()` (each reading text + questions on an A4 page, answer key) |
| `js/games/eiken-listen.js` | Eiken listening in Treasure hunt (Phase 4, 10 Dec 2026; Grade 5): `EKL_ART` (`pics/eiken-listen/`: parrots, tent, w01–w27), `EikenListen`, the challenges `ekreply` (Parrot talk), `ekover` (Overheard), `ekpic` (Which picture?); bank types `reply`, `over`, `pic` in `eiken/eiken-5.json`. `card()` = round label, played twice, then thinking time (`q.late` / `q.startThink` in eiken-kit.js), Listen button, hidden words. Voices through `ChunkVoice`: `ekgirl`, `ekboy`, `ekwoman`, `ekman`, `ekq` in voices/lines.json (files `ek5-…`, numbers `ek-n-…`). **A changed or new line needs a recording** (until then the iPad voice says it). Another grade = the same item types in its bank + recordings |
| `js/games/th-minis.js` | Treasure hunt's game squares (Phase 3, 10 Dec 2026): `TH_BREAK_ART` (`pics/th-breaks/`), `ThMini` (`words()` = the set's words or Eiken words with pictures, `deck()`, `play(q, {label, pic, sub, secs, target, start(g)})` = round label, clock, pips, result; `pick()`), and the challenges `gflash`, `gshadow`, `gmiss`, `gpairs`, `gpen`, `gcroc` (`game: true`). A new 60-second game = one `thChallenge({ game: true, can(q, W), build(q) })` + its id in the `gkinds` option. `gcroc` runs the real Hungry Crocodile with its own small ctx |
| `js/games/th-breaks.js` | Treasure hunt's breaks: `TH_VILLAINS` (Mr Frost, Captain Grumble: pictures and lines), `TH_SIMON`, `TH_TWISTERS`, `TH_POSE`, `ThBreak` (`card()`, `video()` = karaoke with a YouTube video and the microphone meter), and the challenges `bkaraoke`, `bworkout`, `bcharades`, `bsimon`, `bdance`, `btwist`, `brps` (`brk: true`). They end with `q.finish('dig' / 'skip', {back, team, toast})`. Voices `th-…` in voices/lines.json (`simon|…`, `pirate|…`, `narrator|…`) |
| `js/games/treasure-hunt.js` | `makeTreasureHunt(EK)` registers two games (10 Dec 2026): `treasure` (word sets, no Eiken) and `eikenhunt` (Eiken questions only, all types in one option `ekinds`). Each has its own options list. Treasure hunt = the map engine: `TH_ART`, `TH_SNOW`, pirate island, snowy village, squares, digging, clues, danger, teams, star squares (`placeStars`, `starBonus`), each team's Eiken grade (`levelOf`, badges on the scoreboard), karaoke (`villainIntro`, songs in `O.game.treasure.songs`), workout, game squares (`placeGames`, `st.games`), breaks (`runBreak`, `st.since` = squares since the last one), `openOwn` / `finishOwn` = cards with their own buttons. `makeQ(x)` makes the question object and `open(x)` hands it to a challenge; `mapClue()` gives a reading text a hidden treasure's column/row, `useHint()` lights it up after a right answer |
| `js/games/boss-battle.js` | Boss battle, id `boss` (10 Dec 2026): a way to play Treasure hunt with a word set, on its own or as the finale (`BossBattle.finale({...})`, called by `bossFinale()` in treasure-hunt.js from the win and lose cards: short battle, same words and question types, team scores carried over). `BOSSES` = each boss's poses, attacks, throws and lines; `BOSS_ART` (`pics/boss/`); `BossAudio` + `BOSS_LOOPS` (music loop points in seconds). A turn: `choose()` → `ask()` (the `thChallenge` word questions with its own small `q` object) → `strike()` then `anger()` (one step angrier), or straight to `attack()` after a wrong answer → `phases()`, `superMove()`. Upgrade (10 Dec 2026): 15 attacks for each boss (5 of each kind, one of each on the table; `deal()` / `draw1()` = a shuffled pile for each kind, unused ones first), the anger meter (`st.anger` 0–3, `RAGE`; poses `cross1/2`, `red1/2`, `mad1/2`, `cool`, animated puffs = `steam(n)`), `attack()` = boil over, `fightBack()` once (twice in the last third), cool down; a dodged thing bounces back for 1 damage (never the last hit); a perfect super move gives a heart back; `st.used` = the weapon shelf on the party screen. A new attack = one line in `BOSSES[…].attacks` (an `fx` from `launch()`), its picture, his reaction pose, a sound and a recorded line. Balance: `HP` (20 / 36 / 54), damage 2 / 3 / 1–5, super hit 1 in 6, 5 hearts. Voices: `pirate|…`, `frost|…`, `narrator|…` (files `bb-…`). Captain Grumble's 48 lines were rewritten and recorded again on 10 Dec (files `bb-pirate2-…`, `th-pirate2-…`; ElevenLabs "Pirate Marshal", model eleven_v4 with tags like `[growling]`): pirate phrases (Arrr, Ahoy, matey, landlubbers), short ordinary English around them. How to add a boss: the comment at the top |
| `js/games/watch-and-memorise.js` | Watch and memorise |
| `js/games/whats-missing.js` | What's missing? |
| `js/games/quick-flash.js` | Quick flash |
| `js/games/presentation-magic.js` | Presentation, Magic cards |
| `js/games/christmas-music.js` | Christmas music (Web Audio, `XmasMusic`) |
| `js/games/speed-race.js` | Speed race (+ `SR_THEMES` backgrounds) |
| `js/games/memory-pairs.js` | Memory pairs |
| `js/games/peek-a-boo.js` | Stop the squares, id `peek` (was Peek-a-boo door): a light jumps between the squares, Stop! = that square dissolves; also the shared `bigCard`, `shell`, `gbtn` |
| `js/games/mystery-box.js` | Mystery box; option Play = Keep or give (teams, 9 Dec 2026): say the word → a box worth +1…+5, 0 or −1/−2; keep it or give it to another team, then it opens) |
| `js/games/shadow-match.js` | Shadow match |
| `js/games/lucky-dip.js` | Lucky dip |
| `js/games/hide-and-seek.js` | Hide and seek |
| `js/games/listen-and-tap.js` | Listen and tap |
| `js/games/sorting.js` | Sorting |
| `js/games/odd-one-out.js` | Odd one out |
| `js/games/spotlight.js` | Spotlight (uses `bigCard`, `shell`, `gbtn` from peek-a-boo.js) |
| `js/games/noughts-crosses.js` | Noughts & Crosses (2 teams) |
| `js/games/hungry-crocodile.js` | Hungry Crocodile (river scene drawn as SVG in the file); last stone = a random funny ending, never twice in a row: the snap, a coconut on the crocodile's head (child runs off laughing), or the child rides the crocodile to the bank (Gemini `coconut`, `croc-dizzy`, `kid-ride`, `kid-run` in `HC_ART`)) |
| `js/games/spinner-snap.js` | Spinner Snap (teams) |
| `js/games/blurry-picture.js` | Blurry picture (optional answer buttons and teams) |
| `js/games/peg-drop.js` | Peg drop = Hungry Monsters (teams; new look 10 Dec 2026, same rules and scoring): say the word, pick a number 1–7, the team's hamster drops, fruit bursts +1 / golden apple +5, a monster eats it (10–50), burps and gives it back; power-ups Two balls / Big ball / Gold rush. `camera()` shows the whole board while the class picks (`mode` ask/pick), then follows the ball (`drop`). Mushrooms and spinning arms give no points; one Nudge per drop (More options). `PD_ART` in `pics/peg-drop/`, `PegAudio` |
| `js/games/spot-it.js` | Spot it (teams; from Baamboozle's Double Vision: two round cards share one picture; option Right card = Words for picture–word matching) |
| `js/games/four-in-a-row.js` | Four in a row (2 teams; pick a column, say the word, the counter drops; id `fourrow`) |
| `js/games/penalty.js` | Penalty shootout (teams; say the word, pick goal square 1–6, the keeper dives at random; option Goalkeeper Easy = one square / Normal = one side; `PK_ART` in pics/penalty/) |
| `js/games/baseball.js` | Baseball (teams; say the word, choose Single/Double/Triple/Home run with odds; runners per team, a run = 1 point, out = bases cleared; `BB_ART` in pics/baseball/) |
| `js/games/snakes-ladders.js` | Snakes and ladders (teams; tap the die, say the word, roll; ladders/snakes drawn as SVG and placed at random; star squares = Roll again / Jump 3 / Snake shield, all come back when the last is taken; finishing = 1 point, back to the start, the board shakes and the layout changes; options Turns, Board 24/30/36; tokens = Gemini animals `SL_TOKENS` in `pics/snakes/` (lion, frog, monkey, pig) on a disc in the team colour) |
| `js/games/bingo.js` | Bingo (no teams; print the cards from the hub: 3×3 or 4×4, pictures / words / both / blank, 8–24 cards, numbered, made from a saved seed in O.game.bingo; the TV calls one word at a time with a called strip; Bingo! asks the card number and shows that card with called squares marked and any line in orange; calling Picture + word / Picture / Listen only) |
| `js/games/snow-dig.js` | Snow dig (teams are winter animals in the corners of a snowy field; say the word → tap the die → pick one of 8 arrows → walk and clear the snow: presents +1, gold presents +3, holes end the turn, golden hat = an extra roll next turn; trees stop you (roll again), ice blocks bounce you, chimneys move you to another chimney; options Turns, Field Small/Medium/Large, Question, and each extra On/Off, Arrows only / Arrows + direction words ("up and left" … shown outside each arrow; the message says "Go … !"); Gemini pictures in `pics/snow-dig/` = `SD_ART`) |
| `js/games/team-letters.js` | Team letters (team hangman: teams take turns to choose letters on a 3-row keyboard; 1 point per letter found; a wrong letter pops one of the team's SVG balloons in its colour; no balloons = out for that word; Guess = say the word, Right gives the hidden letters + 2; Hint shows the picture, Hear it says the word; options Words 3/5/8, Balloons 3/5/8/No limit, Picture Hint button / Show it / Off, Right letter Next team / Go again) |
| `js/games/shot-choice.js` | `ShotChoice.court(box, {sfx, odds})` → `{el, choose(colour) → Promise<{pts, pick, made}>, destroy()}`: a basketball court (Gemini `SHOT_ART`, `pics/hoops/`) where the team picks 1/2/3 points (8/5/3 in 10 go in) and shoots. A ready-made "game part" for any game after a right answer (planned for the GrapeSEED grammar games). `RIM` = the rim's centre in % of the court (matches hoop.webp at right 4%, top 18%, height 70%) |
| `js/games/hoops.js` | Hoops (teams; say the word → Shot choice; options Shots 3/5/8 each, Question, Show the chances) |
| `js/games/boxes.js` | Boxes, id `dotboxes` (`boxes` is Open the box): dots and boxes in SVG; say the word → draw a line; closing a box wins it (+1, Gemini star boxes +2) and you draw again; ends when every line is drawn or Finish; options Board 3×3/4×3/5×4, Lines per right answer 1/2, Star boxes, Question; `teamTricks: false` |
| `js/games/hamster-course.js` | `HamCourse`: the Marble race course and physics only (no drawing, so Node can simulate it): `build('short'/'normal'/'long')`, `PIECES` (from Mark's Gravity Picker), `ZONES` bed/garden/fair, Pit Stops, the cat, rescue of stuck balls. Race times are set by `LENGTH` (Short ≈ 25 s, Normal ≈ 40 s, Long ≈ 65 s) |
| `js/games/marble-race.js` | Marble race = the Hamster Grand Prix (teams; new look 10 Dec 2026, same rules and prizes +5/+3/+1): part 1 right answer = one more hamster behind the gate, every team gets at least one; part 2 the race: camera follows the leaders, live leader board, Lily's calls (`voices/ham-…`), slow-motion finish, podium. Options Questions, Question, Race length; Music in More options; `teamTricks: false`. `MR_ART` in `pics/marble-race/`, `RaceAudio` |
| `js/games/claw-machine.js` | Claw machine, id `claw` (teams; each turn three words from the set = grip 1–3, then Drop!; small / medium / giant soft toys need grip 1 / 2 / 3 and give +1 / +2 / +3; no luck in the grip; won toys go on the team's shelf; `CW_ART`, `CW_TOYS`, `pics/claw/`; positions in % of the machine) |
| `js/games/lava-tower.js` | Lava tower, id `lava` (redone 9 Dec 2026: whole class; a Gemini explorer (`LV_ART` poses help/stand/cheer/worried/jump/hot/toasted/bye) waves for help on a stone block; Right = a block with that picture (he cheers), Wrong = he looks worried; the Gemini lava strip (`lava.webp`, seamless, drifting) rises after every question; tower as high as the cliff (`GROUND`/`CLIFF` match `cliff.webp`) = he leaps onto the cliff and waves; lava first = hot feet, then sooty and smoking, Try again; options Tower to the cliff 5/6/8 blocks, Lava Slow/Normal/Fast, Question) |
| `js/games/pyramid-climb.js` | Pyramid climb, id `pyramid` (older classes; teams say the answer, bet Maybe +1 / Sure +2 −1 / Totally! +3 −2, then Right/Wrong moves the team's animal (`SL_TOKENS`) up or down an 8-step CSS pyramid on a Gemini desert `PY_ART`; first to the top wins, else the highest; score = steps; options Turns 4/6/8 each, Question; `teamTricks: false`) |
| `js/games/kingdoms.js` | Kingdoms (teams; a 5×4/6×4/7×5 board of the set's pictures; tap a free square, or another team's square that touches yours, say the word: Right = it's yours; score = your biggest group of joined squares (gold dot); options Board, Turns 5/8/12 each; `teamTricks: false`) |
| `js/games/tower-stack.js` | Tallest tower, id `tower` (teams each build a tower in their own column; Right = a block with that picture swings above it, Drop! lands it; the overhang breaks off, a near-perfect drop keeps the width, a miss falls; 1 point a block; Gemini building site `TW_ART`, `pics/tower/`; options Turns 4/6/8 each, Swing speed, Question; `teamTricks: false`) |
| `js/games/robot-run.js` | Robot run, id `robotrun` (TPR, no devices, no teams: four pictures = the four corners of the room; Go! → the iPad says one word, countdown, the robot (Magic cards robot) catches one or every wrong corner, the right corner is Safe; options Rounds, Countdown 3/5/8, Word on screen, Labels, The robot catches) |
| `js/games/secret-card.js` | Secret card, id `secretcard` (information gap: "Print secret cards" prints the set's pictures as numbered cards, numbered by a seed made from the set id so they never change; a child describes a card, the teacher taps its number, the class guesses from 6/9/12 pictures; each wrong guess moves the Gemini shark (`SC_ART`, `pics/secret/`) towards the submarine; found = +1 star; options Rounds, Pictures, Shark Slow/Fast, Word on the printed card) |
| `js/games/story-dice.js` | Story dice (1–6 CSS 3D picture dice; tap one to re-roll it; hub extras: dice 2, 4, 6 from another set, sentence frame like "Can a [1] [2]?" shown and said by the Sentence button; settings in `O.game.storydice.set2` / `.frame`) |
| `js/games/secret-guess.js` | Secret guess (U8 silhouette, `gsFrom: 8`; shadows by `sgShadow`) + The owl (U4: Chant mode from the GS TM script with silly-colour rounds; Guessing mode with a blurred view and colour clue `OWL_COLOUR`). Option Answers: the other team answers after a ✓/✗ (`sgSign`). `sgCutout(src, size)` lives here; loads after chunk-kit.js |
| `js/games/magic-eyes.js` | Magic eyes (redone 9 Dec 2026: no sound by default, no character; 3–8 cards, the teacher touches a card: it wobbles and spins away into sparkles, leaving a dotted outline; all gone → All said! → confetti, sparkles and a big "Magic eyes!", the cards fly back; options Cards, Words, Chant ("I see a …!" frame, text only), Sound Off/On) |
| `js/games/why-because.js` | Why? Because! (U8, id `why`; `WB_CARDS` question/answer per word of the Do You Know Why? set; reason pictures pics/why/*.webp; voices `u8-wb-*`) |
| `js/games/guess-blur.js` | Guess who (U8, id `guesswho`) + Sound clue (U4, id `soundclue`): `makeGuessBlur(SKIN)`, `GB_SKINS`, `GB_STEPS`; voices `u8-gb-*` / `u4-gb-*`; clue lines play from the word recordings via ChunkVoice's WordAudio fallback |
| `js/games/race-day.js` | Race day (U8, `gsFrom: 8`; Marvin's friends pictures via `sgCutout`; `RD_LANES`, `RD_GROUPS`; voices `u8-rd-*` in voices/lines.json) |
| `js/games/beehive-count.js` | Beehive count (U4, `gsFrom: 4`; `BH_ART` garden/hive/bees/sleepy bee; option Rhyme = the whole rhyme with team guesses (default) or First line only; uses `ME_EYE` from magic-eyes.js and `sgCutout`) |
| `js/games/name-picker.js` | `NamePicker`: who picks the next square (Treasure hunt option); names in `O.pickNames`, ticks in `O.pickDone` |
| `js/core/art.js` | `GAME_ART` (menu pictures, sample animals), `PET_ART` (hide-and-seek characters) |
| `js/core/eiken-section.js` | `EikenSection`: the separate Eiken section (Eiken button, or `index.html#eiken`): the Eiken treasure hunt (game id `eikenhunt`) and a link to the older Eiken Quiz (`eiken.html`). Uses the hub screen with a built-in set (`set.eiken`) |
| `js/core/homework.js` | homework links (QR) + pupil practice mode |
| `js/core/boot.js` | class sets (`ClassSets`: packs), start-up, long labels (`FitLabels`), update check (`Updater`), picture preloader (`PreloadPics`) |

## Pictures in `pics/`
`game-art/` (menus, sample animals) · `treasure-island/` · `snowy-village/` · `cafe/` (scenes and customers) ·
`birthday-table/` · `parcel/` (Pass the parcel) · `beehive/` · `wheres-the-ant/` · `colour-classroom/` (line art + object map: keep the map PNG lossless) ·
`boss/` (Boss battle) · `tug/` (Tug of war) · `balloon/` (Balloon pop) · `speed-race/` · `hide-and-seek/` · `penalty/` · `baseball/` · plus the chunk-game pictures directly in `pics/` (`u4-…`, `u8-…`).
`PreloadPics` (`js/core/boot.js`) loads every `pics/` path found in `GAME_ART`, `TH_ART`, `TH_SNOW`, `PET_ART`,
`SCENES`, `SR_THEMES` and `COLOUR_SCENES` a moment after start-up, so they show instantly and survive a wifi drop.
Add any new picture table to its list.
