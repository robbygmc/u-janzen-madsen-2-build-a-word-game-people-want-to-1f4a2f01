// Echo Chain rendering: title with how-to-play, the play screen, and the end screen.
import { ECHO_POINTS, THREAD_BONUS, WORDS_PER_LEVEL, minLengthForLevel, multiplierForStreak, secondsForLevel } from './config.js';
import { echoLetters, previewScore, requiredLetter } from './chain.js';

const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

function hearts(lives) {
  return '♥'.repeat(lives) + '♡'.repeat(Math.max(0, 3 - lives));
}

function chainRibbon(game) {
  const tail = game.chain.slice(-7);
  const offset = game.chain.length - tail.length;
  const cells = tail.map((word, index) => {
    const isTail = index === tail.length - 1;
    const previous = offset + index > 0 ? game.chain[offset + index - 1] : '';
    const echoes = new Set(previous ? echoLetters(word, previous) : []);
    const letters = [...word].map((letter, i) => {
      const link = isTail && i === word.length - 1;
      const echo = echoes.has(letter);
      return `<span class="letter${link ? ' link' : ''}${echo ? ' echo' : ''}">${letter.toUpperCase()}</span>`;
    }).join('');
    return `<div class="domino${isTail ? ' tail pop' : ''}">${letters}</div>`;
  }).join('<div class="joiner">→</div>');
  const more = offset > 0 ? `<div class="chain-count">+${offset} woven</div>` : '';
  return `<div class="chain" aria-label="Word chain">${more}${cells}</div>`;
}

// Sparkle burst + floating points shown the moment a word lands.
function burstLayer(ui) {
  if (!ui.burst) return '';
  const sparks = Array.from({ length: 14 }, (_, i) => {
    const angle = (i / 14) * 360;
    return `<span class="spark" style="--a:${angle}deg"></span>`;
  }).join('');
  return `<div class="burst" aria-hidden="true">${sparks}<span class="burst-points">+${ui.burst.points}</span></div>`;
}

function typedTiles(typed, need) {
  const shown = typed.length > 0 ? typed : need;
  const tiles = [...shown.toUpperCase()].map((letter, i) => {
    const ghost = typed.length === 0;
    const link = i === 0;
    return `<span class="tile${link ? ' link' : ''}${ghost ? ' ghost' : ''}">${letter}</span>`;
  }).join('');
  return `<div class="tiles">${tiles}<span class="caret"></span></div>`;
}

function keyboard(need) {
  return KEY_ROWS.map((row) => {
    const keys = [...row].map((letter) => {
      const cls = letter === need ? 'key need' : 'key';
      return `<button type="button" class="${cls}" data-key="${letter}">${letter.toUpperCase()}</button>`;
    }).join('');
    return `<div class="keyrow">${keys}</div>`;
  }).join('');
}

function howToPanel() {
  return `
  <section class="howto" aria-label="How to play">
    <h2>How to play</h2>
    <p><strong>The twist:</strong> every word must <strong>start with the last letter</strong> of the word before it — you are weaving one long chain.</p>
    <ul>
      <li><strong>Echo letters:</strong> letters that also appear in the previous word score <strong>+${ECHO_POINTS} each</strong>.</li>
      <li><strong>Thread letter:</strong> include the glowing thread letter for <strong>+${THREAD_BONUS}</strong>.</li>
      <li><strong>Streak:</strong> 3 words in a row doubles your score, 6 triples it.</li>
      <li><strong>Clock:</strong> each word has a timer. Time out and you lose a life. You have 3 lives.</li>
      <li><strong>Levels:</strong> every 5 words the minimum length grows and the clock shrinks.</li>
    </ul>
    <p class="controls">Type with your keyboard and press <kbd>Enter</kbd>, or tap the letter keys. <kbd>Backspace</kbd> deletes. The Hint button names a playable word for 10 points.</p>
  </section>`;
}

function header(game) {
  const intoLevel = game.wordsPlayed % WORDS_PER_LEVEL;
  const progress = Math.round((intoLevel / WORDS_PER_LEVEL) * 100);
  return `
  <header class="topbar">
    <div class="brand">ECHO<span>CHAIN</span></div>
    <div class="stats">
      <div class="stat"><label>Score</label><strong>${game.score}</strong></div>
      <div class="stat"><label>Lives</label><strong class="hearts">${hearts(game.lives)}</strong></div>
      <div class="stat level-stat"><label>Level ${game.level}</label><div class="level-track"><div class="level-fill" style="width:${progress}%"></div></div><small>${intoLevel}/${WORDS_PER_LEVEL} words</small></div>
      <div class="stat"><label>Streak</label><strong>${game.streak} ×${multiplierForStreak(game.streak + 1)}</strong></div>
      <div class="stat"><label>Chain</label><strong>${game.chain.length}</strong></div>
    </div>
  </header>`;
}

