'use strict';

// Generalization generator for Doppelblock. Uses 5..9 sized boards, random
// Latin-square solutions (two zeroes per row and column), partial/bilateral
// edge clues, and prefilled numbers and black cells. The frozen task avoided
// 7+ boards and prefilled black cells (both were solver-driven choices).

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/doppelblock');

function lineSum(line) {
  const first = line.indexOf(0), last = line.lastIndexOf(0);
  let sum = 0;
  for (let i = first + 1; i < last; i++) sum += line[i];
  return sum;
}

function generate(seed) {
  const rng = makeRng(seed);
  const n = rng.range(5, 9);
  const indices = Array.from({ length: n }, (_, i) => i);
  const symbols = rng.shuffle([0, 0, ...indices.slice(2).map((i) => i - 1)]);
  const rowOrder = rng.shuffle(indices), colOrder = rng.shuffle(indices);
  const solution = rowOrder.map((r) => colOrder.map((c) => symbols[(r + c) % n]));
  const rows = solution, cols = indices.map((c) => solution.map((row) => row[c]));
  const clues = { left: Array(n).fill(null), right: Array(n).fill(null), top: Array(n).fill(null), bottom: Array(n).fill(null) };
  for (let i = 0; i < n; i++) {
    const rs = lineSum(rows[i]), cs = lineSum(cols[i]);
    if (rng.bool(0.9)) clues.left[i] = rs;
    if (rng.bool(0.45)) clues.right[i] = rs;
    if (rng.bool(0.9)) clues.top[i] = cs;
    if (rng.bool(0.45)) clues.bottom[i] = cs;
  }
  // Always provide some clues.
  if (!Object.values(clues).some((a) => a.some((v) => v !== null))) clues.left[0] = lineSum(rows[0]);
  const grid = solution.map((row) => row.map(() => ({ type: 'empty', value: null })));
  let blackGivens = 0, numberGivens = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const v = solution[r][c];
    if (v === 0) {
      if (rng.bool(0.14)) { grid[r][c] = { type: 'black', value: 0 }; blackGivens++; }
    } else if (rng.bool(0.14)) {
      grid[r][c] = { type: 'number', value: v };
      numberGivens++;
    }
  }
  if (!blackGivens) {
    for (let r = 0; r < n && !blackGivens; r++) for (let c = 0; c < n && !blackGivens; c++) {
      if (solution[r][c] === 0) { grid[r][c] = { type: 'black', value: 0 }; blackGivens++; }
    }
  }
  if (!numberGivens) {
    for (let r = 0; r < n && !numberGivens; r++) for (let c = 0; c < n && !numberGivens; c++) {
      if (solution[r][c] > 0) { grid[r][c] = { type: 'number', value: solution[r][c] }; numberGivens++; }
    }
  }
  return { instance: { size: n, grid, clues }, solution };
}

module.exports = { ...base, generate };
