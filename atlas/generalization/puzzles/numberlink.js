'use strict';

// Generalization generator for Numberlink. The frozen module used one fixed
// 4x4 layout. Here a random Hamiltonian path on 5x5..9x9 boards is split
// into random paths; optionally some paths are dropped so useAll is false.
// Clue pairs and direction grids are derived from the constructed paths.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/numberlink');
const H = require('../lib/helpers');

function makePath(rng, rows, cols) {
  const adjacent = Array.from({ length: rows * cols }, (_, i) => {
    const out = [];
    if (i >= cols) out.push(i - cols);
    if (i + cols < rows * cols) out.push(i + cols);
    if (i % cols > 0) out.push(i - 1);
    if (i % cols < cols - 1) out.push(i + 1);
    return out;
  });
  let path = [];
  for (let r = 0; r < rows; r++) {
    const row = Array.from({ length: cols }, (_, c) => r * cols + c);
    path.push(...(r % 2 ? row.reverse() : row));
  }
  for (let i = 0; i < path.length * 5; i++) {
    if (rng.bool()) path.reverse();
    const next = rng.pick(adjacent[path[0]].filter((cell) => cell !== path[1]));
    const pivot = path.indexOf(next);
    path = path.slice(0, pivot).reverse().concat(path.slice(pivot));
  }
  return path;
}

const dirTo = (a, b, cols) => {
  const dr = Math.floor(b / cols) - Math.floor(a / cols), dc = (b % cols) - (a % cols);
  return dr === -1 ? 'U' : dr === 1 ? 'D' : dc === -1 ? 'L' : 'R';
};

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const area = rows * cols;
    const path = makePath(rng, rows, cols);
    const k = rng.range(2, Math.floor(area / 3));
    const lengths = Array(k).fill(2);
    for (let extra = area - 2 * k; extra > 0; extra--) lengths[rng.int(k)]++;
    const segments = [];
    let pos = 0;
    for (const len of lengths) { segments.push(path.slice(pos, pos + len)); pos += len; }
    const useAll = rng.bool(0.5);
    let kept = segments;
    if (!useAll) {
      kept = segments.filter(() => rng.bool(0.75));
      if (!kept.length) kept = [rng.pick(segments)];
    }
    const solution = Array.from({ length: rows }, () => Array(cols).fill(''));
    const clues = {};
    let label = 1;
    for (const cells of kept) {
      const id = label++;
      for (let i = 0; i < cells.length; i++) {
        const r = Math.floor(cells[i] / cols), c = cells[i] % cols;
        solution[r][c] = i === cells.length - 1 ? '' : dirTo(cells[i], cells[i + 1], cols);
      }
      const a = cells[0], b = cells[cells.length - 1];
      clues[`${Math.floor(a / cols)},${a % cols}`] = id;
      clues[`${Math.floor(b / cols)},${b % cols}`] = id;
    }
    // The verifier reads the first endpoint as the source, so rebuild the
    // object with source-before-sink insertion order (already the case above).
    return { instance: { rows, cols, useAll, clues }, solution };
  }
  throw new Error('could not construct a Numberlink board');
}

module.exports = { ...base, generate };
