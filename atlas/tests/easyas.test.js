'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/easyas');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert(instance.grid.flat().every(cell => cell.type === 'marker' || cell.type === 'empty'));
  assert.deepStrictEqual(puzzle.generate(seed), clone({ instance, solution }));
  const generated = puzzle.verify(instance, solution);
  assert.strictEqual(generated.ok, true, `seed ${seed} generator failed with ${generated.reason}`);
  const answer = puzzle.solve(deepFreeze(instance));
  assert.deepStrictEqual(answer, clone(answer));
  const solved = puzzle.verify(instance, answer);
  assert.strictEqual(solved.ok, true, `seed ${seed} solver failed with ${solved.reason}`);
  const bad = clone(solution);
  bad[0][0] = bad[0][0] === 0 ? 1 : 0;
  assert.strictEqual(puzzle.verify(instance, bad).ok, false);
  assert.strictEqual(puzzle.verify(instance, solution.slice(1)).ok, false);
  assert.strictEqual(puzzle.verify(instance, null).ok, false);
}

const board = [[0, 1, 2, 3], [1, 2, 3, 0], [2, 3, 0, 1], [3, 0, 1, 2]];
const grid = board.map(row => row.map(() => ({ type: 'empty', value: null })));
const clues = { left: [], right: [], top: [], bottom: [] };
for (const side of Object.keys(clues)) clues[side] = Array(4).fill(null);
const instance = { rows: 4, letters: 3, grid, clues };
assert(puzzle.verify(instance, board).ok);
assert(puzzle.verify(instance, board.slice().reverse()).ok);
const repeatedRow = clone(board);
repeatedRow[1] = board[0];
assert.match(puzzle.verify(instance, repeatedRow).reason, /column/);
const duplicate = clone(board);
duplicate[0][2] = 1;
assert.match(puzzle.verify(instance, duplicate).reason, /row/);
const badValue = clone(board);
badValue[0][0] = 4;
assert.match(puzzle.verify(instance, badValue).reason, /integer/);

// Look past a blank from each of the four edges.
for (const side of ['left', 'top', 'right', 'bottom']) {
  const near = side === 'left' || side === 'top';
  const index = near ? 0 : 1;
  clues[side][index] = near ? 'A' : 'C';
  assert(puzzle.verify(instance, board).ok);
  clues[side][index] = 'B';
  assert.match(puzzle.verify(instance, board).reason, new RegExp(side));
  clues[side][index] = null;
}
grid[0][0] = { type: 'marker', value: null };
grid[0][1] = { type: 'letter', value: 'A' };
grid[0][2] = { type: 'letter', value: 'B' };
grid[0][3] = { type: 'letter', value: 'C' };
assert(puzzle.verify(instance, board).ok);
clues.left[0] = 'A';
clues.right[0] = 'C';
clues.top[1] = 'A';
clues.top[2] = 'B';
clues.top[3] = 'C';
const prefilled = puzzle.solve(clone(instance));
assert.strictEqual(puzzle.verify(instance, prefilled).ok, true, 'prefilled-letter solution rejected');
assert.deepStrictEqual(prefilled[0], board[0]);
clues.left[0] = 'B';
assert.throws(() => puzzle.solve(instance), /no solution/);
for (const side of Object.keys(clues)) clues[side] = Array(4).fill(null);
grid[0][2] = { type: 'letter', value: 'A' };
assert.throws(() => puzzle.solve(instance), /no solution/);
grid[0][2] = { type: 'empty', value: null };
grid[0][3] = { type: 'empty', value: null };
grid[0][1] = { type: 'letter', value: 'C' };
assert.match(puzzle.verify(instance, board).reason, /given/);
grid[0][1] = { type: 'marker', value: null };
assert.match(puzzle.verify(instance, board).reason, /given/);
assert.throws(() => puzzle.solve(instance), /no solution/);

console.log('easyas tests OK');
