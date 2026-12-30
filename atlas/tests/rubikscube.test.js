'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/rubikscube');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  const gv = puzzle.verify(instance, solution);
  assert.strictEqual(gv.ok, true, `generated solution rejected for seed ${seed}: ${gv.reason}`);
  const got = puzzle.solve(instance);
  const sv = puzzle.verify(instance, got);
  assert.strictEqual(sv.ok, true, `solver solution rejected for seed ${seed}: ${sv.reason}`);
  if (solution.split(' ').length) {
    assert.strictEqual(puzzle.verify(instance, solution.split(' ').slice(0, -1).join(' ')).ok, false, 'shortened solution accepted');
  }
  assert.strictEqual(puzzle.verify(instance, 'X').ok, false, 'invalid move accepted');
}
console.log('rubikscube tests OK');
