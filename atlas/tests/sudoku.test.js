'use strict';

const assert = require('node:assert/strict');
const puzzle = require('../puzzles/sudoku');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.deepEqual(puzzle.generate(seed), { instance, solution });
  deepFreeze(instance);
  const generated = puzzle.verify(instance, solution);
  assert.ok(generated.ok, 'generator seed ' + seed + ' ' + generated.reason);
  const solved = puzzle.verify(instance, puzzle.solve(instance));
  assert.ok(solved.ok, 'solver seed ' + seed + ' ' + solved.reason);
  const bad = clone(solution);
  bad[0][0] = bad[0][1];
  assert.equal(puzzle.verify(instance, bad).ok, false);
  assert.equal(puzzle.verify(instance, solution.slice(1)).ok, false);
}

const instance = { size: 4, clues: { '0,0': 1 } };
const board = [[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]];
assert.ok(puzzle.verify(instance, board).ok);
assert.ok(puzzle.verify(instance, [board[0], board[1], board[3], board[2]]).ok);
assert.equal(puzzle.verify({ ...instance, clues: { '0,0': 3 } }, board).ok, false);
assert.equal(puzzle.verify({ ...instance, params: { Diagonal: true } }, board).ok, false);
assert.equal(puzzle.verify(instance, [board[0], board[2], board[1], board[3]]).ok, false); // boxes
assert.equal(puzzle.verify(instance, [board[0], board[1], board[0], board[1]]).ok, false); // columns
assert.equal(puzzle.verify(instance, board.map(row => row.map(v => v === 4 ? 5 : v))).ok, false);
const filled = {};
board.forEach((row, r) => row.forEach((v, c) => { filled[r + ',' + c] = v; }));
filled['0,0'] = 2;
assert.throws(() => puzzle.solve({ size: 4, clues: filled }), /no solution/);
console.log('sudoku tests OK');
