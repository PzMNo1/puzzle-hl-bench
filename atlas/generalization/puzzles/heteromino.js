'use strict';

// Generalization generator for Heteromino. The frozen task offered two fixed
// 3x4 solutions. Here the board size is random, a random set of cells is
// black, and the remaining cells are tiled by a randomized exact-cover
// search. Pieces are anchored at the first uncovered cell, so all six
// oriented tromino shapes are available. The search rejects a placement when
// it would put the same oriented shape next to an already placed piece.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/heteromino');

// Each shape is anchored at its topmost-leftmost cell, which is the first
// uncovered cell of the row-major scan.
const SHAPES = [
  { type: '-', cells: [[0, 0], [0, 1], [0, 2]] },
  { type: 'I', cells: [[0, 0], [1, 0], [2, 0]] },
  { type: 'r', cells: [[0, 0], [0, 1], [1, 0]] },
  { type: '7', cells: [[0, 0], [0, 1], [1, 1]] },
  { type: 'L', cells: [[0, 0], [1, 0], [1, 1]] },
  { type: 'J', cells: [[0, 0], [1, -1], [1, 0]] },
];

function tryTile(rng, rows, cols, black, budget) {
  const N = rows * cols;
  const board = new Int16Array(N).fill(-1); // -1 white, -2 black, >=0 piece id
  for (let p = 0; p < N; p++) if (black[p]) board[p] = -2;
  const typeOf = [];
  let nextId = 0;
  let nodes = 0;

  function firstWhite() {
    for (let p = 0; p < N; p++) if (board[p] === -1) return p;
    return -1;
  }
  function compatible(r, c, type) {
    for (const [rr, cc] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
      if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue;
      const q = rr * cols + cc, id = board[q];
      if (id >= 0 && typeOf[id] === type) return false;
    }
    return true;
  }
  function rec() {
    if (++nodes > budget) throw new Error('budget');
    const p = firstWhite();
    if (p < 0) return true;
    const r = Math.floor(p / cols), c = p % cols;
    for (const shape of rng.shuffle(SHAPES)) {
      const cells = [];
      let ok = true;
      for (const [dr, dc] of shape.cells) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || rr >= rows || cc < 0 || cc >= cols || board[rr * cols + cc] !== -1) { ok = false; break; }
        cells.push(rr * cols + cc);
      }
      if (!ok) continue;
      let adjOk = true;
      for (const q of cells) {
        const qr = Math.floor(q / cols), qc = q % cols;
        if (!compatible(qr, qc, shape.type)) { adjOk = false; break; }
      }
      if (!adjOk) continue;
      const id = nextId++;
      typeOf[id] = shape.type;
      for (const q of cells) board[q] = id;
      if (rec()) return true;
      for (const q of cells) board[q] = -1;
      typeOf.pop();
      nextId--;
    }
    return false;
  }
  try {
    if (!rec()) return null;
  } catch (error) {
    if (error.message === 'budget') return null;
    throw error;
  }
  return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => board[r * cols + c]));
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 100; attempt++) {
    const rows = rng.range(4, 7), cols = rng.range(4, 7);
    const area = rows * cols;
    if (area < 6) continue;
    let blackCount = rng.int(Math.floor(area * 0.25) + 1);
    while ((area - blackCount) % 3 !== 0 && blackCount < area - 6) blackCount++;
    if ((area - blackCount) % 3 !== 0 || area - blackCount < 6) continue;
    const cells = rng.shuffle(Array.from({ length: area }, (_, i) => i));
    const black = new Uint8Array(area);
    for (const p of cells.slice(0, blackCount)) black[p] = 1;
    const solution = tryTile(rng, rows, cols, black, 80000);
    if (!solution) continue;
    const grid = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => black[r * cols + c] ? 1 : 0));
    const clean = solution.map((row) => row.map((v) => (v === -2 ? -1 : v)));
    return { instance: { rows, cols, grid }, solution: clean };
  }
  throw new Error('could not construct a Heteromino board');
}

module.exports = { ...base, generate };
