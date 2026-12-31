'use strict';

// Generalization generator for Shakashaka. The frozen task used one fixed 4x4
// solution and its four dihedral transforms. Here boards are 4x4..9x9 and the
// completed white/triangle/black board is found by a row-major backtracking
// search over the same local rectangle-geometry rules the independent
// verifier uses, with randomized value order. A board is accepted only if it
// has at least one black clue and at least one triangle. Every black cell
// becomes a numbered clue equal to its adjacent triangle count; all other
// cells are unnumbered (-1).

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/shakashaka');

function locallyValid(r, c, val, grid, R, C) {
  const at = (rr, cc) => grid[rr * C + cc];
  if (val === 2 && (r === R - 1 || c === C - 1)) return false;
  if (val === 3 && (r === R - 1 || c === 0)) return false;
  if (val === 4 && (r === 0 || c === C - 1)) return false;
  if (val === 5 && (r === 0 || c === 0)) return false;

  if (c >= 1 && at(r, c - 1) === 2 && !((r >= 1 && at(r - 1, c) === 2 && val === 1) || val === 3)) return false;
  if (r === 0 && c >= 1 && at(0, c - 1) === 2 && val !== 3) return false;
  if (r >= 1 && at(r - 1, c) === 2 && !((c >= 1 && at(r, c - 1) === 2 && val === 1) || val === 4)) return false;
  if (r >= 1 && c === 0 && at(r - 1, 0) === 2 && val !== 4) return false;

  if (val === 3) {
    if (r >= 1 && c >= 1 && !((at(r - 1, c - 1) === 3 && at(r, c - 1) === 1) || at(r, c - 1) === 2)) return false;
    if (r === 0 && c >= 1 && at(0, c - 1) !== 2) return false;
  }
  if (r >= 1 && at(r - 1, c) === 3) {
    if (c < C - 1) { if (!(val === 1 || val === 5)) return false; }
    else if (val !== 5) return false;
  }

  if (r >= 1 && c >= 1 && at(r - 1, c - 1) === 4 && at(r - 1, c) === 1 && val !== 4) return false;
  if (r === R - 1 && c >= 1 && at(r, c - 1) === 4 && val !== 5) return false;
  if (val === 4) {
    if (r >= 1 && c >= 1 && !((at(r - 1, c - 1) === 4 && at(r - 1, c) === 1) || at(r - 1, c) === 2)) return false;
    if (r >= 1 && c === 0 && at(r - 1, 0) !== 2) return false;
  }

  if (r >= 1 && c < C - 1 && at(r - 1, c + 1) === 5 && at(r - 1, c) === 1 && val !== 5) return false;
  if (r === R - 1 && val === 5 && c >= 1 && at(r, c - 1) !== 4) return false;
  if (val === 5) {
    if (r >= 1 && c < C - 1 && !((at(r - 1, c + 1) === 5 && at(r - 1, c) === 1) || at(r - 1, c) === 3)) return false;
    if (r >= 1 && c === C - 1 && at(r - 1, C - 1) !== 3) return false;
  }

  if (r >= 1 && c >= 1 && at(r - 1, c - 1) === 1 && val === 1) {
    const a = at(r - 1, c) === 1 || at(r - 1, c) === 4;
    const b = at(r, c - 1) === 1 || at(r, c - 1) === 3;
    if (a !== b) return false;
  }
  if (r >= 1 && c >= 1 && at(r - 1, c) === 1 && at(r, c - 1) === 1) {
    const a = at(r - 1, c - 1) === 1 || at(r - 1, c - 1) === 5;
    const b = val === 1 || val === 2;
    if (a !== b) return false;
  }
  if (r >= 1 && c >= 1 && at(r, c - 1) === 1 && at(r - 1, c - 1) === 1 && val === 1 && !(at(r - 1, c) === 1 || at(r - 1, c) === 3)) return false;
  if (r >= 1 && c >= 1 && val === 1 && at(r - 1, c) === 1 && at(r, c - 1) === 1 && !(at(r - 1, c - 1) === 1 || at(r - 1, c - 1) === 2)) return false;
  if (r >= 1 && c >= 1 && at(r - 1, c - 1) === 1 && at(r, c - 1) === 1 && at(r - 1, c) === 1 && !(val === 1 || val === 5)) return false;
  if (r >= 1 && c >= 1 && at(r - 1, c) === 1 && val === 1 && at(r - 1, c - 1) === 1 && !(at(r, c - 1) === 1 || at(r, c - 1) === 4)) return false;
  return true;
}

const WEIGHTS = [0.05, 0.35, 0.15, 0.15, 0.15, 0.15];

function findBoard(rng, rows, cols, maxNodes) {
  const N = rows * cols;
  const grid = new Array(N).fill(1);
  let nodes = 0;
  const values = [0, 1, 2, 3, 4, 5];

  function rec(p, black, triangles) {
    if (++nodes > maxNodes) return null;
    if (p === N) return black && triangles ? grid.slice() : null;
    const r = Math.floor(p / cols), c = p % cols;
    const first = values[rng.weighted(WEIGHTS)];
    const order = [first, ...rng.shuffle(values.filter((v) => v !== first))];
    for (const v of order) {
      grid[p] = v;
      if (v !== 0 && !locallyValid(r, c, v, grid, rows, cols)) continue;
      const res = rec(p + 1, black || v === 0, triangles || (v >= 2 && v <= 5));
      if (res) return res;
    }
    grid[p] = 1;
    return null;
  }
  return rec(0, false, false);
}

function clueGrid(rows, cols, solution) {
  const grid = new Array(rows * cols).fill(-1);
  for (let p = 0; p < solution.length; p++) {
    if (solution[p] !== 0) continue;
    const r = Math.floor(p / cols), c = p % cols;
    let adjacent = 0;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue;
      const v = solution[rr * cols + cc];
      if (v >= 2 && v <= 5) adjacent++;
    }
    grid[p] = adjacent;
  }
  return grid;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(4, 9), cols = rng.range(4, 9);
    const solution = findBoard(rng, rows, cols, 100000);
    if (!solution) continue;
    const grid = clueGrid(rows, cols, solution);
    const instance = { rows, cols, grid };
    if (!base.verify(instance, solution).ok) continue;
    return { instance, solution };
  }
  throw new Error('could not construct a Shakashaka board');
}

module.exports = { ...base, generate };
