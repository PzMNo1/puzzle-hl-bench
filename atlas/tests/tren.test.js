'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/tren');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze, assertVerification } = require('../lib/util');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = deepFreeze(puzzle.generate(seed));
  assert.deepStrictEqual(puzzle.generate(seed), { instance, solution });
  assertVerification(puzzle.verify(instance, solution));
  assertVerification(puzzle.verify(instance, puzzle.solve(instance)));
  const bad = clone(solution);
  const [r, c] = Object.keys(instance.clues)[0].split(',').map(Number);
  const id = bad[r][c];
  for (const row of bad) for (let i = 0; i < row.length; i++) if (row[i] === id) row[i] = 0;
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'uncovered clue accepted for seed ' + seed);
}

// The center vehicle has a free cell on each side. The unnumbered blocker
// stops it reaching the far left, even though the first column is empty.
const road = { rows: 3, cols: 6, clues: { '1,3': 2 } };
const board = [[0, 8, 0, 0, 0, 0], [0, 8, 0, 4, 4, 0], [0, 0, 0, 0, 0, 0]];
assertVerification(puzzle.verify(road, board));
assertVerification(puzzle.verify(road, [[0, 0, 0, 0, 0, 0], [7, 7, 0, 9, 9, 0], [0, 0, 0, 0, 0, 0]]));
assertVerification(puzzle.verify({ ...road, clues: { '1,3': 2, '1,4': 2, '0,1': 1 } }, board));
assert.strictEqual(puzzle.verify({ ...road, clues: { '1,3': 2, '1,4': 1 } }, board).ok, false);
assert.strictEqual(puzzle.verify({ ...road, clues: { '1,3': 3 } }, board).ok, false);
assert.strictEqual(puzzle.verify({ ...road, clues: { '1,3': 1 } }, board).ok, false);

const lane = { rows: 1, cols: 4, clues: { '0,0': 0 } };
assertVerification(puzzle.verify(lane, [[2, 2, 3, 3]]));
for (const bad of [null, [], [[1, 1]], [[0, 0, 0, 0]], [[1, 1, 1, 1]], [[1, 1, 2, 0]], [[1, 1, -1, -1]], [[1, 1, '2', '2']]]) {
  assert.strictEqual(puzzle.verify(lane, bad).ok, false);
}
const square = { rows: 3, cols: 3, clues: { '0,0': 0 } };
assertVerification(puzzle.verify(square, [[2, 0, 0], [2, 0, 0], [2, 0, 0]]));
assert.strictEqual(puzzle.verify(square, [[2, 2, 0], [2, 0, 0], [0, 0, 0]]).ok, false);
assert.strictEqual(puzzle.verify(square, [[2, 0, 2], [0, 0, 0], [0, 0, 0]]).ok, false);
assert.throws(() => puzzle.solve({ ...square, clues: { '0,0': 2 } }), /no solution/i);
require('./_solver_regressions').checkWideSolvable(puzzle, 'tren', [810966939]);
console.log('tren tests OK');
