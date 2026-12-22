# The Night Archivist

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/nana-radiant/escape-room-20261222/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/nana-radiant/escape-room-20261222/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

Built for make.fun's [Make the best escape room game](https://make.fun/bounty/best-escape-room-game-20261221-1600) bounty.


An original single-room escape game for the make.fun escape-room competition.
You are locked in a moonlit archive at night; the archivist Mara vanished on
the 21st, and everything she left behind is a clue. Three locks, one room,
no way out but through her logic.

## The puzzle chain

1. **The coded desk drawer (3 digits).** The wall clock stopped at **7:42**
   the night Mara vanished — the code is hiding in plain sight. The drawer
   yields a **brass key** (its bow stamped with a moth) and a **torn note**:
   "the cabinet keeps what the dark needs. Brass answers brass."
2. **The brass-key cabinet.** Select the key, click the tall cabinet. Inside:
   a **glass fuse** and **Mara's note** in violet ink.
3. **Power restored.** The fuse goes into the fuse box by the door. The desk
   lamp blooms **violet** — and under that light the tilted portrait confesses
   four glowing digits, each tagged with a roman numeral (I = 8, II = 3,
   III = 6, IV = 1).
4. **The door keypad (4 digits).** Mara's note gives the reading order —
   **III, I, IV, II** — so the door code is **6-8-1-3**. Understanding, not
   brute force, opens the door.

Decoys and texture reward looking around: the circled calendar, the
bookshelf ("the room remembers what the clock saw"), the requisition slip for
one glass fuse, the fern someone still waters in the dark.

## How to play

- Click objects to examine them; gold diamonds mark things not yet examined,
  hover shows a name, locked things rattle.
- Click an inventory item to select it, then click where to use it. Click it
  again (or double-click) to examine/read it. Keys **1–5** select items.
- Keypads accept mouse or keyboard digits; wrong codes buzz and shake.
- **H** (or the Hint button) gives escalating hints for the current stage;
  the button only starts glowing after a 75-second stall.
- **Esc** steps back from a close-up. Timer, click counter, mute and restart
  live in the top bar. The ending rates your escape by time and hints used.
- All sound is synthesized with WebAudio (rain, key turns, keypad beeps,
  the door's weight). No audio files, no images, no network requests.

## Structure

Static files only; open `game/index.html` in a browser (or `node serve.ts`).

- `game/index.html` — page shell: top bar, canvas stage, inventory bar.
- `game/css/style.css` — UI chrome, inventory, close-ups, keypad, overlays.
- `game/js/room.js` — paints the whole archive in one canvas frame and owns
  the hotspot map, so drawing and clicking always agree.
- `game/js/state.js` — game state, item catalogue, the codes, objectives and
  escalating hints; clues derive from the same values the locks check.
- `game/js/main.js` — game rules: hotspot actions, item/lock pairings, the
  clue chain, hints, keyboard, animation loop.
- `game/js/ui.js` — DOM overlays: inventory with hand-drawn SVG item icons,
  toasts, examine close-ups, keypad, title and ending panels.
- `game/js/audio.js` — synthesized WebAudio sound effects and rain ambience.
- `game/js/shots.js` — deterministic `?shot=room|keypad|title|ending` scenes
  used for the screenshots in `screenshots/`.

`main.ts` hands the entry in (copies `game/` and `screenshots/`, writes the
dossier); `vendor/makefun-game.ts` is the vendored make.fun library.
