'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function generate(seed) {
  const rng = makeRng(seed), n = rng.bool() ? 4 : 5;
  const br = rng.int(n - 1), bc = rng.int(n - 1);
  const solution = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r >= br && r < br + 2 && c >= bc && c < bc + 2) ? 1 : 2));
  const grid = Array.from({ length: n }, () => Array.from({ length: n }, () => ({ type: 0, clue: null })));
  grid[br][bc].clue = 4;
  const bananas = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (solution[r][c] === 2) bananas.push([r, c]);
  const [er, ec] = bananas[bananas.length - 1];
  grid[er][ec].clue = n * n - 4;
  return { instance: { rows: n, cols: n, grid }, solution };
}

function solve(instance) {
  const raw = site.solver('solveChocobanana')(clone(instance));
  const solutions = (raw && raw.solutions) || (Array.isArray(raw) ? raw : []);
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'chocobanana site solver timed out' : 'chocobanana site solver found no solution');
  const flat = solutions[0];
  return Array.from({ length: instance.rows }, (_, r) => Array.from({ length: instance.cols }, (_, c) => flat[r * instance.cols + c]));
}

function verify(instance, solution) {
  const { rows, cols } = instance;
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || !Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'solution has wrong row count' };
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== cols) return { ok: false, reason: `row ${r} has wrong length` };
    if (solution[r].some((v) => v !== 1 && v !== 2)) return { ok: false, reason: `row ${r} contains an invalid color` };
  }
  for (let r = 0; r + 1 < rows; r++) for (let c = 0; c + 1 < cols; c++) {
    const chocolate = solution[r][c] + solution[r][c + 1] + solution[r + 1][c] + solution[r + 1][c + 1];
    if (chocolate === 5) return { ok: false, reason: `2x2 block at ${r},${c} has three chocolate cells and one banana cell` };
  }
  const visited = new Set();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!visited.has(`${r},${c}`)) {
    const color = solution[r][c], cells = [[r, c]], component = new Set([`${r},${c}`]); visited.add(`${r},${c}`);
    for (let i = 0; i < cells.length; i++) {
      const [y, x] = cells[i];
      for (const [yy, xx] of [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]]) if (yy >= 0 && yy < rows && xx >= 0 && xx < cols && solution[yy][xx] === color && !component.has(`${yy},${xx}`)) { component.add(`${yy},${xx}`); visited.add(`${yy},${xx}`); cells.push([yy, xx]); }
    }
    const rs = cells.map(([y]) => y), cs = cells.map(([, x]) => x);
    const area = (Math.max(...rs) - Math.min(...rs) + 1) * (Math.max(...cs) - Math.min(...cs) + 1);
    if (color === 1 && cells.length !== area) return { ok: false, reason: `chocolate region at ${r},${c} is not rectangular` };
    if (color === 2 && cells.length === area) return { ok: false, reason: `banana region at ${r},${c} is rectangular` };
    const clueValues = cells.map(([y, x]) => instance.grid[y][x].clue).filter((v) => v !== null && v !== undefined);
    if (clueValues.some((v) => !Number.isInteger(v) || v <= 0 || v !== cells.length)) return { ok: false, reason: `clue in region at ${r},${c} does not equal its area` };
  }
  return { ok: true };
}

module.exports = {
  id: 'chocobanana', name: 'Chocobanana', group: 'logic', siteSolver: 'solveChocobanana', source: 'logic/js/11_chocobanana.js',
  rules: 'Divide cells into chocolate and banana regions. Every chocolate region must be a rectangle, every banana region must not be a rectangle, clues give region area, and no 2×2 block may contain exactly three chocolate cells and one banana cell.',
  rulesZh: '將格子分成巧克力與香蕉區域。巧克力區須為矩形，香蕉區不可為矩形，數字表示區域面積，且任何 2×2 區塊不可恰有三格巧克力與一格香蕉。',
  generate, solve, verify, timeoutMs: 8000,
  notes: 'The site solver can miss valid checkerboard-like Choco Banana instances; this task uses a 2x2 chocolate block in a 4x4 or 5x5 board with one chocolate clue and one banana clue. All block positions were checked to solve with the original solver.'
};
