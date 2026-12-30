'use strict';
const assert = require('assert');
const puzzle = require('../puzzles/slitherlink');
const { DEV_SEEDS } = require('../lib/seeds');
for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  const gv = puzzle.verify(instance, solution);
  assert.strictEqual(gv.ok, true, `generated solution rejected for seed ${seed}: ${gv.reason}`);
  const checked = puzzle.verify(instance, puzzle.solve(instance));
  assert.strictEqual(checked.ok, true, `site solution rejected for seed ${seed}: ${checked.reason}`);
}
const sample = puzzle.generate(11), bad = { h: sample.solution.h.map(row => row.slice()), v: sample.solution.v.map(row => row.slice()) };
bad.h[0][0] = 0;
assert.strictEqual(puzzle.verify(sample.instance, bad).ok, false, 'tampered loop accepted');
console.log('slitherlink tests OK');
