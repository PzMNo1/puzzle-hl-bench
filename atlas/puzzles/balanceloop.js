'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

const PORTS = [null, ['u', 'd'], ['r', 'l'], ['u', 'r'], ['u', 'l'], ['d', 'l'], ['d', 'r']];
const DELTA = { u: [-1, 0], d: [1, 0], l: [0, -1], r: [0, 1] };
const OPP = { u: 'd', d: 'u', l: 'r', r: 'l' };

function makeLoop(rows, cols, top, left, bottom, right) {
  const grid = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let c = left + 1; c < right; c++) { grid[top][c] = 2; grid[bottom][c] = 2; }
  for (let r = top + 1; r < bottom; r++) { grid[r][left] = 1; grid[r][right] = 1; }
  grid[top][left] = 6; grid[top][right] = 5; grid[bottom][left] = 3; grid[bottom][right] = 4;
  return grid;
}

function armLengths(grid, r, c) {
  return PORTS[grid[r][c]].map((dir) => {
    const [dr, dc] = DELTA[dir]; let y = r + dr, x = c + dc, count = 1;
    while (y >= 0 && y < grid.length && x >= 0 && x < grid[0].length && (grid[y][x] === 1 || grid[y][x] === 2)) { count++; y += dr; x += dc; }
    return count;
  });
}

function generate(seed) {
  const rng = makeRng(seed), rows = 5, cols = 5;
  const top = rng.int(2), left = rng.int(2);
  const solution = makeLoop(rows, cols, top, left, top + 2, left + 2);
  const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ type: 0, clue: null })));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (solution[r][c]) {
    const arms = armLengths(solution, r, c);
    grid[r][c].clue = { color: arms[0] === arms[1] ? 'b' : 'w', val: arms[0] + arms[1] };
  }
  return { instance: { rows, cols, grid }, solution };
}

function solve(instance) {
  const raw = site.solver('solveBalanceloop')(clone(instance));
  const solutions = (raw && raw.solutions) || (Array.isArray(raw) ? raw : []);
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'balanceloop site solver timed out' : 'balanceloop site solver found no solution');
  return solutions[0].map((row) => row.slice());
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
    const type = solution[r][c];
    if (type > 0) { start ||= [r, c]; total++; }
    for (const dir of ['u', 'r', 'd', 'l']) {
      const [dr, dc] = DELTA[dir], rr = r + dr, cc = c + dc;
      const has = type > 0 && PORTS[type].includes(dir);
      if ((rr < 0 || rr >= rows || cc < 0 || cc >= cols) && has) return { ok: false, reason: `path exits board at ${r},${c}` };
      if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) {
        const other = solution[rr][cc], back = other > 0 && PORTS[other].includes(OPP[dir]);
        if (has !== back) return { ok: false, reason: `unmatched path edge from ${r},${c} toward ${dir}` };
      }
    }
  }
  if (!total) return { ok: false, reason: 'loop is empty' };
  const seen = new Set([start.join(',')]), q = [start];
  for (let i = 0; i < q.length; i++) {
    const [r, c] = q[i];
    for (const dir of PORTS[solution[r][c]]) {
      const [dr, dc] = DELTA[dir], rr = r + dr, cc = c + dc, key = `${rr},${cc}`;
      if (!seen.has(key)) { seen.add(key); q.push([rr, cc]); }
    }
  }
  if (seen.size !== total) return { ok: false, reason: 'path contains more than one loop' };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const clue = instance.grid[r][c].clue;
    if (!clue) continue;
    if (!solution[r][c]) return { ok: false, reason: `clue at ${r},${c} is outside the loop` };
    const arms = armLengths(solution, r, c), equal = arms[0] === arms[1];
    if ((clue.color === 'b') !== equal) return { ok: false, reason: `clue color at ${r},${c} is wrong` };
    if (clue.val !== null && arms[0] + arms[1] !== clue.val) return { ok: false, reason: `clue sum at ${r},${c} is wrong` };
  }
  return { ok: true };
}

module.exports = {
  id: 'balanceloop', name: 'Balance Loop', group: 'logic', siteSolver: 'solveBalanceloop', source: 'logic/js/6_balanceloop.js',
  rules: 'Draw one closed loop using the path tiles. A black clue has equal path lengths in its two directions, a white clue has unequal lengths, and any clue number gives their sum.',
  rulesZh: '使用線段格畫出一條封閉迴路。黑色提示的兩方向線段長度相等，白色提示的長度不等，數字表示兩者總和。',
  generate, solve, verify, timeoutMs: 8000,
  notes: 'Uses a 5×5 board with a 3×3 loop and clue on each path cell so the original brute-force solver remains reliable.'
};
