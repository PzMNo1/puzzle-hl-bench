'use strict';

// Generalization generator for Nurimisaki. The frozen module returned a fixed
// 3x3 board. Here a Yin-Yang style two-colouring (both colours connected, no
// monochrome 2x2) is used as the white/black base; one colour becomes the
// white region, every white leaf (one white neighbour) becomes a clue, and
// non-leaf white cells automatically have at least two white neighbours.
// This produces random clue counts and shapes on 6x6..9x9 boards.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/nurimisaki');
const H = require('../lib/helpers');
const yy = require('./yinyang');

function visible(sol, n, r, c, white) {
  let count = 1;
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    let y = r + dr, x = c + dc;
    while (y >= 0 && y < n && x >= 0 && x < n && sol[y][x] === white) { count++; y += dr; x += dc; }
  }
  return count;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 40; attempt++) {
    const instanceSeed = (seed * 1000003 + attempt * 7919) >>> 0;
    const generated = yy.generate(instanceSeed);
    const n = generated.instance.size;
    const solutionColors = generated.solution;
    const whiteColor = rng.bool() ? 1 : 2;
    const leaves = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (solutionColors[r][c] !== whiteColor) continue;
      const degree = H.neighbors(r, c, n, n).filter(([rr, cc]) => solutionColors[rr][cc] === whiteColor).length;
      if (degree === 1) leaves.push([r, c]);
    }
    if (!leaves.length) continue;
    const clues = {};
    for (const [r, c] of leaves) clues[`${r},${c}`] = visible(solutionColors, n, r, c, whiteColor);
    const solution = solutionColors.map((row) => row.map((v) => (v === whiteColor ? 0 : 1)));
    return { instance: { rows: n, cols: n, clues }, solution };
  }
  throw new Error('could not construct a Nurimisaki board');
}

module.exports = { ...base, generate };
