// Echo Chain entry: wires rules, rendering, input and the turn timer.
import { createGame, playWord, tick, useHint } from './chain.js';
import { bindInput } from './input.js';
import { renderEnd, renderPlay, renderTitle } from './render.js';
import { stageShot } from './shots.js';
import { soundAccept, soundGameOver, soundLevelUp, soundReject } from './audio.js';

const root = document.getElementById('app');
const status = document.getElementById('status');
const ui = { screen: 'title', typed: '', shake: false, burst: null };
let game = createGame();
let timerId = null;

function draw() {
  if (ui.screen === 'title') renderTitle(root);
  else if (ui.screen === 'end') renderEnd(root, game);
  else renderPlay(root, game, ui);
  if (game.feedback) status.textContent = game.feedback.text;
}

function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function startTimer() {
  stopTimer();
  timerId = setInterval(() => {
    tick(game, 0.1);
    if (game.over) {
      ui.screen = 'end';
      stopTimer();
      soundGameOver();
    }
    draw();
  }, 100);
}

function startRun() {
  game = createGame();
  ui.screen = 'play';
  ui.typed = '';
  ui.shake = false;
  draw();
  startTimer();
}

function submitWord() {
  const result = playWord(game, ui.typed);
  if (result.ok) {
    ui.typed = '';
    ui.shake = false;
    ui.burst = { points: result.scored.total };
    setTimeout(() => {
      ui.burst = null;
      draw();
    }, 900);
    if (result.leveledUp) soundLevelUp();
    else soundAccept();
  } else {
    ui.shake = true;
    soundReject();
    setTimeout(() => {
      ui.shake = false;
      draw();
    }, 450);
  }
  draw();
}

bindInput(root, ui, {
  onType: draw,
  onSubmit: submitWord,
  onClear: () => {
    ui.typed = '';
    draw();
  },
  onHint: () => {
    useHint(game);
    draw();
  },
  onStart: startRun,
});

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  const staged = stageShot(shot);
  game = staged.game;
  ui.screen = staged.screen;
  ui.typed = staged.typed;
  ui.burst = staged.burst ?? null;
  draw();
} else {
  draw();
}
