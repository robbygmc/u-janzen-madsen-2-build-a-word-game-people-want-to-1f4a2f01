// Echo Chain Duel rules: a word-chain duel against the Echo.
// You and the Echo take turns extending one chain: every word must start
// with the last letter of the word before it. Letters that echo from the
// previous word score bonus points, and ending your word on a letter with
// few replies sets a trap. First to the target score wins the match.
import {
  BASE_POINTS_PER_LETTER,
  ECHO_POINTS,
  HINT_COST,
  MAX_EXCHANGES,
  MAX_WORD_LENGTH,
  MIN_WORD_LENGTH,
  SEED_WORD,
  START_HINTS,
  START_RESCUES,
  STEAL_POINTS,
  STUMBLE_BONUS,
  TARGET_SCORE,
  TRAP_BONUS,
  TRAP_REPLY_MAX,
  TURN_SECONDS,
} from './config.js';
import { BY_LETTER, WORD_SET } from './words.js';

export function createGame() {
  return {
    chain: [{ word: SEED_WORD, by: 'seed' }],
    used: new Set([SEED_WORD]),
    youScore: 0,
    echoScore: 0,
    turn: 'you',
    needOverride: null,
    secondsLeft: TURN_SECONDS,
    hints: START_HINTS,
    rescues: START_RESCUES,
    exchanges: 0,
    feedback: null,
    log: [],
    over: false,
    winner: null,
    stats: { youWords: 0, echoWords: 0, echoes: 0, traps: 0, stumbles: 0, bestWord: SEED_WORD },
  };
}

export function requiredLetter(game) {
  if (game.needOverride) return game.needOverride;
  const tail = game.chain[game.chain.length - 1].word;
  return tail[tail.length - 1];
}

export function previousWord(game) {
  return game.chain[game.chain.length - 1].word;
}

// Unused words that could answer `letter` right now.
export function repliesFor(game, letter) {
  return (BY_LETTER.get(letter) ?? []).filter(
    (word) => word.length >= MIN_WORD_LENGTH && !game.used.has(word),
  );
}

// A letter is a trap when the other side has very few replies to it.
export function isTrapLetter(game, letter, excluding = null) {
  const replies = repliesFor(game, letter).filter((word) => word !== excluding);
  return replies.length <= TRAP_REPLY_MAX;
}

// Letters of `word` that also appear in `previous`: the echo letters.
export function echoLetters(word, previous) {
  const seen = new Set(previous);
  return [...new Set(word)].filter((letter) => seen.has(letter));
}

export function scoreWord(game, word) {
  const previous = previousWord(game);
  const base = word.length * BASE_POINTS_PER_LETTER;
  const echo = echoLetters(word, previous).length * ECHO_POINTS;
  const trap = isTrapLetter(game, word[word.length - 1], word) ? TRAP_BONUS : 0;
  return { base, echo, trap, total: base + echo + trap };
}

// Fairer membership: common inflections of listed words count too, so a
// player is not punished for typing APPLES when APPLE is in the list.
function inWordList(word) {
  if (WORD_SET.has(word)) return true;
  if (word.endsWith('ies') && WORD_SET.has(word.slice(0, -3) + 'y')) return true;
  if (word.endsWith('es') && WORD_SET.has(word.slice(0, -2))) return true;
  if (word.endsWith('s') && WORD_SET.has(word.slice(0, -1))) return true;
  if (word.endsWith('ed') && WORD_SET.has(word.slice(0, -2))) return true;
  if (word.endsWith('ed') && WORD_SET.has(word.slice(0, -1))) return true;
  if (word.endsWith('ing') && WORD_SET.has(word.slice(0, -3))) return true;
  if (word.endsWith('ing') && WORD_SET.has(word.slice(0, -3) + 'e')) return true;
  return false;
}

