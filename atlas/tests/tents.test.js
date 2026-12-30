'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/tents');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze, assertVerification } = require('../lib/util');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = deepFreeze(puzzle.generate(seed));
  assert.deepStrictEqual(puzzle.generate(seed), { instance, solution });
  assertVerification(puzzle.verify(instance, solution));
  assertVerification(puzzle.verify(instance, puzzle.solve(instance)));
  const bad = clone(solution);
  const row = bad.find(line => line.includes(2));
  row[row.indexOf(2)] = 0;
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'missing tent accepted for seed ' + seed);
}

const center = {
  rows: 3, cols: 3, grid: [[0, 0, 0], [0, 1, 0], [0, 0, 0]],
  rowClues: [0, 1, 0], colClues: [-1, -1, -1],
};
const left = [[0, 0, 0], [2, 1, 0], [0, 0, 0]];
assertVerification(puzzle.verify(center, left));
assertVerification(puzzle.verify(center, [[0, 0, 0], [0, 1, 2], [0, 0, 0]]));
assert.strictEqual(puzzle.verify({ ...center, colClues: [0, 0, 1] }, left).ok, false);
assert.strictEqual(puzzle.verify({ ...center, rowClues: [1, 0, 0] }, left).ok, false);
assert.strictEqual(puzzle.verify(center, [[0, 0, 0], [2, 0, 0], [1, 0, 0]]).ok, false);
assert.throws(() => puzzle.solve({ ...center, rowClues: [0, 0, 0] }), /no solution/i);

function checkLayout(solution) {
  const grid = solution.map(row => row.map(v => v === 1 ? 1 : 0));
  return puzzle.verify({ ...center, grid, rowClues: [-1, -1, -1] }, solution).ok;
}
// The first tree must give up its left tent to the second tree.
assert.strictEqual(checkLayout([[2, 1, 2], [1, 0, 0], [0, 0, 0]]), true);
// Every tree and tent has a neighbor, yet the two top trees need the same tent.
assert.strictEqual(checkLayout([[1, 2, 1], [0, 0, 0], [2, 1, 2]]), false);
assert.strictEqual(checkLayout([[1, 2, 0], [0, 0, 2], [0, 0, 1]]), false);
assert.strictEqual(checkLayout([[1, 1, 0], [2, 2, 0], [0, 0, 0]]), false);
assert.strictEqual(checkLayout([[2, 1, 2], [0, 0, 0], [0, 0, 0]]), false);
assert.strictEqual(checkLayout([[2, 0, 0], [0, 1, 0], [0, 0, 0]]), false);
assert.strictEqual(checkLayout([[2, 1, 0], [0, null, 0], [0, 0, 0]]), false);
console.log('tents tests OK');
