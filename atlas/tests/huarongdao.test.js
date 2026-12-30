'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/huarongdao');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  const gv = puzzle.verify(instance, solution);
  assert.strictEqual(gv.ok, true, `generated solution rejected for seed ${seed}: ${gv.reason}`);
  const got = puzzle.solve(instance);
  const sv = puzzle.verify(instance, got);
  assert.strictEqual(sv.ok, true, `solver solution rejected for seed ${seed}: ${sv.reason}`);
  if (solution.length) assert.strictEqual(puzzle.verify(instance, solution.slice(0, -1)).ok, false, 'shortened solution accepted');
  const impossible = [solution.length ? 1 : 0];
  assert.strictEqual(puzzle.verify(instance, impossible).ok, false, 'bogus move accepted');
}
console.log('huarongdao tests OK');
