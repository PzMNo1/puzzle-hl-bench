'use strict';
require('./_runner')('fillomino');

// The verifier permits board-scale regions. Confirm the widened constructor
// reaches beyond its historical 13-cell ceiling on the immutable wide seeds.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const puzzle = require('../puzzles/fillomino');
const site = require('../../lib/site');
const manifests = ['../seeds.json', '../seeds_v2.json'].map((file) =>
  JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8')));
let largest = 0;
let largeRegions = 0;
const originalSolver = site.solver;
site.solver = () => { throw new Error('Fillomino constructor called a solver'); };
try {
for (const manifest of manifests) for (const seed of manifest.tasks.fillomino.seeds) {
  const { instance, solution } = puzzle.generate(seed);
  assert.equal(puzzle.verify(instance, solution).ok, true, `invalid fixed-seed reference ${seed}`);
  const rows = solution.length, cols = solution[0].length;
  const seen = Array.from({ length: rows }, () => Array(cols).fill(false));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (seen[r][c]) continue;
    const value = solution[r][c], queue = [[r, c]];
    seen[r][c] = true;
    for (let head = 0; head < queue.length; head++) {
      const [y, x] = queue[head];
      for (const [yy, xx] of [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]]) {
        if (yy < 0 || yy >= rows || xx < 0 || xx >= cols || seen[yy][xx] || solution[yy][xx] !== value) continue;
        seen[yy][xx] = true;
        queue.push([yy, xx]);
      }
    }
    largest = Math.max(largest, queue.length);
    if (queue.length > 13) largeRegions++;
  }
}
} finally {
  site.solver = originalSolver;
}
assert.ok(largeRegions > 0, 'wide Fillomino fixed seeds should include regions larger than 13 cells');
console.log(`Fillomino fixed-seed audit: ${largeRegions} regions larger than 13 cells, largest ${largest}`);
