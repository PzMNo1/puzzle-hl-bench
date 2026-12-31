'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/castlewall');
const { DEV_SEEDS } = require('../lib/seeds');
const site = require('../lib/site');
const { clone } = require('../lib/util');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.strictEqual(puzzle.verify(instance, solution).ok, true, `generated solution rejected for ${seed}`);
  assert.strictEqual(puzzle.verify(instance, puzzle.solve(instance)).ok, true, `site solution rejected for ${seed}`);
  const raw = site.solver('solveCastlewall')(clone(instance));
  assert(raw.solutions.length > 0, `site solver returned no solution for ${seed}`);
  assert(raw.solutions[0].flat().every((v) => v >= 0), `site solver emitted a negative empty-cell marker for ${seed}`);
  assert.strictEqual(puzzle.verify(instance, raw.solutions[0]).ok, true, `raw site solution rejected for ${seed}`);
  const bad = solution.map((row) => row.slice()); bad[0][0] = 1;
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'broken castle wall was accepted');
}

// Timeout regression: 15x15 has fewer than 256 cells, and the first solution
// is more than 2048 nodes deep. The site solver's 4 s check must still fire.
const hardLoop = Array.from({ length: 15 }, () => Array(15).fill(0));
for (let c = 1; c < 2; c++) { hardLoop[0][c] = 2; hardLoop[2][c] = 2; }
for (let r = 1; r < 2; r++) { hardLoop[r][0] = 1; hardLoop[r][2] = 1; }
hardLoop[0][0] = 6; hardLoop[0][2] = 5; hardLoop[2][0] = 3; hardLoop[2][2] = 4;
const TILE_MASK = [0, 3, 12, 9, 5, 6, 10];
function colorAt(solution, r, c) {
  let crossings = 0;
  for (let x = 0; x < c; x++) if (solution[r][x] > 0 && (TILE_MASK[solution[r][x]] & 2)) crossings++;
  return crossings % 2 ? 'w' : 'b';
}
const hardGrid = Array.from({ length: 15 }, () => Array.from({ length: 15 }, () => ({ type: 0, clue: null })));
for (let r = 0; r < 15; r += 2) for (let c = 0; c < 15; c += 2) {
  if (!hardLoop[r][c]) hardGrid[r][c].clue = { color: colorAt(hardLoop, r, c), num: null, dir: null };
}
const hard = { rows: 15, cols: 15, grid: hardGrid };
assert.strictEqual(puzzle.verify(hard, hardLoop).ok, true, 'hard castlewall instance is invalid');

function withFakeClock(fn) {
  const originalNow = performance.now;
  let calls = 0;
  performance.now = () => (++calls <= 2 ? 0 : 1e9);
  try { return fn(); } finally { performance.now = originalNow; }
}

const rawTimeout = withFakeClock(() => site.solver('solveCastlewall')(clone(hard)));
assert.strictEqual(rawTimeout.timeout, true, 'site solver did not honor its timeout on a 15x15 board');
assert.strictEqual(rawTimeout.solutions.length, 0, 'site solver returned a solution after the timeout');
assert.throws(() => withFakeClock(() => puzzle.solve(clone(hard))), /timed out/);
require('./_solver_regressions').checkWideRegressions(puzzle, 'castlewall', [180809725]);
console.log('castlewall tests OK');
