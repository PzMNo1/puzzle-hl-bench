'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/fillomino');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');
const site = require('../lib/site');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.deepStrictEqual(puzzle.generate(seed), clone({ instance, solution }));
  const generated = puzzle.verify(instance, solution);
  assert.strictEqual(generated.ok, true, `seed ${seed} generator failed with ${generated.reason}`);
  const answer = puzzle.solve(deepFreeze(instance));
  assert.deepStrictEqual(answer, clone(answer));
  const solved = puzzle.verify(instance, answer);
  assert.strictEqual(solved.ok, true, `seed ${seed} solver failed with ${solved.reason}`);
  const ui = { R: instance.rows, C: instance.cols, grid: instance.grid };
  assert(puzzle.verify(ui, solution).ok);
  assert(puzzle.verify(ui, puzzle.solve(ui)).ok);
  const bad = clone(solution);
  bad[0][0] = 0;
  assert.strictEqual(puzzle.verify(instance, bad).ok, false);
  assert.strictEqual(puzzle.verify(instance, solution.slice(1)).ok, false);
  assert.strictEqual(puzzle.verify(instance, null).ok, false);
}

const board = [[1, 2, 2], [5, 1, 5], [5, 5, 5]];
const grid = board.map(row => row.map(() => ({ type: 'empty', value: null })));
const instance = { rows: 3, cols: 3, grid };
// Equal singletons touching only at a corner are allowed. A region may have
// any number of givens, even zero.
assert(puzzle.verify(instance, board).ok);
assert(puzzle.verify(instance, board.map(row => row.map(() => 9))).ok);
const disconnected = [[2, 7, 7], [7, 2, 7], [7, 7, 7]];
assert.match(puzzle.verify(instance, disconnected).reason, /size 1, expected 2/);
const merged = [[1, 1, 1], [5, 1, 5], [5, 5, 5]];
assert.match(puzzle.verify(instance, merged).reason, /size 4, expected 1/);
const badValue = clone(board);
badValue[1][2] = 1.5;
assert.match(puzzle.verify(instance, badValue).reason, /region size/);
grid[0][1] = { type: 'fixed', value: 2 };
grid[0][2] = { type: 'fixed', value: 2 };
assert(puzzle.verify(instance, board).ok);
grid[0][1].value = 1;
grid[0][2].value = 1;
assert.match(puzzle.verify(instance, board).reason, /given/);
assert.throws(() => puzzle.solve(instance), /no solution/);

// The site can accept two-digit givens even though the introductory hint
// mentions single digits. A maximal region may occupy the whole board.
const large = Array.from({ length: 3 }, () => Array(4).fill(12));
const ui = { R: 3, C: 4, grid: large.map(row => row.map(value => ({ type: 'fixed', value }))) };
ui.grid[1][1] = { type: 'empty', value: null };
assert.deepStrictEqual(puzzle.solve(ui), large);
assert(puzzle.verify(ui, large).ok);
assert(!puzzle.verify({ ...ui, C: 3 }, large).ok);

// Region sizes are limited by the grid, not by the largest clue. This board
// has a valid 10-cell region even though its largest clue is 7.
const extended = {
  rows: 5, cols: 5,
  grid: [
    [7, 7, 7, 4, 4],
    [1, 7, 7, 7, 4],
    [null, null, null, 7, 4],
    [1, null, 1, null, 1],
    [null, null, null, null, null],
  ].map(row => row.map(value => value === null ? { type: 'empty', value: null } : { type: 'fixed', value })),
};
const extendedSolution = [
  [7, 7, 7, 4, 4],
  [1, 7, 7, 7, 4],
  [10, 10, 10, 7, 4],
  [1, 10, 1, 10, 1],
  [10, 10, 10, 10, 10],
];
assert.ok(puzzle.verify(extended, extendedSolution).ok);
const raw = site.solver('solveFillomino')(clone(extended));
assert.ok(raw.solutions.some(s => s.some(row => row.includes(10))), 'a 10-cell region was not considered');
for (const s of raw.solutions) assert.ok(puzzle.verify(extended, s).ok);
assert.ok(puzzle.verify(extended, puzzle.solve(extended)).ok);

require('./_solver_regressions').checkWideRegressions(puzzle, 'fillomino', [1073176916, 1998729104]);
console.log('fillomino tests OK');
