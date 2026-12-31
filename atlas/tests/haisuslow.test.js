'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/haisuslow');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');
const site = require('../lib/site');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.deepStrictEqual(puzzle.generate(seed), clone({ instance, solution }));
  const generated = puzzle.verify(instance, solution);
  assert.ok(generated.ok, 'generator seed ' + seed + ' ' + generated.reason);
  const got = puzzle.solve(deepFreeze(instance));
  const solved = puzzle.verify(instance, got);
  assert.ok(solved.ok, 'site solver seed ' + seed + ' ' + solved.reason);
  const bad = clone(got);
  const r = bad.findIndex(row => row.includes('.'));
  bad[r][bad[r].indexOf('.')] = '^';
  assert.strictEqual(puzzle.verify(instance, bad).ok, false);
}

// Both endpoints lie in the same region, with a single trip to the lower
// region in between. Every clue in each region must agree.
const board = {
  rows: 3, cols: 2, edges: { h_2_0: true, h_2_1: true },
  grid: [['S', 'G'], [2, 2], [1, 1]],
};
const path = [['.', 'v'], ['^', 'v'], ['^', '<']];
assert.ok(puzzle.verify(board, path).ok);
assert.ok(puzzle.verify(board, puzzle.solve(board)).ok);
for (const bad of [null, {}, [null, ...path.slice(1)],
  [['.', '<'], ...path.slice(1)], // G leads straight to S, skipping four cells
  [['.', 'v'], ['^', '^'], ['^', '<']], // two-cell cycle through G
  [['.', 'v'], ['^', 'v'], ['^', '>']], // arrow points off the board
]) {
  assert.strictEqual(puzzle.verify(board, bad).ok, false);
}
for (const clue of [1, 0, 2.5, '2', 'S', 'G']) {
  const wrong = clone(board);
  wrong.grid[1][1] = clue;
  assert.strictEqual(puzzle.verify(wrong, path).ok, false);
}
board.grid[1][1] = 1;
assert.throws(() => puzzle.solve(board), /no solution found/);

// Timeout regression: a wide-suite Haisu board whose search still needs more
// than the fake-clock budget. (The older dev fixture is now solved before the
// 3.5 s timeout because the search order/pruning improved.)
const hard = require('../generalization/puzzles/haisuslow').generate(623697194);
assert.strictEqual(puzzle.verify(hard.instance, hard.solution).ok, true, 'hard haisuslow instance is invalid');

function withFakeClock(fn) {
  const originalNow = performance.now;
  let calls = 0;
  performance.now = () => (++calls <= 2 ? 0 : 1e9);
  try { return fn(); } finally { performance.now = originalNow; }
}

const rawTimeout = withFakeClock(() => site.solver('solveHaisuslow')(clone(hard.instance)));
assert.strictEqual(rawTimeout.timeout, true, 'site solver did not honor its timeout');
assert.strictEqual(rawTimeout.solutions.length, 0, 'site solver returned a solution after the timeout');
assert.throws(() => withFakeClock(() => puzzle.solve(clone(hard.instance))), /\(timeout\)/);
require('./_solver_regressions').checkWideSolvable(puzzle, 'haisuslow', [1693213319]);
console.log('haisuslow tests OK');
