// Seeded random source: a duel can be replayed from its seed, and the
// screenshot scenes are identical on every load.
(function () {
  'use strict';

  function makeRng(seed) {
    let state = (seed >>> 0) || 0x9e3779b9;
    return {
      next() {
        state ^= state << 13;
        state ^= state >>> 17;
        state ^= state << 5;
        state >>>= 0;
        return state / 4294967296;
      },
      int(limit) {
        return Math.floor(this.next() * limit);
      },
      pick(list) {
        return list[this.int(list.length)];
      },
      shuffle(list) {
        const copy = list.slice();
        for (let i = copy.length - 1; i > 0; i -= 1) {
          const j = this.int(i + 1);
          const held = copy[i];
          copy[i] = copy[j];
          copy[j] = held;
        }
        return copy;
      },
    };
  }

  function seedFromQuery() {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('seed');
    const parsed = raw === null ? NaN : Number.parseInt(raw, 10);
    if (Number.isFinite(parsed)) return parsed >>> 0;
    return (Date.now() % 2147483647) >>> 0;
  }

  window.EmberRandom = { makeRng, seedFromQuery };
})();
