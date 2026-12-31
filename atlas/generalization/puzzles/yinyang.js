'use strict';

// Generalization generator for Yin Yang. Boards grow from a fixed 6x6 to
// 6x6..9x9, the old top-row split restriction is relaxed, and clues are a
// random subset with *no* avoidance of the two-fixed-cell patterns that the
// frozen generator skipped. Each construction attempt has a node budget so a
// hard board does not stall generation; failing a construction attempt is
// not conditioned on any solver result.

const { makeRng } = require('../../lib/rng');
const { clone } = require('../../lib/util');
const site = require('../../lib/site');
const base = require('../../puzzles/yinyang');

function connected(grid, color) {
  const n = grid.length;
  const start = grid.findIndex((row) => row.includes(color));
  if (start < 0) return false;
  const stack = [[start, grid[start].indexOf(color)]];
  const seen = new Set();
  while (stack.length) {
    const [r, c] = stack.pop();
    const i = r * n + c;
    if (seen.has(i) || (grid[r][c] && grid[r][c] !== color)) continue;
    seen.add(i);
    if (r > 0) stack.push([r - 1, c]);
    if (c > 0) stack.push([r, c - 1]);
    if (r + 1 < n) stack.push([r + 1, c]);
    if (c + 1 < n) stack.push([r, c + 1]);
  }
  return grid.every((row, r) => row.every((v, c) => v !== color || seen.has(r * n + c)));
}

function tryBoard(rng, n, nodeBudget) {
  const solution = Array.from({ length: n }, () => Array(n).fill(0));
  const split = rng.range(1, n - 1), first = rng.pick([1, 2]);
  for (let c = 0; c < n; c++) solution[0][c] = c < split ? first : 3 - first;
  let nodes = 0;
  function fill(i) {
    if (++nodes > nodeBudget) return false;
    if (i === n * n) return true;
    const r = Math.floor(i / n), c = i % n;
    for (const v of rng.bool() ? [1, 2] : [2, 1]) {
      if (c && solution[r - 1][c - 1] === v && solution[r - 1][c] === solution[r][c - 1]) continue;
      solution[r][c] = v;
      if ((c !== n - 1 || (connected(solution, 1) && connected(solution, 2))) && fill(i + 1)) return true;
      solution[r][c] = 0;
    }
    return false;
  }
  return fill(n) ? solution : null;
}

function generate(seed) {
  const rng = makeRng(seed);
  let size = 0, solution = null;
  for (let attempt = 0; attempt < 60 && !solution; attempt++) {
    size = rng.range(6, 9);
    solution = tryBoard(rng, size, 700000);
  }
  if (!solution) throw new Error('could not construct a Yin Yang board');
  if (rng.bool()) solution.reverse();
  if (rng.bool()) {
    for (let r = 1; r < size; r++) for (let c = 0; c < r; c++) {
      [solution[r][c], solution[c][r]] = [solution[c][r], solution[r][c]];
    }
  }
  const grid = solution.map((row) => row.map(() => 0));
  const density = rng.float(0.2, 0.6);
  let clues = 0;
  for (const [r, c] of rng.shuffle(Array.from({ length: size * size }, (_, i) => [Math.floor(i / size), i % size]))) {
    if (clues >= Math.max(4, Math.round(density * size * size)) && rng.bool(0.6)) continue;
    if (rng.bool(density)) { grid[r][c] = solution[r][c]; clues++; }
  }
  if (!clues) grid[0][0] = solution[0][0];
  return { instance: { size, grid }, solution };
}

function solve(instance) {
  const raw = site.solver('solveYinYang')(clone(instance));
  const solutions = raw?.solutions || [];
  if (!solutions.length) throw new Error(raw?.timeout ? 'Yin Yang site solver timed out' : 'Yin Yang site solver found no solution');
  // Do not post-filter: the first board returned by the unchanged site solver
  // is what gets measured (it may be invalid; the independent verifier decides).
  return clone(solutions[0]);
}

module.exports = { ...base, generate, solve };
