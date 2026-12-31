'use strict';

// Generalization generator for Norinori. The frozen module had a 3x3 board
// and (via shadowed duplicate functions) effectively returned a constant.
// Here a random set of separated dominoes seeds a random connected room
// partition; each room contains exactly its domino, so each room has two
// shaded cells and every shaded cell has exactly one shaded neighbour.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/norinori');
const H = require('../lib/helpers');

function placeDominoes(rng, rows, cols, target) {
  const used = H.zeros(rows, cols, false);
  const dominoes = [];
  const candidates = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (c + 1 < cols) candidates.push([[r, c], [r, c + 1]]);
    if (r + 1 < rows) candidates.push([[r, c], [r + 1, c]]);
  }
  for (const pair of rng.shuffle(candidates)) {
    if (dominoes.length >= target) break;
    if (pair.some(([r, c]) => used[r][c])) continue;
    let ok = true;
    for (const [r, c] of pair) {
      for (const [rr, cc] of H.neighbors(r, c, rows, cols)) {
        if (used[rr][cc]) { ok = false; break; }
      }
      if (!ok) break;
    }
    if (!ok) continue;
    for (const [r, c] of pair) used[r][c] = true;
    dominoes.push(pair);
  }
  return dominoes;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const target = Math.max(3, rng.range(3, Math.max(3, Math.floor(rows * cols / 7))));
    const dominoes = placeDominoes(rng, rows, cols, target);
    if (dominoes.length < 3) continue;
    const seeds = dominoes.map((pair) => pair.map(([r, c]) => r * cols + c));
    const { owner, groups } = H.growRegions(rng, rows, cols, seeds);
    if (groups.some((cells) => !H.isConnected(cells.map((i) => [Math.floor(i / cols), i % cols]), rows, cols))) continue;
    const { hBorders, vBorders } = H.bordersBelow(owner, rows, cols);
    const solution = H.zeros(rows, cols, false);
    for (const pair of dominoes) for (const [r, c] of pair) solution[r][c] = true;
    return { instance: { rows, cols, hBorders, vBorders }, solution };
  }
  throw new Error('could not construct a Norinori board');
}

module.exports = { ...base, generate };
