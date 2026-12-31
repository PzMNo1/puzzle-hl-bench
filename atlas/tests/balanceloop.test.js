'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/balanceloop');
const { DEV_SEEDS } = require('../lib/seeds');
const site = require('../lib/site');
const { clone } = require('../lib/util');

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

// Timeout regression: a wide-suite board with fewer than 256 cells whose
// search needs more than 2048 nodes before any solution. (The older 5x5
// fixture is now solved before the timeout check because of the incremental
// clue pruning.) The site solver's 3 s check must still fire.
const hard = require('../generalization/puzzles/balanceloop').generate(355193478);
assert.strictEqual(puzzle.verify(hard.instance, hard.solution).ok, true, 'hard balanceloop instance is invalid');

function withFakeClock(fn) {
  const originalNow = performance.now;
  let calls = 0;
  performance.now = () => (++calls <= 2 ? 0 : 1e9);
  try { return fn(); } finally { performance.now = originalNow; }
}

const rawTimeout = withFakeClock(() => site.solver('solveBalanceloop')(clone(hard.instance)));
assert.strictEqual(rawTimeout.timeout, true, 'site solver did not honor its timeout below 256 cells');
assert.strictEqual(rawTimeout.solutions.length, 0, 'site solver returned a solution after the timeout');
assert.throws(() => withFakeClock(() => puzzle.solve(clone(hard.instance))), /timed out/);

require('./_solver_regressions').checkWideSolvable(puzzle, 'balanceloop', [1897463317]);
console.log('balanceloop tests OK');
