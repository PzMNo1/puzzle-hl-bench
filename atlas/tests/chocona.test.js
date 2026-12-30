'use strict';

const assert = require('node:assert/strict');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');
const puzzle = require('../puzzles/chocona');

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

// Two rooms split after column 0. A rectangle may cross the wall, and
// separate rectangles may touch diagonally. Both clues can be on white cells.
const instance = {
  rows: 3, cols: 3, edgeState: { v_0_0: true, v_1_0: true, v_2_0: true },
  grid: [[null, null, null], [null, null, 3], [2, null, null]].map(row => row.map(clue => ({ clue }))),
};
assert.ok(puzzle.verify(instance, [[1,1,0], [1,1,0], [0,0,1]]).ok);
assert.ok(puzzle.verify(instance, [[0,0,1], [1,1,0], [1,1,0]]).ok);
const bent = puzzle.verify(instance, [[1,1,0], [1,0,1], [0,0,1]]);
assert.equal(bent.ok, false);
assert.match(bent.reason, /nonrectangular/);
assert.equal(puzzle.verify(instance, [[1,1,0], [1,1,0], [0,0,0]]).ok, false);
assert.equal(puzzle.verify(instance, [[1,1,0], [1,1,0], [0,0,true]]).ok, false);
assert.equal(puzzle.verify(instance, [[1,1,0], [1,1,0], [0,0]]).ok, false);

instance.grid[2][0].clue = 0;
instance.grid[1][2].clue = null;
assert.ok(puzzle.verify(instance, [[0,1,1], [0,1,1], [0,1,1]]).ok);
assert.equal(puzzle.verify(instance, [[1,1,1], [1,1,1], [1,1,1]]).ok, false);
// Horizontal walls use the index of the lower cell. A zero clue does not
// constrain the adjacent room, even if the clue sits next to that wall.
const horizontal = {
  rows: 3, cols: 3, edgeState: { h_2_0: true, h_2_1: true, h_2_2: true },
  grid: [[null, null, null], [null, 0, null], [null, null, 3]].map(row => row.map(clue => ({ clue }))),
};
assert.ok(puzzle.verify(horizontal, [[0,0,0], [0,0,0], [1,1,1]]).ok);
horizontal.grid[2][2].clue = 4;
assert.throws(() => puzzle.solve(horizontal), /no solution/);
// A solid 2x2 block in its own room is a valid rectangle; the original 2x2
// check rejected it while its fourth cell was still undecided.
const solid = {
  rows: 3, cols: 3,
  edgeState: { v_0_1: true, v_1_1: true, h_2_0: true, h_2_1: true },
  grid: [[{ clue: 4 }, { clue: null }, { clue: null }], [{ clue: null }, { clue: null }, { clue: null }], [{ clue: null }, { clue: null }, { clue: 0 }]],
};
assert.ok(puzzle.verify(solid, [[1, 1, 0], [1, 1, 0], [0, 0, 0]]).ok);
assert.ok(puzzle.verify(solid, puzzle.solve(solid)).ok);

console.log('chocona tests OK');
