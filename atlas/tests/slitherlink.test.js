'use strict';
const assert = require('assert');
const puzzle = require('../puzzles/slitherlink');
const wide = require('../generalization/puzzles/slitherlink');
const solve = require('../lib/site').solver(puzzle.siteSolver);
const { DEV_SEEDS } = require('../lib/seeds');
for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  const gv = puzzle.verify(instance, solution);
  assert.strictEqual(gv.ok, true, `generated solution rejected for seed ${seed}: ${gv.reason}`);
  const checked = puzzle.verify(instance, puzzle.solve(instance));
  assert.strictEqual(checked.ok, true, `site solution rejected for seed ${seed}: ${checked.reason}`);
}
const sample = puzzle.generate(11), bad = { h: sample.solution.h.map(row => row.slice()), v: sample.solution.v.map(row => row.slice()) };
bad.h[0][0] = 0;
assert.strictEqual(puzzle.verify(sample.instance, bad).ok, false, 'tampered loop accepted');

function answers(instance) {
  const raw = solve(instance);
  assert.strictEqual(raw.timeout, false);
  assert.ok(raw.solutions.length <= 10);
  const result = new Set();
  for (const solution of raw.solutions) {
    const check = puzzle.verify(instance, solution);
    assert.ok(check.ok, check.reason);
    result.add(JSON.stringify(solution));
  }
  assert.strictEqual(result.size, raw.solutions.length, 'duplicate solutions');
  return result;
}

// Enumerate all 2^12 edge assignments once, then check all 5^4 clue
// patterns (absent, 0, 1, 2, 3) against the independent verifier.
const blank = { rows: 2, cols: 2, clues: {} };
const loops = [];
for (let mask = 0; mask < (1 << 12); mask++) {
  const edges = Array.from({ length: 12 }, (_, i) => (mask >> i) & 1);
  const h = [edges.slice(0, 2), edges.slice(2, 4), edges.slice(4, 6)];
  const v = [edges.slice(6, 9), edges.slice(9, 12)];
  if (puzzle.verify(blank, { h, v }).ok) loops.push({ h, v });
}
assert.ok(loops.length > 10);
for (let pattern = 0; pattern < 5 ** 4; pattern++) {
  const clues = {};
  for (let cell = 0; cell < 4; cell++) {
    const value = Math.floor(pattern / 5 ** cell) % 5;
    if (value < 4) clues[Math.floor(cell / 2) + ',' + cell % 2] = value;
  }
  const instance = { ...blank, clues };
  const expected = loops.filter(loop => puzzle.verify(instance, loop).ok);
  const actual = answers(instance);
  assert.strictEqual(actual.size, Math.min(10, expected.length));
  if (expected.length <= 10) {
    assert.deepStrictEqual(actual, new Set(expected.map(loop => JSON.stringify(loop))));
  }
}

// Two separate 1x2 loops satisfy all these local counts. No single loop can.
const separated = { rows: 1, cols: 6, clues: { '0,0': 3, '0,1': 3, '0,4': 3, '0,5': 3 } };
assert.strictEqual(answers(separated).size, 0);
assert.strictEqual(answers({ rows: 1, cols: 1, clues: {} }).size, 1);
for (const clues of [{ '0,0': '2' }, { '0,0': 4 }, { '0,2': 1 }, { '0,0': 1.5 }]) {
  assert.strictEqual(answers({ ...blank, clues }).size, 0);
}

// Both v1 and both v2 timeouts, verifying every returned loop.
for (const seed of [1241991326, 1998418337, 440129241, 892234329]) {
  const { instance, solution } = wide.generate(seed);
  assert.ok(puzzle.verify(instance, solution).ok);
  assert.ok(answers(instance).size > 0, 'no solution for wide seed ' + seed);
}

const originalNow = performance.now;
let calls = 0;
performance.now = () => (++calls === 1 ? 0 : 4001);
try {
  const raw = solve(blank);
  assert.strictEqual(raw.timeout, true);
  assert.strictEqual(raw.solutions.length, 0);
} finally { performance.now = originalNow; }

console.log('slitherlink tests OK');
