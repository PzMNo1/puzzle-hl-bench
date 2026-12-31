'use strict';

// Independent replay of the site's fixed-tip move contract. Walk length is
// 1..200 turns. The old 15-turn distribution already spans the site's small
// reachable group, so this is a changed distribution, not a larger model.
const base = require('../../../puzzles/pyraminx');
const { makeRng } = require('../../../lib/rng');
const FACES = ['U', 'L', 'R', 'B'];
const CYCLES = {
  U: [[1, 10, 19], [3, 12, 21], [2, 11, 20]],
  L: [[30, 24, 10], [25, 14, 29], [15, 28, 21]],
  R: [[34, 16, 5], [30, 12, 6], [33, 15, 1]],
  B: [[7, 23, 32], [3, 24, 33], [19, 28, 6]],
};
function generate(seed) {
  const rng = makeRng(seed);
  let state = FACES.flatMap(f => Array(9).fill(f));
  const moves = [];
  let last = '';
  for (let i = 0, count = rng.range(1, 200); i < count; i++) {
    const face = rng.pick(FACES.filter(f => f !== last));
    const turns = rng.range(1, 2);
    for (let j = 0; j < turns; j++) {
      const next = state.slice();
      for (const [a, b, c] of CYCLES[face]) [next[b], next[c], next[a]] = [state[a], state[b], state[c]];
      state = next;
    }
    moves.push(face + (turns === 1 ? "'" : ''));
    last = face;
  }
  const faces = Object.fromEntries(FACES.map((f, i) => [f, state.slice(i * 9, i * 9 + 9)]));
  return { instance: { faces }, solution: moves.reverse() };
}
module.exports = { ...base, generate };
