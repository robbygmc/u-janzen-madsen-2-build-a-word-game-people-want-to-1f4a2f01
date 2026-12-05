# Echo Chain Duel

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/robbygmc/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/robbygmc/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Out-weave the Echo. First to 600 wins.

Echo Chain Duel is a small browser word game built for the make.fun bounty
"Build a Word Game People Want to Play". You and the Echo — a rival that
answers from the same word list — take turns extending one chain: every
word must start with the last letter of the word before it, so a match
unfolds as EMBER → RIVER (you) → ROCKET (Echo) → TIGER (you) …

## Rules

- **Score race:** first to 600 points wins the match.
- **Echo letters:** letters that also appear in the previous word score
  +5 each, so weaving words that rhyme with the last one pays.
- **Trap letters:** end your word on a letter with few replies (X, Z, Q…)
  for +20 — and the Echo may stumble entirely, handing you +50 while the
  chain re-roots to a friendlier letter. The Echo sets traps too.
- **Clock:** 30 seconds per turn. Run out and the Echo steals 25 points
  and moves.
- **Hints and rescues:** a Hint names a playable word for 10 points; a
  Rescue (2 per match) re-roots the chain when a letter is brutal.
- The Echo plays loose early and sharper as the match goes on, picking
  higher-scoring replies and setting its own traps.

Validation is fair: common inflections count (APPLES, PLAYED, RUNNING),
near misses get a "did you mean" suggestion, and the word list covers
every starting letter.

## Play

Serve the `game/` folder with any static server and open `index.html`,
or run the bundled preview:

```sh
node serve.ts
# open http://localhost:8080
```

Type with your keyboard and press Enter, or tap the on-screen letter
keys. Backspace deletes. The game runs fully offline; every file it
loads lives under `game/`.

## Layout

- `game/src/chain.js` — duel rules, validation, echo scoring, traps, the Echo's replies
- `game/src/words.js` — the embedded word list
- `game/src/render.js` — title, duel and end screens
- `game/src/input.js` — keyboard and on-screen keys
- `game/src/audio.js` — WebAudio synth feedback
- `game/src/shots.js` — deterministic screenshot scenes
- `main.ts` — hands `game/` and `screenshots/` in and writes the dossier

## License

MIT — see `LICENSE`.
