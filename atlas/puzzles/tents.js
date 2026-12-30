'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(8, 9), cols = rng.range(8, 9);
  const solution = Array.from({ length: rows }, () => Array(cols).fill(0));
  const tents = [];
  const count = rng.range(10, 13);
  const cells = Array.from({ length: rows * cols }, (_, i) => i);
  for (const i of rng.shuffle(cells)) {
    const r = Math.floor(i / cols), c = i % cols;
    if (solution[r][c] || tents.some(([y, x]) => Math.abs(r - y) <= 1 && Math.abs(c - x) <= 1)) continue;
    const free = directions.filter(([dr, dc]) => solution[r + dr]?.[c + dc] === 0);
    if (!free.length) continue;
    const [dr, dc] = rng.pick(free);
    solution[r][c] = 2;
    solution[r + dr][c + dc] = 1;
    tents.push([r, c]);
    if (tents.length === count) break;
  }
  const grid = solution.map(row => row.map(v => v === 1 ? 1 : 0));
  const rowClues = Array(rows).fill(0), colClues = Array(cols).fill(0);
  for (const [r, c] of tents) {
    rowClues[r]++;
    colClues[c]++;
  }
  return { instance: { rows, cols, grid, rowClues, colClues }, solution };
}

function solve(instance) {
  const result = site.solver('solveTents')(clone(instance));
  if (!result?.solutions?.length) {
    throw new Error(result?.timeout ? 'Tents site solver timed out' : 'no solution found for Tents');
  }
  return clone(result.solutions[0]);
}

// A tent can touch several trees. Find a matching by reassigning earlier
// pairs along augmenting paths when a later tree needs the same tent.
function canPair(trees, board, cols) {
  const owner = new Map();
  function match(tree, seen) {
    const [r, c] = tree;
    for (const [dr, dc] of directions) {
      const y = r + dr, x = c + dc;
      if (board[y]?.[x] !== 2) continue;
      const tent = y * cols + x;
      if (seen.has(tent)) continue;
      seen.add(tent);
      if (!owner.has(tent) || match(owner.get(tent), seen)) {
        owner.set(tent, tree);
        return true;
      }
    }
    return false;
  }
  return trees.every(tree => match(tree, new Set()));
}

function verify(instance, solution) {
  const { rows, cols, grid, rowClues, colClues } = instance || {};
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) return { ok: false, reason: 'invalid board dimensions' };
  if (!Array.isArray(grid) || grid.length !== rows || !Array.isArray(solution) || solution.length !== rows) {
    return { ok: false, reason: 'wrong row count' };
  }
  if (!Array.isArray(rowClues) || rowClues.length !== rows || !Array.isArray(colClues) || colClues.length !== cols) {
    return { ok: false, reason: 'wrong number of line clues' };
  }
  const trees = [], counts = Array(cols).fill(0);
  let tents = 0;
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(solution[r]) || solution[r].length !== cols || !Array.isArray(grid[r]) || grid[r].length !== cols) {
      return { ok: false, reason: 'wrong column count' };
    }
    let count = 0;
    for (let c = 0; c < cols; c++) {
      const value = solution[r][c];
      if (value !== 0 && value !== 1 && value !== 2) return { ok: false, reason: 'invalid cell value' };
      if (grid[r][c] !== (value === 1 ? 1 : 0)) return { ok: false, reason: 'tree layout changed' };
      if (value === 1) trees.push([r, c]);
      if (value !== 2) continue;
      if (solution[r][c - 1] === 2 || solution[r - 1]?.[c - 1] === 2 ||
          solution[r - 1]?.[c] === 2 || solution[r - 1]?.[c + 1] === 2) {
        return { ok: false, reason: 'tents touch at ' + r + ',' + c };
      }
      counts[c]++;
      count++;
      tents++;
    }
    if (rowClues[r] !== -1 && rowClues[r] !== count) return { ok: false, reason: 'incorrect tent count in row ' + r };
  }
  for (let c = 0; c < cols; c++) {
    if (colClues[c] !== -1 && colClues[c] !== counts[c]) return { ok: false, reason: 'incorrect tent count in column ' + c };
  }
  if (trees.length !== tents || !canPair(trees, solution, cols)) return { ok: false, reason: 'trees and tents cannot be paired' };
  return { ok: true };
}

module.exports = {
  id: 'tents',
  name: 'Tents',
  group: 'logic',
  siteSolver: 'solveTents',
  source: 'logic/js/58_tents.js',
  rules: 'Place tents on empty cells so that every tree can be paired with a distinct orthogonally adjacent tent and every tent is paired. Tents cannot touch, even diagonally. Match the tent counts for each given row and column.',
  rulesZh: '在空格中放置帐篷，使树与帐篷一一配对，每对必须上下或左右相邻。帐篷之间不能相邻（包括对角），各行各列的帐篷数须符合所给提示。',
  generate,
  solve,
  verify,
  timeoutMs: 8000,
};
