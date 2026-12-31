'use strict';

// Generalization generator for Statue Park. The frozen task placed the same
// five tetrominoes in fixed locations, marked every piece cell as a black
// clue, and gave seven white clues. Here the board size, orientation and
// placement of every piece are random, pieces are required not to touch
// orthogonally, and only a random subset of occupied cells is given as black
// clues and a random subset of empty cells as white clues. The remaining
// empty cells must stay connected.
//
// Placement uses a randomized min-domain greedy packing: at each step the
// piece with the fewest legal positions is chosen and a random legal
// position is placed; restarts supply the backtracking. Pentomino boards are
// larger because a valid no-touch packing of all twelve pentominoes with a
// connected empty area needs noticeable empty space.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/statuepark');
const H = require('../lib/helpers');

const TETROMINOES = [
  [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 0], [0, 1], [1, 1], [1, 2]],
];
const PENTOMINOES = [
  [[1, 0], [1, 1], [0, 1], [0, 2], [2, 1]], [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]],
  [[0, 0], [0, 1], [1, 0], [1, 1], [0, 2]], [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3]], [[0, 0], [0, 1], [0, 2], [1, 1], [2, 1]],
  [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2]], [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]],
  [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1]], [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]],
];

function normalize(cells) {
  const mr = Math.min(...cells.map(([r]) => r)), mc = Math.min(...cells.map(([, c]) => c));
  return cells.map(([r, c]) => [r - mr, c - mc]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

function variants(points) {
  const out = new Map();
  let cur = points;
  for (let i = 0; i < 4; i++) {
    for (const flip of [false, true]) {
      const cells = normalize(cur.map(([r, c]) => [r, flip ? -c : c]));
      out.set(JSON.stringify(cells), cells);
    }
    cur = cur.map(([r, c]) => [c, -r]);
  }
  return [...out.values()];
}

function placementsFor(baseShape, rows, cols) {
  const out = [];
  for (const shape of variants(baseShape)) {
    const h = Math.max(...shape.map(([r]) => r)) + 1;
    const w = Math.max(...shape.map(([, c]) => c)) + 1;
    for (let r = 0; r + h <= rows; r++) for (let c = 0; c + w <= cols; c++) {
      const cells = shape.map(([y, x]) => (r + y) * cols + (c + x));
      const own = new Set(cells);
      const touch = new Set();
      for (const p of cells) {
        const pr = Math.floor(p / cols), pc = p % cols;
        for (const [rr, cc] of H.neighbors(pr, pc, rows, cols)) {
          const q = rr * cols + cc;
          if (!own.has(q)) touch.add(q);
        }
      }
      out.push({ cells, touch: [...touch] });
    }
  }
  return out;
}

function emptyConnected(board, rows, cols) {
  const N = rows * cols;
  let start = -1;
  for (let i = 0; i < N; i++) if (board[i] < 0) { start = i; break; }
  if (start < 0) return true;
  const seen = new Set([start]), q = [start];
  for (let i = 0; i < q.length; i++) {
    const p = q[i], r = Math.floor(p / cols), c = p % cols;
    for (const [rr, cc] of H.neighbors(r, c, rows, cols)) {
      const np = rr * cols + cc;
      if (board[np] < 0 && !seen.has(np)) { seen.add(np); q.push(np); }
    }
  }
  for (let i = 0; i < N; i++) if (board[i] < 0 && !seen.has(i)) return false;
  return true;
}

function tryPlace(rng, rows, cols, shapeSet, restarts) {
  const bases = shapeSet === 'Tetrominoes' ? TETROMINOES : PENTOMINOES;
  const placements = bases.map((shape) => rng.shuffle(placementsFor(shape, rows, cols)));
  const N = rows * cols;
  for (let attempt = 0; attempt < restarts; attempt++) {
    const board = new Int16Array(N).fill(-1);
    let remaining = bases.map((_, id) => id);
    let ok = true;
    while (remaining.length) {
      let best = null;
      for (const id of remaining) {
        const list = placements[id].filter((pl) =>
          !pl.cells.some((p) => board[p] !== -1) && !pl.touch.some((p) => board[p] !== -1));
        if (!list.length) { ok = false; break; }
        if (!best || list.length < best.list.length) best = { id, list };
      }
      if (!ok) break;
      const pl = best.list[rng.int(best.list.length)];
      for (const p of pl.cells) board[p] = best.id;
      remaining = remaining.filter((id) => id !== best.id);
    }
    if (ok && emptyConnected(board, rows, cols)) {
      return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => board[r * cols + c]));
    }
  }
  return null;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 60; attempt++) {
    const pentominoes = rng.bool(0.3);
    const shapeSet = pentominoes ? 'Pentominoes' : 'Tetrominoes';
    let rows = pentominoes ? rng.range(13, 14) : rng.range(6, 8);
    let cols = pentominoes ? rng.range(13, 14) : rng.range(7, 9);
    if (rng.bool(0.5)) [rows, cols] = [cols, rows];
    const solution = tryPlace(rng, rows, cols, shapeSet, pentominoes ? 600 : 4000);
    if (!solution) continue;

    const occupied = [], empty = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) (solution[r][c] >= 0 ? occupied : empty).push([r, c]);
    if (!occupied.length) continue;

    const grid = Array.from({ length: rows }, () => Array(cols).fill(0));
    const blackP = rng.float(0.15, 0.6);
    const whiteP = rng.float(0.05, 0.24);
    for (const [r, c] of occupied) if (rng.bool(blackP)) grid[r][c] = 1;
    for (const [r, c] of empty) if (rng.bool(whiteP)) grid[r][c] = 2;
    if (!grid.some((row) => row.includes(1))) { const [r, c] = rng.pick(occupied); grid[r][c] = 1; }
    if (!grid.some((row) => row.includes(2))) { const [r, c] = rng.pick(empty); grid[r][c] = 2; }
    return { instance: { rows, cols, grid, shapeSet }, solution };
  }
  throw new Error('could not construct a Statue Park board');
}

module.exports = { ...base, generate };
