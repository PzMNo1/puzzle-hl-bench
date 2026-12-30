'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/battleship');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.strictEqual(puzzle.verify(instance, solution).ok, true, `generated solution rejected for ${seed}`);
  assert.strictEqual(puzzle.verify(instance, puzzle.solve(instance)).ok, true, `site solution rejected for ${seed}`);
  const bad = solution.map((row) => row.slice()); bad[0][0] = 1 - bad[0][0];
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'tampered fleet was accepted');
}
console.log('battleship tests OK');
