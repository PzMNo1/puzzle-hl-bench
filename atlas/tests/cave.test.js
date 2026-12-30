'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/cave');
const { DEV_SEEDS } = require('../lib/seeds');
const site = require('../lib/site');
const { clone } = require('../lib/util');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.strictEqual(puzzle.verify(instance, solution).ok, true, `generated solution rejected for ${seed}`);
  assert.strictEqual(puzzle.verify(instance, puzzle.solve(instance)).ok, true, `site solution rejected for ${seed}`);
  const bad = solution.map((row) => row.slice());
  let changed = false;
  for (let r = 0; r < instance.rows && !changed; r++) for (let c = 0; c < instance.cols; c++) if (instance.grid[r][c].clue !== null) { bad[r][c] = 0; changed = true; break; }
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'wall at clue cell was accepted');
}

// Timeout regression: 5x5 has fewer than 256 cells, and the first solution is
// more than 2048 nodes deep. The site solver's 4 s check must still fire.
const hardGrid = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => ({ type: 0, clue: null })));
for (let r = 1; r <= 2; r++) for (let c = 1; c <= 2; c++) hardGrid[r][c].clue = 7;
const hard = { rows: 5, cols: 5, grid: hardGrid };
const hardSolution = Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (_, c) => r < 4 && c < 4 ? 1 : 0));
assert.strictEqual(puzzle.verify(hard, hardSolution).ok, true, 'hard cave instance is invalid');

function withFakeClock(fn) {
  const originalNow = performance.now;
  let calls = 0;
  performance.now = () => (++calls <= 2 ? 0 : 1e9);
  try { return fn(); } finally { performance.now = originalNow; }
}

const rawTimeout = withFakeClock(() => site.solver('solveCave')(clone(hard)));
assert.strictEqual(rawTimeout.timeout, true, 'site solver did not honor its timeout below 256 cells');
assert.strictEqual(rawTimeout.solutions.length, 0, 'site solver returned a solution after the timeout');
assert.throws(() => withFakeClock(() => puzzle.solve(clone(hard))), /timed out/);

console.log('cave tests OK');
