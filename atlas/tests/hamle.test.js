'use strict';

const assert = require('node:assert/strict');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');
const puzzle = require('../puzzles/hamle');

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
  reject(instance, solution.slice(1), /missing/);
  const bad = clone(solution);
  bad[0].val++;
  reject(instance, bad, /clue/);
}

function board(grid) {
  return { rows: grid.length, cols: grid[0].length, grid };
}
function move(r, c, tr, tc, val = 1) {
  return { from: { r, c }, to: { r: tr, c: tc }, val };
}

const single = board([[2, null, null], [null, null, null], [null, null, null]]);
assert.ok(puzzle.verify(single, [move(0, 0, 0, 2, 2)]).ok);
assert.ok(puzzle.verify(single, [move(0, 0, 2, 0, 2)]).ok);
reject(single, [move(0, 0, 1, 1, 2)], /horizontally/);
reject(single, [move(0, 0, 0, 1, 2)], /travel/);
reject(single, [move(0, 0, -2, 0, 2)], /coordinates/);
reject(single, [move(0, 0, 0, 2, 2), move(0, 0, 2, 0, 2)], /reuses/);
reject(single, [move(0, 1, 1, 1)], /clue/);
reject(single, [null], /coordinates/);

// The site checks final positions, so two pieces may trade places.
const trade = board([[2, null, 2], [null, null, null]]);
assert.ok(puzzle.verify(trade, [move(0, 2, 0, 0, 2), move(0, 0, 0, 2, 2)]).ok);
const pair = board([[1, 1, null], [null, null, null], [null, null, null]]);
reject(pair, [move(0, 0, 1, 0), move(0, 1, 1, 1)], /adjacent/);
const corners = board([[null, null, 1], [null, null, null], [1, null, null]]);
reject(corners, [move(0, 2, 0, 1), move(2, 0, 1, 0)], /connected/);
const collision = board([[1, null, 1]]);
reject(collision, [move(0, 0, 0, 1), move(0, 2, 0, 1)], /destination/);
assert.throws(() => puzzle.solve(collision), /no solution/);
console.log('hamle tests OK');
