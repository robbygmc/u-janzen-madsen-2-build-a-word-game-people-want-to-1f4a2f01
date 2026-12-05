// Echo Chain Duel rendering: title with how-to-play, the duel screen
// with its score race, and the match-end screen.
import { ECHO_POINTS, TARGET_SCORE, TRAP_BONUS, TURN_SECONDS } from './config.js';
import { echoLetters, isTrapLetter, previewScore, previousWord, requiredLetter } from './chain.js';

const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

function raceBar(label, score, cls) {
  const pct = Math.max(0, Math.min(100, (score / TARGET_SCORE) * 100));
  return `
    <div class="race ${cls}">
      <div class="race-head"><span>${label}</span><strong>${score}</strong></div>
      <div class="race-track"><div class="race-fill" style="width:${pct}%"></div></div>
    </div>`;
}

function header(game) {
  const turnLabel = game.over ? 'Match over' : game.turn === 'you' ? 'Your turn' : 'Echo’s turn';
  return `
  <header class="topbar duel-top">
    <div class="brand">ECHO<span>CHAIN</span><span class="duel-tag">DUEL</span></div>
    <div class="races">
      ${raceBar('YOU', game.youScore, 'you')}
      ${raceBar('ECHO', game.echoScore, 'echo')}
      <div class="race-goal">First to ${TARGET_SCORE} · ${turnLabel}</div>
    </div>
    <div class="stats">
      <div class="stat"><label>Hints</label><strong>${game.hints}</strong></div>
      <div class="stat"><label>Rescues</label><strong>${game.rescues}</strong></div>
      <div class="stat"><label>Exchange</label><strong>${game.exchanges}</strong></div>
    </div>
  </header>`;
}

