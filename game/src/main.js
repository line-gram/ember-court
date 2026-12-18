// Ember Court entry point: wires state, AI, rendering and input into
// one playable duel. Click a hand card to play it; click a glowing
// ally, then a target, to strike; end the turn and the Warden answers.
(function () {
  'use strict';

  const S = window.EmberState;
  const R = window.EmberRender;
  const sounds = window.EmberAudio.sounds;
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');

  let state = S.newDuel(window.EmberRandom.seedFromQuery());
  let enemyTimer = null;

  const handlers = {
    onHandCard(index) {
      if (state.phase !== 'player') return;
      if (state.selectedHand === index) {
        playSelected(index);
      } else {
        state.selectedHand = index;
        state.selectedAttacker = -1;
        const card = window.EmberCards.BY_ID[state.player.hand[index]];
        state.message = card.name + ' — click again (or press Enter) to play it for ' + card.cost + ' energy.';
        sounds.draw();
        refresh();
      }
    },
    onBoardAlly(isPlayer, uid) {
      if (state.phase !== 'player') return;
      if (isPlayer) {
        const ally = state.player.board.find((a) => a.uid === uid);
        if (!ally) return;
        if (!ally.ready) {
          state.message = window.EmberCards.BY_ID[ally.cardId].name + ' is still catching its breath.';
          refresh();
          return;
        }
        state.selectedAttacker = state.selectedAttacker === uid ? -1 : uid;
        state.selectedHand = -1;
        state.message = state.selectedAttacker >= 0
          ? 'Choose a target: an enemy ally, or the Warden himself.'
          : 'Strike cancelled.';
        sounds.draw();
        refresh();
      } else if (state.selectedAttacker >= 0) {
        strike({ uid });
      }
    },
  };

  function refresh() {
    R.render(state, handlers);
    if (state.phase === 'won' || state.phase === 'lost') {
      R.endScreen(state);
      const again = document.getElementById('again-btn');
      if (again) again.addEventListener('click', () => newGame());
    }
  }

  function playSelected(index) {
    const result = S.playCard(state, state.player, state.enemy, index);
    if (!result.ok) {
      state.message = result.why;
      sounds.hurt();
    } else {
      state.selectedHand = -1;
      state.message = result.card.kind === 'spell'
        ? result.card.name + ' resolves in a flare of light.'
        : result.card.name + ' takes its place in the court.';
      sounds[result.card.kind === 'spell' ? 'spell' : 'play']();
      if (result.card.effect && result.card.effect.heal) sounds.heal();
    }
    refresh();
  }

  function strike(target) {
    const result = S.attack(state, state.player, state.enemy, state.selectedAttacker, target);
    if (!result.ok) {
      state.message = result.why;
      sounds.hurt();
    } else {
      state.selectedAttacker = -1;
      state.message = 'A clean strike! Any other ally ready?';
      sounds.strike();
      if (state.phase === 'won') sounds.win();
    }
    refresh();
  }

  function runEnemyTurn() {
    const steps = window.EmberAI.planTurn(state);
    let index = 0;
    const stepOnce = () => {
      if (index >= steps.length) {
        enemyTimer = null;
        if (state.phase === 'lost') sounds.lose();
        refresh();
        return;
      }
      const soundName = steps[index]();
      index += 1;
      if (soundName && sounds[soundName]) sounds[soundName]();
      refresh();
      if (state.phase === 'won' || state.phase === 'lost') {
        if (state.phase === 'lost') sounds.lose();
        enemyTimer = null;
        return;
      }
      enemyTimer = setTimeout(stepOnce, soundName ? 620 : 60);
    };
    enemyTimer = setTimeout(stepOnce, 450);
  }

  function endTurn() {
    if (state.phase !== 'player') return;
    S.endPlayerTurn(state);
    sounds.turn();
    refresh();
    runEnemyTurn();
  }

  function newGame() {
    if (enemyTimer) clearTimeout(enemyTimer);
    enemyTimer = null;
    state = S.newDuel((Date.now() % 2147483647) >>> 0);
    R.hideOverlay();
    S.startTurn(state, state.player, true);
    S.log(state, 'The duel begins. Your lantern is lit.', 'good');
    state.message = 'Round 1 — play a card, then end your turn.';
    sounds.deal();
    refresh();
  }

  function cycleTarget(direction) {
    if (state.phase !== 'player' || state.selectedAttacker < 0) return;
    const legal = S.legalTargets(state, state.enemy);
    const options = legal.allies.map((ally) => ({ uid: ally.uid }));
    if (legal.hero) options.push({ hero: true });
    if (options.length === 0) return;
    state.targetCursor = (state.targetCursor + direction + options.length) % options.length;
    const chosen = options[state.targetCursor];
    state.message = chosen.hero
      ? 'Target: the Ash Warden. Press Enter to strike.'
      : 'Target: ' + window.EmberCards.BY_ID[state.enemy.board.find((a) => a.uid === chosen.uid).cardId].name +
        '. Press Enter to strike.';
    refresh();
  }

  const actions = {
    pickHand(index) {
      if (state.phase !== 'player' || index >= state.player.hand.length) return;
      handlers.onHandCard(index);
    },
    confirm() {
      if (state.phase === 'title') { newGame(); return; }
      if (state.phase === 'won' || state.phase === 'lost') { newGame(); return; }
      if (state.phase !== 'player') return;
      if (state.selectedHand >= 0) { playSelected(state.selectedHand); return; }
      if (state.selectedAttacker >= 0) {
        const legal = S.legalTargets(state, state.enemy);
        const options = legal.allies.map((ally) => ({ uid: ally.uid }));
        if (legal.hero) options.push({ hero: true });
        const chosen = options[Math.min(state.targetCursor, options.length - 1)];
        if (chosen) strike(chosen);
      }
    },
    cycleTarget,
    cycleAttacker() {
      if (state.phase !== 'player') return;
      const ready = state.player.board.filter((ally) => ally.ready);
      if (ready.length === 0) return;
      const at = ready.findIndex((ally) => ally.uid === state.selectedAttacker);
      const next = ready[(at + 1) % ready.length];
      handlers.onBoardAlly(true, next.uid);
    },
    endTurn,
    help() {
      R.helpScreen();
      const close = document.getElementById('help-close-btn');
      if (close) close.addEventListener('click', () => {
        if (state.phase === 'title') showTitle();
        else { R.hideOverlay(); refresh(); }
      });
    },
    cancel() {
      state.selectedHand = -1;
      state.selectedAttacker = -1;
      R.hideOverlay();
      if (state.phase === 'title') showTitle();
      else refresh();
    },
  };

  function showTitle() {
    R.titleScreen();
    const start = document.getElementById('start-btn');
    if (start) start.addEventListener('click', () => newGame());
    const help = document.getElementById('title-help-btn');
    if (help) help.addEventListener('click', () => actions.help());
  }

  document.getElementById('end-turn').addEventListener('click', endTurn);
  document.getElementById('new-btn').addEventListener('click', () => newGame());
  document.getElementById('help-btn').addEventListener('click', () => actions.help());
  document.getElementById('sound-btn').addEventListener('click', (event) => {
    const on = window.EmberAudio.toggle();
    event.target.textContent = on ? '♪ Sound on' : '♪ Sound off';
  });
  document.querySelector('.enemy-hero').addEventListener('click', () => {
    if (state.phase === 'player' && state.selectedAttacker >= 0) strike({ hero: true });
  });
  window.EmberInput.bindKeyboard(actions);

  if (shot === 'title') {
    S.startTurn(state, state.player, true);
    state.phase = 'title';
    refresh();
    showTitle();
  } else if (shot === 'play' || shot === 'win' || shot === 'loss') {
    window.EmberShots.applyShot(state, shot);
    if (shot === 'play') R.hideOverlay();
    refresh();
  } else {
    S.startTurn(state, state.player, true);
    state.phase = 'title';
    refresh();
    showTitle();
  }
})();
