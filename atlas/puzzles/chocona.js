'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];

// The site prunes three black cells in a 2x2 even if the fourth is undecided.
// Plant non-touching bars so that at least one solution survives this pruning.
function shade(rng, rows, cols) {
  const solution = Array.from({ length: rows }, () => Array(cols).fill(0));
  const starts = Array.from({ length: rows * cols }, (_, i) => i);
  let remaining = rng.range(18, 22);
  for (const start of rng.shuffle(starts)) {
    let r = Math.floor(start / cols), c = start % cols;
    const [dr, dc] = rng.pick(directions);
    const length = Math.min(remaining, rng.range(2, 5));
    const bar = [];
    while (bar.length < length && solution[r]?.[c] === 0) {
      if (directions.some(([a, b]) => solution[r + a]?.[c + b] === 1)) break;
      bar.push([r, c]);
      r += dr;
      c += dc;
    }
    if (bar.length === 1 && remaining > 1 && rng.bool(0.7)) continue;
    for (const [y, x] of bar) solution[y][x] = 1;
    remaining -= bar.length;
    if (!remaining) break;
  }
  return solution;
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = 7, cols = 7;
  const solution = shade(rng, rows, cols);
  const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ clue: null })));
  const edgeState = {};
  // Stagger the rooms in each band, as in the UI example. A horizontal edge
  // is indexed by the cell below it, a vertical edge by the cell to its left.
  let top = 0;
  for (const height of rng.shuffle([2, 2, 3])) {
    let left = 0;
    for (const width of rng.shuffle(rng.bool(0.7) ? [2, 2, 3] : [3, 4])) {
      let count = 0;
      for (let r = top; r < top + height; r++) {
        if (left) edgeState[`v_${r}_${left - 1}`] = true;
        for (let c = left; c < left + width; c++) {
          if (r === top && top) edgeState[`h_${top}_${c}`] = true;
          count += solution[r][c];
        }
      }
      grid[top][left].clue = count;
      left += width;
    }
    top += height;
  }
  return { instance: { rows, cols, grid, edgeState }, solution };
}

function solve(instance) {
  const { solutions, timeout } = site.solver('solveChocona')(clone(instance));
  if (!solutions.length) throw new Error(timeout ? 'Chocona site solver timed out' : 'Chocona site solver found no solution');
  const { rows, cols } = instance;
  return Array.from({ length: rows }, (_, r) => Array.from(solutions[0].subarray(r * cols, (r + 1) * cols)));
}

function verify(instance, solution) {
  const { rows, cols, grid, edgeState = {} } = instance || {};
  if (!Number.isInteger(rows) || rows < 1 || !Number.isInteger(cols) || cols < 1) {
    return { ok: false, reason: 'invalid board dimensions' };
  }
  if (!edgeState || typeof edgeState !== 'object' || Array.isArray(edgeState)) {
    return { ok: false, reason: 'invalid room boundaries' };
  }
  if (!Array.isArray(grid) || grid.length !== rows) return { ok: false, reason: 'wrong clue grid height' };
  if (!Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'wrong row count' };
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(grid[r]) || grid[r].length !== cols) return { ok: false, reason: 'wrong clue grid width' };
    if (!Array.isArray(solution[r]) || solution[r].length !== cols) return { ok: false, reason: `wrong length for row ${r}` };
    for (let c = 0; c < cols; c++) {
      const clue = grid[r][c]?.clue;
      if (clue !== null && (!Number.isInteger(clue) || clue < 0)) {
        return { ok: false, reason: `invalid clue at ${r},${c}` };
      }
      if (solution[r][c] !== 0 && solution[r][c] !== 1) return { ok: false, reason: `expected 0 or 1 at ${r},${c}` };
    }
  }

  // A bend in a solid rectangle always has its fourth corner filled. Conversely,
  // enforcing this on every 2x2 propagates every run across each adjacent run
  // it touches, so a connected component has identical rows throughout.
  for (let r = 1; r < rows; r++) for (let c = 1; c < cols; c++) {
    if (solution[r][c] + solution[r][c - 1] + solution[r - 1][c] + solution[r - 1][c - 1] === 3) {
      return { ok: false, reason: `nonrectangular shading in 2x2 ending at ${r},${c}` };
    }
  }

  const seen = Array.from({ length: rows }, () => Array(cols).fill(false));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (seen[r][c]) continue;
    const room = [[r, c]];
    seen[r][c] = true;
    let count = 0;
    for (const [y, x] of room) {
      count += solution[y][x];
      for (const [dy, dx] of directions) {
        const a = y + dy, b = x + dx;
        if (seen[a]?.[b] !== false) continue;
        const wall = dy ? `h_${Math.max(y, a)}_${x}` : `v_${y}_${Math.min(x, b)}`;
        if (edgeState[wall]) continue;
        seen[a][b] = true;
        room.push([a, b]);
      }
    }
    for (const [y, x] of room) {
      const clue = grid[y][x].clue;
      if (clue !== null && clue !== count) {
        return { ok: false, reason: `clue at ${y},${x} requires ${clue} shaded cells, found ${count}` };
      }
    }
  }
  return { ok: true };
}

module.exports = {
  id: 'chocona', name: 'Chocona', group: 'logic',
  siteSolver: 'solveChocona', source: 'logic/js/12_chocona.js',
  rules: 'Shade cells so that each numbered room contains the indicated number of shaded cells. Each orthogonally connected shaded group must form a solid rectangle, which may span room boundaries.',
  rulesZh: '将部分格子涂黑，使每个有数字的区域内黑格数等于该数字。每组上下左右相连的黑格必须组成实心矩形，矩形可以跨越区域边界。',
  notes: 'A 1 in the solution grid denotes a shaded cell. Generated boards have a solution using bars because the site search can prematurely reject solid 2×2 blocks.',
  generate, solve, verify,
};
