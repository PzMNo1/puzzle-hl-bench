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

// Timeout regression: 5x5 has fewer than 256 cells, and the first solution is
// more than 2048 nodes deep. The site solver's 3 s check must still fire.
const hardGrid = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => ({ type: 0, clue: null })));
for (const [r, c, color, val] of [
  [0, 0, 'b', 4], [0, 1, 'b', 2], [0, 2, 'b', 4],
  [1, 0, 'b', 2], [1, 2, 'b', 2],
  [2, 0, 'b', 4], [2, 1, 'b', 2], [2, 2, 'b', 4],
]) hardGrid[r][c].clue = { color, val };
const hard = { rows: 5, cols: 5, grid: hardGrid };
const hardSolution = Array.from({ length: 5 }, () => Array(5).fill(0));
hardSolution[0][0] = 6; hardSolution[0][1] = 2; hardSolution[0][2] = 5;
hardSolution[1][0] = 1; hardSolution[1][2] = 1;
hardSolution[2][0] = 3; hardSolution[2][1] = 2; hardSolution[2][2] = 4;
assert.strictEqual(puzzle.verify(hard, hardSolution).ok, true, 'hard balanceloop instance is invalid');

function withFakeClock(fn) {
  const originalNow = performance.now;
  let calls = 0;
  performance.now = () => (++calls <= 2 ? 0 : 1e9);
  try { return fn(); } finally { performance.now = originalNow; }
}

const rawTimeout = withFakeClock(() => site.solver('solveBalanceloop')(clone(hard)));
assert.strictEqual(rawTimeout.timeout, true, 'site solver did not honor its timeout below 256 cells');
assert.strictEqual(rawTimeout.solutions.length, 0, 'site solver returned a solution after the timeout');
assert.throws(() => withFakeClock(() => puzzle.solve(clone(hard))), /timed out/);

console.log('balanceloop tests OK');
