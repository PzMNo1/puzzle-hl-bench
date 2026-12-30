'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/rubiksclock');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  const gv = puzzle.verify(instance, solution);
  assert.strictEqual(gv.ok, true, `generated solution rejected for seed ${seed}: ${gv.reason}`);
  const got = puzzle.solve(instance);
  const sv = puzzle.verify(instance, got);
  assert.strictEqual(sv.ok, true, `solver solution rejected for seed ${seed}: ${sv.reason}`);
  if (solution.length) {
    assert.strictEqual(puzzle.verify(instance, solution.slice(0, -1)).ok, false, 'shortened solution accepted');
  }
  assert.strictEqual(puzzle.verify(instance, [{ side: 'front', pattern: 'NOPE', amount: 1 }]).ok, false, 'bad pattern accepted');
  assert.strictEqual(puzzle.verify(instance, [{ side: 'front', pattern: 'ALL', amount: 0 }]).ok, false, 'zero move accepted as solved');
}
console.log('rubiksclock tests OK');
