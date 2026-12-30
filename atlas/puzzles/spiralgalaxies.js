'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function generate(seed) {
  const rng = makeRng(seed);
  const rows = 4, cols = 4;
  // Two side-by-side 2x4 galaxies centered in their own 2-column halves.
  const verticalSplit = rng.bool();
  const dots = verticalSplit
    ? [{ fr: 4, fc: 2 }, { fr: 4, fc: 6 }]
    : [{ fr: 2, fc: 4 }, { fr: 6, fc: 4 }];
  const solution = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => (verticalSplit ? (c < 2 ? 0 : 1) : (r < 2 ? 0 : 1))));
  return { instance: { rows, cols, dots }, solution };
}

function solve(instance) {
  const raw = site.solver('solveSpiralGalaxies')(clone(instance));
  const solutions = raw && Array.isArray(raw.solutions) ? raw.solutions : [];
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'spiralgalaxies site solver timed out' : 'spiralgalaxies site solver found no solution');
  return solutions[0];
}

function verify(instance, solution) {
  const { rows, cols, dots } = instance || {};
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) return { ok: false, reason: 'invalid board dimensions' };
  if (!Array.isArray(dots) || !dots.length) return { ok: false, reason: 'galaxy centers are missing' };
  if (!Array.isArray(solution) || solution.length !== rows || solution.some(row => !Array.isArray(row) || row.length !== cols)) return { ok: false, reason: 'solution dimensions do not match the board' };
  for (let k = 0; k < dots.length; k++) {
    const d = dots[k];
    if (!d || !Number.isInteger(d.fr) || !Number.isInteger(d.fc) || d.fr < 0 || d.fr > 2 * rows || d.fc < 0 || d.fc > 2 * cols) return { ok: false, reason: `galaxy center ${k} is outside the board` };
  }
  const groups = dots.map(() => []);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const k = solution[r][c];
    if (!Number.isInteger(k) || k < 0 || k >= dots.length) return { ok: false, reason: `cell ${r},${c} has an invalid galaxy label` };
    groups[k].push(r * cols + c);
    const d = dots[k], sr = d.fr - r - 1, sc = d.fc - c - 1;
    if (sr < 0 || sr >= rows || sc < 0 || sc >= cols || solution[sr][sc] !== k) return { ok: false, reason: `galaxy ${k} is not symmetric at ${r},${c}` };
  }
  for (let k = 0; k < dots.length; k++) {
    const d = dots[k];
    const rs = d.fr & 1 ? [(d.fr - 1) >> 1] : [(d.fr - 2) >> 1, d.fr >> 1];
    const cs = d.fc & 1 ? [(d.fc - 1) >> 1] : [(d.fc - 2) >> 1, d.fc >> 1];
    for (const r of rs) for (const c of cs) if (r >= 0 && r < rows && c >= 0 && c < cols && solution[r][c] !== k) return { ok: false, reason: `cell next to center ${k} belongs to another galaxy` };
    if (!groups[k].length) return { ok: false, reason: `galaxy ${k} is empty` };
    const set = new Set(groups[k]), seen = new Set([groups[k][0]]), stack = [groups[k][0]];
    while (stack.length) {
      const p = stack.pop(), r = Math.floor(p / cols), c = p % cols;
      for (const q of [r ? p - cols : -1, r + 1 < rows ? p + cols : -1, c ? p - 1 : -1, c + 1 < cols ? p + 1 : -1]) if (set.has(q) && !seen.has(q)) { seen.add(q); stack.push(q); }
    }
    if (seen.size !== groups[k].length) return { ok: false, reason: `galaxy ${k} is disconnected` };
  }
  return { ok: true };
}

module.exports = {
  id: 'spiralgalaxies', name: 'Spiral Galaxies', group: 'logic', siteSolver: 'solveSpiralGalaxies', source: 'logic/js/52_spiralgalaxies.js',
  rules: 'Partition the board into connected galaxies, one for each center. Every galaxy must be symmetric under a 180-degree rotation around its center.',
  rulesZh: '将棋盘划分为以各中心为轴的连通星系。每个星系都必须绕其中心旋转 180 度后保持对称。',
  generate, solve, verify,
};
