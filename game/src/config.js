// Echo Chain tuning: one place for every number the rules use.
export const START_LIVES = 3;
export const START_HINTS = 3;
export const BASE_SECONDS = 25;
export const MIN_SECONDS = 14;
export const WORDS_PER_LEVEL = 5;
export const BASE_POINTS_PER_LETTER = 10;
export const ECHO_POINTS = 5;
export const THREAD_BONUS = 15;
export const HINT_COST = 10;
export const MAX_WORD_LENGTH = 12;

// The seed word each run opens with; its last letter starts the chain.
export const SEED_WORD = 'ember';

// Minimum word length grows with the level, capped so late levels stay fair.
export function minLengthForLevel(level) {
  return Math.min(3 + Math.floor((level - 1) / 2), 5);
}

// Seconds allowed per word shrink a little each level.
export function secondsForLevel(level) {
  return Math.max(BASE_SECONDS - (level - 1) * 2, MIN_SECONDS);
}

// Streak multiplier: steady chains pay more.
export function multiplierForStreak(streak) {
  if (streak >= 6) return 3;
  if (streak >= 3) return 2;
  return 1;
}
