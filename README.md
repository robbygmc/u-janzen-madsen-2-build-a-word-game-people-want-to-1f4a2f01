# Echo Chain

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/robbygmc/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/robbygmc/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Weave words. Chase echoes. Don't break the chain.

Echo Chain is a small browser word game built for the make.fun bounty
"Build a Word Game People Want to Play". Every word you play must start
with the last letter of the word before it, so the whole run is one long
chain: EMBER → RIVER → ROCKET → TIGER …

The twist is in the scoring. Letters that echo from the previous word
score bonus points, a glowing thread letter pays extra when you weave it
in, and steady streaks multiply everything. Each word runs against a
clock, and timing out costs one of your three lives. Every five words
the level rises: longer minimum words, less time.

## Play

Serve the `game/` folder with any static server and open `index.html`,
or run the bundled preview:

```sh
node serve.ts
# open http://localhost:8080
```

Type with your keyboard and press Enter, or tap the on-screen letter
keys. Backspace deletes, and the Hint button names a playable word for
10 points. The game runs fully offline; every file it loads lives under
`game/`.

## Layout

- `game/src/chain.js` — chain rules, validation, echo scoring, levels
- `game/src/words.js` — the embedded word list
- `game/src/render.js` — title, play and end screens
- `game/src/input.js` — keyboard and on-screen keys
- `game/src/audio.js` — WebAudio synth feedback
- `game/src/shots.js` — deterministic screenshot scenes
- `main.ts` — hands `game/` and `screenshots/` in and writes the dossier

## License

MIT — see `LICENSE`.
