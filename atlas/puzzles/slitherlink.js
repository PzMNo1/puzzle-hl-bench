'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function generate(seed) {
  const rng = makeRng(seed), rows = rng.bool() ? 3 : 4, cols = rows;
  const h = Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: cols }, () => Number(r === 0 || r === rows)));
  const v = Array.from({ length: rows }, () => Array.from({ length: cols + 1 }, (_, c) => Number(c === 0 || c === cols)));
  const solution = { h, v };
  const clues = {};
  for (const [r, c] of [[0, 0], [0, cols - 1], [rows - 1, 0], [rows - 1, cols - 1]]) clues[`${r},${c}`] = h[r][c] + h[r + 1][c] + v[r][c] + v[r][c + 1];
  const mid = Math.floor(rows / 2);
  for (const r of (rows % 2 ? [mid] : [mid - 1, mid])) for (const c of (cols % 2 ? [mid] : [mid - 1, mid])) clues[`${r},${c}`] = h[r][c] + h[r + 1][c] + v[r][c] + v[r][c + 1];
  const instance = { rows, cols, clues };
  return { instance, solution };
}

function solve(instance) {
  const raw = site.solver('solveSlitherlink')(clone(instance));
  const solutions = raw && Array.isArray(raw.solutions) ? raw.solutions : [];
  if (!solutions.length) throw new Error(raw && raw.timeout ? 'slitherlink site solver timed out' : 'slitherlink site solver found no solution');
  return solutions[0];
}

function verify(instance, solution) {
  const { rows, cols, clues } = instance || {};
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) return { ok: false, reason: 'invalid board dimensions' };
  if (!clues || typeof clues !== 'object' || Array.isArray(clues)) return { ok: false, reason: 'clues must be an object' };
  if (!solution || !Array.isArray(solution.h) || solution.h.length !== rows + 1 || !Array.isArray(solution.v) || solution.v.length !== rows) return { ok: false, reason: 'edge grid has the wrong height' };
  if (solution.h.some(row => !Array.isArray(row) || row.length !== cols) || solution.v.some(row => !Array.isArray(row) || row.length !== cols + 1)) return { ok: false, reason: 'edge grid has the wrong width' };
  for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) if (solution.h[r][c] !== 0 && solution.h[r][c] !== 1) return { ok: false, reason: `horizontal edge ${r},${c} is not binary` };
  for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) if (solution.v[r][c] !== 0 && solution.v[r][c] !== 1) return { ok: false, reason: `vertical edge ${r},${c} is not binary` };
  for (const [key, value] of Object.entries(clues)) {
    const m = /^(\d+),(\d+)$/.exec(key);
    if (!m || !Number.isInteger(value) || value < 0 || value > 3) return { ok: false, reason: `invalid clue ${key}` };
    const r = Number(m[1]), c = Number(m[2]);
    if (r >= rows || c >= cols) return { ok: false, reason: `clue ${key} is outside the board` };
    const count = solution.h[r][c] + solution.h[r + 1][c] + solution.v[r][c] + solution.v[r][c + 1];
    if (count !== value) return { ok: false, reason: `clue at ${key} has ${count} edges, expected ${value}` };
  }
  const vertices = Array.from({ length: rows + 1 }, () => Array(cols + 1).fill(0));
  let edgeCount = 0;
  for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) {
    const e = solution.h[r][c];
    if (e !== 0 && e !== 1) return { ok: false, reason: `horizontal edge ${r},${c} is not binary` };
    if (e) { vertices[r][c]++; vertices[r][c + 1]++; edgeCount++; }
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) {
    const e = solution.v[r][c];
    if (e !== 0 && e !== 1) return { ok: false, reason: `vertical edge ${r},${c} is not binary` };
    if (e) { vertices[r][c]++; vertices[r + 1][c]++; edgeCount++; }
  }
  if (!edgeCount) return { ok: false, reason: 'loop is empty' };
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) if (vertices[r][c] !== 0 && vertices[r][c] !== 2) return { ok: false, reason: `vertex ${r},${c} has degree ${vertices[r][c]}` };
  let start = null;
  for (let r = 0; r <= rows && !start; r++) for (let c = 0; c <= cols; c++) if (vertices[r][c]) { start = [r, c]; break; }
  const seen = new Set([`${start[0]},${start[1]}`]), queue = [start];
  while (queue.length) {
    const [r, c] = queue.pop();
    const links = [];
    if (c > 0 && solution.h[r][c - 1]) links.push([r, c - 1]);
    if (c < cols && solution.h[r][c]) links.push([r, c + 1]);
    if (r > 0 && solution.v[r - 1][c]) links.push([r - 1, c]);
    if (r < rows && solution.v[r][c]) links.push([r + 1, c]);
    for (const p of links) { const key = `${p[0]},${p[1]}`; if (!seen.has(key)) { seen.add(key); queue.push(p); } }
  }
  const vertexCount = vertices.flat().filter(d => d > 0).length;
  if (seen.size !== vertexCount) return { ok: false, reason: 'selected edges form more than one loop' };
  return { ok: true };
}

module.exports = {
  id: 'slitherlink', name: 'Slitherlink', group: 'logic', siteSolver: 'solveSlitherlink', source: 'logic/js/51_slitherlink.js',
  rules: 'Draw a single closed loop along grid edges. Each numbered cell must be bordered by exactly that many selected edges, and loop vertices have degree zero or two.',
  rulesZh: '沿网格边画一条闭合回路。每个数字格周围恰有对应数量的线段，回路经过的顶点度数必须为二。',
  generate, solve, verify,
};
