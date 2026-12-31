'use strict';

// Generalization generator for Kakuro. The frozen module returned a fixed
// 3x3 instance. Here boards are 5x5..9x9, white runs have length two or more,
// digits come from a Latin-square fill, and some white cells are prefilled.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/kakuro');

function build(rng, rows, cols) {
  const white = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => r > 0 && c > 0 && rng.bool(0.68)));
  let changed = true;
  while (changed) {
    changed = false;
    const kill = (r, c) => { if (white[r][c]) { white[r][c] = false; changed = true; } };
    for (let r = 0; r < rows; r++) {
      let c = 0;
      while (c < cols) {
        if (!white[r][c]) { c++; continue; }
        let e = c;
        while (e < cols && white[r][e]) e++;
        if (e - c === 1) kill(r, c);
        c = e;
      }
    }
    for (let c = 0; c < cols; c++) {
      let r = 0;
      while (r < rows) {
        if (!white[r][c]) { r++; continue; }
        let e = r;
        while (e < rows && white[e][c]) e++;
        if (e - r === 1) kill(r, c);
        r = e;
      }
    }
  }
  return white;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 120; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const white = build(rng, rows, cols);
    const whites = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (white[r][c]) whites.push([r, c]);
    if (whites.length < 4) continue;
    // Cyclic Latin fill: every row/column (hence every run) has distinct digits.
    const value = (r, c) => 1 + ((r + c) % 9);
    const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ type: 'black', across: null, down: null })));
    const prefilled = new Set();
    for (const [r, c] of whites) {
      const pref = rng.bool(0.1);
      if (pref) prefilled.add(r * cols + c);
      grid[r][c] = { type: 'white', val: pref ? value(r, c) : null };
    }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (white[r][c]) continue;
      // The run beginning immediately to the right / below this black cell.
      let sum = 0, n = 0;
      for (let x = c + 1; x < cols && white[r][x]; x++) { sum += value(r, x); n++; }
      if (n >= 2) grid[r][c].across = sum;
      sum = 0; n = 0;
      for (let y = r + 1; y < rows && white[y][c]; y++) { sum += value(y, c); n++; }
      if (n >= 2) grid[r][c].down = sum;
    }
    const solution = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => (white[r][c] ? value(r, c) : null)));
    return { instance: { rows, cols, grid }, solution };
  }
  throw new Error('could not construct a Kakuro board');
}

module.exports = { ...base, generate };
