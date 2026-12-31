'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/onsen');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.strictEqual(puzzle.verify(instance, solution).ok, true, `generated solution rejected for seed ${seed}`);
  const got = puzzle.solve(instance);
  const check = puzzle.verify(instance, got);
  assert.strictEqual(check.ok, true, `site solution rejected for seed ${seed}: ${check.reason}`);
}
const sample = puzzle.generate(11);
const bad = sample.solution.map(row => row.map(cell => ({ ...cell })));
bad[0][0].m = 0;
bad[0][0].l = 0;
assert.strictEqual(puzzle.verify(sample.instance, bad).ok, false, 'tampered loop accepted');

// Every raw result is checked, including additional solutions beyond the
// adapter's first result. These v2 boards previously timed out.
require('./_solver_regressions').checkWideRegressions(puzzle, 'onsen',
  [303041919, 851596564, 932415681, 1515643681, 1588513662, 1720411471,
    1874039445, 1937075599, 2006707089, 2074607897]);
const site = require('../lib/site');
for (const instance of [
  // Two disjoint loops must EACH visit both rooms, with four cells per room.
  { rows: 4, cols: 4,
    rooms: [[0, 1, 4, 5, 8, 9, 12, 13], [2, 3, 6, 7, 10, 11, 14, 15]],
    clues: { '0,0': 4, '2,0': 4 } },
  // One-room loops have no boundary crossings.
  { rows: 2, cols: 2, rooms: [[0, 1, 2, 3]], clues: { '0,0': 4 } },
]) {
  const raw = site.solver('solveOnsen')(instance);
  assert.ok(raw.solutions.length > 0 && !raw.timeout);
  for (const solution of raw.solutions) assert.ok(puzzle.verify(instance, solution).ok);
}
// A loop cannot skip a room even when another loop visits it.
const missingRoom = { rows: 2, cols: 4, rooms: [[0, 1, 4, 5], [2, 3, 6, 7]],
  clues: { '0,0': 4, '0,2': 4 } };
assert.strictEqual(site.solver('solveOnsen')(missingRoom).solutions.length, 0);

// Exhaustive small-board oracle uses only the independent verifier. It covers
// optional cells, clue values and one-room versus two-room loop segments.
for (const rooms of [[[0, 1, 2, 3, 4, 5]], [[0, 3], [1, 2, 4, 5]]]) {
  for (let value = 1; value <= 6; value++) {
    const instance = { rows: 2, cols: 3, rooms, clues: { '0,0': value } };
    const expected = new Set(), solution = [[], []];
    function enumerate(p) {
      if (p === 6) {
        if (puzzle.verify(instance, solution).ok) expected.add(JSON.stringify(solution));
        return;
      }
      const r = Math.floor(p / 3), c = p % 3;
      for (const m of [0, 3, 5, 6, 9, 10, 12]) {
        if ((m & 1) && r === 0 || (m & 2) && c === 2 || (m & 4) && r === 1 || (m & 8) && c === 0) continue;
        solution[r][c] = { m, l: m ? 1 : 0 };
        enumerate(p + 1);
      }
    }
    enumerate(0);
    const raw = site.solver('solveOnsen')(instance);
    assert.ok(!raw.timeout);
    assert.deepStrictEqual(new Set(raw.solutions.map(s => JSON.stringify(s))), expected);
  }
}
// The original internal wall-clock budget remains enforced during propagation.
{
  const originalNow = performance.now;
  let calls = 0;
  performance.now = () => (++calls === 1 ? 0 : 1e9);
  try {
    const instance = puzzle.generate(11).instance;
    const raw = require('../lib/site').solver('solveOnsen')(instance);
    assert.strictEqual(raw.timeout, true);
    assert.strictEqual(raw.solutions.length, 0);
  } finally { performance.now = originalNow; }
}
console.log('onsen tests OK');
