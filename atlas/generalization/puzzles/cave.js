'use strict';

// Generalization generator for Cave. The frozen task used a fully clued 2x2
// or 3x3 square on 4x4 boards. Here the cave is a random connected shape on
// 5x5..9x9 boards, wall cells are a connected region that reaches the edge,
// and only a random subset of cave cells carries a visible-count clue.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/cave');
const H = require('../lib/helpers');

function growFrom(rng, rows, cols, seeds, target) {
  const inSet = H.zeros(rows, cols, false);
  const q = seeds.slice();
  for (const [r, c] of q) inSet[r][c] = true;
  let count = q.length;
  const frontier = new Set(q.map(([r, c]) => r * cols + c));
  while (count < target) {
    const options = [];
    for (const cell of frontier) {
      const r = Math.floor(cell / cols), c = cell % cols;
      for (const [rr, cc] of H.neighbors(r, c, rows, cols)) {
        if (!inSet[rr][cc]) options.push([rr, cc]);
      }
    }
    if (!options.length) break;
    const [r, c] = rng.pick(options);
    inSet[r][c] = true;
    q.push([r, c]);
    count++;
    frontier.add(r * cols + c);
    // Drop frontier entries that no longer have empty neighbours cheaply by
    // rebuilding it now and then; the set stays small enough for these boards.
  }
  return inSet;
}

function makeCave(rng, rows, cols) {
  for (let attempt = 0; attempt < 300; attempt++) {
    const wallCount = Math.round(rows * cols * rng.float(0.25, 0.6));
    const border = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (r === 0 || c === 0 || r === rows - 1 || c === cols - 1) border.push([r, c]);
    const walls = growFrom(rng, rows, cols, [rng.pick(border)], wallCount);
    const wallCells = [], caveCells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) (walls[r][c] ? wallCells : caveCells).push([r, c]);
    if (!caveCells.length || !wallCells.length) continue;
    if (!H.isConnected(wallCells, rows, cols)) continue;
    if (!H.isConnected(caveCells, rows, cols)) continue;
    return { walls, cave: caveCells };
  }
  throw new Error('could not construct a Cave board');
}

function visible(cave, rows, cols, r, c) {
  let n = 1;
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    let y = r + dr, x = c + dc;
    while (y >= 0 && y < rows && x >= 0 && x < cols && cave[y][x]) { n++; y += dr; x += dc; }
  }
  return n;
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(5, 9), cols = rng.range(5, 9);
  const { cave } = makeCave(rng, rows, cols);
  const mask = H.zeros(rows, cols, false);
  for (const [r, c] of cave) mask[r][c] = true;
  const solution = mask.map((row) => row.map((v) => (v ? 1 : 0)));
  const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ type: 0, clue: null })));
  const density = rng.float(0.25, 1);
  let clues = 0;
  for (const [r, c] of cave) {
    if (!rng.bool(density)) continue;
    grid[r][c].clue = visible(mask, rows, cols, r, c);
    clues++;
  }
  if (!clues) {
    const [r, c] = rng.pick(cave);
    grid[r][c].clue = visible(mask, rows, cols, r, c);
  }
  return { instance: { rows, cols, grid }, solution };
}

module.exports = { ...base, generate };