export function renderTitle(root) {
  root.innerHTML = `
    <div class="screen title-screen">
      <div class="hero">
        <div class="brand big">ECHO<span>CHAIN</span></div>
        <p class="tagline">Weave words. Chase echoes. Don't break the chain.</p>
        <div class="demo-chain">
          <div class="domino">EMBER</div><div class="joiner">→</div>
          <div class="domino">RIVER</div><div class="joiner">→</div>
          <div class="domino tail">ROCKET</div>
        </div>
        <p class="demo-note">EMBER ends in <b>R</b> → RIVER ends in <b>R</b> → ROCKET. Letters echoing from the last word pay double.</p>
        <button type="button" class="primary" data-action="start">Start the chain</button>
        <div class="chips">
          <span class="chip">Echo letters +5</span>
          <span class="chip">Thread letter +15</span>
          <span class="chip">Streak ×3</span>
          <span class="chip">3 lives</span>
        </div>
      </div>
      ${howToPanel()}
    </div>`;
}

export function renderPlay(root, game, ui) {
  const need = requiredLetter(game);
  const previous = game.chain[game.chain.length - 1];
  const echoes = echoLetters(ui.typed, previous);
  const seconds = Math.max(0, Math.ceil(game.secondsLeft));
  const timerPct = Math.max(0, Math.min(100, (game.secondsLeft / secondsForLevel(game.level)) * 100));
  const feedback = game.feedback
    ? `<div class="feedback ${game.feedback.kind}" role="status">${game.feedback.text}</div>`
    : '<div class="feedback idle">Your move — weave the next word.</div>';
  const preview = previewScore(game, ui.typed);
  const previewChip = preview && ui.typed.length >= minLengthForLevel(game.level)
    ? `<div class="preview-chip">Worth <strong>+${preview.total}</strong>${preview.echo > 0 ? ` · echo +${preview.echo}` : ''}${preview.thread > 0 ? ` · thread +${preview.thread}` : ''}${preview.multiplier > 1 ? ` · ×${preview.multiplier}` : ''}</div>`
    : '';
  root.innerHTML = `
    <div class="screen play-screen">
      ${header(game)}
      <div class="layout">
        <section class="board">
          ${burstLayer(ui)}
          ${chainRibbon(game)}
          <div class="prompt">
            Next word starts with <span class="need-letter">${need.toUpperCase()}</span>
            · thread letter <span class="thread-letter">${game.threadLetter.toUpperCase()}</span> (+${THREAD_BONUS})
            · at least ${minLengthForLevel(game.level)} letters
          </div>
          <div class="timer" aria-label="Time left"><div class="timer-fill${seconds <= 5 ? ' low' : ''}" style="width:${timerPct}%"></div><span>${seconds}s</span></div>
          <div class="entry${ui.shake ? ' shake' : ''}">${typedTiles(ui.typed, need)}</div>
          ${previewChip}
          ${echoes.length > 0 ? `<div class="echo-note">Echo letters: ${echoes.map((l) => l.toUpperCase()).join(' ')} (+${echoes.length * ECHO_POINTS})</div>` : '<div class="echo-note dim">Echo letters from ' + previous.toUpperCase() + ' score +' + ECHO_POINTS + ' each</div>'}
          ${feedback}
          <div class="actions">
            <button type="button" class="primary" data-action="submit">Weave word</button>
            <button type="button" data-action="clear">Clear</button>
            <button type="button" data-action="hint">Hint (${game.hints})</button>
          </div>
          <div class="keyboard">${keyboard(need)}</div>
        </section>
        <aside class="side">
          ${howToPanel()}
          <section class="chainlog" aria-label="Chain so far">
            <h2>Chain so far</h2>
            <p>${game.chain.map((w) => w.toUpperCase()).join(' → ')}</p>
            <p class="dim">Longest: ${game.longestWord.toUpperCase()} · Best streak: ${game.bestStreak}</p>
          </section>
        </aside>
      </div>
    </div>`;
}

export function renderEnd(root, game) {
  root.innerHTML = `
    <div class="screen end-screen">
      ${header(game)}
      <section class="endcard">
        <h1>The chain breaks</h1>
        <div class="final-score">${game.score}</div>
        <p class="dim">final score</p>
        <div class="endstats">
          <div><label>Words woven</label><strong>${game.wordsPlayed}</strong></div>
          <div><label>Chain length</label><strong>${game.chain.length}</strong></div>
          <div><label>Best streak</label><strong>${game.bestStreak}</strong></div>
          <div><label>Longest word</label><strong>${game.longestWord.toUpperCase()}</strong></div>
          <div><label>Echoes caught</label><strong>${game.echoesCollected}</strong></div>
          <div><label>Echo points</label><strong>${game.echoPointsTotal}</strong></div>
          <div><label>Thread hits</label><strong>${game.threadHits}</strong></div>
          <div><label>Level reached</label><strong>${game.level}</strong></div>
        </div>
        <p class="chainline">${game.chain.map((w) => w.toUpperCase()).join(' → ')}</p>
        <button type="button" class="primary" data-action="restart">Weave again</button>
      </section>
      ${howToPanel()}
    </div>`;
}
