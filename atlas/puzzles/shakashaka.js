'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function generate(seed) {
  const rng = makeRng(seed);
  const rows = 4, cols = 4;
  const base = [1, 2, 3, 0, 2, 1, 1, 3, 4, 1, 1, 5, 0, 4, 5, 1];
  const transform = rng.int(4);
  const flipH = [0, 1, 3, 2, 5, 4], flipV = [0, 1, 4, 5, 2, 3];
  const solution = Array(rows * cols);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const sr = transform & 2 ? rows - 1 - r : r;
    const sc = transform & 1 ? cols - 1 - c : c;
    let value = base[sr * cols + sc];
    if (transform & 1) value = flipH[value];
    if (transform & 2) value = flipV[value];
    solution[r * cols + c] = value;
  }
  const grid = Array(rows * cols).fill(-1);
  for (let p = 0; p < solution.length; p++) if (solution[p] === 0) {
    const r = Math.floor(p / cols), c = p % cols;
    let adjacent = 0;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && solution[nr * cols + nc] >= 2) adjacent++;
    }
    grid[p] = adjacent;
  }
  return { instance: { rows, cols, grid }, solution };
}

function solve(instance) {
  const raw = site.solver('solveShakashaka')(clone(instance));
  const solutions = raw && Array.isArray(raw.solutions) ? raw.solutions : [];
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'shakashaka site solver timed out' : 'shakashaka site solver found no solution');
  return solutions[0];
}

// These local checks express the Shakashaka rectangle geometry encoded by
// the site's solver. They inspect a completed board and never call that solver.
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

function verify(instance, solution) {
  const { rows, cols, grid } = instance || {};
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) return { ok: false, reason: 'invalid board dimensions' };
  if (!Array.isArray(grid) || grid.length !== rows * cols) return { ok: false, reason: 'clue grid has the wrong size' };
  if (!Array.isArray(solution) || solution.length !== rows * cols) return { ok: false, reason: 'solution has the wrong size' };
  const full = solution.slice();
  for (let p = 0; p < grid.length; p++) {
    const clue = grid[p], value = full[p];
    if (!Number.isInteger(clue) || (clue !== -1 && (clue < 0 || clue > 5))) return { ok: false, reason: `invalid clue at cell ${p}` };
    if (!Number.isInteger(value) || value < 0 || value > 5) return { ok: false, reason: `invalid tile at cell ${p}` };
    if (clue !== -1 && value !== 0) return { ok: false, reason: `black clue at cell ${p} was changed` };
    if (clue === -1 && value === 0) return { ok: false, reason: `unexpected black cell at ${p}` };
  }
  for (let p = 0; p < grid.length; p++) if (grid[p] !== -1 && grid[p] <= 4) {
    const r = Math.floor(p / cols), c = p % cols;
    let triangles = 0;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        const v = full[nr * cols + nc];
        if (v >= 2 && v <= 5) triangles++;
      }
    }
    if (triangles !== grid[p]) return { ok: false, reason: `black clue at ${r},${c} has ${triangles} adjacent triangles, expected ${grid[p]}` };
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const p = r * cols + c;
    if (full[p] !== 0 && !locallyValid(r, c, full[p], full, rows, cols)) return { ok: false, reason: `rectangle geometry fails at ${r},${c}` };
  }
  return { ok: true };
}

module.exports = {
  id: 'shakashaka', name: 'Shakashaka', group: 'logic', siteSolver: 'solveShakashaka', source: 'logic/js/47_shakashaka.js',
  rules: 'Keep the black clue cells fixed and fill each other cell with a blank or a corner triangle. A numbered black cell must touch that many triangles, and the white regions must form rectangles with sides on the grid or at 45 degrees.',
  rulesZh: '保留黑色数字格，并在其他格填空白或角落三角形。数字表示相邻三角形数量，白色区域必须组成边沿网格或 45 度斜线的矩形。',
  generate, solve, verify,
};
