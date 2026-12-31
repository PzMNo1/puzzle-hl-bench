'use strict';
require('./_runner')('nanro');

// The fixed wide seeds exercise rooms outside the old guillotine-rectangle
// family. Reconstruct connected rooms from the unchanged border contract and
// require a reproducible non-rectangular example across both manifests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const puzzle = require('../puzzles/nanro');
const site = require('../../lib/site');
const manifests = ['../seeds.json', '../seeds_v2.json'].map((file) =>
  JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8')));
let nonRectangular = 0;
let roomCount = 0;
const originalSolver = site.solver;
site.solver = () => { throw new Error('Nanro constructor called a solver'); };
try {
for (const manifest of manifests) for (const seed of manifest.tasks.nanro.seeds) {
  const { instance, solution } = puzzle.generate(seed);
  assert.equal(puzzle.verify(instance, solution).ok, true, `invalid fixed-seed reference ${seed}`);
  const { rows, cols, hBorders, vBorders } = instance;
  const seen = new Uint8Array(rows * cols);
  for (let start = 0; start < seen.length; start++) {
    if (seen[start]) continue;
    roomCount++;
    const queue = [start];
    seen[start] = 1;
    let minR = rows, maxR = -1, minC = cols, maxC = -1;
    for (let head = 0; head < queue.length; head++) {
      const cell = queue[head], r = Math.floor(cell / cols), c = cell % cols;
      minR = Math.min(minR, r); maxR = Math.max(maxR, r);
      minC = Math.min(minC, c); maxC = Math.max(maxC, c);
      const edges = [
        [r > 0 && !hBorders[r - 1][c], cell - cols],
        [r + 1 < rows && !hBorders[r][c], cell + cols],
        [c > 0 && !vBorders[r][c - 1], cell - 1],
        [c + 1 < cols && !vBorders[r][c], cell + 1],
      ];
      for (const [open, next] of edges) if (open && !seen[next]) {
        seen[next] = 1;
        queue.push(next);
      }
    }
    if (queue.length !== (maxR - minR + 1) * (maxC - minC + 1)) nonRectangular++;
  }
}
} finally {
  site.solver = originalSolver;
}
assert.ok(nonRectangular > 0, 'wide Nanro fixed seeds should include connected non-rectangular rooms');
console.log(`Nanro fixed-seed audit: ${nonRectangular} non-rectangular rooms across ${roomCount} rooms`);
