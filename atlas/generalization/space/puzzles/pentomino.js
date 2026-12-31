'use strict';

// Seeded full-tiling construction followed by 0..10 fixed-piece clues.
// This is an independent randomized packing search. It never calls the
// benchmark solver, its exactCover helper, its generator, or its templates.
// Node-count bounds keep construction deterministic across host speeds.
const base = require('../../../puzzles/pentomino');
const { makeRng } = require('../../../lib/rng');
const IDS = ['F', 'I', 'L', 'P', 'N', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];
const SHAPES = [
  [[1, 0], [0, 1], [1, 1], [1, 2], [2, 2]],
  [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
  [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],
  [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],
  [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3]],
  [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]],
  [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]],
  [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]],
  [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]],
  [[0, 0], [0, 1], [0, 2], [0, 3], [1, 1]],
  [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]],
];
function normalized(points) {
  const x = Math.min(...points.map(p => p[0])), y = Math.min(...points.map(p => p[1]));
  return points.map(p => [p[0] - x, p[1] - y]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}
// Variant numbers are part of the unchanged verifier's placement contract.
function variants(points) {
  const found = new Map();
  for (const reflection of [1, -1]) {
    let shape = normalized(points.map(([x, y]) => [reflection * x, y]));
    for (let r = 0; r < 4; r++) {
      const key = JSON.stringify(shape);
      if (!found.has(key)) found.set(key, shape);
      shape = normalized(shape.map(([x, y]) => [y, -x]));
    }
  }
  return [...found.values()];
}
const BY_CELL = Array.from({ length: 60 }, () => []);
for (let piece = 0; piece < IDS.length; piece++) {
  variants(SHAPES[piece]).forEach((shape, variant) => {
    const width = Math.max(...shape.map(p => p[0])) + 1, height = Math.max(...shape.map(p => p[1])) + 1;
    for (let row = 0; row <= 6 - height; row++) for (let col = 0; col <= 10 - width; col++) {
      const cells = shape.map(([x, y]) => 10 * (row + y) + col + x);
      const placement = { piece, pieceId: IDS[piece], variant, row, col, cells };
      for (const cell of cells) BY_CELL[cell].push(placement);
    }
  });
}
const NEIGHBORS = Array.from({ length: 60 }, (_, cell) => {
  const out = [], row = Math.floor(cell / 10), col = cell % 10;
  if (row) out.push(cell - 10);
  if (row < 5) out.push(cell + 10);
  if (col) out.push(cell - 1);
  if (col < 9) out.push(cell + 1);
  return out;
});
function construct(rng) {
  const board = new Uint8Array(60);
  const order = BY_CELL.map(list => rng.shuffle(list));
  const chosen = [];
  let nodes = 0;
  function componentsHaveValidArea() {
    const seen = new Uint8Array(60);
    for (let cell = 0; cell < 60; cell++) {
      if (board[cell] || seen[cell]) continue;
      const queue = [cell];
      seen[cell] = 1;
      for (let i = 0; i < queue.length; i++) for (const neighbor of NEIGHBORS[queue[i]]) {
        if (!board[neighbor] && !seen[neighbor]) { seen[neighbor] = 1; queue.push(neighbor); }
      }
      if (queue.length % 5) return false;
    }
    return true;
  }
  function place(used) {
    if (++nodes > 1000000) return false;
    if (used === 4095) return true;
    let cell = 0;
    while (board[cell]) cell++;
    for (const p of order[cell]) {
      const bit = 1 << p.piece;
      if ((used & bit) || p.cells.some(c => board[c])) continue;
      for (const c of p.cells) board[c] = 1;
      chosen.push(p);
      if (componentsHaveValidArea() && place(used | bit)) return true;
      chosen.pop();
      for (const c of p.cells) board[c] = 0;
      if (nodes > 1000000) return false;
    }
    return false;
  }
  return place(0) ? chosen : null;
}
function publicPlacement(p) {
  return { pieceId: p.pieceId, variant: p.variant, row: p.row, col: p.col, cells: p.cells.slice() };
}
function generate(seed) {
  const rng = makeRng(seed);
  let full;
  for (let attempt = 0; attempt < 32 && !full; attempt++) full = construct(rng);
  if (!full) throw new Error('generate: randomized tiling construction exhausted its node budget');
  const fixedCount = rng.range(0, 10);
  const fixed = rng.shuffle(full).slice(0, fixedCount).map(publicPlacement);
  return { instance: { rows: 6, cols: 10, fixed }, solution: full.map(publicPlacement) };
}
module.exports = { ...base, generate };
