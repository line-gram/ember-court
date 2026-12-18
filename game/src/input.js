// Keyboard controls: number keys pick a hand card, arrows cycle the
// strike target, Enter confirms, E ends the turn, H opens help.
(function () {
  'use strict';

  function bindKeyboard(actions) {
    document.addEventListener('keydown', (event) => {
      const key = event.key;
      if (key >= '1' && key <= '7') {
        actions.pickHand(Number(key) - 1);
      } else if (key === 'Enter' || key === ' ') {
        event.preventDefault();
        actions.confirm();
      } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        actions.cycleTarget(-1);
      } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        actions.cycleTarget(1);
      } else if (key === 'e' || key === 'E') {
        actions.endTurn();
      } else if (key === 'h' || key === 'H' || key === '?') {
        actions.help();
      } else if (key === 'Escape') {
        actions.cancel();
      } else if (key === 'Tab') {
        event.preventDefault();
        actions.cycleAttacker();
      }
    });
  }

  window.EmberInput = { bindKeyboard };
})();
