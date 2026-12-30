'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/rippleeffect');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  const generated = puzzle.verify(instance, solution);
  assert.strictEqual(generated.ok, true, `generated solution rejected for seed ${seed}: ${generated.reason}`);
  const got = puzzle.solve(instance);
  const checked = puzzle.verify(instance, got);
  assert.strictEqual(checked.ok, true, `site solution rejected for seed ${seed}: ${checked.reason}`);
}
const sample = puzzle.generate(11);
const bad = sample.solution.map(row => row.slice());
bad[0][0] = bad[0][1];
assert.strictEqual(puzzle.verify(sample.instance, bad).ok, false, 'tampered room accepted');
console.log('rippleeffect tests OK');
