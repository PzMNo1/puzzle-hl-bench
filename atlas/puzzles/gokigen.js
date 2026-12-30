'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(5, 6), cols = rows;
  const width = cols + 1, vertices = (rows + 1) * width;
  const nodes = Array.from({ length: vertices }, (_, i) => i);
  const parent = nodes.slice();
  function root(i) {
    while (parent[i] !== i) i = parent[i];
    return i;
  }

  // In row order only / can close a loop. The bottom-right corner of
  // each cell is untouched when we reach it, so \ is always available.
  const solution = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
    const topLeft = r * width + c;
    const a = root(topLeft + 1), b = root(topLeft + width);
    if (rng.bool() && a !== b) {
      parent[a] = b;
      return 1;
    }
    parent[topLeft + width + 1] = root(topLeft);
    return 2;
  }));

  const clues = Array.from({ length: rows + 1 }, () => Array(width).fill(null));
  const count = Math.round(vertices * rng.float(0.35, 0.5));
  for (const i of rng.shuffle(nodes).slice(0, count)) {
    const r = Math.floor(i / width), c = i % width;
    let degree = 0;
    if (solution[r - 1]?.[c - 1] === 2) degree++;
    if (solution[r - 1]?.[c] === 1) degree++;
    if (solution[r]?.[c - 1] === 1) degree++;
    if (solution[r]?.[c] === 2) degree++;
    clues[r][c] = degree;
  }
  const grid = Array.from({ length: rows }, () => Array(cols).fill(0));
  return { instance: { rows, cols, clues, grid }, solution };
}

function solve(instance) {
  const raw = site.solver('solveGokigen')(clone(instance));
  if (!raw?.solutions?.length) {
    throw new Error(raw?.timeout ? 'Gokigen site solver timed out' : 'no solution found for Gokigen');
  }
  return clone(raw.solutions[0]);
}

function verify(instance, solution) {
  const { rows, cols, clues, grid } = instance || {};
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) {
    return { ok: false, reason: 'invalid board dimensions' };
  }
  function shape(board, height, width) {
    if (!Array.isArray(board) || board.length !== height) return false;
    for (const row of board) if (!Array.isArray(row) || row.length !== width) return false;
    return true;
  }
  if (!shape(solution, rows, cols)) return { ok: false, reason: 'wrong solution dimensions' };
  if (!shape(clues, rows + 1, cols + 1)) return { ok: false, reason: 'wrong clue dimensions' };
  if (grid !== undefined && !shape(grid, rows, cols)) return { ok: false, reason: 'wrong given grid dimensions' };

  const width = cols + 1;
  const graph = Array.from({ length: (rows + 1) * width }, () => []);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const v = solution[r][c];
    if (v !== 1 && v !== 2) return { ok: false, reason: `cell ${r},${c} needs a diagonal (1 or 2)` };
    if (grid && grid[r][c] !== 0 && grid[r][c] !== v) {
      return { ok: false, reason: `given diagonal at ${r},${c} changed` };
    }
    const a = r * width + (v === 1 ? c + 1 : c);
    const b = (r + 1) * width + (v === 1 ? c : c + 1);
    graph[a].push(b);
    graph[b].push(a);
  }
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
    const degree = graph[r * width + c].length;
    if (clues[r][c] !== null && clues[r][c] !== degree) {
      return { ok: false, reason: `clue at ${r},${c} disagrees with ${degree} diagonals` };
    }
  }

  // Walk every component, including those with no numbered vertices.
  const seen = new Set();
  for (let i = 0; i < graph.length; i++) {
    if (seen.has(i)) continue;
    const stack = [[i, -1]];
    seen.add(i);
    while (stack.length) {
      const [u, previous] = stack.pop();
      for (const v of graph[u]) {
        if (v === previous) continue;
        if (seen.has(v)) return { ok: false, reason: 'diagonals form a loop' };
        stack.push([v, u]);
        seen.add(v);
      }
    }
  }
  return { ok: true };
}

module.exports = {
  id: 'gokigen',
  name: 'Gokigen',
  group: 'logic',
  siteSolver: 'solveGokigen',
  source: 'logic/js/19_gokigen.js',
  notes: 'A 1 joins the lower left to the upper right. A 2 joins the upper left to the lower right.',
  rules: 'Draw one diagonal in each cell. Each numbered vertex must touch exactly that many diagonals, and the diagonals must form no loops.',
  rulesZh: '每个方格内画一条对角线。每个顶点上的数字表示与它相连的对角线条数，所有对角线都不能形成闭环。',
  generate,
  solve,
  verify,
};
