'use strict';

const { makeRng } = require('../lib/rng');
const { clone } = require('../lib/util');
const site = require('../lib/site');

function generate(seed) {
  const rng = makeRng(seed);
  const diagonal = rng.bool(0.3);
  const digits = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  function axis() {
    // Ordinary boards allow permuting bands and rows within each band.
    // Reflection also preserves the two diagonals as a pair.
    if (diagonal) {
      const indices = Array.from({ length: 9 }, (_, i) => i);
      return rng.bool() ? indices : indices.reverse();
    }
    const offsets = [0, 1, 2];
    return rng.shuffle(offsets).flatMap(band => rng.shuffle(offsets).map(i => band * 3 + i));
  }
  const rows = axis(), cols = axis();
  const solution = rows.map(r => cols.map(c => {
    // The two residues take all nine pairs in every row, column, box
    // and diagonal of the unpermuted grid.
    const high = (Math.floor(r / 3) + 2 * r + c) % 3;
    const low = (r + Math.floor(c / 3)) % 3;
    return digits[3 * high + low];
  }));
  const clues = {};
  const positions = rng.shuffle(Array.from({ length: 81 }, (_, i) => i));
  for (const pos of positions.slice(0, rng.range(31, 39))) {
    const r = Math.floor(pos / 9), c = pos % 9;
    clues[r + ',' + c] = solution[r][c];
  }
  return { instance: { size: 9, clues, params: { Diagonal: diagonal } }, solution };
}

function solve(instance) {
  const solutions = site.solver('solveSudoku')(clone(instance));
  // The site only checks digits it inserts, so conflicting givens can
  // otherwise be returned unchanged on an already filled grid.
  if (!solutions.length || !verify(instance, solutions[0]).ok) throw new Error('no solution found by solveSudoku');
  return clone(solutions[0]);
}

function verify({ size, clues, params }, solution) {
  const side = Math.sqrt(size);
  if (!Number.isInteger(side) || side < 1 || !Array.isArray(solution) || solution.length !== size) {
    return { ok: false, reason: 'invalid Sudoku grid size' };
  }
  const columns = Array.from({ length: size }, () => new Set());
  const boxes = Array.from({ length: size }, () => new Set());
  const main = new Set(), other = new Set();
  for (let r = 0; r < size; r++) {
    const row = solution[r];
    if (!Array.isArray(row) || row.length !== size) return { ok: false, reason: 'wrong row length' };
    if (new Set(row).size !== size) return { ok: false, reason: 'duplicate in row ' + r };
    for (let c = 0; c < size; c++) {
      const value = row[c];
      if (!Number.isInteger(value) || value < 1 || value > size) return { ok: false, reason: 'invalid digit' };
      const given = clues[r + ',' + c];
      if (given !== undefined && given !== value) return { ok: false, reason: 'changed given digit' };
      columns[c].add(value);
      boxes[Math.floor(r / side) * side + Math.floor(c / side)].add(value);
    }
    main.add(row[r]);
    other.add(row[size - 1 - r]);
  }
  if (columns.some(column => column.size !== size)) return { ok: false, reason: 'duplicate in column' };
  if (boxes.some(box => box.size !== size)) return { ok: false, reason: 'duplicate in box' };
  if (params?.Diagonal && (main.size !== size || other.size !== size)) {
    return { ok: false, reason: 'duplicate on diagonal' };
  }
  return { ok: true };
}

module.exports = {
  id: 'sudoku', name: 'Sudoku', group: 'logic',
  siteSolver: 'solveSudoku', source: 'logic/js/1_sudoku.js',
  rules: 'Fill the blanks so each row, column and 3×3 box contains the digits 1–9 exactly once. In diagonal mode the same rule applies to both main diagonals.',
  rulesZh: '填入数字 1 至 9，使每行、每列和每个 3×3 宫内的数字各出现一次。开启对角线模式时，两条主对角线也必须满足同样的条件。',
  generate, solve, verify,
};
