// Echo Chain rules: chain state, word validation, echo scoring, levels.
import {
  BASE_POINTS_PER_LETTER,
  ECHO_POINTS,
  HINT_COST,
  MAX_WORD_LENGTH,
  SEED_WORD,
  START_HINTS,
  START_LIVES,
  THREAD_BONUS,
  WORDS_PER_LEVEL,
  minLengthForLevel,
  multiplierForStreak,
  secondsForLevel,
} from './config.js';
import { BY_LETTER, WORD_SET } from './words.js';

const THREAD_LETTERS = 'aeiorstlnu';

export function createGame() {
  return {
    chain: [SEED_WORD],
    used: new Set([SEED_WORD]),
    score: 0,
    lives: START_LIVES,
    hints: START_HINTS,
    streak: 0,
    bestStreak: 0,
    level: 1,
    wordsPlayed: 0,
    longestWord: SEED_WORD,
    echoesCollected: 0,
    echoPointsTotal: 0,
    threadHits: 0,
    threadLetter: pickThreadLetter(SEED_WORD),
    secondsLeft: secondsForLevel(1),
    feedback: null,
    over: false,
  };
}

export function requiredLetter(game) {
  const tail = game.chain[game.chain.length - 1];
  return tail[tail.length - 1];
}

function pickThreadLetter(previousWord) {
  const candidates = [...THREAD_LETTERS].filter((letter) => letter !== requiredLetterOf(previousWord));
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function requiredLetterOf(word) {
  return word[word.length - 1];
}

// Letters of `word` that also appear in `previousWord`: the echo letters.
export function echoLetters(word, previousWord) {
  const previous = new Set(previousWord);
  return [...new Set(word)].filter((letter) => previous.has(letter));
}

export function scoreWord(game, word) {
  const previous = game.chain[game.chain.length - 1];
  const base = word.length * BASE_POINTS_PER_LETTER;
  const echo = echoLetters(word, previous).length * ECHO_POINTS;
  const thread = word.includes(game.threadLetter) ? THREAD_BONUS : 0;
  const multiplier = multiplierForStreak(game.streak + 1);
  return { base, echo, thread, multiplier, total: (base + echo + thread) * multiplier };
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
    // Levenshtein distance capped at 2: substitution, insertion, deletion.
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

// Returns { ok: true, ... } or { ok: false, reason } with a player-readable reason.
export function validateWord(game, rawWord) {
  const word = rawWord.trim().toLowerCase();
  const need = requiredLetter(game);
  const minLength = minLengthForLevel(game.level);
  if (word.length === 0) return { ok: false, reason: 'Type a word first.' };
  if (!/^[a-z]+$/.test(word)) return { ok: false, reason: 'Letters only, no spaces or symbols.' };
  if (word.length < minLength) return { ok: false, reason: `Too short: level ${game.level} needs ${minLength}+ letters.` };
  if (word.length > MAX_WORD_LENGTH) return { ok: false, reason: `Too long: ${MAX_WORD_LENGTH} letters at most.` };
  if (word[0] !== need) return { ok: false, reason: `Must start with ${need.toUpperCase()} — the last letter of ${game.chain[game.chain.length - 1].toUpperCase()}.` };
  if (game.used.has(word)) return { ok: false, reason: `${word.toUpperCase()} is already in the chain.` };
  if (!inWordList(word)) {
    const suggestion = nearMiss(word, need);
    const hint = suggestion ? ` Did you mean ${suggestion.toUpperCase()}?` : '';
    return { ok: false, reason: `${word.toUpperCase()} is not in the word list.${hint}` };
  }
  return { ok: true, word };
}

// Live preview of what the typed word would score right now (0 if invalid).
export function previewScore(game, rawWord) {
  const word = rawWord.trim().toLowerCase();
  if (word.length === 0 || word[0] !== requiredLetter(game)) return null;
  return scoreWord(game, word);
}

export function playWord(game, rawWord) {
  const verdict = validateWord(game, rawWord);
  if (!verdict.ok) {
    game.feedback = { kind: 'bad', text: verdict.reason };
    return verdict;
  }
  const word = verdict.word;
  const previous = game.chain[game.chain.length - 1];
  const scored = scoreWord(game, word);
  game.chain.push(word);
  game.used.add(word);
  game.wordsPlayed += 1;
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  game.echoesCollected += echoLetters(word, previous).length;
  game.echoPointsTotal += scored.echo * scored.multiplier;
  if (scored.thread > 0) game.threadHits += 1;
  if (word.length > game.longestWord.length) game.longestWord = word;
  game.score += scored.total;
  const levelBefore = game.level;
  game.level = 1 + Math.floor(game.wordsPlayed / WORDS_PER_LEVEL);
  game.threadLetter = pickThreadLetter(word);
  game.secondsLeft = secondsForLevel(game.level);
  const parts = [`+${scored.total}`, `${word.toUpperCase()} accepted`];
  if (scored.echo > 0) parts.push(`echo +${scored.echo}`);
  if (scored.thread > 0) parts.push(`thread +${scored.thread}`);
  if (scored.multiplier > 1) parts.push(`streak ×${scored.multiplier}`);
  if (game.level > levelBefore) parts.push(`LEVEL ${game.level}`);
  game.feedback = { kind: 'good', text: parts.join(' · '), scored };
  return { ok: true, word, scored, leveledUp: game.level > levelBefore };
}

// One timer tick of `dt` seconds; a timeout costs a life and resets the streak.
export function tick(game, dt) {
  if (game.over) return;
  game.secondsLeft -= dt;
  if (game.secondsLeft > 0) return;
  game.lives -= 1;
  game.streak = 0;
  if (game.lives <= 0) {
    game.over = true;
    game.feedback = { kind: 'bad', text: 'Time up — the chain breaks.' };
    return;
  }
  game.secondsLeft = secondsForLevel(game.level);
  game.feedback = { kind: 'bad', text: `Time up! ${game.lives} ${game.lives === 1 ? 'life' : 'lives'} left.` };
}

// A hint names one playable word for the current letter, at a small cost.
export function useHint(game) {
  if (game.hints <= 0) {
    game.feedback = { kind: 'bad', text: 'No hints left.' };
    return null;
  }
  const need = requiredLetter(game);
  const minLength = minLengthForLevel(game.level);
  const options = (BY_LETTER.get(need) ?? []).filter((word) => word.length >= minLength && !game.used.has(word));
  if (options.length === 0) {
    game.feedback = { kind: 'bad', text: 'No hint available for this letter.' };
    return null;
  }
  game.hints -= 1;
  game.score = Math.max(0, game.score - HINT_COST);
  const word = options[Math.floor(Math.random() * options.length)];
  game.feedback = { kind: 'hint', text: `Hint: try ${word.toUpperCase()} (−${HINT_COST}).` };
  return word;
}
