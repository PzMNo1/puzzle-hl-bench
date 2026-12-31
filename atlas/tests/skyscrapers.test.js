'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/skyscrapers');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');
const site = require('../lib/site');
const wide = require('../generalization/puzzles/skyscrapers');

function verifyRawSolutions(instance, label) {
  const before = clone(instance);
  const raw = site.solver(puzzle.siteSolver)(deepFreeze(instance));
  assert.strictEqual(raw.timeout, false, `${label} timed out`);
  assert.ok(raw.solutions.length > 0, `${label} has no raw solutions`);
  assert.ok(raw.solutions.length <= 20, `${label} exceeds the existing solution limit`);
  assert.strictEqual(new Set(raw.solutions.map(s => JSON.stringify(s))).size, raw.solutions.length, `${label} has duplicate solutions`);
  for (const solution of raw.solutions) {
    const verdict = puzzle.verify(instance, solution);
    assert.strictEqual(verdict.ok, true, `${label} returned an invalid raw solution with ${verdict.reason}`);
  }
  assert.deepStrictEqual(instance, before, `${label} mutated the input`);
  return raw.solutions;
}

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  const generatedCheck = puzzle.verify(instance, solution);
  assert.strictEqual(generatedCheck.ok, true, `generated solution rejected for seed ${seed}: ${generatedCheck.reason}`);
  verifyRawSolutions(instance, `development seed ${seed}`);
  const got = puzzle.solve(instance);
  const solverCheck = puzzle.verify(instance, got);
  assert.strictEqual(solverCheck.ok, true, `site solver solution rejected for seed ${seed}: ${solverCheck.reason}`);
  const bad = solution.map((row) => row.slice());
  bad[0][0] = bad[0][1];
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'tampered solution accepted');
}
// Every former clean-host timeout from both wide manifests. These include
// n=7..9 boards with omitted clues and up to four fixed cells.
for (const seed of [405952022, 592644752, 707573581, 710680960, 1917124279,
  32375555, 1418019526, 1534364747, 1591258908]) {
  const generated = wide.generate(seed);
  assert.ok(puzzle.verify(generated.instance, generated.solution).ok);
  verifyRawSolutions(generated.instance, `wide regression seed ${seed}`);
}

// All twelve order-three Latin squares fit below the existing solution cap.
const small = { n: 3, clues: {}, fixed: {} };
const allSmall = verifyRawSolutions(small, 'unclued 3x3');
assert.strictEqual(allSmall.length, 12);
// Compare complete solution sets under different clue/given subsets.
for (let mask = 0; mask < 16; mask++) {
  const constrained = clone(small);
  if (mask & 1) constrained.fixed['1,2'] = 1;
  if (mask & 2) constrained.fixed['0,1'] = 2;
  if (mask & 4) constrained.clues.left = [3, null, null];
  if (mask & 8) constrained.clues.bottom = [null, 2, null];
  const expected = allSmall.filter(s => puzzle.verify(constrained, s).ok).map(s => JSON.stringify(s)).sort();
  const actual = verifyRawSolutions(constrained, `small constraint subset ${mask}`).map(s => JSON.stringify(s)).sort();
  assert.deepStrictEqual(Array.from(actual), Array.from(expected));
}
const board = [[1, 2, 3], [2, 3, 1], [3, 1, 2]];
const complete = { n: 3, clues: {}, fixed: {} };
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) complete.fixed[`${r},${c}`] = board[r][c];
assert.strictEqual(verifyRawSolutions(complete, 'complete 3x3').length, 1);
// The old search skipped its visibility check when every cell was fixed.
const impossible = clone(complete);
impossible.clues.left = [1, null, null];
const rejected = site.solver(puzzle.siteSolver)(impossible);
assert.strictEqual(rejected.timeout, false);
assert.strictEqual(rejected.solutions.length, 0);
const duplicate = clone(complete);
duplicate.fixed['0,0'] = 2;
assert.strictEqual(site.solver(puzzle.siteSolver)(duplicate).solutions.length, 0);

console.log('skyscrapers tests OK');
