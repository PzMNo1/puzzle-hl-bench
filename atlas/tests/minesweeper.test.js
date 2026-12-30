'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/minesweeper');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.strictEqual(puzzle.verify(instance, solution).ok, true, `generated solution rejected for seed ${seed}`);
  const got = puzzle.solve(instance);
  assert.strictEqual(puzzle.verify(instance, got).ok, true, `solver solution rejected for seed ${seed}`);
  const bad = solution.map(row => row.slice());
  const [k] = Object.keys(instance.clues);
  const [r, c] = k.split(',').map(Number);
  bad[r][c] = true;
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'tampered solution accepted');
}
console.log('minesweeper tests OK');
