'use strict';

// Generalization generator for Nuribou. The frozen module returned a fixed
// 4x4 board. Here black cells are placed as random straight segments; a cell
// may not have both a horizontal and a vertical black neighbour, so every
// black component is straight. A final check enforces the equal-size-touching
// rule. Every white component (island) receives exactly one size clue.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/nuribou');
const H = require('../lib/helpers');

function localOK(black, rows, cols) {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (!black[r][c]) continue;
    const h = (c > 0 && black[r][c - 1]) || (c + 1 < cols && black[r][c + 1]);
    const v = (r > 0 && black[r - 1][c]) || (r + 1 < rows && black[r + 1][c]);
    if (h && v) return false;
  }
  return true;
}

function trial(rng, rows, cols, target) {
  const black = H.zeros(rows, cols, false);
  let count = 0;
  for (let k = 0; k < 500; k++) {
    if (count >= target) break;
    const vertical = rng.bool();
    const maxLen = vertical ? rows : cols;
    const len = rng.range(1, maxLen);
    const r0 = vertical ? rng.range(0, rows - len) : rng.int(rows);
    const c0 = vertical ? rng.int(cols) : rng.range(0, cols - len);
    const cells = [];
    for (let i = 0; i < len; i++) cells.push(vertical ? [r0 + i, c0] : [r0, c0 + i]);
    if (cells.some(([r, c]) => black[r][c])) continue;
    for (const [r, c] of cells) black[r][c] = true;
    if (!localOK(black, rows, cols)) { for (const [r, c] of cells) black[r][c] = false; continue; }
    count += len;
  }
  if (!count) return null;
  const regs = H.components(rows, cols, (r, c) => black[r][c]);
  const id = H.zeros(rows, cols, -1), sizes = [];
  regs.forEach((cells, n) => { sizes.push(cells.length); for (const [r, c] of cells) id[r][c] = n; });
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (black[r][c]) continue;
    const seen = new Set();
    for (const [rr, cc] of H.neighbors(r, c, rows, cols)) if (black[rr][cc]) {
      const n = id[rr][cc];
      for (const other of seen) if (sizes[other] === sizes[n]) return null;
      seen.add(n);
    }
  }
  return { black, whites: H.components(rows, cols, (r, c) => !black[r][c]) };
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 100; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const target = Math.round(rows * cols * rng.float(0.2, 0.45));
    const result = trial(rng, rows, cols, target);
    if (!result || result.whites.length < 2) continue;
    const clues = {};
    for (const cells of result.whites) {
      const [r, c] = rng.pick(cells);
      clues[`${r},${c}`] = cells.length;
    }
    return {
      instance: { rows, cols, clues },
      solution: result.black.map((row) => row.map((v) => (v ? 1 : 0))),
    };
  }
  throw new Error('could not construct a Nuribou board');
}

module.exports = { ...base, generate };
