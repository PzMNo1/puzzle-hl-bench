'use strict';

// Generalization generator for Slitherlink. The frozen generator only used
// 3x3/4x4 boards with the outer border as the loop. Here a random simply
// connected polyomino on 4x4..8x8 boards defines a single loop along grid
// edges, and clues are placed on a random subset of cells.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/slitherlink');
const H = require('../lib/helpers');

function boundary(mask, rows, cols) {
  const h = Array.from({ length: rows + 1 }, () => Array(cols).fill(0));
  const v = Array.from({ length: rows }, () => Array(cols + 1).fill(0));
  for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) {
    const above = r > 0 && mask[r - 1][c], below = r < rows && mask[r][c];
    h[r][c] = above === below ? 0 : 1;
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) {
    const left = c > 0 && mask[r][c - 1], right = c < cols && mask[r][c];
    v[r][c] = left === right ? 0 : 1;
  }
  return { h, v };
}

function simpleLoop(solution, rows, cols) {
  const vertices = Array.from({ length: rows + 1 }, () => Array(cols + 1).fill(0));
  for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) if (solution.h[r][c]) { vertices[r][c]++; vertices[r][c + 1]++; }
  for (let r = 0; r < rows; r++) for (let c = 0; c <= cols; c++) if (solution.v[r][c]) { vertices[r][c]++; vertices[r + 1][c]++; }
  let start = null, total = 0;
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
    if (vertices[r][c] !== 0 && vertices[r][c] !== 2) return false;
    if (vertices[r][c]) { total++; if (!start) start = [r, c]; }
  }
  if (!start) return false;
  const seen = new Set([start.join(',')]), q = [start];
  for (let i = 0; i < q.length; i++) {
    const [r, c] = q[i];
    const links = [];
    if (c > 0 && solution.h[r][c - 1]) links.push([r, c - 1]);
    if (c < cols && solution.h[r][c]) links.push([r, c + 1]);
    if (r > 0 && solution.v[r - 1][c]) links.push([r - 1, c]);
    if (r < rows && solution.v[r][c]) links.push([r + 1, c]);
    for (const p of links) { const key = p.join(','); if (!seen.has(key)) { seen.add(key); q.push(p); } }
  }
  return seen.size === total;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 200; attempt++) {
    const rows = rng.range(4, 8), cols = rng.range(4, 8);
    const mask = Array.from({ length: rows }, () => Array(cols).fill(false));
    const start = [rng.int(rows), rng.int(cols)];
    mask[start[0]][start[1]] = true;
    const target = Math.max(1, Math.round(rows * cols * rng.float(0.15, 0.45)));
    let count = 1;
    while (count < target) {
      const options = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (mask[r][c]) continue;
        if (H.neighbors(r, c, rows, cols).some(([rr, cc]) => mask[rr][cc])) options.push([r, c]);
      }
      if (!options.length) break;
      const [r, c] = rng.pick(options);
      mask[r][c] = true;
      count++;
    }
    const solution = boundary(mask, rows, cols);
    if (!simpleLoop(solution, rows, cols)) continue;
    const clues = {};
    const density = rng.float(0.2, 0.65);
    let clueCount = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (!rng.bool(density)) continue;
      const value = solution.h[r][c] + solution.h[r + 1][c] + solution.v[r][c] + solution.v[r][c + 1];
      if (value > 3) continue;
      clues[`${r},${c}`] = value;
      clueCount++;
    }
    if (!clueCount) continue;
    return { instance: { rows, cols, clues }, solution };
  }
  throw new Error('could not construct a Slitherlink board');
}

module.exports = { ...base, generate };
