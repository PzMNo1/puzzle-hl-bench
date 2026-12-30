'use strict';

const assert = require('node:assert/strict');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');
const puzzle = require('../puzzles/hashi');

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
  const bad = clone(solution);
  bad[0].count = 3 - bad[0].count;
  reject(instance, bad, /needs/);
  reject(instance, solution.slice(1), /needs/);
}

function board(grid) {
  return { rows: grid.length, cols: grid[0].length, grid };
}
function edge(r1, c1, r2, c2, count = 1) {
  return { r1, c1, r2, c2, count };
}

// The same corner clues support both choices of double-bridge orientation.
const square = board([[3, null, 3], [null, null, null], [3, null, 3]]);
function ring(horizontal, vertical) {
  return [edge(0, 0, 0, 2, horizontal), edge(2, 2, 2, 0, horizontal),
    edge(2, 0, 0, 0, vertical), edge(0, 2, 2, 2, vertical)];
}
assert.ok(puzzle.verify(square, ring(1, 2)).ok);
assert.ok(puzzle.verify(square, ring(2, 1)).ok);
const two = board([[2, null, 2]]);
assert.ok(puzzle.verify(two, [edge(0, 0, 0, 2), edge(0, 2, 0, 0)]).ok);
reject(two, [edge(0, 0, 0, 2, 2), edge(0, 2, 0, 0)], /exceeds two/);
reject(two, [edge(0, 0, 0, 2, 3)], /count/);
reject(two, [edge(0, 0, 0, 2, 1.5)], /count/);
reject(two, [edge(0, 0, 0, 1)], /two islands/);
reject(two, [edge(0, 0, 0, 0)], /itself/);
reject(two, [edge(0, 0, 0, 3)], /coordinates/);
reject(two, [null], /coordinates/);
reject(square, [edge(0, 0, 2, 2)], /diagonal/);
reject(board([[1, null, 2, null, 1]]), [edge(0, 0, 0, 4)], /passes through/);
const plus = board([[null, 1, null], [1, null, 1], [null, 1, null]]);
reject(plus, [edge(0, 1, 2, 1), edge(1, 0, 1, 2)], /crosses/);
const split = board([[1, null, 1], [null, null, null], [1, null, 1]]);
reject(split, [edge(0, 0, 0, 2), edge(2, 2, 2, 0)], /disconnected/);
assert.throws(() => puzzle.solve(split), /no solution/);
console.log('hashi tests OK');
