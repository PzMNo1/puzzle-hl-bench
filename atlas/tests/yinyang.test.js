'use strict';

const assert = require('node:assert/strict');
const puzzle = require('../puzzles/yinyang');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone, deepFreeze } = require('../lib/util');
const site = require('../lib/site');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = deepFreeze(puzzle.generate(seed));
  assert.deepEqual(puzzle.generate(seed), { instance, solution });
  const generated = puzzle.verify(instance, solution);
  assert.ok(generated.ok, 'generator seed ' + seed + ' ' + generated.reason);
  const solved = puzzle.verify(instance, puzzle.solve(instance));
  assert.ok(solved.ok, 'solver seed ' + seed + ' ' + solved.reason);
  const bad = clone(solution);
  const r = instance.grid.findIndex(row => row.some(Boolean));
  const c = instance.grid[r].findIndex(Boolean);
  bad[r][c] = 3 - bad[r][c];
  assert.equal(puzzle.verify(instance, bad).ok, false, 'changed given at seed ' + seed);
}

const grid = (...rows) => rows.map(row => Array.from(row, Number));
const blank = { size: 4, grid: grid('0000', '0000', '0000', '0000') };
const comb = grid('1111', '2121', '2121', '2222');
assert.ok(puzzle.verify(blank, comb).ok);
assert.ok(puzzle.verify(blank, comb.map(row => row.map(v => 3 - v))).ok);
assert.equal(puzzle.verify(blank, grid('1111', '2222', '1111', '2222')).ok, false);
assert.equal(puzzle.verify(blank, grid('1111', '1111', '2222', '2222')).ok, false);
assert.equal(puzzle.verify(blank, grid('1111', '2121', '2121', '2220')).ok, false);
assert.equal(puzzle.verify(blank, comb.slice(1)).ok, false);
assert.equal(puzzle.verify(blank, null).ok, false);

// With both lower cells fixed, solveYinYang can return a connected board
// with a monochrome square before a valid one. Only the latter may pass.
const pair = { size: 4, grid: grid('0000', '0011', '0000', '0000') };
assert.equal(puzzle.verify(pair, grid('1111', '1211', '1212', '1222')).ok, false);
assert.ok(puzzle.verify(pair, puzzle.solve(pair)).ok);
assert.throws(() => puzzle.solve({ size: 4, grid: grid('1111', '1111', '2222', '2222') }), /no valid solution/);
// Fixed lower cells can hide monochrome 2x2 squares from an incremental check
// that only inspects 2x2s whose bottom cell was just assigned.
const hidden = { size: 6, grid: grid('000000', '001100', '000000', '000110', '000000', '011000') };
assert.ok(puzzle.verify(hidden, grid('222222', '121112', '111222', '121112', '122222', '111112')).ok);
assert.ok(puzzle.verify(hidden, puzzle.solve(hidden)).ok);
const raw = site.solver('solveYinYang')(clone(hidden));
assert.ok(raw.solutions.length > 0);
for (const s of raw.solutions) assert.ok(puzzle.verify(hidden, s).ok);

require('./_solver_regressions').checkWideSolvable(puzzle, 'yinyang', [424653316]);

const hard = require('../generalization/puzzles/yinyang').generate(520434194);
const solved = site.solver('solveYinYang')(clone(hard.instance));
assert.equal(solved.timeout, false);
assert.ok(solved.solutions.length > 0 && solved.solutions.length <= 20);
for (const s of solved.solutions) assert.ok(puzzle.verify(hard.instance, s).ok);

// Compare with all 512 colourings, including a ring around a one-cell
// island. An all-one-colour boundary is allowed by the connectivity rule.
for (const givens of [grid('100', '020', '001'), grid('102', '000', '201'),
  grid('100', '002', '001'), grid('111', '101', '111'), grid('000', '000', '000')]) {
  const instance = { size: 3, grid: givens };
  const expected = new Set();
  for (let mask = 0; mask < 512; mask++) {
    const s = givens.map((row, r) => row.map((_, c) => 1 + ((mask >> (r * 3 + c)) & 1)));
    if (puzzle.verify(instance, s).ok) expected.add(JSON.stringify(s));
  }
  const result = site.solver('solveYinYang')(clone(instance));
  assert.equal(result.timeout, false);
  assert.equal(result.solutions.length, Math.min(20, expected.size));
  for (const s of result.solutions) assert.ok(expected.delete(JSON.stringify(s)));
}
console.log('yinyang tests OK');
