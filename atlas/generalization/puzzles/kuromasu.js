'use strict';

// Generalization generator for Kuromasu. The frozen instance was a single
// 3x3 board. Black cells are a random independent set (white connected),
// boards are 5x5..9x9, and clues are a random subset of white cells.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/kuromasu');
const H = require('../lib/helpers');

function visible(black, rows, cols, r, c) {
  let n = 1;
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    let y = r + dr, x = c + dc;
    while (y >= 0 && y < rows && x >= 0 && x < cols && !black[y][x]) { n++; y += dr; x += dc; }
  }
  return n;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const target = Math.max(1, Math.round(rows * cols * rng.float(0.1, 0.3)));
    const { black, count } = H.independentBlack(rng, rows, cols, target);
    if (!count) continue;
    const grid = H.blankGrid(rows, cols);
    const density = rng.float(0.35, 1);
    let clues = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (!black[r][c] && rng.bool(density)) { grid[r][c] = visible(black, rows, cols, r, c); clues++; }
    }
    if (!clues) grid[0][0] = visible(black, rows, cols, 0, 0) || 1;
    return {
      instance: { rows, cols, grid },
      solution: black.map((row) => row.map((v) => (v ? 1 : 0))),
    };
  }
  throw new Error('could not construct a Kuromasu board');
}

module.exports = { ...base, generate };