function chainRibbon(game) {
  const tail = game.chain.slice(-7);
  const offset = game.chain.length - tail.length;
  const cells = tail.map((entry, index) => {
    const isTail = index === tail.length - 1;
    const previous = offset + index > 0 ? game.chain[offset + index - 1].word : '';
    const echoes = new Set(previous ? echoLetters(entry.word, previous) : []);
    const letters = [...entry.word].map((letter, i) => {
      const link = isTail && i === entry.word.length - 1;
      const echo = echoes.has(letter);
      return `<span class="letter${link ? ' link' : ''}${echo ? ' echo' : ''}">${letter.toUpperCase()}</span>`;
    }).join('');
    const owner = entry.by === 'you' ? '<span class="owner-tag you">YOU</span>'
      : entry.by === 'echo' ? '<span class="owner-tag echo">ECHO</span>' : '';
    return `<div class="domino ${entry.by}${isTail ? ' tail pop' : ''}">${letters}${owner}</div>`;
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

function keyboard(need, locked) {
  return KEY_ROWS.map((row) => {
    const keys = [...row].map((letter) => {
      const cls = letter === need ? 'key need' : 'key';
      return `<button type="button" class="${cls}" data-key="${letter}"${locked ? ' disabled' : ''}>${letter.toUpperCase()}</button>`;
    }).join('');
    return `<div class="keyrow">${keys}</div>`;
  }).join('');
}

function howToPanel() {
  return `
  <section class="howto" aria-label="How to play">
    <h2>How to play</h2>
    <p><strong>The duel:</strong> you and the Echo take turns extending one chain. Every word must <strong>start with the last letter</strong> of the word before it. <strong>First to ${TARGET_SCORE} wins.</strong></p>
    <ul>
      <li><strong>Echo letters:</strong> letters that also appear in the previous word score <strong>+${ECHO_POINTS} each</strong>.</li>
      <li><strong>Trap letters:</strong> end your word on a letter with few replies (like X or Z) for <strong>+${TRAP_BONUS}</strong> — and the Echo may stumble.</li>
      <li><strong>Clock:</strong> ${TURN_SECONDS} seconds per turn. Run out and the Echo steals points and moves.</li>
      <li><strong>Rescues:</strong> stuck on a brutal letter? A Rescue re-roots the chain to a friendlier letter. You have 2.</li>
    </ul>
    <p class="controls">Type with your keyboard and press <kbd>Enter</kbd>, or tap the letter keys. <kbd>Backspace</kbd> deletes. Hints cost 10 points.</p>
  </section>`;
}

function matchLog(game) {
  const rows = game.log.slice(-8).reverse().map((entry) => {
    if (entry.stumble) return '<li><span class="log-who echo">ECHO</span> stumbles — no reply</li>';
    if (entry.timeout) return '<li><span class="log-who you">YOU</span> ran out of time</li>';
    const who = entry.by === 'you' ? 'YOU' : 'ECHO';
    const extras = [
      entry.echo > 0 ? `echo +${entry.echo}` : '',
      entry.trap > 0 ? `trap +${entry.trap}` : '',
    ].filter(Boolean).join(' · ');
    return `<li><span class="log-who ${entry.by}">${who}</span> ${entry.word.toUpperCase()} <strong>+${entry.points}</strong>${extras ? ` <span class="dim">${extras}</span>` : ''}</li>`;
  }).join('');
  return `
  <section class="chainlog" aria-label="Match log">
    <h2>Match log</h2>
    <ul class="matchlog">${rows || '<li class="dim">No moves yet — the seed word is on the chain.</li>'}</ul>
    <p class="dim">Chain: ${game.chain.map((entry) => entry.word.toUpperCase()).join(' → ')}</p>
  </section>`;
}

export function renderTitle(root) {
  root.innerHTML = `
    <div class="screen title-screen">
      <div class="hero">
        <div class="brand big">ECHO<span>CHAIN</span></div>
        <div class="duel-banner">DUEL</div>
        <p class="tagline">Out-weave the Echo. First to ${TARGET_SCORE} wins.</p>
        <div class="demo-chain">
          <div class="domino seed">EMBER</div><div class="joiner">→</div>
          <div class="domino you">RIVER<span class="owner-tag you">YOU +65</span></div><div class="joiner">→</div>
          <div class="domino echo tail">ROCKET<span class="owner-tag echo">ECHO +70</span></div>
        </div>
        <p class="demo-note">EMBER ends in <b>R</b> → your RIVER ends in <b>R</b> → the Echo answers ROCKET. Letters echoing from the last word pay extra — and trap letters can make the Echo stumble.</p>
        <button type="button" class="primary" data-action="start">Start the duel</button>
        <div class="chips">
          <span class="chip">First to ${TARGET_SCORE}</span>
          <span class="chip">Echo letters +${ECHO_POINTS}</span>
          <span class="chip">Trap letters +${TRAP_BONUS}</span>
          <span class="chip">2 rescues</span>
        </div>
      </div>
      ${howToPanel()}
    </div>`;
}

export function renderPlay(root, game, ui) {
  const need = requiredLetter(game);
  const previous = previousWord(game);
  const locked = ui.locked || game.turn !== 'you';
  const echoes = echoLetters(ui.typed, previous);
  const seconds = Math.max(0, Math.ceil(game.secondsLeft));
  const timerPct = Math.max(0, Math.min(100, (game.secondsLeft / TURN_SECONDS) * 100));
  const feedback = game.feedback
    ? `<div class="feedback ${game.feedback.kind}" role="status">${game.feedback.text}</div>`
    : '<div class="feedback idle">Your move — weave the next word.</div>';
  const preview = previewScore(game, ui.typed);
  const previewChip = preview && ui.typed.length >= 3
    ? `<div class="preview-chip">Worth <strong>+${preview.total}</strong>${preview.echo > 0 ? ` · echo +${preview.echo}` : ''}${preview.trap > 0 ? ` · trap +${preview.trap}` : ''}</div>`
    : '';
  const trapWarning = ui.typed.length >= 3 && isTrapLetter(game, ui.typed[ui.typed.length - 1], ui.typed)
    ? `<div class="echo-note trap-note">Trap letter ${ui.typed[ui.typed.length - 1].toUpperCase()} — the Echo will struggle to reply (+${TRAP_BONUS})</div>`
    : '';
  const prompt = locked
    ? '<div class="prompt thinking">The Echo is thinking<span class="dots">…</span></div>'
    : `<div class="prompt">Your turn — start with <span class="need-letter">${need.toUpperCase()}</span> · at least 3 letters</div>`;
  root.innerHTML = `
    <div class="screen play-screen">
      ${header(game)}
      <div class="layout">
        <section class="board">
          ${burstLayer(ui)}
          ${chainRibbon(game)}
          ${prompt}
          <div class="timer" aria-label="Time left"><div class="timer-fill${seconds <= 5 && !locked ? ' low' : ''}" style="width:${locked ? 100 : timerPct}%"></div><span>${locked ? 'Echo' : `${seconds}s`}</span></div>
          <div class="entry${ui.shake ? ' shake' : ''}">${typedTiles(ui.typed, need)}</div>
          ${previewChip}
          ${trapWarning}
          ${echoes.length > 0 ? `<div class="echo-note">Echo letters: ${echoes.map((l) => l.toUpperCase()).join(' ')} (+${echoes.length * ECHO_POINTS})</div>` : '<div class="echo-note dim">Echo letters from ' + previous.toUpperCase() + ' score +' + ECHO_POINTS + ' each</div>'}
          ${feedback}
          <div class="actions">
            <button type="button" class="primary" data-action="submit"${locked ? ' disabled' : ''}>Weave word</button>
            <button type="button" data-action="clear"${locked ? ' disabled' : ''}>Clear</button>
            <button type="button" data-action="hint"${locked ? ' disabled' : ''}>Hint (${game.hints})</button>
            <button type="button" data-action="rescue"${locked ? ' disabled' : ''}>Rescue (${game.rescues})</button>
          </div>
          <div class="keyboard${locked ? ' locked' : ''}">${keyboard(need, locked)}</div>
        </section>
        <aside class="side">
          ${howToPanel()}
          ${matchLog(game)}
        </aside>
      </div>
    </div>`;
}

export function renderEnd(root, game) {
  const won = game.winner === 'you';
  root.innerHTML = `
    <div class="screen end-screen">
      ${header(game)}
      <section class="endcard">
        <h1>${won ? 'You out-wove the Echo!' : 'The Echo wins this time'}</h1>
        <div class="final-score">${game.youScore} <span class="dim">—</span> ${game.echoScore}</div>
        <p class="dim">you — echo · first to ${TARGET_SCORE}</p>
        <div class="endstats">
          <div><label>Your words</label><strong>${game.stats.youWords}</strong></div>
          <div><label>Echo words</label><strong>${game.stats.echoWords}</strong></div>
          <div><label>Echoes caught</label><strong>${game.stats.echoes}</strong></div>
          <div><label>Traps set</label><strong>${game.stats.traps}</strong></div>
          <div><label>Echo stumbles</label><strong>${game.stats.stumbles}</strong></div>
          <div><label>Longest word</label><strong>${game.stats.bestWord.toUpperCase()}</strong></div>
          <div><label>Chain length</label><strong>${game.chain.length}</strong></div>
          <div><label>Exchanges</label><strong>${game.exchanges}</strong></div>
        </div>
        <p class="chainline">${game.chain.map((entry) => entry.word.toUpperCase()).join(' → ')}</p>
        <button type="button" class="primary" data-action="restart">Duel again</button>
      </section>
      ${howToPanel()}
    </div>`;
}
