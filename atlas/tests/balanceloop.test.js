'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/balanceloop');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.strictEqual(puzzle.verify(instance, solution).ok, true, `generated solution rejected for ${seed}`);
  assert.strictEqual(puzzle.verify(instance, puzzle.solve(instance)).ok, true, `site solution rejected for ${seed}`);
  const bad = solution.map((row) => row.slice());
  const r = bad.findIndex((row) => row.some((v) => v > 0));
  const c = bad[r].findIndex((v) => v > 0);
  bad[r][c] = 0;
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'broken loop was accepted');
}
console.log('balanceloop tests OK');
