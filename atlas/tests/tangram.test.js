'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/tangram');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  const gv = puzzle.verify(instance, solution);
  assert.strictEqual(gv.ok, true, `generated solution rejected for seed ${seed}: ${gv.reason}`);
  const got = puzzle.solve(instance);
  const sv = puzzle.verify(instance, got);
  assert.strictEqual(sv.ok, true, `solver solution rejected for seed ${seed}: ${sv.reason}`);
  assert.strictEqual(puzzle.verify(instance, solution.slice(0, -1)).ok, false, 'missing piece accepted');
  const moved = solution.map((p) => ({ ...p }));
  moved[0].x += 40;
  assert.strictEqual(puzzle.verify(instance, moved).ok, false, 'moved piece accepted');
}
console.log('tangram tests OK');
