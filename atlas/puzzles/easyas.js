'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function letter(value) {
  return String.fromCharCode(64 + value);
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.pick([5, 6]);
  const letters = rng.pick([3, 4]);
  const indices = Array.from({ length: rows }, (_, i) => i);
  const solution = indices.map(() => Array(rows).fill(0));

  // Give each letter a random matching of rows to still-available columns.
  // Every placement leaves a regular bipartite graph for the next letter.
  function place(value, r, columns) {
    if (r === rows) return true;
    for (const c of rng.shuffle(columns)) {
      if (solution[r][c] !== 0) continue;
      solution[r][c] = value;
      if (place(value, r + 1, columns.filter(i => i !== c))) return true;
      solution[r][c] = 0;
    }
    return false;
  }
  for (let v = 1; v <= letters; v++) place(v, 0, indices);

  const columns = indices.map(c => solution.map(row => row[c]));
  function side(lines) {
    const reveal = new Set(rng.shuffle(indices).slice(0, rows - rng.range(1, 2)));
    return lines.map((line, i) => reveal.has(i) ? letter(line.find(v => v > 0)) : null);
  }
  const clues = {
    left: side(solution), right: side(solution.map(row => row.slice().reverse())),
    top: side(columns), bottom: side(columns.map(col => col.slice().reverse())),
  };
  // The site solver calls a missing checkIncrementalValidity for prefilled
  // letters. Use normal edge clues and a few forced blanks (markers) instead.
  const grid = solution.map(row => row.map(v => ({
    type: v === 0 && rng.bool(0.2) ? 'marker' : 'empty', value: null,
  })));
  return { instance: { rows, letters, grid, clues }, solution };
}

function solve(instance) {
  let result;
  try {
    result = site.solver('solveEasyas')(clone(instance));
  } catch (error) {
    if (error.name !== 'ReferenceError' || !error.message.includes('checkIncrementalValidity')) throw error;
    throw new Error('Easy As site solver cannot process prefilled letters because checkIncrementalValidity is missing', { cause: error });
  }
  const { solutions, timeout } = result;
  if (!solutions.length) {
    throw new Error(timeout ? 'Easy As site solver timed out' : 'no solution found by the Easy As site solver');
  }
  return clone(solutions[0]);
}

function verify(instance, solution) {
  const { rows: n, letters: k, grid, clues } = instance || {};
  if (!Number.isInteger(n) || n < 3 || !Number.isInteger(k) || k < 1 || k >= n) {
    return { ok: false, reason: 'invalid board size or letter count' };
  }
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
      if (!Number.isInteger(value) || value < 0 || value > k) {
        return { ok: false, reason: `cell ${r},${c} must be an integer from 0 to ${k}` };
      }
      const cell = grid[r][c];
      if (cell?.type === 'empty') continue;
      if (cell?.type === 'marker' && value === 0) continue;
      if (cell?.type === 'letter' && value > 0 && cell.value === letter(value)) continue;
      return { ok: false, reason: `given at ${r},${c} violated` };
    }
  }

  function checkLine(line, i, axis, near, far) {
    const visible = line.filter(v => v !== 0);
    if (visible.length !== k || new Set(visible).size !== k) {
      return `${axis} ${i} must contain each letter exactly once`;
    }
    if (clues[near][i] !== null && clues[near][i] !== letter(visible[0])) return `${near} clue ${i} violated`;
    if (clues[far][i] !== null && clues[far][i] !== letter(visible[k - 1])) return `${far} clue ${i} violated`;
  }
  for (let i = 0; i < n; i++) {
    const reason = checkLine(solution[i], i, 'row', 'left', 'right') ||
      checkLine(solution.map(row => row[i]), i, 'column', 'top', 'bottom');
    if (reason) return { ok: false, reason };
  }
  return { ok: true };
}

module.exports = {
  id: 'easyas',
  name: 'Easy as ABC',
  group: 'logic',
  siteSolver: 'solveEasyas',
  source: 'logic/js/15_easyas.js',
  notes: 'Prefilled letters trigger an undefined checkIncrementalValidity function in the site solver. Generated boards use edge clues and blank markers. The verifier also honors prefilled letters.',
  rules: 'Use each of the first K letters (A = 1, B = 2, and so on) once per row and column, leaving the rest blank (0). Keep marked cells blank and match each edge clue to the first letter visible from that side.',
  rulesZh: '每行每列各填一次从 A 开始的前 K 个字母，其余格子留空，标有 × 的格子必须留空。边缘线索表示从该方向看到的第一个字母。',
  generate,
  solve,
  verify,
};
