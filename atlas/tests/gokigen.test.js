'use strict';

const assert = require('node:assert/strict');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');
const puzzle = require('../puzzles/gokigen');

function reject(instance, solution, reason) {
  const result = puzzle.verify(instance, solution);
  assert.equal(result.ok, false);
  assert.match(result.reason, reason);
}

for (const seed of DEV_SEEDS) {
  const generated = deepFreeze(puzzle.generate(seed));
  assert.deepEqual(generated, puzzle.generate(seed));
  assert.deepEqual(generated, clone(generated));
  const { instance, solution } = generated;
  const gv = puzzle.verify(instance, solution);
  assert.equal(gv.ok, true, `generator seed ${seed} failed with ${gv.reason}`);
  const got = puzzle.solve(instance);
  assert.deepEqual(got, clone(got));
  const sv = puzzle.verify(instance, got);
  assert.equal(sv.ok, true, `site solver seed ${seed} failed with ${sv.reason}`);
  // A flip next to a numbered vertex must change its degree by one.
  const index = instance.clues.flat().findIndex(v => v !== null);
  const r = Math.min(instance.rows - 1, Math.floor(index / (instance.cols + 1)));
  const c = Math.min(instance.cols - 1, index % (instance.cols + 1));
  const bad = clone(solution);
  bad[r][c] = 3 - bad[r][c];
  reject(instance, bad, /clue/);
}

const square = { rows: 2, cols: 2, clues: Array.from({ length: 3 }, () => Array(3).fill(null)) };
assert.ok(puzzle.verify(square, [[1, 1], [1, 1]]).ok);
assert.ok(puzzle.verify(square, [[2, 2], [2, 2]]).ok);
reject(square, [[1, 2], [2, 1]], /loop/);
reject(square, [[1, 2], [0, 1]], /diagonal/);
reject(square, [[1], [2, 2]], /dimensions/);
reject({ ...square, grid: [[1, 0], [0, 0]] }, [[2, 2], [2, 2]], /given/);
square.clues[1][1] = 4;
square.clues[1][0] = 0;
assert.ok(puzzle.verify(square, [[2, 1], [1, 2]]).ok);
square.clues[1][1] = null;
reject(square, [[1, 1], [1, 2]], /clue/);
assert.throws(() => puzzle.solve({ rows: 1, cols: 1, clues: [[1, 1], [null, null]] }), /no solution/);
require('./_solver_regressions').checkWideRegressions(puzzle, 'gokigen', [1420273829]);
console.log('gokigen tests OK');
