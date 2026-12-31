'use strict';

// Generalization generator for Hitori. The frozen module returned a constant
// 4x4 instance. Here we use 5x5..9x9 boards, construct a random Latin square,
// an independent black-cell pattern with connected white cells, and copy a
// same-row/column value into black cells so the shading is forced by
// duplicates (an empty shading is not a solution).

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/hitori');
const H = require('../lib/helpers');

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 60; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const n = Math.max(rows, cols);
    const symbols = rng.shuffle(Array.from({ length: n }, (_, i) => i + 1));
    const rowOrder = rng.shuffle(Array.from({ length: n }, (_, i) => i));
    const colOrder = rng.shuffle(Array.from({ length: n }, (_, i) => i));
    const grid = rows === n && cols === n
      ? rowOrder.map((r) => colOrder.map((c) => symbols[(r + c) % n]))
      : Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => symbols[(r + c) % n]));
    const target = Math.max(1, Math.round(rows * cols * rng.float(0.1, 0.25)));
    const { black, count } = H.independentBlack(rng, rows, cols, target);
    if (!count) continue;
    // For each black cell, copy an unshaded value from the same row or col.
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (!black[r][c]) continue;
      const sources = [];
      for (let x = 0; x < cols; x++) if (!black[r][x]) sources.push(grid[r][x]);
      for (let y = 0; y < rows; y++) if (!black[y][c]) sources.push(grid[y][c]);
      if (!sources.length) continue;
      grid[r][c] = rng.pick(sources);
    }
    return {
      instance: { rows, cols, grid },
      solution: black.map((row) => row.map((v) => (v ? 1 : 0))),
    };
  }
  throw new Error('could not construct a Hitori board');
}

module.exports = { ...base, generate };
