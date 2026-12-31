'use strict';

// Generalization generator for Aqre. The frozen task used one fixed 8x8
// pattern with a single whole-board clue. Here a connected black set is grown
// at random from a single cell: a cell may be added only when it does not
// complete a run of four black cells, and growth continues until every
// horizontal and vertical window of four cells contains a black cell (so no
// run of four white cells exists either). The result is a valid Aqre
// solution with all black cells connected. Regions are a random guillotine
// partition, each region gets its exact black-count clue; a few black cells
// may also be pre-filled.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/aqre');
const H = require('../lib/helpers');

function windowsOf(rows, cols) {
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c + 3 < cols; c++) out.push([r * cols + c, r * cols + c + 1, r * cols + c + 2, r * cols + c + 3]);
  for (let c = 0; c < cols; c++) for (let r = 0; r + 3 < rows; r++) out.push([r * cols + c, (r + 1) * cols + c, (r + 2) * cols + c, (r + 3) * cols + c]);
  return out;
}

function growBlack(rng, rows, cols) {
  const N = rows * cols;
  const black = new Uint8Array(N);
  const windows = windowsOf(rows, cols);
  const start = rng.int(N);
  black[start] = 1;

  function canAdd(p) {
    const r = Math.floor(p / cols), c = p % cols;
    if (c >= 3 && black[p - 1] && black[p - 2] && black[p - 3]) return false;
    if (c + 3 < cols && black[p + 1] && black[p + 2] && black[p + 3]) return false;
    if (c >= 2 && c + 1 < cols && black[p - 1] && black[p - 2] && black[p + 1]) return false;
    if (c >= 1 && c + 2 < cols && black[p - 1] && black[p + 1] && black[p + 2]) return false;
    if (r >= 3 && black[p - cols] && black[p - 2 * cols] && black[p - 3 * cols]) return false;
    if (r + 3 < rows && black[p + cols] && black[p + 2 * cols] && black[p + 3 * cols]) return false;
    if (r >= 2 && r + 1 < rows && black[p - cols] && black[p - 2 * cols] && black[p + cols]) return false;
    if (r >= 1 && r + 2 < rows && black[p - cols] && black[p + cols] && black[p + 2 * cols]) return false;
    return true;
  }

  for (let guard = 0; guard < N * N; guard++) {
    const uncovered = [];
    for (const w of windows) if (!w.some((p) => black[p])) uncovered.push(w);
    if (!uncovered.length) return black;
    const frontier = new Set();
    for (let p = 0; p < N; p++) {
      if (!black[p]) continue;
      const r = Math.floor(p / cols), c = p % cols;
      for (const [rr, cc] of H.neighbors(r, c, rows, cols)) {
        const q = rr * cols + cc;
        if (!black[q]) frontier.add(q);
      }
    }
    const options = [];
    for (const p of frontier) {
      if (!canAdd(p)) continue;
      let covers = 0;
      for (const w of uncovered) if (w.includes(p)) covers++;
      options.push({ p, covers });
    }
    if (!options.length) return null;
    const covering = options.filter((o) => o.covers > 0);
    const pool = covering.length ? covering : options;
    const choice = pool[rng.weighted(pool.map((o) => o.covers + 0.25))];
    black[choice.p] = 1;
  }
  return null;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 120; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const blackFlat = growBlack(rng, rows, cols);
    if (!blackFlat) continue;
    const solution = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => blackFlat[r * cols + c]));
    const boxes = H.splitRectangles(rng, rows, cols, rng.range(3, 7));
    const owner = H.ownerFromRects(boxes, rows, cols);
    const groups = boxes.map(() => []);
    for (let p = 0; p < rows * cols; p++) groups[owner[p]].push(p);
    const edgeIds = H.edgeObjectRight(owner, rows, cols);

    const clues = {};
    const clueCells = new Set();
    const blackCells = [];
    for (let p = 0; p < rows * cols; p++) if (blackFlat[p]) blackCells.push(p);
    for (let ri = 0; ri < groups.length; ri++) {
      const cells = groups[ri];
      let count = 0;
      for (const p of cells) count += blackFlat[p];
      const cell = rng.pick(cells);
      clues[`${Math.floor(cell / cols)},${cell % cols}`] = count;
      clueCells.add(cell);
    }

    const gridState = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ type: 'empty' })));
    const candidates = rng.shuffle(blackCells.filter((p) => !clueCells.has(p)));
    const prefill = Math.min(candidates.length, rng.int(4));
    for (const p of candidates.slice(0, prefill)) gridState[Math.floor(p / cols)][p % cols] = { type: 'black' };

    return { instance: { rows, cols, clues, edgeIds, gridState }, solution };
  }
  throw new Error('could not construct an Aqre board');
}

module.exports = { ...base, generate };
