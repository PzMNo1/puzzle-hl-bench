'use strict';

// Generalization generator for Tents. The frozen generator used 8x8/9x9
// boards and 10..13 tents. Here boards range 5x5..12x12, tent density and
// clue omission vary, and the same tent/tree pair constructor is used.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/tents');

const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(5, 12), cols = rng.range(5, 12);
    const solution = Array.from({ length: rows }, () => Array(cols).fill(0));
    const tents = [];
    const count = Math.max(1, Math.round(rows * cols * rng.float(0.1, 0.25)));
    const cells = Array.from({ length: rows * cols }, (_, i) => i);
    for (const i of rng.shuffle(cells)) {
      const r = Math.floor(i / cols), c = i % cols;
      if (solution[r][c] || tents.some(([y, x]) => Math.abs(r - y) <= 1 && Math.abs(c - x) <= 1)) continue;
      const free = directions.filter(([dr, dc]) => solution[r + dr]?.[c + dc] === 0);
      if (!free.length) continue;
      const [dr, dc] = rng.pick(free);
      solution[r][c] = 2;
      solution[r + dr][c + dc] = 1;
      tents.push([r, c]);
      if (tents.length === count) break;
    }
    if (!tents.length) continue;
    const grid = solution.map((row) => row.map((v) => (v === 1 ? 1 : 0)));
    const rowClues = Array(rows).fill(0), colClues = Array(cols).fill(0);
    for (const [r, c] of tents) { rowClues[r]++; colClues[c]++; }
    const omit = rng.float(0, 0.25);
    const rowOut = rowClues.map((v) => (rng.bool(omit) ? -1 : v));
    const colOut = colClues.map((v) => (rng.bool(omit) ? -1 : v));
    return { instance: { rows, cols, grid, rowClues: rowOut, colClues: colOut }, solution };
  }
  throw new Error('could not construct a Tents board');
}

module.exports = { ...base, generate };
