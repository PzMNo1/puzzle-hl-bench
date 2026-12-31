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

// The 3 s guard must fire during propagation even on boards under 256 cells.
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

for (const seed of [355193478, 558256221, 814089478]) {
  const { instance } = require('../generalization/puzzles/balanceloop').generate(seed);
  const raw = site.solver('solveBalanceloop')(clone(instance));
  assert.ok(!raw.timeout && raw.solutions.length > 0 && raw.solutions.length <= 10);
  assert.strictEqual(new Set(raw.solutions.map(s => JSON.stringify(s))).size, raw.solutions.length);
  for (const solution of raw.solutions) assert.ok(puzzle.verify(instance, solution).ok);
}

// A two-row loop is a rectangle. A 2x3 board has exactly these three.
const rectangles = [
  [[6, 5, 0], [3, 4, 0]], [[0, 6, 5], [0, 3, 4]], [[6, 2, 5], [3, 2, 4]],
];
for (const color of ['b', 'w']) for (const val of [null, 2, 3, 4]) for (const c of [0, 1, 2]) {
  const grid = Array.from({ length: 2 }, () => Array.from({ length: 3 }, () => ({ type: 0, clue: null })));
  grid[0][c].clue = { color, val };
  const instance = { rows: 2, cols: 3, grid };
  const expected = rectangles.filter(s => puzzle.verify(instance, s).ok);
  const raw = site.solver('solveBalanceloop')(clone(instance));
  assert.strictEqual(raw.timeout, false);
  const keys = solutions => Array.from(solutions, s => JSON.stringify(s)).sort();
  assert.deepStrictEqual(keys(raw.solutions), keys(expected));
}

require('./_solver_regressions').checkWideSolvable(puzzle, 'balanceloop', [1897463317]);
console.log('balanceloop tests OK');
