'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

const BASE = [
  '10001101', '11000111', '01101110', '00111011',
  '00011101', '10110011', '11101110', '11001100',
].map((row) => [...row].map(Number));

function transform(grid, mode) {
  const n = grid.length;
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => {
    let rr = r, cc = c;
    if (mode >= 4) cc = n - 1 - cc;
    for (let k = 0; k < mode % 4; k++) [rr, cc] = [cc, n - 1 - rr];
    return grid[rr][cc];
  }));
}

function generate(seed) {
  const rng = makeRng(seed);
  const solution = transform(BASE, rng.int(8));
  const total = solution.flat().reduce((sum, v) => sum + v, 0);
  const initial = Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => ({ type: 'empty' })));
  const black = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (solution[r][c]) black.push([r, c]);
  for (const [r, c] of rng.shuffle(black).slice(0, 4)) initial[r][c] = { type: 'black' };
  return {
    instance: { rows: 8, cols: 8, clues: { '0,0': total }, edgeIds: {}, gridState: initial },
    solution,
  };
}

function solve(instance) {
  const raw = site.solver('solveAqre')(clone(instance));
  const solutions = Array.isArray(raw) ? raw : (raw && raw.solutions) || [];
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'aqre site solver timed out' : 'aqre site solver found no solution');
  return solutions[0].map((row) => row.map((v) => v ? 1 : 0));
}

function verify(instance, solution) {
  const rows = instance && instance.rows, cols = instance && instance.cols;
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1 || !Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'solution has wrong row count' };
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== cols) return { ok: false, reason: `row ${r} has wrong length` };
    for (let c = 0; c < cols; c++) if (solution[r][c] !== 0 && solution[r][c] !== 1) return { ok: false, reason: `cell ${r},${c} is not 0/1` };
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (c + 3 < cols && solution[r][c] === solution[r][c + 1] && solution[r][c] === solution[r][c + 2] && solution[r][c] === solution[r][c + 3]) return { ok: false, reason: `four equal cells in row ${r}` };
    if (r + 3 < rows && solution[r][c] === solution[r + 1][c] && solution[r][c] === solution[r + 2][c] && solution[r][c] === solution[r + 3][c]) return { ok: false, reason: `four equal cells in column ${c}` };
    if (instance.gridState && instance.gridState[r] && instance.gridState[r][c] && instance.gridState[r][c].type === 'black' && solution[r][c] !== 1) return { ok: false, reason: `prefilled black cell ${r},${c} changed` };
  }
  for (const [key, target] of Object.entries(instance.clues || {})) {
    const [r, c] = key.split(',').map(Number);
    if (!(r >= 0 && r < rows && c >= 0 && c < cols) || !Number.isInteger(target) || target < 0) return { ok: false, reason: `invalid region clue ${key}` };
    let cells = [[r, c]], seen = new Set([`${r},${c}`]);
    for (let i = 0; i < cells.length; i++) {
      const [y, x] = cells[i];
      for (const [ny, nx, edge] of [[y - 1, x, `h_${y}_${x}`], [y + 1, x, `h_${y + 1}_${x}`], [y, x - 1, `v_${y}_${x - 1}`], [y, x + 1, `v_${y}_${x}`]]) {
        const id = `${ny},${nx}`;
        if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && !seen.has(id) && !(instance.edgeIds || {})[edge]) { seen.add(id); cells.push([ny, nx]); }
      }
    }
    const count = cells.reduce((sum, [y, x]) => sum + solution[y][x], 0);
    if (count !== target) return { ok: false, reason: `region clue at ${key} is ${count}, expected ${target}` };
  }
  const blacks = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (solution[r][c]) blacks.push([r, c]);
  if (blacks.length) {
    const seen = new Set([blacks[0].join(',')]), q = [blacks[0]];
    for (let i = 0; i < q.length; i++) {
      const [r, c] = q[i];
      for (const [rr, cc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) if (rr >= 0 && rr < rows && cc >= 0 && cc < cols && solution[rr][cc] && !seen.has(`${rr},${cc}`)) { seen.add(`${rr},${cc}`); q.push([rr, cc]); }
    }
    if (seen.size !== blacks.length) return { ok: false, reason: 'black cells are not orthogonally connected' };
  }
  return { ok: true };
}

module.exports = {
  id: 'aqre', name: 'Aqre', group: 'logic', siteSolver: 'solveAqre', source: 'logic/js/3_Aqre.js',
  rules: 'Color cells black or white. No row or column may contain four consecutive cells of one color, each numbered region must contain the stated number of black cells, and all black cells must form one orthogonally connected group.',
  rulesZh: '將格子塗黑或留白。每行每列不可有連續四格同色，每個區域的黑格數須等於數字，且所有黑格必須正交連通。',
  generate, solve, verify, timeoutMs: 8000,
  notes: 'The original solver treats regional counts as upper bounds internally. Generated instances include a total-black clue and are checked independently for exact count.'
};
