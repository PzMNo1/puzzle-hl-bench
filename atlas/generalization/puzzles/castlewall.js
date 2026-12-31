'use strict';

// Generalization generator for Castle Wall: arbitrary loops on larger boards,
// clues on only part of the interior/exterior cells, and numbered directional
// clues (the frozen generator used a fixed rectangle and colour-only clues).

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/castlewall');
const H = require('../lib/helpers');

const DOWN = 2, RIGHT = 8;

function inside(sol, r, c) {
  let crossings = 0;
  for (let x = 0; x < c; x++) if (sol[r][x] > 0 && (H.tileMask(sol[r][x]) & DOWN)) crossings++;
  return crossings % 2 ? 'w' : 'b';
}

function countRay(sol, r, c, dir) {
  const rows = sol.length, cols = sol[0].length;
  let n = 0;
  if (dir === 'u') {
    for (let y = 0; y < r; y++) if (H.tileMask(sol[y][c]) & DOWN) n++;
  } else if (dir === 'd') {
    for (let y = r + 1; y < rows - 1; y++) if (H.tileMask(sol[y][c]) & DOWN) n++;
  } else if (dir === 'l') {
    for (let x = 0; x < c; x++) if (H.tileMask(sol[r][x]) & RIGHT) n++;
  } else if (dir === 'r') {
    for (let x = c + 1; x < cols - 1; x++) if (H.tileMask(sol[r][x]) & RIGHT) n++;
  }
  return n;
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(6, 9), cols = rng.range(6, 9);
  const path = H.cellLoop(rng, rows, cols, { minCells: 8, maxCells: Math.max(8, Math.floor(rows * cols * rng.float(0.3, 0.65))) });
  const solution = H.loopTiles(path, rows, cols);
  const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ type: 0, clue: null })));
  const density = rng.float(0.35, 0.8);
  let total = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (solution[r][c]) continue;
    if (!rng.bool(density)) continue;
    const color = inside(solution, r, c);
    let num = null, dir = null;
    if (rng.bool(0.45)) {
      dir = rng.pick(['u', 'd', 'l', 'r']);
      num = countRay(solution, r, c, dir);
    }
    grid[r][c].clue = { color, num, dir };
    total++;
  }
  if (!total) {
    for (let r2 = 0; r2 < rows && !total; r2++) for (let c2 = 0; c2 < cols && !total; c2++) {
      if (solution[r2][c2]) continue;
      grid[r2][c2].clue = { color: inside(solution, r2, c2), num: null, dir: null };
      total++;
    }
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
