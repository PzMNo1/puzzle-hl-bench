'use strict';

const assert = require('node:assert/strict');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');
const puzzle = require('../puzzles/hamle');
const site = require('../lib/site');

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

// Timeout regression: 18 clues (well below the old 1000-clue guard), first
// solution more than 2048 search nodes deep. The site solver's 3.5 s check
// must still fire.
const hard = board([
  [null, null, null, 3, null, 8, null, 1, 5],
  [null, null, 2, null, null, null, null, null, null],
  [null, 6, 4, null, null, null, null, 5, null],
  [null, null, null, null, 2, null, null, null, null],
  [null, null, null, 2, null, null, null, null, 1],
  [null, 3, null, null, null, null, null, null, null],
  [null, null, 3, null, null, null, null, null, null],
  [4, null, null, null, null, null, null, null, null],
  [null, null, null, null, 3, 2, null, 7, 2],
]);
assert.ok(puzzle.verify(hard, [
  move(0, 3, 3, 3, 3), move(0, 5, 8, 5, 8), move(0, 7, 0, 8, 1), move(0, 8, 0, 3, 5),
  move(1, 2, 1, 4, 2), move(2, 1, 8, 1, 6), move(2, 2, 6, 2, 4), move(2, 7, 7, 7, 5),
  move(3, 4, 3, 6, 2), move(4, 3, 4, 1, 2), move(4, 8, 4, 7, 1), move(5, 1, 2, 1, 3),
  move(6, 2, 6, 5, 3), move(7, 0, 3, 0, 4), move(8, 4, 5, 4, 3), move(8, 5, 8, 3, 2),
  move(8, 7, 1, 7, 7), move(8, 8, 6, 8, 2),
]).ok, 'hard hamle instance is invalid');

function withFakeClock(fn) {
  const originalNow = performance.now;
  let calls = 0;
  performance.now = () => (++calls <= 2 ? 0 : 1e9);
  try { return fn(); } finally { performance.now = originalNow; }
}

const rawTimeout = withFakeClock(() => site.solver('solveHamle')(clone(hard)));
assert.equal(rawTimeout.timeout, true, 'site solver did not honor its timeout on a 9x9 board');
assert.equal(rawTimeout.solutions.length, 0, 'site solver returned a solution after the timeout');
assert.throws(() => withFakeClock(() => puzzle.solve(clone(hard))), /timed out/);
console.log('hamle tests OK');
