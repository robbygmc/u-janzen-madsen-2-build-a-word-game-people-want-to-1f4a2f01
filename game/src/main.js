// Echo Chain Duel entry: wires duel rules, rendering, input and the
// turn timer. After your move the Echo answers a beat later.
import { createGame, echoTurn, playWord, tick, useHint, useRescue } from './chain.js';
import { bindInput } from './input.js';
import { renderEnd, renderPlay, renderTitle } from './render.js';
import { stageShot } from './shots.js';
import { soundAccept, soundGameOver, soundLevelUp, soundReject } from './audio.js';

const root = document.getElementById('app');
const status = document.getElementById('status');
const ui = { screen: 'title', typed: '', shake: false, burst: null, locked: false };
let game = createGame();
let timerId = null;
let echoPending = false;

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

function scheduleEcho() {
  if (echoPending || game.over) return;
  echoPending = true;
  ui.locked = true;
  draw();
  setTimeout(() => {
    echoPending = false;
    const result = echoTurn(game);
    ui.locked = false;
    if (result && result.scored) {
      ui.burst = { points: result.scored.total };
      soundAccept();
      setTimeout(() => {
        ui.burst = null;
        draw();
      }, 900);
    }
    if (game.over) {
      ui.screen = 'end';
      stopTimer();
      if (game.winner === 'you') soundLevelUp();
      else soundGameOver();
    }
    draw();
  }, 950);
}

function startTimer() {
  stopTimer();
  timerId = setInterval(() => {
    tick(game, 0.1);
    if (game.over) {
      ui.screen = 'end';
      stopTimer();
      if (game.winner === 'you') soundLevelUp();
      else soundGameOver();
    } else if (game.turn === 'echo') {
      scheduleEcho();
    }
    draw();
  }, 100);
}

function startRun() {
  game = createGame();
  ui.screen = 'play';
  ui.typed = '';
  ui.shake = false;
  ui.locked = false;
  echoPending = false;
  draw();
  startTimer();
}

function submitWord() {
  if (ui.locked) return;
  const result = playWord(game, ui.typed);
  if (result.ok) {
    ui.typed = '';
    ui.shake = false;
    ui.burst = { points: result.scored.total };
    setTimeout(() => {
      ui.burst = null;
      draw();
    }, 900);
    soundAccept();
    if (game.over) {
      ui.screen = 'end';
      stopTimer();
      soundLevelUp();
    } else {
      scheduleEcho();
    }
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
    if (!ui.locked) useHint(game);
    draw();
  },
  onRescue: () => {
    if (!ui.locked) {
      useRescue(game);
      ui.typed = '';
    }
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
  ui.locked = staged.locked ?? false;
  draw();
} else {
  draw();
}
