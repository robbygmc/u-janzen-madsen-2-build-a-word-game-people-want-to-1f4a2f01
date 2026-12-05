// Echo Chain Duel input: physical keyboard plus the on-screen letter keys.
// Input locks while the Echo is taking its turn.
import { MAX_WORD_LENGTH } from './config.js';
import { soundKey } from './audio.js';

// handlers: { onType(typed), onSubmit(), onClear(), onHint(), onRescue(), onStart() }
export function bindInput(root, ui, handlers) {
  window.addEventListener('keydown', (event) => {
    if (ui.screen === 'title' || ui.screen === 'end') {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handlers.onStart();
      }
      return;
    }
    if (ui.screen !== 'play' || ui.locked) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      handlers.onSubmit();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      ui.typed = ui.typed.slice(0, -1);
      handlers.onType();
    } else if (/^[a-zA-Z]$/.test(event.key) && ui.typed.length < MAX_WORD_LENGTH) {
      ui.typed += event.key.toLowerCase();
      soundKey();
      handlers.onType();
    }
  });

  root.addEventListener('click', (event) => {
    const keyButton = event.target.closest('[data-key]');
    if (keyButton && ui.screen === 'play' && !ui.locked) {
      if (ui.typed.length < MAX_WORD_LENGTH) {
        ui.typed += keyButton.dataset.key;
        soundKey();
        handlers.onType();
      }
      return;
    }
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton) return;
    const action = actionButton.dataset.action;
    if (action === 'start' || action === 'restart') handlers.onStart();
    else if (ui.locked) return;
    else if (action === 'submit') handlers.onSubmit();
    else if (action === 'clear') handlers.onClear();
    else if (action === 'hint') handlers.onHint();
    else if (action === 'rescue') handlers.onRescue();
  });
}
