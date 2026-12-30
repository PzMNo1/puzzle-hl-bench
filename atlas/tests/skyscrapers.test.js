'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/skyscrapers');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  const generatedCheck = puzzle.verify(instance, solution);
  assert.strictEqual(generatedCheck.ok, true, `generated solution rejected for seed ${seed}: ${generatedCheck.reason}`);
  const got = puzzle.solve(instance);
  const solverCheck = puzzle.verify(instance, got);
  assert.strictEqual(solverCheck.ok, true, `site solver solution rejected for seed ${seed}: ${solverCheck.reason}`);
  const bad = solution.map((row) => row.slice());
  bad[0][0] = bad[0][1];
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'tampered solution accepted');
}
console.log('skyscrapers tests OK');
