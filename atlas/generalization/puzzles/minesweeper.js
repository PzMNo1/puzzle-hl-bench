'use strict';

// Generalization generator for Minesweeper. The frozen generator used a
// 5x5 board with exactly four mines and three hidden safe cells. Here boards
// are 5x5..12x12, mine density and the fraction of unclued (hidden) safe
// cells vary, and any mine layout is allowed.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/minesweeper');

function countAround(grid, rows, cols, r, c) {
  let n = 0;
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && rr < rows && cc >= 0 && cc < cols && grid[rr][cc]) n++;
  }
  return n;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(5, 12), cols = rng.range(5, 12);
    const cells = Array.from({ length: rows * cols }, (_, i) => i);
    const mineCount = Math.max(1, Math.round(rows * cols * rng.float(0.08, 0.22)));
    const mineCells = new Set(rng.shuffle(cells).slice(0, mineCount));
    const solution = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => mineCells.has(r * cols + c)));
    const safe = cells.filter((i) => !mineCells.has(i));
    const hiddenFraction = rng.float(0, 0.25);
    const clues = {};
    for (const i of safe) {
      if (rng.bool(hiddenFraction)) continue;
      const r = Math.floor(i / cols), c = i % cols;
      clues[`${r},${c}`] = countAround(solution, rows, cols, r, c);
    }
    if (!Object.keys(clues).length) {
      const [r, c] = [Math.floor(safe[0] / cols), safe[0] % cols];
      clues[`${r},${c}`] = countAround(solution, rows, cols, r, c);
    }
    return { instance: { rows, cols, clues }, solution };
  }
  throw new Error('could not construct a Minesweeper board');
}

module.exports = { ...base, generate };
