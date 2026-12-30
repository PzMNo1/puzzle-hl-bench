'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function generate(seed) {
  const rng = makeRng(seed);
  const n = 8;
  const rowShift = rng.int(2), colShift = rng.int(2);
  const solution = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => ((r + rowShift) % 2 === 0 && (c + colShift) % 2 === 0) ? 1 : 0));
  const clues = {};
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (solution[r][c]) clues[`${r},${c}`] = 1;
  return { instance: { rows: n, cols: n, clues, shadedBlocks: {} }, solution };
}

function solve(instance) {
  const raw = site.solver('solveAquapelago')(clone(instance));
  const solutions = Array.isArray(raw) ? raw : (raw && raw.solutions) || [];
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'aquapelago site solver timed out' : 'aquapelago site solver found no solution');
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
    if (solution[r][c] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dr, dc]) => r + dr >= 0 && r + dr < rows && c + dc >= 0 && c + dc < cols && solution[r + dr][c + dc])) return { ok: false, reason: `shaded cells touch orthogonally at ${r},${c}` };
    if (!solution[r][c] && r + 1 < rows && c + 1 < cols && !solution[r + 1][c] && !solution[r][c + 1] && !solution[r + 1][c + 1]) return { ok: false, reason: `all-water 2x2 at ${r},${c}` };
    const key = `${r},${c}`;
    if ((instance.shadedBlocks || {})[key] && !solution[r][c]) return { ok: false, reason: `forced shaded cell ${key} is water` };
  }
  const water = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!solution[r][c]) water.push([r, c]);
  if (water.length) {
    const seen = new Set([water[0].join(',')]), q = [water[0]];
    for (let i = 0; i < q.length; i++) {
      const [r, c] = q[i];
      for (const [rr, cc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) if (rr >= 0 && rr < rows && cc >= 0 && cc < cols && !solution[rr][cc] && !seen.has(`${rr},${cc}`)) { seen.add(`${rr},${cc}`); q.push([rr, cc]); }
    }
    if (seen.size !== water.length) return { ok: false, reason: 'water cells are not orthogonally connected' };
  }
  const visited = new Set();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (solution[r][c] && !visited.has(`${r},${c}`)) {
    const cells = [[r, c]], component = new Set([`${r},${c}`]); visited.add(`${r},${c}`);
    for (let i = 0; i < cells.length; i++) {
      const [y, x] = cells[i];
      for (const [yy, xx] of [[y - 1, x - 1], [y - 1, x + 1], [y + 1, x - 1], [y + 1, x + 1]]) if (yy >= 0 && yy < rows && xx >= 0 && xx < cols && solution[yy][xx] && !component.has(`${yy},${xx}`)) { component.add(`${yy},${xx}`); visited.add(`${yy},${xx}`); cells.push([yy, xx]); }
    }
    let target = null;
    for (const [y, x] of cells) {
      const value = (instance.clues || {})[`${y},${x}`];
      if (value !== undefined) {
        if (!Number.isInteger(value) || value <= 0) return { ok: false, reason: `invalid island clue at ${y},${x}` };
        if (target !== null && target !== value) return { ok: false, reason: `island has conflicting clues at ${y},${x}` };
        target = value;
      }
    }
    if (target !== null && target !== cells.length) return { ok: false, reason: `island at ${r},${c} has size ${cells.length}, expected ${target}` };
  }
  for (const [key, value] of Object.entries(instance.clues || {})) {
    const [r, c] = key.split(',').map(Number);
    if (!(r >= 0 && r < rows && c >= 0 && c < cols) || !Number.isInteger(value) || value <= 0) return { ok: false, reason: `invalid clue ${key}` };
    if (!solution[r][c]) return { ok: false, reason: `clue at ${key} is not shaded` };
  }
  return { ok: true };
}

module.exports = {
  id: 'aquapelago', name: 'Aquapelago', group: 'logic', siteSolver: 'solveAquapelago', source: 'logic/js/4_aquapelago.js',
  rules: 'Shade cells to form islands connected diagonally, with each numbered island having its stated size. Shaded cells may not touch orthogonally, water must be orthogonally connected, and no 2×2 area may be entirely water.',
  rulesZh: '塗黑格子形成斜向連通的島嶼，島嶼大小須等於其數字。黑格不可正交相鄰，白格須正交連通，且不可出現全白的 2×2 區域。',
  generate, solve, verify, timeoutMs: 8000,
  notes: 'The verifier follows the site solver by allowing an unnumbered shaded component, while checking the size of every numbered island.'
};
