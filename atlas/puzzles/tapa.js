'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

const ring = [[-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1]];
const sides = [[-1, 0], [0, 1], [1, 0], [0, -1]];

function runs(board, r, c) {
  // Off-board positions are white. Cut the ring at a white cell so a run
  // crossing the northwest corner is counted once at its full length.
  const bits = ring.map(([dr, dc]) => board[r + dr]?.[c + dc] ?? 0).join('');
  const cut = bits.indexOf('0');
  if (cut < 0) return [8];
  const blocks = (bits.slice(cut) + bits.slice(0, cut)).match(/1+/g);
  return blocks ? blocks.map(block => block.length).sort((a, b) => a - b) : [0];
}

function generate(seed) {
  const rng = makeRng(seed);
  const size = rng.range(5, 7);
  const solution = Array.from({ length: size }, () => Array(size).fill(0));
  const cells = Array.from({ length: size * size }, (_, i) => [Math.floor(i / size), i % size]);
  const [startRow, startCol] = rng.pick(cells);
  solution[startRow][startCol] = 1;
  const target = Math.round(cells.length * rng.float(0.4, 0.55));
  for (let count = 1; count < target; count++) {
    const frontier = cells.filter(([r, c]) => {
      if (solution[r][c] || !sides.some(([dr, dc]) => solution[r + dr]?.[c + dc])) return false;
      // Each possible 2×2 square through this cell has a diagonal opposite it.
      for (const dr of [-1, 1]) for (const dc of [-1, 1]) {
        if (solution[r + dr]?.[c] && solution[r][c + dc] && solution[r + dr][c + dc]) return false;
      }
      return true;
    });
    if (!frontier.length) break;
    const [r, c] = rng.pick(frontier);
    solution[r][c] = 1;
  }

  const whites = cells.filter(([r, c]) => !solution[r][c]);
  const clueCount = Math.round(cells.length * rng.float(0.26, 0.34));
  const clues = {};
  for (const [r, c] of rng.shuffle(whites).slice(0, clueCount)) {
    clues[r + ',' + c] = runs(solution, r, c);
  }
  return { instance: { rows: size, cols: size, clues }, solution };
}

function solve(instance) {
  const { solutions, timeout } = site.solver('solveTapa')(clone(instance));
  if (!solutions.length) throw new Error(timeout ? 'solveTapa timed out' : 'no solution found by solveTapa');
  return clone(solutions[0]);
}

function verify({ rows, cols, clues }, solution) {
  if (!Array.isArray(solution) || solution.length !== rows) return { ok: false, reason: 'wrong row count' };
  let count = 0, start;
  for (let r = 0; r < rows; r++) {
    const row = solution[r];
    if (!Array.isArray(row) || row.length !== cols) return { ok: false, reason: 'wrong column count' };
    for (let c = 0; c < cols; c++) {
      if (row[c] === 0) continue;
      if (row[c] !== 1) return { ok: false, reason: 'expected 0 or 1' };
      if (r && c && row[c - 1] && solution[r - 1][c] && solution[r - 1][c - 1]) {
        return { ok: false, reason: 'solid 2×2 square' };
      }
      count++;
      start = [r, c];
    }
  }
  for (const [key, clue] of Object.entries(clues)) {
    const [r, c] = key.split(',').map(Number);
    if (solution[r][c] !== 0) return { ok: false, reason: 'shaded clue at ' + key };
    const expected = clue.slice().sort((a, b) => a - b);
    const actual = runs(solution, r, c);
    if (actual.length !== expected.length || actual.some((length, i) => length !== expected[i])) {
      return { ok: false, reason: 'wrong run lengths at ' + key };
    }
  }
  const seen = new Set();
  const stack = start ? [start] : [];
  while (stack.length) {
    const [r, c] = stack.pop();
    const index = r * cols + c;
    if (seen.has(index)) continue;
    seen.add(index);
    for (const [dr, dc] of sides) {
      if (solution[r + dr]?.[c + dc] === 1) stack.push([r + dr, c + dc]);
    }
  }
  if (seen.size !== count) return { ok: false, reason: 'disconnected shaded cells' };
  return { ok: true };
}

module.exports = {
  id: 'tapa', name: 'Tapa', group: 'logic',
  siteSolver: 'solveTapa', source: 'logic/js/56_tapa.js',
  rules: 'Shade cells to form one orthogonally connected wall with no solid 2×2 square. Each clue stays white and lists the lengths of consecutive shaded runs around its eight neighbors, in any order.',
  rulesZh: '将黑格通过共边连成一片，不能出现全黑的 2×2 方块。提示格保持白色，数字表示周围八格中各段连续黑格的长度，顺序不限。',
  generate, solve, verify,
};
