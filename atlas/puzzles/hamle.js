'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function neighbors(i, rows, cols) {
  const result = [];
  if (i >= cols) result.push(i - cols);
  if (i + cols < rows * cols) result.push(i + cols);
  if (i % cols > 0) result.push(i - 1);
  if (i % cols < cols - 1) result.push(i + 1);
  return result;
}

function whiteConnected(rows, cols, black) {
  let first = 0;
  while (black.has(first)) first++;
  if (first === rows * cols) return false;
  const seen = new Set([first]);
  const queue = [first];
  for (let i = 0; i < queue.length; i++) {
    for (const next of neighbors(queue[i], rows, cols)) {
      if (black.has(next) || seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return seen.size === rows * cols - black.size;
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(5, 7), cols = rows;
  const cells = Array.from({ length: rows * cols }, (_, i) => i);
  const target = Math.round(cells.length * rng.float(0.18, 0.23));
  const black = new Set();
  for (const i of rng.shuffle(cells)) {
    if (neighbors(i, rows, cols).some(j => black.has(j))) continue;
    black.add(i);
    if (!whiteConnected(rows, cols, black)) black.delete(i);
    if (black.size === target) break;
  }

  // Work backwards from the final black squares. Each has 2*(rows-1)
  // possible origins, more than the number of clues on these boards.
  const used = new Set();
  const solution = [];
  const point = i => ({ r: Math.floor(i / cols), c: i % cols });
  for (const end of black) {
    const to = point(end);
    const origins = cells.filter(i => i !== end && !used.has(i) &&
      (Math.floor(i / cols) === to.r || i % cols === to.c));
    const start = rng.pick(origins);
    used.add(start);
    const from = point(start);
    const val = Math.abs(from.r - to.r) + Math.abs(from.c - to.c);
    solution.push({ from, to, val });
  }
  solution.sort((a, b) => a.from.r - b.from.r || a.from.c - b.from.c);
  const grid = Array.from({ length: rows }, () => Array(cols).fill(null));
  for (const { from, val } of solution) grid[from.r][from.c] = val;
  return { instance: { rows, cols, grid }, solution };
}

function solve(instance) {
  const raw = site.solver('solveHamle')(clone(instance));
  if (!raw?.solutions?.length) {
    throw new Error(raw?.timeout ? 'Hamle site solver timed out' : 'no solution found for Hamle');
  }
  return clone(raw.solutions[0]);
}

function verify(instance, solution) {
  const { rows, cols, grid } = instance || {};
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) {
    return { ok: false, reason: 'invalid board dimensions' };
  }
  if (!Array.isArray(grid) || grid.length !== rows) return { ok: false, reason: 'wrong grid height' };
  const remaining = new Set();
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(grid[r]) || grid[r].length !== cols) return { ok: false, reason: 'wrong grid width' };
    for (let c = 0; c < cols; c++) {
      const val = grid[r][c];
      if (val === null) continue;
      if (!Number.isInteger(val) || val < 1) return { ok: false, reason: `invalid clue at ${r},${c}` };
      remaining.add(r * cols + c);
    }
  }
  if (!Array.isArray(solution)) return { ok: false, reason: 'solution must be a list of moves' };
  const inside = p => Number.isInteger(p?.r) && Number.isInteger(p?.c) &&
    p.r >= 0 && p.r < rows && p.c >= 0 && p.c < cols;
  const black = new Set();
  for (const [i, move] of solution.entries()) {
    const { from, to, val } = move || {};
    if (!inside(from) || !inside(to)) return { ok: false, reason: `invalid coordinates in move ${i}` };
    const clue = grid[from.r][from.c];
    if (clue === null || val !== clue) return { ok: false, reason: `move ${i} does not match its clue` };
    if (!remaining.delete(from.r * cols + from.c)) return { ok: false, reason: `move ${i} reuses a clue` };
    const dr = Math.abs(from.r - to.r), dc = Math.abs(from.c - to.c);
    if ((dr && dc) || dr + dc !== clue) {
      return { ok: false, reason: `move ${i} must travel ${clue} cells horizontally or vertically` };
    }
    const end = to.r * cols + to.c;
    if (black.has(end)) return { ok: false, reason: `move ${i} repeats a destination` };
    if (neighbors(end, rows, cols).some(j => black.has(j))) {
      return { ok: false, reason: `move ${i} creates adjacent black cells` };
    }
    black.add(end);
  }
  if (remaining.size) return { ok: false, reason: `missing moves for ${remaining.size} clues` };
  if (!whiteConnected(rows, cols, black)) return { ok: false, reason: 'white cells must form one connected region' };
  return { ok: true };
}

module.exports = {
  id: 'hamle',
  name: 'Hamle',
  group: 'logic',
  siteSolver: 'solveHamle',
  source: 'logic/js/22_hamle.js',
  rules: 'Move each numbered piece horizontally or vertically by exactly its number of cells. The destinations turn black and must be distinct and share no sides. All other cells must form one orthogonally connected region.',
  rulesZh: '每个数字块沿水平或竖直方向移动所示的格数，落点变黑。黑格不能重叠或共边，其余格子必须上下左右连成一片。',
  generate,
  solve,
  verify,
};
