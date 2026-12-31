'use strict';

// Generalization generator for Aquarium. The frozen generator tiled 6x6 into
// six fixed 2x2 regions. Here the board is 5x5..9x9, regions come from a
// random rectangular partition, each region gets a random water level, and
// some row/column clues may be omitted (-1).

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/aquarium');
const H = require('../lib/helpers');

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const boxes = H.splitRectangles(rng, rows, cols, rng.range(3, Math.min(8, Math.floor(rows * cols / 5))));
    const owner = H.ownerFromRects(boxes, rows, cols);
    const { hBorders, vBorders } = H.bordersBelow(owner, rows, cols);
    const levels = boxes.map((b) => rng.range(0, b.h));
    if (levels.every((v) => v === 0)) continue;
    const solution = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => {
      const box = boxes[owner[r * cols + c]];
      return r >= box.r + box.h - levels[owner[r * cols + c]] ? 1 : 0;
    }));
    const rowClues = solution.map((row) => row.reduce((a, b) => a + b, 0));
    const colClues = Array.from({ length: cols }, (_, c) => solution.reduce((sum, row) => sum + row[c], 0));
    const rowOut = rowClues.map((v) => (rng.bool(0.2) ? -1 : v));
    const colOut = colClues.map((v) => (rng.bool(0.2) ? -1 : v));
    return { instance: { rows, cols, rowClues: rowOut, colClues: colOut, hBorders, vBorders }, solution };
  }
  throw new Error('could not construct an Aquarium board');
}

module.exports = { ...base, generate };
