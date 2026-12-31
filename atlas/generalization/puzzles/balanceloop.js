'use strict';

// Generalization generator for Balance Loop. Unlike the frozen generator it
// uses arbitrary single loops on larger boards (not a 3x3 rectangle), clues
// on a random subset of loop cells, and optional clue numbers. It never calls
// a solver to accept or reject candidates.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/balanceloop');
const H = require('../lib/helpers');

const arm = (grid, r, c, dr, dc) => {
  let n = 0, y = r, x = c;
  for (;;) {
    y += dr; x += dc;
    if (y < 0 || y >= grid.length || x < 0 || x >= grid[0].length) break;
    const type = grid[y][x];
    if (type !== 1 && type !== 2) break;
    n++;
  }
  return n + 1;
};
const DELTA = { u: [-1, 0], d: [1, 0], l: [0, -1], r: [0, 1] };

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(6, 9), cols = rng.range(6, 9);
  const path = H.cellLoop(rng, rows, cols, { minCells: 8, maxCells: Math.max(8, Math.floor(rows * cols * rng.float(0.4, 0.85))) });
  const solution = H.loopTiles(path, rows, cols);
  const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ type: 0, clue: null })));
  const density = rng.float(0.35, 0.85);
  let clued = 0;
  for (const [r, c] of path) {
    if (!rng.bool(density)) continue;
    const type = solution[r][c];
    // Derive arms from the two ports of the current tile.
    const ports = [];
    const mask = H.tileMask(type);
    for (const [d, bit] of Object.entries(H.PORTS)) if (mask & bit) ports.push(d);
    const len = ports.map((d) => arm(solution, r, c, DELTA[d][0], DELTA[d][1]));
    const color = len[0] === len[1] ? 'b' : 'w';
    const val = rng.bool(0.55) ? len[0] + len[1] : null;
    grid[r][c].clue = { color, val };
    clued++;
  }
  // Ensure the instance carries at least a few clues.
  for (const [r, c] of path) {
    if (clued >= 2) break;
    if (grid[r][c].clue) continue;
    const mask = H.tileMask(solution[r][c]);
    const ports = [];
    for (const [d, bit] of Object.entries(H.PORTS)) if (mask & bit) ports.push(d);
    const len = ports.map((d) => arm(solution, r, c, DELTA[d][0], DELTA[d][1]));
    grid[r][c].clue = { color: len[0] === len[1] ? 'b' : 'w', val: rng.bool() ? len[0] + len[1] : null };
    clued++;
  }
  return { instance: { rows, cols, grid }, solution };
}

function tamper(solution) {
  const out = solution.map((row) => row.slice());
  for (let r = 0; r < out.length; r++) for (let c = 0; c < out[r].length; c++) {
    if (out[r][c] > 0) { out[r][c] = 0; return out; }
  }
  return out;
}

module.exports = { ...base, generate, tamper };
