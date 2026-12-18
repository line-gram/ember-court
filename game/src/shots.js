// Screenshot scenes (?shot=title|play|win|loss): deterministic staged
// positions rendered by the game's own code, so the dossier pictures
// are real captures of real states.
(function () {
  'use strict';

  const S = window.EmberState;

  function stageAlly(state, side, cardId, ready, hpLoss) {
    const ally = S.summon(state, side, cardId);
    ally.ready = ready;
    ally.justPlayed = false;
    if (hpLoss) ally.hp -= hpLoss;
    return ally;
  }

  function stagePlay(state) {
    state.phase = 'player';
    state.round = 5;
    state.score = 420;
    state.player.life = 24;
    state.enemy.life = 19;
    state.player.maxEnergy = 7;
    state.player.energy = 4;
    state.player.hand = ['spark-volley', 'oak-sentinel', 'comet-jester', 'tidal-insight', 'pyre-knight'];
    state.enemy.hand = ['cinder-imp', 'undertow', 'briar-pup', 'oracle-owl'];
    state.player.deck = state.player.deck.slice(0, 14);
    state.enemy.deck = state.enemy.deck.slice(0, 13);
    stageAlly(state, state.enemy, 'ash-duelist', false, 1);
    stageAlly(state, state.enemy, 'deep-warden', false, 0);
    stageAlly(state, state.enemy, 'mist-serpent', false, 2);
    const fox = stageAlly(state, state.player, 'lantern-fox', true, 0);
    stageAlly(state, state.player, 'rose-champion', true, 1);
    stageAlly(state, state.player, 'tide-caller', false, 0);
    state.selectedAttacker = fox.uid;
    state.message = 'Lantern Fox is ready — strike the Guard, or find another way.';
    S.log(state, '— Round 5 —', '');
    S.log(state, 'You play Rose Champion (5/6).', 'good');
    S.log(state, 'Mist Serpent trades blows with Lantern Fox.', '');
    S.log(state, 'The Ash Warden casts Spark Volley.', 'bad');
    S.log(state, 'You draw Tidal Insight.', 'good');
  }

  function stageEnd(state, won) {
    state.round = won ? 9 : 11;
    state.score = won ? 1180 : 640;
    state.player.life = won ? 13 : 0;
    state.enemy.life = won ? 0 : 7;
    state.player.maxEnergy = 10;
    state.player.energy = won ? 2 : 0;
    state.player.hand = won ? ['starfall', 'briar-pup'] : ['mending-rain'];
    state.enemy.hand = ['cinder-imp', 'wildfire', 'hedge-medic'];
    state.player.deck = state.player.deck.slice(0, 9);
    state.enemy.deck = state.enemy.deck.slice(0, 8);
    stageAlly(state, state.player, 'ember-dragon', false, 2);
    stageAlly(state, state.player, 'lantern-fox', false, 0);
    if (!won) stageAlly(state, state.enemy, 'pyre-knight', false, 1);
    state.phase = won ? 'won' : 'lost';
    state.message = won ? 'The court is yours.' : 'The lantern dies.';
    S.log(state, won ? 'Ember Dragon strikes The Ash Warden for 9.' : 'Pyre Knight strikes You for 6.', won ? 'good' : 'bad');
    S.log(state, won ? 'The Ash Warden kneels. The court is yours!' : 'Your lantern gutters out…', won ? 'good' : 'bad');
  }

  function applyShot(state, shot) {
    if (shot === 'play') stagePlay(state);
    else if (shot === 'win') stageEnd(state, true);
    else if (shot === 'loss') stageEnd(state, false);
    return shot;
  }

  window.EmberShots = { applyShot, stagePlay, stageEnd };
})();
