'use strict';

const assert = require('node:assert/strict');
const site = require('../lib/site');
const { DEV_SEEDS } = require('../lib/seeds');
const { checkWideRegressions } = require('./_solver_regressions');

module.exports = function checkIslands(puzzle, wideSeeds) {
  for (const seed of DEV_SEEDS) {
    const { instance, solution } = puzzle.generate(seed);
    assert.ok(puzzle.verify(instance, solution).ok);
    assert.ok(puzzle.verify(instance, puzzle.solve(instance)).ok);
    solution[0][0] = 1;
    assert.equal(puzzle.verify(instance, solution).ok, false);
  }
  checkWideRegressions(puzzle, puzzle.id, wideSeeds);

  // The site fixes clue cells to white. Enumerate all other cells so the
  // comparison covers impossible clues, equal-sized islands and an empty sea.
  const solve = site.solver(puzzle.siteSolver);
  for (const clues of [{}, {'0,0': 9}, {'1,1': 4}, {'0,0': 1, '2,2': 3},
    {'0,0': 2, '0,1': 2}, {'0,0': 2, '2,2': 2}, {'0,1': 2, '2,0': 1, '2,2': 1}]) {
    const instance = { rows: 3, cols: 3, clues };
    const expected = [];
    for (let mask = 0; mask < 512; mask++) {
      const board = Array.from({ length: 3 }, (_, r) =>
        Array.from({ length: 3 }, (_, c) => (mask >> (3 * r + c)) & 1));
      if (board.some((row, r) => row.some((v, c) => v && clues[[r,c]]))) continue;
      if (puzzle.verify(instance, board).ok) expected.push(JSON.stringify(board));
    }
    const raw = solve(instance);
    assert.equal(raw.timeout, false);
    assert.deepEqual(Array.from(raw.solutions, v => JSON.stringify(v)).sort(), expected.sort());
  }
  console.log(puzzle.id + ' tests OK');
};