// One-edit-away suggestion so a near miss teaches instead of just failing.
function nearMiss(word, need) {
  const options = BY_LETTER.get(need) ?? [];
  for (const candidate of options) {
    if (Math.abs(candidate.length - word.length) > 1) continue;
    const rows = candidate.length + 1;
    const cols = word.length + 1;
    let prev = Array.from({ length: cols }, (_, j) => j);
    for (let i = 1; i < rows; i += 1) {
      const cur = [i];
      for (let j = 1; j < cols; j += 1) {
        const cost = candidate[i - 1] === word[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      prev = cur;
    }
    if (prev[word.length] <= 1) return candidate;
  }
  return null;
}

// Returns { ok: true, word } or { ok: false, reason } with a readable reason.
export function validateWord(game, rawWord) {
  const word = rawWord.trim().toLowerCase();
  const need = requiredLetter(game);
  if (word.length === 0) return { ok: false, reason: 'Type a word first.' };
  if (!/^[a-z]+$/.test(word)) return { ok: false, reason: 'Letters only, no spaces or symbols.' };
  if (word.length < MIN_WORD_LENGTH) return { ok: false, reason: `Too short: ${MIN_WORD_LENGTH}+ letters.` };
  if (word.length > MAX_WORD_LENGTH) return { ok: false, reason: `Too long: ${MAX_WORD_LENGTH} letters at most.` };
  if (word[0] !== need) return { ok: false, reason: `Must start with ${need.toUpperCase()} — the last letter of ${previousWord(game).toUpperCase()}.` };
  if (game.used.has(word)) return { ok: false, reason: `${word.toUpperCase()} is already in the chain.` };
  if (!inWordList(word)) {
    const suggestion = nearMiss(word, need);
    const hint = suggestion ? ` Did you mean ${suggestion.toUpperCase()}?` : '';
    return { ok: false, reason: `${word.toUpperCase()} is not in the word list.${hint}` };
  }
  return { ok: true, word };
}

// Live preview of what the typed word would score right now (null if it
// does not even start with the required letter).
export function previewScore(game, rawWord) {
  const word = rawWord.trim().toLowerCase();
  if (word.length === 0 || word[0] !== requiredLetter(game)) return null;
  return scoreWord(game, word);
}

function checkWin(game) {
  if (game.youScore >= TARGET_SCORE || game.echoScore >= TARGET_SCORE) {
    game.over = true;
    game.winner = game.youScore >= game.echoScore ? 'you' : 'echo';
    return true;
  }
  if (game.exchanges >= MAX_EXCHANGES) {
    game.over = true;
    game.winner = game.youScore >= game.echoScore ? 'you' : 'echo';
    return true;
  }
  return false;
}

function applyWord(game, word, by) {
  const previous = previousWord(game);
  const scored = scoreWord(game, word);
  game.chain.push({ word, by });
  game.used.add(word);
  game.needOverride = null;
  if (by === 'you') {
    game.youScore += scored.total;
    game.stats.youWords += 1;
    game.stats.echoes += echoLetters(word, previous).length;
    if (scored.trap > 0) game.stats.traps += 1;
  } else {
    game.echoScore += scored.total;
    game.stats.echoWords += 1;
  }
  if (word.length > game.stats.bestWord.length) game.stats.bestWord = word;
  game.log.push({ by, word, points: scored.total, echo: scored.echo, trap: scored.trap });
  return scored;
}

// Your move. On success the turn passes to the Echo.
export function playWord(game, rawWord) {
  if (game.over || game.turn !== 'you') return { ok: false, reason: 'Not your turn.' };
  const verdict = validateWord(game, rawWord);
  if (!verdict.ok) {
    game.feedback = { kind: 'bad', text: verdict.reason };
    return verdict;
  }
  const scored = applyWord(game, verdict.word, 'you');
  game.exchanges += 1;
  const parts = [`+${scored.total}`, `${verdict.word.toUpperCase()} woven`];
  if (scored.echo > 0) parts.push(`echo +${scored.echo}`);
  if (scored.trap > 0) parts.push(`trap letter +${scored.trap}`);
  game.feedback = { kind: 'good', text: parts.join(' · '), scored };
  if (!checkWin(game)) game.turn = 'echo';
  return { ok: true, word: verdict.word, scored };
}

// The Echo plays a specific word (used by echoTurn and screenshot scenes).
export function playEchoWord(game, word) {
  const scored = applyWord(game, word, 'echo');
  const parts = [`Echo plays ${word.toUpperCase()}`, `+${scored.total}`];
  if (scored.echo > 0) parts.push(`echo +${scored.echo}`);
  if (scored.trap > 0) parts.push(`trap letter +${scored.trap}`);
  game.feedback = { kind: 'echo', text: parts.join(' · '), scored };
  if (!checkWin(game)) {
    game.turn = 'you';
    game.secondsLeft = TURN_SECONDS;
  }
  return { ok: true, word, scored };
}

function friendlyLetter(game) {
  const letters = 'etaoinsrhlducmfwygpbvk'.split('');
  const open = letters.filter((letter) => repliesFor(game, letter).length >= 40);
  const pool = open.length > 0 ? open : letters;
  return pool[Math.floor(Math.random() * pool.length)];
}

// The Echo's turn: it answers from the same word list you play with.
// Early on it plays loose; as the match goes on it picks stronger words
// and sets traps of its own. With no reply at all, it stumbles.
export function echoTurn(game) {
  if (game.over || game.turn !== 'echo') return null;
  const need = requiredLetter(game);
  const candidates = repliesFor(game, need);
  // A trap letter leaves the Echo almost nothing to say: with three or
  // fewer replies it fumbles half the time, and with none it always does.
  if (candidates.length === 0 || (candidates.length <= 3 && Math.random() < 0.5)) {
    game.youScore += STUMBLE_BONUS;
    game.stats.stumbles += 1;
    const letter = friendlyLetter(game);
    game.needOverride = letter;
    game.log.push({ by: 'echo', word: null, points: 0, stumble: true });
    game.feedback = {
      kind: 'good',
      text: `The Echo stumbles — no reply to ${need.toUpperCase()}! +${STUMBLE_BONUS}. Chain re-roots to ${letter.toUpperCase()}.`,
    };
    if (!checkWin(game)) {
      game.turn = 'you';
      game.secondsLeft = TURN_SECONDS;
    }
    return { stumble: true };
  }
  const skill = Math.min(1, game.exchanges / 18);
  let word;
  if (Math.random() < skill) {
    const sample = [...candidates].sort(() => Math.random() - 0.5).slice(0, 6);
    word = sample.reduce((best, candidate) =>
      scoreWord(game, candidate).total > scoreWord(game, best).total ? candidate : best, sample[0]);
  } else {
    const gentle = candidates.filter((candidate) => candidate.length <= 7);
    const pool = gentle.length > 0 ? gentle : candidates;
    word = pool[Math.floor(Math.random() * pool.length)];
  }
  return playEchoWord(game, word);
}

// One timer tick of `dt` seconds on your turn; running out lets the Echo
// steal points and move.
export function tick(game, dt) {
  if (game.over || game.turn !== 'you') return;
  game.secondsLeft -= dt;
  if (game.secondsLeft > 0) return;
  game.echoScore += STEAL_POINTS;
  game.log.push({ by: 'you', word: null, points: 0, timeout: true });
  game.feedback = { kind: 'bad', text: `Time! The Echo steals ${STEAL_POINTS} points.` };
  if (!checkWin(game)) game.turn = 'echo';
}

// A hint names one playable word for the current letter, at a small cost.
export function useHint(game) {
  if (game.over || game.turn !== 'you') return null;
  if (game.hints <= 0) {
    game.feedback = { kind: 'bad', text: 'No hints left.' };
    return null;
  }
  const options = repliesFor(game, requiredLetter(game));
  if (options.length === 0) {
    game.feedback = { kind: 'bad', text: 'No hint available — try a Rescue.' };
    return null;
  }
  game.hints -= 1;
  game.youScore = Math.max(0, game.youScore - HINT_COST);
  const word = options[Math.floor(Math.random() * options.length)];
  game.feedback = { kind: 'hint', text: `Hint: try ${word.toUpperCase()} (−${HINT_COST}).` };
  return word;
}

// A rescue swaps a brutal required letter for a friendlier one.
export function useRescue(game) {
  if (game.over || game.turn !== 'you') return false;
  if (game.rescues <= 0) {
    game.feedback = { kind: 'bad', text: 'No rescues left.' };
    return false;
  }
  game.rescues -= 1;
  const letter = friendlyLetter(game);
  game.needOverride = letter;
  game.secondsLeft = TURN_SECONDS;
  game.feedback = { kind: 'hint', text: `Rescue! The chain re-roots to ${letter.toUpperCase()}.` };
  return true;
}
