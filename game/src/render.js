// Rendering: builds the table, hands, boards and overlays from state.
// Cards are DOM elements so every value stays crisp and readable.
(function () {
  'use strict';

  const { BY_ID, SUITS } = window.EmberCards;
  const S = window.EmberState;

  const el = (id) => document.getElementById(id);

  function cardElement(cardId, options) {
    const card = BY_ID[cardId];
    const suit = SUITS[card.suit];
    const node = document.createElement('div');
    node.className = 'card suit-' + card.suit + (card.kind === 'spell' ? ' spell' : '');
    if (options && options.className) node.className += ' ' + options.className;
    const atk = options && options.atk !== undefined ? options.atk : card.atk;
    const hp = options && options.hp !== undefined ? options.hp : card.hp;
    const hurt = options && options.maxHp !== undefined && hp < options.maxHp;
    node.innerHTML =
      '<div class="cost" title="Energy cost">' + card.cost + '</div>' +
      '<div class="card-name">' + card.name + '</div>' +
      '<div class="art" aria-hidden="true">' + card.glyph + '</div>' +
      '<div class="suit-line">' + suit.glyph + ' ' + suit.label + ' ' + card.kind + '</div>' +
      '<div class="card-text">' + card.text + '</div>' +
      (card.kind === 'ally'
        ? '<div class="stats"><span class="badge atk" title="Attack">⚔ ' + atk + '</span>' +
          '<span class="badge hp' + (hurt ? ' hurt' : '') + '" title="Health">♥ ' + hp + '</span></div>'
        : '<div class="stats"><span class="suit-line">✦ spell</span></div>');
    node.title = card.name + ' — ' + window.EmberCards.describe(card) + '. ' + card.text;
    return node;
  }

  function renderHand(state, handlers) {
    const hand = el('player-hand');
    hand.innerHTML = '';
    state.player.hand.forEach((cardId, index) => {
      const card = BY_ID[cardId];
      const node = cardElement(cardId, { className: 'card-in-hand' });
      if (index === state.selectedHand) node.classList.add('selected');
      if (card.cost > state.player.energy || state.phase !== 'player') node.classList.add('unaffordable');
      if (state.lastPlayedUid === -2) node.classList.add('dealt');
      node.addEventListener('click', () => handlers.onHandCard(index));
      node.setAttribute('role', 'button');
      node.setAttribute('aria-label', 'Hand card ' + (index + 1) + ': ' + card.name);
      hand.appendChild(node);
    });

    const enemyHand = el('enemy-hand');
    enemyHand.innerHTML = '';
    state.enemy.hand.forEach(() => {
      const back = document.createElement('div');
      back.className = 'card-back';
      back.textContent = '✦';
      enemyHand.appendChild(back);
    });
  }

  function renderBoard(state, side, elementId, isPlayer, handlers) {
    const board = el(elementId);
    board.innerHTML = '';
    const legal = !isPlayer && state.selectedAttacker >= 0
      ? S.legalTargets(state, state.enemy)
      : null;
    side.board.forEach((ally) => {
      const node = cardElement(ally.cardId, {
        className: 'card-on-board',
        atk: ally.atk,
        hp: ally.hp,
        maxHp: ally.maxHp,
      });
      if (ally.uid === state.lastPlayedUid && ally.justPlayed) node.classList.add('dealt');
      if (isPlayer && state.phase === 'player' && ally.ready) node.classList.add('ready');
      if (isPlayer && ally.uid === state.selectedAttacker) node.classList.add('attacker');
      if (isPlayer && !ally.ready && state.phase === 'player') node.classList.add('exhausted');
      if (legal && legal.allies.some((target) => target.uid === ally.uid)) {
        node.classList.add('targetable');
      }
      node.addEventListener('click', () => handlers.onBoardAlly(isPlayer, ally.uid));
      board.appendChild(node);
    });
  }

  function renderHeroes(state) {
    el('player-life').textContent = Math.max(0, state.player.life);
    el('enemy-life').textContent = Math.max(0, state.enemy.life);
    el('energy-label').textContent =
      'Energy ' + state.player.energy + ' / ' + state.player.maxEnergy;
    const pips = el('energy-pips');
    pips.innerHTML = '';
    for (let i = 0; i < Math.max(state.player.maxEnergy, state.player.energy); i += 1) {
      const pip = document.createElement('span');
      pip.className = 'pip' + (i < state.player.energy ? ' full' : '');
      pips.appendChild(pip);
    }
    el('player-deck').querySelector('.deck-count').textContent = state.player.deck.length;
    el('enemy-deck').querySelector('.deck-count').textContent = state.enemy.deck.length;
    const enemyHero = document.querySelector('.enemy-hero');
    const legal = state.selectedAttacker >= 0 ? S.legalTargets(state, state.enemy) : null;
    enemyHero.classList.toggle('targetable', Boolean(legal && legal.hero && state.phase === 'player'));
  }

  function renderLog(state) {
    const list = el('log');
    list.innerHTML = '';
    for (const entry of state.log.slice(0, 11)) {
      const item = document.createElement('li');
      item.textContent = entry.text;
      if (entry.kind) item.className = entry.kind;
      list.appendChild(item);
    }
  }

  function render(state, handlers) {
    renderHand(state, handlers);
    renderBoard(state, state.enemy, 'enemy-board', false, handlers);
    renderBoard(state, state.player, 'player-board', true, handlers);
    renderHeroes(state);
    renderLog(state);
    el('score').textContent = state.score;
    el('round').textContent = state.round;
    el('message').textContent = state.message;
    el('phase-label').textContent =
      state.phase === 'player' ? 'Your move'
        : state.phase === 'enemy' ? "Warden's move"
          : state.phase === 'won' ? 'Victory'
            : state.phase === 'lost' ? 'Defeat' : 'The court awaits';
    el('turn-banner').textContent =
      state.phase === 'player' ? 'Your lantern burns bright — round ' + state.round
        : state.phase === 'enemy' ? 'The Ash Warden stirs…'
          : 'A duel of lanterns and blades';
    el('end-turn').disabled = state.phase !== 'player';
  }

  function showOverlay(html) {
    el('overlay-card').innerHTML = html;
    el('overlay').classList.add('show');
  }

  function hideOverlay() {
    el('overlay').classList.remove('show');
  }

  function fanOfCards(ids) {
    const tilts = [-9, -3, 3, 9];
    const lifts = [10, 0, 0, 10];
    return '<div class="title-fan">' + ids.map((id, i) => {
      const card = BY_ID[id];
      const suit = SUITS[card.suit];
      return '<div class="card suit-' + card.suit + '" style="--tilt:' + tilts[i] + 'deg;--lift:' + lifts[i] + 'px">' +
        '<div class="cost">' + card.cost + '</div>' +
        '<div class="card-name">' + card.name + '</div>' +
        '<div class="art">' + card.glyph + '</div>' +
        '<div class="suit-line">' + suit.glyph + ' ' + suit.label + ' ' + card.kind + '</div>' +
        '<div class="card-text">' + card.text + '</div>' +
        '<div class="stats"><span class="badge atk">⚔ ' + card.atk + '</span>' +
        '<span class="badge hp">♥ ' + card.hp + '</span></div></div>';
    }).join('') + '</div>';
  }

  function titleScreen() {
    showOverlay(
      '<h1>EMBER COURT</h1>' +
      '<div class="tagline">A lantern-lit card duel against the Ash Warden</div>' +
      fanOfCards(['lantern-fox', 'ember-dragon', 'deep-warden', 'void-dancer']) +
      '<div class="rules-grid">' +
      '<div><b>⚔ Duel:</b> both heroes start at 30 life. Reduce the Warden to 0.</div>' +
      '<div><b>◆ Energy:</b> grows each round. Cards cost the blue orb, top-left.</div>' +
      '<div><b>♟ Allies:</b> click a hand card to play it; click a glowing ally, then a target, to strike.</div>' +
      '<div><b>✿ Guard:</b> Guard allies must be struck before the hero behind them.</div>' +
      '</div>' +
      '<button class="big-btn" id="start-btn" type="button">Begin the duel</button>' +
      '<button class="ghost-btn" id="title-help-btn" type="button">How to play</button>'
    );
  }

  function helpScreen() {
    showOverlay(
      '<h2>How to play</h2>' +
      '<div class="tagline">Four suits, one court, thirty life each.</div>' +
      '<div class="rules-grid">' +
      '<div><b>▲ Ember</b> — heavy hitters and direct damage.</div>' +
      '<div><b>● Tide</b> — draw cards, gain energy, flow around guards.</div>' +
      '<div><b>✿ Thorn</b> — Guard allies, healing and armor.</div>' +
      '<div><b>★ Star</b> — swift strikers and fate-bending spells.</div>' +
      '<div><b>Playing:</b> click a card in your hand (or press 1–7, then Enter). Allies wait a turn unless Swift.</div>' +
      '<div><b>Striking:</b> click a green-glowing ally, then click an enemy ally or the Warden. Trading blows hurts both.</div>' +
      '<div><b>Energy:</b> refills and grows by 1 each round, up to 10. Unspent energy is lost.</div>' +
      '<div><b>Winning:</b> bring the Ash Warden from 30 life to 0 before your own lantern dies. Score rewards bold play.</div>' +
      '</div>' +
      '<button class="big-btn" id="help-close-btn" type="button">Back to the court</button>'
    );
  }

  function endScreen(state) {
    const won = state.phase === 'won';
    showOverlay(
      '<h2>' + (won ? '✦ VICTORY ✦' : '☾ DEFEAT ☾') + '</h2>' +
      '<div class="tagline">' + (won
        ? 'The Ash Warden kneels, and every lantern in the court flares gold.'
        : 'Your lantern gutters out, and the cold gate closes behind you.') + '</div>' +
      fanOfCards(won
        ? ['ember-dragon', 'pyre-knight', 'rose-champion', 'celestial-titan']
        : ['ash-duelist', 'mist-serpent', 'oak-sentinel', 'comet-jester']) +
      '<div class="result-score">Final score <strong>' + state.score + '</strong>' +
      ' · rounds ' + state.round +
      ' · your life ' + Math.max(0, state.player.life) +
      ' · Warden life ' + Math.max(0, state.enemy.life) + '</div>' +
      '<button class="big-btn" id="again-btn" type="button">' + (won ? 'Duel again' : 'Try once more') + '</button>'
    );
  }

  window.EmberRender = { render, cardElement, titleScreen, helpScreen, endScreen, hideOverlay, showOverlay };
})();
