'use strict';
const assert = require('assert');
const puzzle = require('../puzzles/starbattle');
const { DEV_SEEDS } = require('../lib/seeds');
for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  const gv = puzzle.verify(instance, solution);
  assert.strictEqual(gv.ok, true, `generated solution rejected for seed ${seed}: ${gv.reason}`);
  const checked = puzzle.verify(instance, puzzle.solve(instance));
  assert.strictEqual(checked.ok, true, `site solution rejected for seed ${seed}: ${checked.reason}`);
}
const sample = puzzle.generate(11), bad = sample.solution.map(row => row.slice());
const starRow = bad.findIndex(row => row.includes(1));
bad[starRow][bad[starRow].indexOf(1)] = 0;
assert.strictEqual(puzzle.verify(sample.instance, bad).ok, false, 'tampered star placement accepted');
console.log('starbattle tests OK');
