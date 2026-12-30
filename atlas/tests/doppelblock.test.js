'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/doppelblock');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert(instance.grid.flat().every(cell => cell.type === 'number' || cell.type === 'empty'));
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

const board = [[0, 0, 1, 2], [0, 1, 2, 0], [1, 2, 0, 0], [2, 0, 0, 1]];
const grid = board.map(row => row.map(() => ({ type: 'empty', value: null })));
const clues = { left: [], right: [], top: [], bottom: [] };
for (const side of Object.keys(clues)) clues[side] = Array(4).fill(null);
const instance = { size: 4, grid, clues };
assert(puzzle.verify(instance, board).ok);
assert(puzzle.verify(instance, board.slice().reverse()).ok);
const repeatedRow = clone(board);
repeatedRow[1] = board[0];
assert.match(puzzle.verify(instance, repeatedRow).reason, /column/);
const duplicate = clone(board);
duplicate[0][2] = 2;
assert.match(puzzle.verify(instance, duplicate).reason, /repeats/);
const badValue = clone(board);
badValue[0][0] = '0';
assert.match(puzzle.verify(instance, badValue).reason, /integer/);

// Adjacent blocks give a real zero clue. Both ends refer to the same sum.
for (const side of Object.keys(clues)) {
  clues[side] = [0, 3, 0, 0];
  assert(puzzle.verify(instance, board).ok);
  clues[side][1] = 0;
  assert.match(puzzle.verify(instance, board).reason, new RegExp(side));
  clues[side][1] = 3;
}
grid[0][0] = { type: 'black', value: null };
grid[0][2] = { type: 'number', value: 1 };
assert(puzzle.verify(instance, board).ok);
grid[0][2] = { type: 'black', value: null };
assert.match(puzzle.verify(instance, board).reason, /given/);
grid[0][2] = { type: 'number', value: 2 };
assert.match(puzzle.verify(instance, board).reason, /given/);
clues.right[1] = 0;
assert.throws(() => puzzle.solve(instance), /no solution/);

// A prefilled black cell can sit after the cell where the second black is
// placed; the sum is not known until every cell between the two blacks is set.
const fullClues = { left: [0, 3, 0, 0], right: [0, 3, 0, 0], top: [0, 3, 0, 0], bottom: [0, 3, 0, 0] };
for (const [r, c] of [[1, 3], [3, 1]]) {
  const prefilledGrid = board.map(row => row.map(() => ({ type: 'empty', value: null })));
  prefilledGrid[r][c] = { type: 'black', value: null };
  const prefilled = { size: 4, grid: prefilledGrid, clues: clone(fullClues) };
  assert.ok(puzzle.verify(prefilled, board).ok);
  assert.ok(puzzle.verify(prefilled, puzzle.solve(prefilled)).ok);
}

console.log('doppelblock tests OK');
