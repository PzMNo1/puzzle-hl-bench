'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function countAround(grid, rows, cols, r, c) {
  let n = 0;
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && rr < rows && cc >= 0 && cc < cols && grid[rr][cc]) n++;
  }
  return n;
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = 5, cols = 5;
  const cells = Array.from({ length: rows * cols }, (_, i) => i);
  // Four mines, with a seed-dependent layout. Keep some interior variation so
  // the clue pattern is informative while remaining small for the site DFS.
  const mineCells = rng.shuffle(cells).slice(0, 4);
  const solution = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => mineCells.includes(r * cols + c)));
  const safe = cells.filter(i => !mineCells.includes(i));
  const hiddenSafe = new Set(rng.shuffle(safe).slice(0, 3));
  const clues = {};
  for (const i of safe) {
    if (hiddenSafe.has(i)) continue;
    const r = Math.floor(i / cols), c = i % cols;
    clues[`${r},${c}`] = countAround(solution, rows, cols, r, c);
  }
  return { instance: { rows, cols, clues }, solution };
}

function solve(instance) {
  const raw = site.solver('solveMinesweeper')(clone(instance));
  const solutions = raw && Array.isArray(raw.solutions) ? raw.solutions : [];
  if (!solutions.length) {
    throw new Error(raw && raw.timeout ? 'minesweeper site solver timed out' : 'minesweeper site solver found no solution');
  }
  return solutions[0].map(row => row.map(Boolean));
}

function verify(instance, solution) {
  const { rows, cols, clues } = instance || {};
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) return { ok: false, reason: 'invalid board dimensions' };
  if (!clues || typeof clues !== 'object' || Array.isArray(clues)) return { ok: false, reason: 'clues must be an object' };
  if (!Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'solution has wrong row count' };
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== cols) return { ok: false, reason: 'solution has wrong column count' };
    for (let c = 0; c < cols; c++) if (typeof solution[r][c] !== 'boolean') return { ok: false, reason: `cell ${r},${c} must be boolean` };
  }
  for (const [key, value] of Object.entries(clues)) {
    const m = /^(\d+),(\d+)$/.exec(key);
    if (!m) return { ok: false, reason: `invalid clue coordinate ${key}` };
    const r = Number(m[1]), c = Number(m[2]);
    if (r >= rows || c >= cols) return { ok: false, reason: `clue ${key} is outside the board` };
    if (!Number.isInteger(value) || value < 0 || value > 8) return { ok: false, reason: `clue ${key} must be an integer from 0 to 8` };
    if (solution[r][c]) return { ok: false, reason: `clue cell ${key} is a mine` };
    const actual = countAround(solution, rows, cols, r, c);
    if (actual !== value) return { ok: false, reason: `clue ${key} expects ${value} adjacent mines, found ${actual}` };
  }
  return { ok: true };
}

module.exports = {
  id: 'minesweeper',
  name: 'Minesweeper',
  group: 'logic',
  siteSolver: 'solveMinesweeper',
  source: 'logic/js/34_minesweeper.js',
  rules: 'Clue cells are safe and show the number of mines among their neighboring cells, including diagonal neighbors. Every other cell is either a mine or safe.',
  rulesZh: '数字格本身安全，数字表示周围八格中的地雷数。其余格子可为地雷或安全格。',
  generate,
  solve,
  verify,
  timeoutMs: 8000,
};
