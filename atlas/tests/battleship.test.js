'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/battleship');
const wide = require('../generalization/puzzles/battleship');
const { solver } = require('../lib/site');
const { clone } = require('../lib/util');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.strictEqual(puzzle.verify(instance, solution).ok, true, `generated solution rejected for ${seed}`);
  assert.strictEqual(puzzle.verify(instance, puzzle.solve(instance)).ok, true, `site solution rejected for ${seed}`);
  const bad = solution.map((row) => row.slice()); bad[0][0] = 1 - bad[0][0];
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'tampered fleet was accepted');
}

function checkRaw(instance, count) {
  const raw = solver(puzzle.siteSolver)(clone(instance));
  assert.strictEqual(raw.timeout, false);
  assert.strictEqual(raw.solutions.length, count);
  assert.strictEqual(new Set(raw.solutions.map(s => JSON.stringify(s))).size, count);
  for (const board of raw.solutions) {
    const result = puzzle.verify(instance, board);
    assert.ok(result.ok, result.reason);
  }
  return raw.solutions;
}

// Former slow cases and additional random fleets with partially omitted totals.
for (const seed of [1759053347, 2091039675, 0, 1, 2, 3, 4, 5]) {
  checkRaw(wide.generate(seed).instance, 10);
}

// All ships except the last submarine are fixed. With several totals hidden,
// either of the two cells marked '?' can contain the final ship.
const hinted = {
  rows: 10, cols: 10,
  rowClues: Array(10).fill(null), colClues: Array(10).fill(null),
  gridHints: [
    'lmmrwwtwww', 'wwwwwwbwww',
    'lmrwwwwwow', 'wwwwwwwwww',
    'lmrwwwwwow', 'wwwwwwwwww',
    'lrwwwwwwow', 'wwwwwwwwww',
    'lrwwwwww??', 'wwwwwwwwww',
  ].map(row => Array.from(row, h => h === '?' ? null : h)),
};
const both = checkRaw(hinted, 2);
assert.ok(both.some(board => board[8][8]));
assert.ok(both.some(board => board[8][9]));
hinted.gridHints[8][8] = 'w';
checkRaw(hinted, 1);
hinted.gridHints[0][0] = 'r';
checkRaw(hinted, 0);

const impossible = wide.generate(42).instance;
impossible.rowClues = [null, 5, 5, 5, 5, 1, 0, 0, 0, 0];
checkRaw(impossible, 0);
console.log('battleship tests OK');
