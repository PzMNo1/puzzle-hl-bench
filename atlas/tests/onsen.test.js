'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/onsen');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.strictEqual(puzzle.verify(instance, solution).ok, true, `generated solution rejected for seed ${seed}`);
  const got = puzzle.solve(instance);
  const check = puzzle.verify(instance, got);
  assert.strictEqual(check.ok, true, `site solution rejected for seed ${seed}: ${check.reason}`);
}
const sample = puzzle.generate(11);
const bad = sample.solution.map(row => row.map(cell => ({ ...cell })));
bad[0][0].m = 0;
bad[0][0].l = 0;
assert.strictEqual(puzzle.verify(sample.instance, bad).ok, false, 'tampered loop accepted');
console.log('onsen tests OK');
