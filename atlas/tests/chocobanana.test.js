'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/chocobanana');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.strictEqual(puzzle.verify(instance, solution).ok, true, `generated solution rejected for ${seed}`);
  assert.strictEqual(puzzle.verify(instance, puzzle.solve(instance)).ok, true, `site solution rejected for ${seed}`);
  const bad = solution.map((row) => row.slice());
  let changed = false;
  for (let r = 0; r < instance.rows && !changed; r++) for (let c = 0; c < instance.cols; c++) if (solution[r][c] === 1) { bad[r][c] = 2; changed = true; break; }
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'tampered choco-banana grid was accepted');
}
console.log('chocobanana tests OK');
