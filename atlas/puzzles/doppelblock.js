'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function generate(seed) {
  const rng = makeRng(seed);
  const size = rng.pick([5, 6]);
  const indices = Array.from({ length: size }, (_, i) => i);
  // Permute the rows, columns and symbols of a Latin square, then merge two
  // symbols into black cells. This gives exactly two blacks in every line.
  const symbols = rng.shuffle(indices.map(i => Math.max(0, i - 1)));
  const columns = rng.shuffle(indices);
  const solution = rng.shuffle(indices).map(r => columns.map(c => symbols[(r + c) % size]));

  const clues = {
    left: Array(size).fill(null), right: Array(size).fill(null),
    top: Array(size).fill(null), bottom: Array(size).fill(null),
  };
  function giveSum(line, i, sides) {
    const between = line.slice(line.indexOf(0) + 1, line.lastIndexOf(0));
    clues[rng.pick(sides)][i] = between.reduce((sum, v) => sum + v, 0);
  }
  // Opposite clues would be redundant. Leave one or two lines unclued.
  const skipRow = rng.int(size);
  const skipCol = rng.bool() ? rng.int(size) : -1;
  for (const i of indices) {
    if (i !== skipRow) giveSum(solution[i], i, ['left', 'right']);
    if (i !== skipCol) giveSum(solution.map(row => row[i]), i, ['top', 'bottom']);
  }

  // The site checks sums prematurely for some prefilled black cells. Give
  // only numbers inside the grid to narrow its otherwise unbounded search.
  const grid = solution.map(row => row.map(() => ({ type: 'empty', value: null })));
  const givenRows = rng.shuffle(indices).slice(0, size === 5 ? rng.int(3) : size);
  for (const r of givenRows) {
    const c = rng.pick(indices.filter(i => solution[r][i] !== 0));
    grid[r][c] = { type: 'number', value: solution[r][c] };
  }
  return { instance: { size, grid, clues }, solution };
}

function solve(instance) {
  const solutions = site.solver('solveDoppelblock')(clone(instance));
  if (!solutions.length) throw new Error('no solution found by the Doppelblock site solver');
  return clone(solutions[0]);
}

function verify(instance, solution) {
  const { size: n, grid, clues } = instance || {};
  if (!Number.isInteger(n) || n < 3) return { ok: false, reason: 'invalid board size' };
  if (!Array.isArray(grid) || grid.length !== n) return { ok: false, reason: 'invalid given grid' };
  if (!Array.isArray(solution) || solution.length !== n) return { ok: false, reason: 'wrong solution row count' };
  for (const side of ['left', 'right', 'top', 'bottom']) {
    if (!Array.isArray(clues?.[side]) || clues[side].length !== n) {
      return { ok: false, reason: `invalid ${side} clue array` };
    }
  }
  for (let r = 0; r < n; r++) {
    if (!Array.isArray(grid[r]) || grid[r].length !== n) return { ok: false, reason: `invalid given row ${r}` };
    if (!Array.isArray(solution[r]) || solution[r].length !== n) return { ok: false, reason: `wrong width of row ${r}` };
    for (let c = 0; c < n; c++) {
      const value = solution[r][c];
      if (!Number.isInteger(value) || value < 0 || value > n - 2) {
        return { ok: false, reason: `cell ${r},${c} must be an integer from 0 to ${n - 2}` };
      }
      const cell = grid[r][c];
      if (cell?.type === 'empty') continue;
      if (cell?.type === 'black' && value === 0) continue;
      if (cell?.type === 'number' && value > 0 && value === cell.value) continue;
      return { ok: false, reason: `given at ${r},${c} violated` };
    }
  }

  function checkLine(line, i, axis, sides) {
    let blacks = 0, sum = 0;
    const seen = new Set();
    for (const value of line) {
      if (value === 0) { blacks++; continue; }
      if (seen.has(value)) return `${axis} ${i} repeats ${value}`;
      seen.add(value);
      if (blacks === 1) sum += value;
    }
    if (blacks !== 2) return `${axis} ${i} must contain exactly two black cells`;
    for (const side of sides) {
      const clue = clues[side][i];
      if (clue !== null && clue !== sum) return `${side} clue ${i} expects sum ${clue}, found ${sum}`;
    }
  }
  for (let i = 0; i < n; i++) {
    const reason = checkLine(solution[i], i, 'row', ['left', 'right']) ||
      checkLine(solution.map(row => row[i]), i, 'column', ['top', 'bottom']);
    if (reason) return { ok: false, reason };
  }
  return { ok: true };
}

module.exports = {
  id: 'doppelblock',
  name: 'Doppelblock',
  group: 'logic',
  siteSolver: 'solveDoppelblock',
  source: 'logic/js/14_doppelblock.js',
  notes: 'The site solver can check a sum too early when a black cell is prefilled. Generated grids give only numbers inside the board. The verifier also honors prefilled black cells.',
  rules: 'Each row and column has two black cells (0) and each number from 1 to N−2 exactly once. Preserve the givens and match each edge clue to the sum strictly between the two black cells.',
  rulesZh: '每行每列恰有两个黑格（记为 0），数字 1 到 N−2 各出现一次。保留已知格，边缘线索表示该行或列中两个黑格之间的数字之和。',
  generate,
  solve,
  verify,
};
