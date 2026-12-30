'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/akari');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.strictEqual(puzzle.verify(instance, solution).ok, true, `generated solution rejected for ${seed}`);
  const got = puzzle.solve(instance);
  assert.strictEqual(puzzle.verify(instance, got).ok, true, `site solution rejected for ${seed}`);
  const bad = solution.map((row) => row.slice());
  const r = bad.findIndex((row) => row.includes(1));
  bad[r][bad[r].indexOf(1)] = 0;
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'unlit-floor tampering was accepted');
}
console.log('akari tests OK');
