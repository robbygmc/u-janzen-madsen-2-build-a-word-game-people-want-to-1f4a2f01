// Deterministic screenshot scenes behind ?shot=cover|start|streak|end.
// Each scene plays real moves through the real duel rules, so the frame
// is a genuine game state, and the same scene always renders the same frame.
import { createGame, playEchoWord, playWord } from './chain.js';

function exchange(game, youWord, echoWord) {
  playWord(game, youWord);
  if (echoWord) playEchoWord(game, echoWord);
}

export function stageShot(name) {
  const game = createGame();
  if (name === 'start') {
    return { screen: 'title', game, typed: '' };
  }
  if (name === 'cover') {
    exchange(game, 'river', 'rocket');
    exchange(game, 'tiger', 'ridge');
    exchange(game, 'echo', 'orbit');
    game.secondsLeft = 21;
    return { screen: 'play', game, typed: 'tulip', burst: { points: 95 } };
  }
  if (name === 'streak') {
    exchange(game, 'river', 'rocket');
    exchange(game, 'tiger', 'ridge');
    exchange(game, 'echo', 'orbit');
    exchange(game, 'tulip', 'pearl');
    exchange(game, 'lemon', 'night');
    game.youScore = 540;
    game.echoScore = 515;
    game.secondsLeft = 9;
    return { screen: 'play', game, typed: 'tango', burst: { points: 70 } };
  }
  // end: a finished duel you won.
  exchange(game, 'river', 'rocket');
  exchange(game, 'tiger', 'ridge');
  exchange(game, 'echo', 'orbit');
  exchange(game, 'tulip', 'pearl');
  game.youScore = 612;
  game.echoScore = 540;
  game.over = true;
  game.winner = 'you';
  game.feedback = { kind: 'good', text: 'You reach 600 first — the chain is yours.' };
  return { screen: 'end', game, typed: '' };
}
