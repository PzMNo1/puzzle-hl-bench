'use strict';

// Generalization generator for Choco Banana. Chocolate regions are a random
// packing of separated rectangles (including larger and multiple blocks);
// the remaining banana regions are re-checked to be non-rectangular. This is
// a considerably wider distribution than the frozen one-block 4x4/5x5 task.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/chocobanana');
const H = require('../lib/helpers');

function packChocolate(rng, rows, cols) {
  const sol = H.zeros(rows, cols, 2);
  const candidates = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    for (let h = 1; r + h <= rows; h++) for (let w = 1; c + w <= cols; w++) {
      if (h * w > 8) continue;
      if (h > 3 || w > 3) continue;
      candidates.push({ r, c, h, w });
    }
  }
  const target = Math.round(rows * cols * rng.float(0.2, 0.48));
  let placed = 0;
  for (const rect of rng.shuffle(candidates)) {
    if (placed >= target) break;
    let ok = true;
    for (let r = rect.r; r < rect.r + rect.h && ok; r++) for (let c = rect.c; c < rect.c + rect.w && ok; c++) {
      if (sol[r][c] === 1) { ok = false; break; }
      for (const [rr, cc] of H.neighbors(r, c, rows, cols)) if (sol[rr][cc] === 1) { ok = false; break; }
    }
    if (!ok) continue;
    for (let r = rect.r; r < rect.r + rect.h; r++) for (let c = rect.c; c < rect.c + rect.w; c++) sol[r][c] = 1;
    placed += rect.h * rect.w;
  }
  return { sol, placed };
}

function validColor(sol, rows, cols) {
  if (!sol.flat().includes(1) || !sol.flat().includes(2)) return false;
  const choc = H.components(rows, cols, (r, c) => sol[r][c] === 1);
  for (const cells of choc) {
    const rs = cells.map(([r]) => r), cs = cells.map(([, c]) => c);
    const area = (Math.max(...rs) - Math.min(...rs) + 1) * (Math.max(...cs) - Math.min(...cs) + 1);
    if (cells.length !== area) return false;
  }
  const banana = H.components(rows, cols, (r, c) => sol[r][c] === 2);
  for (const cells of banana) {
    const rs = cells.map(([r]) => r), cs = cells.map(([, c]) => c);
    const area = (Math.max(...rs) - Math.min(...rs) + 1) * (Math.max(...cs) - Math.min(...cs) + 1);
    if (cells.length === area) return false;
  }
  for (let r = 0; r + 1 < rows; r++) for (let c = 0; c + 1 < cols; c++) {
    const s = sol[r][c] + sol[r + 1][c] + sol[r][c + 1] + sol[r + 1][c + 1];
    if (s === 5) return false; // three chocolate (1) and one banana (2)
  }
  return true;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 300; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const { sol } = packChocolate(rng, rows, cols);
    if (!validColor(sol, rows, cols)) continue;
    const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ type: 0, clue: null })));
    const regions = [
      ...H.components(rows, cols, (r, c) => sol[r][c] === 1),
      ...H.components(rows, cols, (r, c) => sol[r][c] === 2),
    ];
    let clued = 0;
    for (const cells of regions) {
      if (!rng.bool(rng.float(0.4, 0.85))) continue;
      const [r, c] = rng.pick(cells);
      grid[r][c].clue = cells.length;
      clued++;
    }
    if (!clued) {
      const cells = regions[0];
      const [r, c] = rng.pick(cells);
      grid[r][c].clue = cells.length;
    }
    return { instance: { rows, cols, grid }, solution: sol };
  }
  throw new Error('could not construct a Choco Banana board');
}

module.exports = { ...base, generate };
