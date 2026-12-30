'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

const MASK = [0, 3, 12, 9, 5, 6, 10];
const DIRS = { u: [-1, 0], d: [1, 0], l: [0, -1], r: [0, 1] };

function makeLoop(rows, cols, top, left, bottom, right) {
  const g = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let c = left + 1; c < right; c++) { g[top][c] = 2; g[bottom][c] = 2; }
  for (let r = top + 1; r < bottom; r++) { g[r][left] = 1; g[r][right] = 1; }
  g[top][left] = 6; g[top][right] = 5; g[bottom][left] = 3; g[bottom][right] = 4;
  return g;
}

function colorAt(solution, r, c) {
  let crossings = 0;
  for (let x = 0; x < c; x++) if (solution[r][x] > 0 && (MASK[solution[r][x]] & 2)) crossings++;
  return crossings % 2 ? 'w' : 'b';
}

function generate(seed) {
  const rng = makeRng(seed), rows = 6, cols = 6;
  const top = rng.bool() ? 1 : 0, left = rng.bool() ? 1 : 0;
  const solution = makeLoop(rows, cols, top, left, top + 3, left + 3);
  const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ type: 0, clue: null })));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!solution[r][c]) grid[r][c].clue = { color: colorAt(solution, r, c), num: null, dir: null };
  return { instance: { rows, cols, grid }, solution };
}

function solve(instance) {
  const raw = site.solver('solveCastlewall')(clone(instance));
  const solutions = (raw && raw.solutions) || (Array.isArray(raw) ? raw : []);
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'castlewall site solver timed out' : 'castlewall site solver found no solution');
  return solutions[0].map((row) => row.map((v) => v > 0 ? v : 0));
}

function verify(instance, solution) {
  const { rows, cols } = instance;
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || !Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'solution has wrong row count' };
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== cols) return { ok: false, reason: `row ${r} has wrong length` };
    for (let c = 0; c < cols; c++) if (!Number.isInteger(solution[r][c]) || solution[r][c] < 0 || solution[r][c] > 6) return { ok: false, reason: `invalid tile at ${r},${c}` };
  }
  let start = null, total = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const type = solution[r][c], mask = MASK[type];
    if (type) { total++; start ||= [r, c]; }
    for (const [dir, [dr, dc]] of Object.entries(DIRS)) {
      const has = Boolean(mask & ({ u: 1, d: 2, l: 4, r: 8 }[dir]));
      const rr = r + dr, cc = c + dc;
      if (has && (rr < 0 || rr >= rows || cc < 0 || cc >= cols)) return { ok: false, reason: `line exits board from ${r},${c}` };
      if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) {
        const other = solution[rr][cc], back = other > 0 && Boolean(MASK[other] & ({ u: 2, d: 1, l: 8, r: 4 }[dir]));
        if (has !== back) return { ok: false, reason: `unmatched edge at ${r},${c} toward ${dir}` };
      }
    }
  }
  if (!total) return { ok: false, reason: 'loop is empty' };
  const seen = new Set([start.join(',')]), q = [start];
  for (let i = 0; i < q.length; i++) {
    const [r, c] = q[i];
    for (const [dir, [dr, dc]] of Object.entries(DIRS)) if (MASK[solution[r][c]] & ({ u: 1, d: 2, l: 4, r: 8 }[dir])) {
      const rr = r + dr, cc = c + dc, key = `${rr},${cc}`;
      if (!seen.has(key)) { seen.add(key); q.push([rr, cc]); }
    }
  }
  if (seen.size !== total) return { ok: false, reason: 'line contains multiple loops' };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const clue = instance.grid[r][c].clue;
    if (!clue) continue;
    if (solution[r][c]) return { ok: false, reason: `clue cell ${r},${c} is on the line` };
    if (clue.color && colorAt(solution, r, c) !== clue.color) return { ok: false, reason: `inside/outside clue at ${r},${c} is wrong` };
    if (clue.num !== null && clue.num !== undefined && clue.dir) {
      let count = 0;
      const cells = [];
      if (clue.dir === 'u') for (let y = 0; y < r; y++) cells.push([y, c]);
      else if (clue.dir === 'd') for (let y = r + 1; y < rows - 1; y++) cells.push([y, c]);
      else if (clue.dir === 'l') for (let x = 0; x < c; x++) cells.push([r, x]);
      else if (clue.dir === 'r') for (let x = c + 1; x < cols - 1; x++) cells.push([r, x]);
      else return { ok: false, reason: `invalid direction at ${r},${c}` };
      for (const [y, x] of cells) if (solution[y][x] && (MASK[solution[y][x]] & ((clue.dir === 'u' || clue.dir === 'd') ? 2 : 8))) count++;
      if (count !== clue.num) return { ok: false, reason: `directional clue at ${r},${c} is ${count}, expected ${clue.num}` };
    }
  }
  return { ok: true };
}

module.exports = {
  id: 'castlewall', name: 'Castle Wall', group: 'logic', siteSolver: 'solveCastlewall', source: 'logic/js/9_castlewall.js',
  rules: 'Draw a single closed loop through the grid. White clues lie inside the loop and black clues lie outside it. Number-and-arrow clues count the indicated line crossings.',
  rulesZh: '在格中畫出一條封閉迴路。白色線索位於迴路內，黑色線索位於迴路外。數字與箭頭線索表示該方向上的線段數。',
  generate, solve, verify, timeoutMs: 8000,
  notes: 'All non-loop cells carry inside/outside clues, which makes the original solver fast and fixes the intended rectangular loop.'
};
