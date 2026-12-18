# ember-court

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/line-gram/ember-court/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/line-gram/ember-court/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Ember Court** — a lantern-lit card duel against the Ash Warden. Both heroes start at 30 life; energy grows each round; play Ember, Tide, Thorn and Star allies and spells from your hand, strike with ready allies (mind the Guard allies), and bring the Warden to 0 before your own lantern dies. Complete with title, help, victory and defeat screens, a duel log, score, procedural sound, and full keyboard + mouse controls. Plays offline from static files — no network, no build step.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly in desktop Chrome. Hand in with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Controls

- Mouse: click a hand card to play it; click a glowing ally, then a target, to strike; **End turn** passes to the Warden.
- Keyboard: `1–7` pick a card, `Enter` play/strike, `←`/`→` choose target, `Tab` cycle attacker, `E` end turn, `H` help, `Esc` cancel.

## Layout

- `game/index.html` + `game/style.css` — the table
- `game/src/cards.js` — the 26-card pool across four suits
- `game/src/state.js` — duel rules (pure logic)
- `game/src/ai.js` — the Ash Warden's brain
- `game/src/render.js` — DOM rendering of cards, boards, overlays
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/input.js`, `game/src/random.js`, `game/src/shots.js`, `game/src/main.js`
- `main.ts` — hand-in program; `vendor/makefun-game.ts` — kit library, unchanged
- `screenshots/` — real captures of the game (play, title, victory, defeat)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
