'use strict';

// Every one of the 18 move coefficients is sampled independently mod 12.
// Since moves add, this is uniform on their reachable image. No solver or
// linear-system routine is used to construct the state or its witness.
const base = require('../../../puzzles/rubiksclock');
const { makeRng } = require('../../../lib/rng');
const CORNERS = { UL: [0, 0], UR: [0, 1], DL: [1, 0], DR: [1, 1] };
const PATTERNS = {
  UL: ['UL'], UR: ['UR'], DL: ['DL'], DR: ['DR'],
  U: ['UL', 'UR'], R: ['UR', 'DR'], D: ['DL', 'DR'], L: ['UL', 'DL'],
  ALL: ['UL', 'UR', 'DL', 'DR'],
};
const WHEEL = { UL: 'UL', UR: 'UR', DL: 'DL', DR: 'DR', U: 'UR', R: 'UR', D: 'DR', L: 'UL', ALL: 'UR' };
function generate(seed) {
  const rng = makeRng(seed);
  const state = [Array(9).fill(0), Array(9).fill(0)];
  const solution = [];
  for (const [sideIndex, side] of ['front', 'back'].entries()) {
    for (const [pattern, pins] of Object.entries(PATTERNS)) {
      const amount = rng.int(12);
      const affected = new Set();
      for (const pin of pins) {
        const [row, col] = CORNERS[pin];
        for (let dr = 0; dr < 2; dr++) for (let dc = 0; dc < 2; dc++) affected.add((row + dr) * 3 + col + dc);
      }
      for (const cell of affected) state[sideIndex][cell] = (state[sideIndex][cell] + amount) % 12;
      const [wheelRow, wheelCol] = CORNERS[WHEEL[pattern]];
      const otherCorner = wheelRow * 6 + (1 - wheelCol) * 2;
      state[1 - sideIndex][otherCorner] = (state[1 - sideIndex][otherCorner] - amount + 12) % 12;
      if (amount) solution.push({ side, pattern, amount: -amount });
    }
  }
  return { instance: { front: state[0], back: state[1] }, solution };
}
module.exports = { ...base, generate };
