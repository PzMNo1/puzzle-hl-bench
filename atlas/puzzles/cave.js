'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function generate(seed) {
  const rng = makeRng(seed), rows = 4, cols = 4;
  const side = rng.bool() ? 3 : 2;
  const top = rng.int(rows - side + 1), left = rng.int(cols - side + 1);
  const solution = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => r >= top && r < top + side && c >= left && c < left + side ? 1 : 0));
  const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ type: 0, clue: null })));
  const visible = side * 2 - 1;
  for (let r = top; r < top + side; r++) for (let c = left; c < left + side; c++) grid[r][c].clue = visible;
  return { instance: { rows, cols, grid }, solution };
}

function solve(instance) {
  const raw = site.solver('solveCave')(clone(instance));
  const solutions = (raw && raw.solutions) || (Array.isArray(raw) ? raw : []);
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'cave site solver timed out' : 'cave site solver found no solution');
  return solutions[0].map((row) => row.map((v) => v === 1 ? 1 : 0));
}

function verify(instance, solution) {
  const { rows, cols } = instance;
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || !Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'solution has wrong row count' };
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== cols) return { ok: false, reason: `row ${r} has wrong length` };
    if (solution[r].some((v) => v !== 0 && v !== 1)) return { ok: false, reason: `row ${r} contains a non-binary cell` };
  }
  const cave = [], walls = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const clue = instance.grid[r][c].clue;
    if (clue !== null && clue !== undefined) {
      if (!Number.isInteger(clue) || clue < 1 || !solution[r][c]) return { ok: false, reason: `clue cell ${r},${c} is invalid or walled` };
      let count = 1;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        let y = r + dr, x = c + dc;
        while (y >= 0 && y < rows && x >= 0 && x < cols && solution[y][x]) { count++; y += dr; x += dc; }
      }
      if (count !== clue) return { ok: false, reason: `clue at ${r},${c} sees ${count} cave cells, expected ${clue}` };
    }
    (solution[r][c] ? cave : walls).push([r, c]);
  }
  function connected(cells, seeds) {
    if (!cells.length) return true;
    const allowed = new Set(cells.map(([r, c]) => `${r},${c}`));
    const start = seeds || cells[0], seen = new Set([start.join(',')]), q = [start];
    for (let i = 0; i < q.length; i++) {
      const [r, c] = q[i];
      for (const [rr, cc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) if (allowed.has(`${rr},${cc}`) && !seen.has(`${rr},${cc}`)) { seen.add(`${rr},${cc}`); q.push([rr, cc]); }
    }
    return seen.size === cells.length;
  }
  if (!connected(cave)) return { ok: false, reason: 'cave cells are not orthogonally connected' };
  const edgeWalls = walls.filter(([r, c]) => r === 0 || c === 0 || r === rows - 1 || c === cols - 1);
  if (walls.length && (!edgeWalls.length || !connected(walls, edgeWalls[0]))) return { ok: false, reason: 'wall cells are not all connected to the edge' };
  return { ok: true };
}

module.exports = {
  id: 'cave', name: 'Cave', group: 'logic', siteSolver: 'solveCave', source: 'logic/js/10_cave.js',
  rules: 'Clue cells belong to the cave, and each number counts cave cells visible in its row and column, including itself. Cave cells are orthogonally connected, and all wall cells must connect orthogonally to the grid edge.',
  rulesZh: '數字格屬於洞穴，數字等於該格沿行列可見的洞穴格數（含自身）。洞穴格須正交連通，所有牆格也須正交連至棋盤邊緣。',
  generate, solve, verify, timeoutMs: 8000,
  notes: 'The site solver checks its timeout only when the cell index is a multiple of 256; on the 7x7 boards an 8 s search can hang, so this Atlas task uses compact 4x4 boards with a 2x2 or 3x3 fully clued cave (all positions verified to solve in <150 ms by the original solver).'
};
