'use strict';

const assert = require('node:assert/strict');
const puzzle = require('../puzzles/nanro');
const wide = require('../generalization/puzzles/nanro');
const { DEV_SEEDS } = require('../lib/seeds');
const { clone } = require('../lib/util');
const site = require('../lib/site');

for (const seed of DEV_SEEDS) {
  const g = puzzle.generate(seed);
  assert.equal(puzzle.verify(g.instance, g.solution).ok, true, 'generated solution rejected for seed ' + seed);
  const got = puzzle.solve(g.instance);
  assert.equal(puzzle.verify(g.instance, got).ok, true, 'solver solution rejected for seed ' + seed);
  const bad = clone(g.solution);
  bad[0][0] = 0;
  assert.equal(puzzle.verify(g.instance, bad).ok, false, 'tampered solution accepted');
}

function answers(instance) {
  const raw = site.solver(puzzle.siteSolver)(clone(instance));
  assert.equal(raw.timeout, false);
  assert.ok(raw.solutions.length <= 50);
  const results = new Set();
  for (const grid of raw.solutions) {
    const verdict = puzzle.verify(instance, grid);
    assert.ok(verdict.ok, verdict.reason);
    results.add(JSON.stringify(grid));
  }
  assert.equal(results.size, raw.solutions.length, 'duplicate Nanro solutions');
  return results;
}

// Exercise the old timeout cases, including large rooms with small counts.
for (const seed of [616390434, 1582565129, 2127445941, 969109768, 1477546519]) {
  const { instance, solution } = wide.generate(seed);
  assert.ok(puzzle.verify(instance, solution).ok);
  assert.ok(answers(instance).size > 0, 'no solution for seed ' + seed);
}

// Enumerate every shading of two L-shaped rooms. Equal provisional counts
// are legal while an unclued room can still grow. Two final equal counts
// prevent any connection across the border. All lists fit the solution cap.
const rooms = [[0, 0, 1], [0, 1, 1]];
for (const clues of [{}, { '0,0': 1 }, { '0,2': 2 }, { '0,0': 2, '0,2': 2 }, { '0,0': 4 }]) {
  const instance = {
    rows: 2, cols: 3, clues,
    hBorders: [[false, true, false]],
    vBorders: [[false, true], [true, false]],
  };
  const expected = new Set();
  for (let mask = 0; mask < 64; mask++) {
    const filled = (r, c) => mask & (1 << (3 * r + c));
    const counts = [0, 0];
    rooms.forEach((row, r) => row.forEach((room, c) => { if (filled(r, c)) counts[room]++; }));
    const grid = rooms.map((row, r) => row.map((room, c) => filled(r, c) ? counts[room] : 0));
    if (puzzle.verify(instance, grid).ok) expected.add(JSON.stringify(grid));
  }
  assert.deepEqual(answers(instance), expected);
}

console.log('nanro tests OK');
