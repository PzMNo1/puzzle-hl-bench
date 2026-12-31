'use strict';

// Generalization generator for Sudoku. The frozen generator kept 31..38
// clues (and only 30% diagonal boards). Here clue density spans the much
// sparser 17..50 range and diagonal boards are more frequent. Solutions still
// come from the standard band/stack-permuted pattern constructor.

const { makeRng } = require('../../lib/rng');
const { clone } = require('../../lib/util');
const site = require('../../lib/site');
const base = require('../../puzzles/sudoku');

function generate(seed) {
  const rng = makeRng(seed);
  const diagonal = rng.bool(0.4);
  const digits = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  function axis() {
    if (diagonal) {
      const indices = Array.from({ length: 9 }, (_, i) => i);
      return rng.bool() ? indices : indices.reverse();
    }
    const offsets = [0, 1, 2];
    return rng.shuffle(offsets).flatMap((band) => rng.shuffle(offsets).map((i) => band * 3 + i));
  }
  const rows = axis(), cols = axis();
  const solution = rows.map((r) => cols.map((c) => {
    const high = (Math.floor(r / 3) + 2 * r + c) % 3;
    const low = (r + Math.floor(c / 3)) % 3;
    return digits[3 * high + low];
  }));
  const clues = {};
  const clueCount = rng.range(17, 50);
  const positions = rng.shuffle(Array.from({ length: 81 }, (_, i) => i));
  for (const pos of positions.slice(0, clueCount)) {
    const r = Math.floor(pos / 9), c = pos % 9;
    clues[r + ',' + c] = solution[r][c];
  }
  return { instance: { size: 9, clues, params: { Diagonal: diagonal } }, solution };
}

function solve(instance) {
  const solutions = site.solver('solveSudoku')(clone(instance));
  if (!solutions.length) throw new Error('Sudoku site solver found no solution');
  // No post-filter: the first unmodified site solution is measured, and the
  // independent verifier decides whether it is valid.
  return clone(solutions[0]);
}

module.exports = { ...base, generate, solve };
