// Duel state and rules. Pure logic, no DOM: the renderer reads this,
// the AI plays through the same functions the player uses.
(function () {
  'use strict';

  const { BY_ID, buildDeck } = window.EmberCards;
  const MAX_BOARD = 5;
  const MAX_HAND = 7;
  const START_LIFE = 30;

  let nextUid = 1;

  function makeSide(name, rng) {
    return {
      name,
      life: START_LIFE,
      maxLife: START_LIFE,
      deck: buildDeck(rng),
      hand: [],
      board: [],
      energy: 0,
      maxEnergy: 0,
      fatigue: 0,
    };
  }

  function newDuel(seed) {
    const rng = window.EmberRandom.makeRng(seed);
    const state = {
      seed,
      rng,
      round: 1,
      phase: 'title', // title | player | enemy | won | lost
      player: makeSide('You', rng),
      enemy: makeSide('The Ash Warden', rng),
      selectedHand: -1,
      selectedAttacker: -1,
      targetCursor: 0,
      score: 0,
      log: [],
      message: 'Play a card, then strike.',
      lastPlayedUid: -1,
    };
    drawCards(state, state.player, 4);
    drawCards(state, state.enemy, 4);
    return state;
  }

  function log(state, text, kind) {
    state.log.unshift({ text, kind: kind || '' });
    if (state.log.length > 14) state.log.length = 14;
  }

  function drawCards(state, side, count) {
    let drawn = 0;
    for (let i = 0; i < count; i += 1) {
      if (side.deck.length === 0) {
        side.fatigue += 1;
        side.life -= side.fatigue;
        log(state, side.name + ' draws from an empty deck and takes ' + side.fatigue + ' fatigue.', 'bad');
        continue;
      }
      const id = side.deck.pop();
      if (side.hand.length < MAX_HAND) {
        side.hand.push(id);
        drawn += 1;
      } else {
        log(state, side.name + ' burns a card — hand is full.', '');
      }
    }
    return drawn;
  }

  function startTurn(state, side, isPlayer) {
    side.maxEnergy = Math.min(10, 2 + state.round);
    side.energy = side.maxEnergy;
    for (const ally of side.board) ally.ready = true;
    drawCards(state, side, 1);
    if (isPlayer) {
      state.phase = 'player';
      state.selectedHand = -1;
      state.selectedAttacker = -1;
      state.message = 'Round ' + state.round + ' — play cards, strike, then end your turn.';
    }
  }

  function summon(state, side, cardId) {
    const card = BY_ID[cardId];
    const ally = {
      uid: nextUid++,
      cardId,
      atk: card.atk,
      hp: card.hp,
      maxHp: card.hp,
      ready: Boolean(card.swift),
      guard: Boolean(card.guard),
      justPlayed: true,
    };
    side.board.push(ally);
    state.lastPlayedUid = ally.uid;
    return ally;
  }

  function applyEffect(state, side, foe, card) {
    const effect = card.effect;
    if (!effect) return;
    if (effect.damage) {
      foe.life -= effect.damage;
      log(state, card.name + ' deals ' + effect.damage + ' damage to ' + foe.name + '.', side === state.player ? 'good' : 'bad');
      if (side === state.player) state.score += effect.damage * 10;
    }
    if (effect.blast) {
      for (const ally of foe.board) ally.hp -= effect.blast;
      log(state, card.name + ' scorches every enemy ally for ' + effect.blast + '.', side === state.player ? 'good' : 'bad');
      sweepDead(state, foe, side);
    }
    if (effect.heal) {
      side.life = Math.min(side.maxLife, side.life + effect.heal);
      log(state, side.name + ' heals for ' + effect.heal + '.', side === state.player ? 'good' : '');
    }
    if (effect.draw) drawCards(state, side, effect.draw);
    if (effect.energy) side.energy += effect.energy;
    if (effect.buffAll) {
      for (const ally of side.board) {
        ally.atk += effect.buffAll.atk;
        ally.hp += effect.buffAll.hp;
        ally.maxHp += effect.buffAll.hp;
      }
      log(state, side.name + "'s allies grow thornier (+1/+2).", side === state.player ? 'good' : 'bad');
    }
  }

  function canPlay(state, side, handIndex) {
    const card = BY_ID[side.hand[handIndex]];
    if (!card) return { ok: false, why: 'No card there.' };
    if (card.cost > side.energy) return { ok: false, why: 'Not enough energy for ' + card.name + '.' };
    if (card.kind === 'ally' && side.board.length >= MAX_BOARD) {
      return { ok: false, why: 'Your court is full (5 allies).' };
    }
    return { ok: true, card };
  }

  function playCard(state, side, foe, handIndex) {
    const check = canPlay(state, side, handIndex);
    if (!check.ok) return check;
    const card = check.card;
    side.hand.splice(handIndex, 1);
    side.energy -= card.cost;
    if (card.kind === 'ally') {
      summon(state, side, card.id);
      log(state, side.name + ' plays ' + card.name + ' (' + card.atk + '/' + card.hp + ').', side === state.player ? 'good' : '');
    } else {
      log(state, side.name + ' casts ' + card.name + '.', side === state.player ? 'good' : 'bad');
    }
    applyEffect(state, side, foe, card);
    if (side === state.player) state.score += 5 + card.cost * 2;
    checkEnd(state);
    return { ok: true, card };
  }

  function legalTargets(state, foe) {
    const guards = foe.board.filter((ally) => ally.guard);
    if (guards.length > 0) return { allies: guards, hero: false };
    return { allies: foe.board.slice(), hero: true };
  }

  function sweepDead(state, side, killerSide) {
    const dead = side.board.filter((ally) => ally.hp <= 0);
    for (const ally of dead) {
      const card = BY_ID[ally.cardId];
      log(state, card.name + ' falls.', side === state.enemy ? 'good' : 'bad');
      if (killerSide === state.player && side === state.enemy) state.score += 25 + card.cost * 5;
    }
    side.board = side.board.filter((ally) => ally.hp > 0);
    return dead.length;
  }

  // target: { hero: true } or { uid } of a foe ally.
  function attack(state, side, foe, attackerUid, target) {
    const attacker = side.board.find((ally) => ally.uid === attackerUid);
    if (!attacker || !attacker.ready) return { ok: false, why: 'That ally cannot strike yet.' };
    const legal = legalTargets(state, foe);
    const attackerCard = BY_ID[attacker.cardId];
    attacker.ready = false;
    if (target.hero) {
      if (!legal.hero) return { ok: false, why: 'A Guard ally blocks the way.' };
      foe.life -= attacker.atk;
      log(state, attackerCard.name + ' strikes ' + foe.name + ' for ' + attacker.atk + '.', side === state.player ? 'good' : 'bad');
      if (side === state.player) state.score += attacker.atk * 10;
    } else {
      const defender = foe.board.find((ally) => ally.uid === target.uid);
      if (!defender) return { ok: false, why: 'That target is gone.' };
      if (!legal.allies.includes(defender)) return { ok: false, why: 'A Guard ally must be struck first.' };
      defender.hp -= attacker.atk;
      attacker.hp -= defender.atk;
      log(state, attackerCard.name + ' trades blows with ' + BY_ID[defender.cardId].name + '.', '');
      sweepDead(state, foe, side);
      sweepDead(state, side, foe);
    }
    checkEnd(state);
    return { ok: true };
  }

  function checkEnd(state) {
    if (state.phase === 'won' || state.phase === 'lost') return state.phase;
    if (state.enemy.life <= 0) {
      state.phase = 'won';
      state.score += 300 + state.player.life * 10;
      log(state, 'The Ash Warden kneels. The court is yours!', 'good');
    } else if (state.player.life <= 0) {
      state.phase = 'lost';
      log(state, 'Your lantern gutters out…', 'bad');
    }
    return state.phase;
  }

  function endPlayerTurn(state) {
    if (state.phase !== 'player') return;
    state.phase = 'enemy';
    state.selectedHand = -1;
    state.selectedAttacker = -1;
    for (const ally of state.player.board) ally.justPlayed = false;
    state.message = 'The Ash Warden moves…';
  }

  function endEnemyTurn(state) {
    for (const ally of state.enemy.board) ally.justPlayed = false;
    state.round += 1;
    startTurn(state, state.player, true);
    log(state, '— Round ' + state.round + ' —', '');
  }

  window.EmberState = {
    MAX_BOARD, MAX_HAND, START_LIFE,
    newDuel, log, drawCards, startTurn, summon, canPlay, playCard,
    legalTargets, attack, checkEnd, endPlayerTurn, endEnemyTurn,
  };
})();
