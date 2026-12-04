// Deterministic screenshot scenes behind ?shot=cover|start|streak|end.
// Each scene plays real words through the real rules, so the frame is a
// genuine game state, and the same scene always renders the same frame.
import { createGame, playWord } from './chain.js';

function playChain(game, words) {
  for (const word of words) playWord(game, word);
}

export function stageShot(name) {
  const game = createGame();
  if (name === 'start') {
    return { screen: 'title', game, typed: '' };
  }
  if (name === 'cover') {
    playChain(game, ['river', 'rocket', 'tiger', 'ridge', 'echo', 'orbit']);
    game.threadLetter = 'a';
    game.secondsLeft = 17;
    return { screen: 'play', game, typed: 'tulip', burst: { points: 95 } };
  }
  if (name === 'streak') {
    playChain(game, ['river', 'rocket', 'tiger', 'ridge', 'echo', 'orbit', 'tulip', 'pearl', 'lemon']);
    game.threadLetter = 's';
    game.secondsLeft = 9;
    return { screen: 'play', game, typed: 'night', burst: { points: 210 } };
  }
  // end: a finished run with a broken chain.
  playChain(game, ['river', 'rocket', 'tiger', 'ridge', 'echo', 'orbit', 'tulip', 'pearl']);
  game.lives = 0;
  game.over = true;
  game.feedback = { kind: 'bad', text: 'Time up — the chain breaks.' };
  return { screen: 'end', game, typed: '' };
}
