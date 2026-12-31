'use strict';

const assert = require('node:assert/strict');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');
const puzzle = require('../puzzles/countryroad');

for (const seed of DEV_SEEDS) {
  const generated = puzzle.generate(seed);
  assert.deepEqual(generated, clone(puzzle.generate(seed)));
  const { instance, solution } = deepFreeze(generated);
  for (const answer of [solution, puzzle.solve(instance)]) {
    assert.deepEqual(answer, clone(answer));
    const result = puzzle.verify(instance, answer);
    assert.equal(result.ok, true, 'seed ' + seed + ' ' + result.reason);
  }
  const bad = clone(solution);
  bad[0][0] ^= 1;
  assert.equal(puzzle.verify(instance, bad).ok, false);
}

function board(rows, cols, edgeState = {}) {
  const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ clue: null })));
  return { rows, cols, grid, edgeState };
}
function reject(instance, solution, why) {
  const result = puzzle.verify(instance, solution);
  assert.equal(result.ok, false);
  assert.match(result.reason, why);
}

const one = board(3, 3);
const ring = [[1,1,1], [1,0,1], [1,1,1]];
assert.ok(puzzle.verify(one, ring).ok);
assert.ok(puzzle.verify(one, [[0,0,0], [1,1,0], [1,1,0]]).ok);
reject(one, [[0,0,0], [0,0,0], [0,0,0]], /empty/);
reject(one, [[1,1,1], [1,1,1], [1,1,1]], /degree/);
reject(one, [[1,1,1], [1,null,1], [1,1,1]], /0 or 1/);
reject(one, [ring[0], null, ring[2]], /row/);
reject(board(3, 5), [[1,1,0,1,1], [1,1,0,1,1], [0,0,0,0,0]], /disconnected/);

// Cut out the empty central cell as a separate unnumbered room.
reject(board(3, 3, { h_1_1: true, h_2_1: true, v_1_0: true, v_1_1: true }), ring, /misses/);
const split = board(3, 3, { v_0_0: true, v_1_0: true, v_2_0: true });
split.grid[1][1].clue = 5;
assert.ok(puzzle.verify(split, ring).ok);
split.grid[1][1].clue = 4;
reject(split, ring, /expected/);
// Three vertical rooms force two separate visits to the middle one.
split.grid[1][1].clue = 2;
Object.assign(split.edgeState, { v_0_1: true, v_1_1: true, v_2_1: true });
reject(split, ring, /boundary/);
const horizontal = board(4, 3, { h_2_0: true, h_2_1: true, h_2_2: true });
reject(horizontal, [[1,1,1], [1,0,1], [1,0,1], [1,1,1]], /touch across rooms/);
one.grid[0][0].clue = 0;
reject(one, ring, /expected 0/);
assert.throws(() => puzzle.solve(one), /no solution/);
require('./_solver_regressions').checkWideRegressions(puzzle, 'countryroad', [634123804]);
console.log('countryroad tests OK');
