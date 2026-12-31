'use strict';

// Generalization generator for Spiral Galaxies. The frozen task had a 4x4
// board split into two 2x4 rectangles. Here the board size and the number of
// rectangles are random, the rectangles come from recursive guillotine cuts,
// and each rectangle is a separate galaxy whose centre is the rectangle's
// doubled-coordinate midpoint. Rectangles are 180-degree symmetric by
// construction. (Galaxies are rectangular; arbitrary symmetric polyominoes
// are not constructed.)

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/spiralgalaxies');
const H = require('../lib/helpers');

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const target = rng.range(2, Math.min(7, rows * cols));
    const boxes = H.splitRectangles(rng, rows, cols, target);
    if (boxes.length < 2) continue;
    const owner = H.ownerFromRects(boxes, rows, cols);
    const dots = boxes.map((b) => ({ fr: 2 * b.r + b.h, fc: 2 * b.c + b.w }));
    if (new Set(dots.map((d) => `${d.fr},${d.fc}`)).size !== dots.length) continue;
    const solution = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => owner[r * cols + c]));
    return { instance: { rows, cols, dots }, solution };
  }
  throw new Error('could not construct a Spiral Galaxies board');
}

module.exports = { ...base, generate };
