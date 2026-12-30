'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/aquapelago');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.strictEqual(puzzle.verify(instance, solution).ok, true, `generated solution rejected for ${seed}`);
  const got = puzzle.solve(instance);
  assert.strictEqual(puzzle.verify(instance, got).ok, true, `site solution rejected for ${seed}`);
  const bad = solution.map((row) => row.map(() => 0));
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'all-water grid was accepted');
}
console.log('aquapelago tests OK');
