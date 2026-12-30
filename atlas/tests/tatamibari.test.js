'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/tatamibari');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze, assertVerification } = require('../lib/util');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = deepFreeze(puzzle.generate(seed));
  assert.deepStrictEqual(puzzle.generate(seed), { instance, solution });
  assertVerification(puzzle.verify(instance, solution));
  assertVerification(puzzle.verify(instance, puzzle.solve(instance)));
  const bad = clone(solution);
  const [[r, c], [s, d]] = Object.keys(instance.clues).map(key => key.split(',').map(Number));
  bad[r][c] = bad[s][d];
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'merged clues accepted for seed ' + seed);
}

// A five-cell strip can be split either way. Region numbers are immaterial.
const strip = { rows: 1, cols: 5, clues: { '0,0': '-', '0,4': '-' } };
assertVerification(puzzle.verify(strip, [[2, 2, 2, 5, 5]]));
assertVerification(puzzle.verify(strip, [[9, 9, 7, 7, 7]]));
for (const bad of [null, [], [[3]], [[1, 1, 1, 1, 1]], [[1, 1, 3, 2, 2]], [[1, 2, 1, 2, 2]], [[1, 1, -1, -1, -1]]]) {
  assert.strictEqual(puzzle.verify(strip, bad).ok, false);
}
const square = { rows: 2, cols: 2, clues: { '0,0': '+' } };
const full = [[0, 0], [0, 0]];
assertVerification(puzzle.verify(square, full));
for (const symbol of ['-', '|', '?']) {
  assert.strictEqual(puzzle.verify({ ...square, clues: { '0,0': symbol } }, full).ok, false);
}
const crossing = { ...square, clues: { '0,0': '+', '0,1': '+', '1,0': '+', '1,1': '+' } };
assert.strictEqual(puzzle.verify(crossing, [[0, 1], [2, 3]]).ok, false);
assert.throws(() => puzzle.solve(crossing), /no solution/i);
console.log('tatamibari tests OK');
