'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/binairo');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  const gv = puzzle.verify(instance, solution);
  assert.strictEqual(gv.ok, true, `generated solution rejected for seed ${seed}: ${gv.reason}`);
  const got = puzzle.solve(instance);
  const sv = puzzle.verify(instance, got);
  assert.strictEqual(sv.ok, true, `solver solution rejected for seed ${seed}: ${sv.reason}`);
  // A single flipped cell must be rejected (it breaks balance).
  const bad = solution.map((row) => row.slice());
  bad[0][0] = 1 - bad[0][0];
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'tampered solution accepted');
}
console.log('binairo tests OK');
