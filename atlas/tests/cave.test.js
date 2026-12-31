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

// Timeout regression: a wide-suite Cave board whose search needs more than
// 1024 nodes without finding a solution. (The older 5x5 fixture is now solved
// before reaching the timeout because the solver has stronger pruning.)
const hard = require('../generalization/puzzles/cave').generate(50);
assert.strictEqual(puzzle.verify(hard.instance, hard.solution).ok, true, 'hard cave instance is invalid');

function withFakeClock(fn) {
  const originalNow = performance.now;
  let calls = 0;
  performance.now = () => (++calls <= 2 ? 0 : 1e9);
  try { return fn(); } finally { performance.now = originalNow; }
}

const rawTimeout = withFakeClock(() => site.solver('solveCave')(clone(hard.instance)));
assert.strictEqual(rawTimeout.timeout, true, 'site solver did not honor its timeout below 256 cells');
assert.strictEqual(rawTimeout.solutions.length, 0, 'site solver returned a solution after the timeout');
assert.throws(() => withFakeClock(() => puzzle.solve(clone(hard.instance))), /timed out/);

require('./_solver_regressions').checkWideSolvable(puzzle, 'cave', [723606551]);
console.log('cave tests OK');
