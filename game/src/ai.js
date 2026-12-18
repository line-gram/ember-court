// The Ash Warden's brain: spend energy greedily, remove threats,
// then send every ready ally at the best target it can reach.
(function () {
  'use strict';

  const { BY_ID } = window.EmberCards;
  const S = window.EmberState;

  function cardValue(state, card) {
    let value = card.cost * 2;
    if (card.kind === 'ally') value += card.atk + card.hp * 0.8;
    if (card.effect) {
      if (card.effect.damage) value += card.effect.damage * 1.6;
      if (card.effect.blast) value += state.player.board.length * 2.2;
      if (card.effect.draw) value += card.effect.draw * 1.8;
      if (card.effect.heal && state.enemy.life < 16) value += 3;
      if (card.effect.buffAll) value += state.enemy.board.length * 1.6;
      if (card.effect.energy) value += 1;
    }
    // Lethal damage is priceless.
    if (card.effect && card.effect.damage && card.effect.damage >= state.player.life) value += 100;
    return value;
  }

  function choosePlay(state) {
    const enemy = state.enemy;
    let best = -1;
    let bestValue = 0;
    enemy.hand.forEach((cardId, index) => {
      const check = S.canPlay(state, enemy, index);
      if (!check.ok) return;
      const value = cardValue(state, BY_ID[cardId]) + state.rng.next() * 0.6;
      if (value > bestValue) {
        bestValue = value;
        best = index;
      }
    });
    return best;
  }

  function chooseAttack(state, attacker) {
    const legal = S.legalTargets(state, state.player);
    // Go for lethal, or face when the board is clear of guards and
    // no trade is profitable.
    if (legal.hero && attacker.atk >= state.player.life) return { hero: true };
    let bestTarget = null;
    let bestGain = -Infinity;
    for (const defender of legal.allies) {
      const kills = attacker.atk >= defender.hp;
      const dies = defender.atk >= attacker.hp;
      let gain = 0;
      if (kills) gain += 4 + defender.atk;
      if (dies) gain -= 3 + attacker.atk * 0.6;
      if (!kills && !dies) gain += 0.4;
      if (defender.guard) gain += 1.2;
      if (gain > bestGain) {
        bestGain = gain;
        bestTarget = { uid: defender.uid };
      }
    }
    if (legal.hero && bestGain < attacker.atk * 0.55) return { hero: true };
    if (bestTarget) return bestTarget;
    return legal.hero ? { hero: true } : null;
  }

  // Returns a list of steps so the UI can animate them one by one.
  // Each step is a function that mutates state and returns a sound name.
  function planTurn(state) {
    const steps = [];
    steps.push(() => {
      S.startTurn(state, state.enemy, false);
      S.log(state, 'The Ash Warden draws and gathers energy.', '');
      return 'turn';
    });
    // Play cards until nothing affordable remains (bounded loop).
    for (let guard = 0; guard < 8; guard += 1) {
      steps.push(() => {
        if (state.phase !== 'enemy') return null;
        const index = choosePlay(state);
        if (index < 0) return null;
        const result = S.playCard(state, state.enemy, state.player, index);
        return result.ok ? (result.card.kind === 'spell' ? 'spell' : 'play') : null;
      });
    }
    // Attack with each ready ally; the list is rebuilt as boards change.
    for (let guard = 0; guard < 6; guard += 1) {
      steps.push(() => {
        if (state.phase !== 'enemy') return null;
        const attacker = state.enemy.board.find((ally) => ally.ready);
        if (!attacker) return null;
        const target = chooseAttack(state, attacker);
        if (!target) {
          attacker.ready = false;
          return null;
        }
        const result = S.attack(state, state.enemy, state.player, attacker.uid, target);
        return result.ok ? 'strike' : null;
      });
    }
    steps.push(() => {
      if (state.phase === 'enemy') S.endEnemyTurn(state);
      return 'deal';
    });
    return steps;
  }

  window.EmberAI = { planTurn, choosePlay, chooseAttack };
})();
