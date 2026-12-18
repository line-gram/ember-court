// The Ember Court card pool. Four suits, each with its own temper:
// Ember hits hard, Tide draws and flows, Thorn guards and mends,
// Star bends the rules. Every card is original to this game.
(function () {
  'use strict';

  const SUITS = {
    ember: { label: 'Ember', glyph: '▲', motto: 'Strike first, glow after.' },
    tide: { label: 'Tide', glyph: '●', motto: 'The river always returns.' },
    thorn: { label: 'Thorn', glyph: '✿', motto: 'What guards the gate, bites.' },
    star: { label: 'Star', glyph: '★', motto: 'Fate, dealt face up.' },
  };

  // kind: 'ally' stays on the board; 'spell' resolves and leaves.
  // effect keys: damage (to the enemy hero), heal, draw, buffAll,
  // blast (to every enemy ally), energy, ward (shield your hero).
  const POOL = [
    { id: 'cinder-imp', name: 'Cinder Imp', suit: 'ember', kind: 'ally', cost: 1, atk: 2, hp: 1, glyph: '♟', text: 'Swift — may strike the turn it arrives.', swift: true },
    { id: 'lantern-fox', name: 'Lantern Fox', suit: 'ember', kind: 'ally', cost: 2, atk: 3, hp: 2, glyph: '♞', text: 'Its tail lights the way to trouble.' },
    { id: 'ash-duelist', name: 'Ash Duelist', suit: 'ember', kind: 'ally', cost: 3, atk: 4, hp: 3, glyph: '♜', text: 'Bows, then burns.' },
    { id: 'pyre-knight', name: 'Pyre Knight', suit: 'ember', kind: 'ally', cost: 5, atk: 6, hp: 5, glyph: '♛', text: 'Armor still warm from the last duel.' },
    { id: 'ember-dragon', name: 'Ember Dragon', suit: 'ember', kind: 'ally', cost: 8, atk: 9, hp: 8, glyph: '♚', text: 'The court holds its breath.' },
    { id: 'spark-volley', name: 'Spark Volley', suit: 'ember', kind: 'spell', cost: 2, glyph: '✸', text: 'Deal 3 damage to the enemy hero.', effect: { damage: 3 } },
    { id: 'wildfire', name: 'Wildfire Waltz', suit: 'ember', kind: 'spell', cost: 4, glyph: '❋', text: 'Deal 2 damage to every enemy ally.', effect: { blast: 2 } },

    { id: 'brook-sprite', name: 'Brook Sprite', suit: 'tide', kind: 'ally', cost: 1, atk: 1, hp: 2, glyph: '♟', text: 'Draw a card when played.', effect: { draw: 1 } },
    { id: 'tide-caller', name: 'Tide Caller', suit: 'tide', kind: 'ally', cost: 3, atk: 2, hp: 4, glyph: '♝', text: 'Draw a card when played.', effect: { draw: 1 } },
    { id: 'mist-serpent', name: 'Mist Serpent', suit: 'tide', kind: 'ally', cost: 4, atk: 5, hp: 4, glyph: '♞', text: 'Swift — may strike the turn it arrives.', swift: true },
    { id: 'deep-warden', name: 'Deep Warden', suit: 'tide', kind: 'ally', cost: 6, atk: 5, hp: 8, glyph: '♜', text: 'Guard — enemies must strike it first.', guard: true },
    { id: 'second-wind', name: 'Second Wind', suit: 'tide', kind: 'spell', cost: 1, glyph: '≋', text: 'Gain 2 energy this turn.', effect: { energy: 2 } },
    { id: 'tidal-insight', name: 'Tidal Insight', suit: 'tide', kind: 'spell', cost: 2, glyph: '☾', text: 'Draw 2 cards.', effect: { draw: 2 } },
    { id: 'undertow', name: 'Undertow', suit: 'tide', kind: 'spell', cost: 3, glyph: '∿', text: 'Deal 4 damage to the enemy hero.', effect: { damage: 4 } },

    { id: 'briar-pup', name: 'Briar Pup', suit: 'thorn', kind: 'ally', cost: 1, atk: 1, hp: 3, glyph: '♟', text: 'Guard — enemies must strike it first.', guard: true },
    { id: 'hedge-medic', name: 'Hedge Medic', suit: 'thorn', kind: 'ally', cost: 2, atk: 2, hp: 3, glyph: '✚', text: 'Heal your hero for 3 when played.', effect: { heal: 3 } },
    { id: 'oak-sentinel', name: 'Oak Sentinel', suit: 'thorn', kind: 'ally', cost: 4, atk: 3, hp: 7, glyph: '♜', text: 'Guard — enemies must strike it first.', guard: true },
    { id: 'rose-champion', name: 'Rose Champion', suit: 'thorn', kind: 'ally', cost: 5, atk: 5, hp: 6, glyph: '♛', text: 'Heal your hero for 2 when played.', effect: { heal: 2 } },
    { id: 'mending-rain', name: 'Mending Rain', suit: 'thorn', kind: 'spell', cost: 2, glyph: '☂', text: 'Heal your hero for 6.', effect: { heal: 6 } },
    { id: 'thorn-armor', name: 'Thorn Armor', suit: 'thorn', kind: 'spell', cost: 3, glyph: '✿', text: 'Your allies gain +1 attack and +2 health.', effect: { buffAll: { atk: 1, hp: 2 } } },

    { id: 'comet-jester', name: 'Comet Jester', suit: 'star', kind: 'ally', cost: 2, atk: 3, hp: 2, glyph: '☺', text: 'Swift — may strike the turn it arrives.', swift: true },
    { id: 'oracle-owl', name: 'Oracle Owl', suit: 'star', kind: 'ally', cost: 3, atk: 2, hp: 3, glyph: '☽', text: 'Draw a card when played.', effect: { draw: 1 } },
    { id: 'void-dancer', name: 'Void Dancer', suit: 'star', kind: 'ally', cost: 5, atk: 6, hp: 4, glyph: '♞', text: 'Swift — may strike the turn it arrives.', swift: true },
    { id: 'celestial-titan', name: 'Celestial Titan', suit: 'star', kind: 'ally', cost: 9, atk: 10, hp: 10, glyph: '♚', text: 'It counts the court among its stars.' },
    { id: 'starfall', name: 'Starfall', suit: 'star', kind: 'spell', cost: 5, glyph: '✦', text: 'Deal 6 damage to the enemy hero.', effect: { damage: 6 } },
    { id: 'fates-favor', name: "Fate's Favor", suit: 'star', kind: 'spell', cost: 3, glyph: '✧', text: 'Draw 2 cards and heal 3.', effect: { draw: 2, heal: 3 } },
  ];

  const BY_ID = {};
  for (const card of POOL) BY_ID[card.id] = card;

  // A 26-card deck: two copies of the cheap cards, one of the great ones.
  function buildDeck(rng) {
    const ids = [];
    for (const card of POOL) {
      ids.push(card.id);
      if (card.cost <= 3) ids.push(card.id);
    }
    return rng.shuffle(ids);
  }

  function describe(card) {
    const suit = SUITS[card.suit];
    return suit.label + ' ' + (card.kind === 'ally' ? 'ally' : 'spell') + ' · cost ' + card.cost;
  }

  window.EmberCards = { SUITS, POOL, BY_ID, buildDeck, describe };
})();
