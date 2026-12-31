'use strict';

// Generalization generator for Kurotto. The frozen task was a fixed 3x3
// board. Here black cells are random on 5x5..9x9 boards and clues are placed
// on a random subset of white cells; the clue value is computed from the
// adjacent connected black components.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/kurotto');
const H = require('../lib/helpers');

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(5, 9), cols = rng.range(5, 9);
  const black = Array.from({ length: rows }, () => Array.from({ length: cols }, () => rng.bool(rng.float(0.15, 0.4))));
  const regions = H.components(rows, cols, (r, c) => black[r][c]);
  const id = H.zeros(rows, cols, -1), size = [];
  regions.forEach((cells, n) => {
    size.push(cells.length);
    for (const [r, c] of cells) id[r][c] = n;
  });
  const clues = {};
  const density = rng.float(0.3, 0.7);
  let count = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (black[r][c] || !rng.bool(density)) continue;
    const touching = new Set();
    for (const [rr, cc] of H.neighbors(r, c, rows, cols)) if (id[rr][cc] >= 0) touching.add(id[rr][cc]);
    let value = 0;
    for (const n of touching) value += size[n];
    clues[`${r},${c}`] = value;
    count++;
  }
  if (!count) clues['0,0'] = 0;
  return {
    instance: { rows, cols, clues },
    solution: black.map((row) => row.map((v) => (v ? 1 : 0))),
  };
}

module.exports = { ...base, generate };
