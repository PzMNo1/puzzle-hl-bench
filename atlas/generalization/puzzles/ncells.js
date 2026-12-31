'use strict';

// Generalization generator for Ncells. The frozen module returned a fixed
// 3x3 (via shadowed duplicate generators). Here regions are equal-size
// connected segments of a random Hamiltonian path, so region shapes vary and
// boards span 5x5..9x9. Every region receives a clue. This construction is
// restricted to path-shaped regions; see AUDIT.md.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/ncells');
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

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const k = rng.pick([3, 4, 5, 6]);
    if ((rows * cols) % k !== 0) continue;
    const path = makePath(rng, rows, cols);
    const owner = Array(rows * cols).fill(-1);
    for (let i = 0; i < path.length; i++) owner[path[i]] = Math.floor(i / k);
    const hB = Array.from({ length: rows - 1 }, () => Array(cols).fill(false));
    const vB = Array.from({ length: rows }, () => Array(cols - 1).fill(false));
    for (let r = 0; r + 1 < rows; r++) for (let c = 0; c < cols; c++) hB[r][c] = owner[r * cols + c] !== owner[(r + 1) * cols + c];
    for (let r = 0; r < rows; r++) for (let c = 0; c + 1 < cols; c++) vB[r][c] = owner[r * cols + c] !== owner[r * cols + c + 1];
    const clues = {};
    const regions = Array.from({ length: rows * cols / k }, () => []);
    for (let i = 0; i < rows * cols; i++) regions[owner[i]].push(i);
    for (const cells of regions) {
      const cell = rng.pick(cells);
      const r = Math.floor(cell / cols), c = cell % cols;
      let different = 0;
      for (const [rr, cc] of H.neighbors(r, c, rows, cols)) if (owner[rr * cols + cc] !== owner[cell]) different++;
      clues[`${r},${c}`] = different;
    }
    return { instance: { rows, cols, regionSize: k, clues }, solution: { hB, vB } };
  }
  throw new Error('could not construct an Ncells board');
}

module.exports = { ...base, generate };
