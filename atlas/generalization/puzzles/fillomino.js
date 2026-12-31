'use strict';

// Generalization generator for Fillomino. Boards grow from 4x4/5x5 to
// 5x5..8x8, region sizes are no longer capped at seven cells, clues are
// sparser, and large (>9) regions are sometimes deliberately left unclued --
// the pattern the site solver used to handle only up to the largest given.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/fillomino');
const H = require('../lib/helpers');

function makeSolution(rng, rows, cols, maxRegion) {
  const cells = Array.from({ length: rows * cols }, (_, i) => i);
  const adjacent = cells.map((i) => {
    const out = [];
    if (i >= cols) out.push(i - cols);
    if (i < cells.length - cols) out.push(i + cols);
    if (i % cols > 0) out.push(i - 1);
    if (i % cols + 1 < cols) out.push(i + 1);
    return out;
  });
  const board = cells.map(() => 0);
  const order = rng.shuffle(cells);
  function fill() {
    const start = order.find((i) => board[i] === 0);
    if (start === undefined) return true;
    const region = [], frontier = new Set([start]);
    while (frontier.size && region.length < maxRegion) {
      const next = rng.pick([...frontier]);
      frontier.delete(next);
      region.push(next);
      for (const j of adjacent[next]) if (!board[j] && !region.includes(j)) frontier.add(j);
    }
    for (const size of rng.shuffle(region.map((_, i) => i + 1))) {
      const part = region.slice(0, size);
      if (part.some((i) => adjacent[i].some((j) => board[j] === size))) continue;
      for (const i of part) board[i] = size;
      if (fill()) return true;
      for (const i of part) board[i] = 0;
    }
    return false;
  }
  if (!fill()) return null;
  return Array.from({ length: rows }, (_, r) => board.slice(r * cols, (r + 1) * cols));
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(5, 8), cols = rng.range(5, 8);
    // Include board-scale regions. The verifier has no 13-cell ceiling.
    const maxRegion = rng.range(6, rows * cols);
    const solution = makeSolution(rng, rows, cols, maxRegion);
    if (!solution) continue;
    const hidden = H.zeros(rows, cols, false);
    const count = Math.round(rows * cols * rng.float(0.4, 0.8));
    for (const i of rng.shuffle(Array.from({ length: rows * cols }, (_, j) => j)).slice(0, count)) {
      hidden[Math.floor(i / cols)][i % cols] = true;
    }
    // Deliberately leave some large regions completely unclued.
    // Connected components of equal values.
    const seen = H.zeros(rows, cols, false);
    const regions = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (seen[r][c]) continue;
      const value = solution[r][c], cells = [[r, c]], q = [[r, c]];
      seen[r][c] = true;
      for (let i = 0; i < q.length; i++) {
        const [y, x] = q[i];
        for (const [yy, xx] of H.neighbors(y, x, rows, cols)) {
          if (!seen[yy][xx] && solution[yy][xx] === value) { seen[yy][xx] = true; q.push([yy, xx]); cells.push([yy, xx]); }
        }
      }
      regions.push(cells);
    }
    for (const cells of regions) {
      if (cells.length > 9 && rng.bool(0.8)) for (const [r, c] of cells) hidden[r][c] = true;
    }
    // Keep at least one given.
    if (hidden.flat().every(Boolean)) {
      const [r, c] = rng.pick(Array.from({ length: rows * cols }, (_, i) => [Math.floor(i / cols), i % cols]));
      hidden[r][c] = false;
    }
    const grid = solution.map((row, r) => row.map((value, c) => hidden[r][c]
      ? { type: 'empty', value: null }
      : { type: 'fixed', value }));
    return { instance: { rows, cols, grid }, solution };
  }
  throw new Error('could not construct a Fillomino board');
}

module.exports = { ...base, generate };
