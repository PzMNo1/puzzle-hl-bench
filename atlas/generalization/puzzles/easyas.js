'use strict';

// Generalization generator for Easy as ABC: 5..8 sized boards, 2..n-1
// letters, partial edge clues, prefilled letters and blank markers. The
// frozen task used only 5/6 boards, 3/4 letters and no prefilled letters.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/easyas');

const letter = (v) => String.fromCharCode(64 + v);

function generate(seed) {
  const rng = makeRng(seed);
  const n = rng.range(5, 8);
  const k = rng.range(2, n - 1);
  const order = Array.from({ length: n }, (_, i) => i + 1);
  const sym = rng.shuffle(order);
  const cols = rng.shuffle(Array.from({ length: n }, (_, i) => i));
  const rows = rng.shuffle(Array.from({ length: n }, (_, i) => i));
  const latin = rows.map((r) => cols.map((c) => sym[(r + c) % n]));
  const chosen = rng.shuffle(order).slice(0, k);
  const map = new Map(rng.shuffle(chosen).map((v, i) => [v, i + 1]));
  const solution = latin.map((row) => row.map((v) => map.get(v) || 0));
  const linesRow = solution, linesCol = Array.from({ length: n }, (_, c) => solution.map((row) => row[c]));
  const first = (line) => (line.find((v) => v > 0) ? letter(line.find((v) => v > 0)) : null);
  const last = (line) => {
    const rev = line.slice().reverse();
    return rev.find((v) => v > 0) ? letter(rev.find((v) => v > 0)) : null;
  };
  const clues = {
    left: linesRow.map((line) => (rng.bool(0.8) ? first(line) : null)),
    right: linesRow.map((line) => (rng.bool(0.65) ? last(line) : null)),
    top: linesCol.map((line) => (rng.bool(0.8) ? first(line) : null)),
    bottom: linesCol.map((line) => (rng.bool(0.65) ? last(line) : null)),
  };
  if (!Object.values(clues).some((a) => a.some((v) => v !== null))) clues.left[0] = first(linesRow[0]);
  const grid = solution.map((row) => row.map(() => ({ type: 'empty', value: null })));
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (solution[r][c] > 0) {
      if (rng.bool(0.16)) grid[r][c] = { type: 'letter', value: letter(solution[r][c]) };
    } else if (rng.bool(0.08)) {
      grid[r][c] = { type: 'marker', value: null };
    }
  }
  return { instance: { rows: n, letters: k, grid, clues }, solution };
}

module.exports = { ...base, generate };
