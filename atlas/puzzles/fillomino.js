'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function makeSolution(rng, rows, cols) {
  const cells = Array.from({ length: rows * cols }, (_, i) => i);
  const neighbors = cells.map(i => {
    const adjacent = [];
    if (i >= cols) adjacent.push(i - cols);
    if (i < cells.length - cols) adjacent.push(i + cols);
    if (i % cols > 0) adjacent.push(i - 1);
    if (i % cols + 1 < cols) adjacent.push(i + 1);
    return adjacent;
  });
  const board = cells.map(() => 0);
  const order = rng.shuffle(cells);
  function fill() {
    const start = order.find(i => board[i] === 0);
    if (start === undefined) return true;
    // Every prefix of this growth order is a connected candidate region.
    const region = [];
    const frontier = new Set([start]);
    while (frontier.size && region.length < 7) {
      const next = rng.pick([...frontier]);
      frontier.delete(next);
      region.push(next);
      for (const j of neighbors[next]) {
        if (!board[j] && !region.includes(j)) frontier.add(j);
      }
    }
    for (const size of rng.shuffle(region.map((_, i) => i + 1))) {
      const part = region.slice(0, size);
      if (part.some(i => neighbors[i].some(j => board[j] === size))) continue;
      for (const i of part) board[i] = size;
      if (fill()) return true;
      for (const i of part) board[i] = 0;
    }
    return false;
  }
  if (!fill()) throw new Error('could not partition the Fillomino grid');
  return Array.from({ length: rows }, (_, r) => board.slice(r * cols, (r + 1) * cols));
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(4, 5), cols = rng.range(4, 5);
  const solution = makeSolution(rng, rows, cols);
  const cells = Array.from({ length: rows * cols }, (_, i) => i);
  const hidden = new Set(rng.shuffle(cells).slice(0, Math.round(cells.length * 0.45)));
  const grid = solution.map((row, r) => row.map((value, c) => hidden.has(r * cols + c)
    ? { type: 'empty', value: null }
    : { type: 'fixed', value }));
  return { instance: { rows, cols, grid }, solution };
}

function solve(instance) {
  const { solutions, timeout } = site.solver('solveFillomino')(clone(instance));
  if (!solutions.length) {
    throw new Error(timeout ? 'Fillomino site solver timed out' : 'no solution found by the Fillomino site solver');
  }
  return clone(solutions[0]);
}

function verify(instance, solution) {
  // The UI supplies R and C. The site solver also accepts rows and cols.
  const rows = instance?.R || instance?.rows;
  const cols = instance?.C || instance?.cols;
  const grid = instance?.grid;
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) {
    return { ok: false, reason: 'invalid board dimensions' };
  }
  if (!Array.isArray(grid) || grid.length !== rows) return { ok: false, reason: 'invalid given grid' };
  if (!Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'wrong solution row count' };
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(grid[r]) || grid[r].length !== cols) return { ok: false, reason: `invalid given row ${r}` };
    if (!Array.isArray(solution[r]) || solution[r].length !== cols) return { ok: false, reason: `wrong width of row ${r}` };
    for (let c = 0; c < cols; c++) {
      const value = solution[r][c];
      if (!Number.isInteger(value) || value < 1 || value > rows * cols) {
        return { ok: false, reason: `invalid region size at ${r},${c}` };
      }
      const clue = grid[r][c]?.value;
      if (clue !== null && clue !== value) return { ok: false, reason: `given at ${r},${c} violated` };
    }
  }

  // Count maximal orthogonal components, including ones without any clue.
  const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (visited[r][c]) continue;
    const value = solution[r][c];
    const region = [[r, c]];
    visited[r][c] = true;
    for (const [i, j] of region) {
      for (const [y, x] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
        if (solution[y]?.[x] !== value || visited[y][x]) continue;
        visited[y][x] = true;
        region.push([y, x]);
      }
    }
    if (region.length !== value) {
      return { ok: false, reason: `region at ${r},${c} has size ${region.length}, expected ${value}` };
    }
  }
  return { ok: true };
}

module.exports = {
  id: 'fillomino',
  name: 'Fillomino',
  group: 'logic',
  siteSolver: 'solveFillomino',
  source: 'logic/js/16_fillomino.js',
  notes: 'Generated regions have at most seven cells. The site solver considers sizes above nine only up to the largest given, while the rules allow any size that fits the grid.',
  rules: 'Preserve the givens and fill each cell with the size of its orthogonally connected region. Regions of equal size may meet at a corner but cannot share an edge.',
  rulesZh: '保留已知数字，在每格填入所在区域的格数，区域内各格通过上下左右相连。相同大小的区域不能共边，可以斜角相接。',
  generate,
  solve,
  verify,
};
