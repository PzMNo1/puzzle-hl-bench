'use strict';

const assert = require('assert');
const puzzle = require('../puzzles/chocobanana');
const { DEV_SEEDS } = require('../lib/seeds');

for (const seed of DEV_SEEDS) {
  const { instance, solution } = puzzle.generate(seed);
  assert.strictEqual(puzzle.verify(instance, solution).ok, true, `generated solution rejected for ${seed}`);
  assert.strictEqual(puzzle.verify(instance, puzzle.solve(instance)).ok, true, `site solution rejected for ${seed}`);
  const bad = solution.map((row) => row.slice());
  let changed = false;
  for (let r = 0; r < instance.rows && !changed; r++) for (let c = 0; c < instance.cols; c++) if (solution[r][c] === 1) { bad[r][c] = 2; changed = true; break; }
  assert.strictEqual(puzzle.verify(instance, bad).ok, false, 'tampered choco-banana grid was accepted');
}
// Chocolate singletons on the diagonal form a checkerboard-like board. Clues
// with different values used to leave the shared visited array dirty after a
// conflicting component scan.
const checker = {
  rows: 4, cols: 4,
  grid: Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => ({ type: 0, clue: null }))),
};
checker.grid[1][3].clue = 6;
checker.grid[2][2].clue = 1;
const checkerSolution = ['CBBB', 'BCBB', 'BBCB', 'BBBC'].map(row => Array.from(row, ch => ch === 'C' ? 1 : 2));
assert.strictEqual(puzzle.verify(checker, checkerSolution).ok, true);
assert.strictEqual(puzzle.verify(checker, puzzle.solve(checker)).ok, true);

console.log('chocobanana tests OK');
