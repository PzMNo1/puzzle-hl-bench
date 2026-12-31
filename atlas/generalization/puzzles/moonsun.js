'use strict';

// Generalization generator for MoonSun. The frozen instance was a fixed 4x4
// loop with one horizontal room split and two symbols. Here a random loop
// and random regions (each seeded at a loop cell) are generated on 5x5..9x9
// boards. Each room has symbols of one type on the loop and optionally
// distractors of the other type off the loop.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/moonsun');
const H = require('../lib/helpers');

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 120; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const area = rows * cols;
    const maxCells = Math.max(8, Math.floor(area * rng.float(0.35, 0.85)));
    let path;
    try { path = H.cellLoop(rng, rows, cols, { minCells: 8, maxCells }); } catch { continue; }
    const loopSet = new Set(path.map(([r, c]) => r * cols + c));
    const k = rng.range(2, Math.max(2, Math.min(path.length, Math.floor(area / 5))));
    const seedCells = rng.shuffle(path).slice(0, k).map(([r, c]) => [r * cols + c]);
    const { owner, groups } = H.growRegions(rng, rows, cols, seedCells);
    const { hBorders, vBorders } = H.bordersBelow(owner, rows, cols);
    const symbols = {};
    for (let g = 0; g < groups.length; g++) {
      const onLoop = [], offLoop = [];
      for (const cell of groups[g]) {
        const r = Math.floor(cell / cols), c = cell % cols;
        (loopSet.has(cell) ? onLoop : offLoop).push([r, c]);
      }
      if (!onLoop.length) continue;
      const type = rng.bool() ? 'moon' : 'sun';
      const other = type === 'moon' ? 'sun' : 'moon';
      for (const [r, c] of onLoop) if (rng.bool(0.8)) symbols[`${r},${c}`] = type;
      // Ensure the room has at least one loop symbol of its chosen type.
      if (!onLoop.some(([r, c]) => symbols[`${r},${c}`] === type)) {
        const [r, c] = rng.pick(onLoop);
        symbols[`${r},${c}`] = type;
      }
      for (const [r, c] of offLoop) if (rng.bool(0.1)) symbols[`${r},${c}`] = other;
    }
    const { h, v } = H.loopEdges(path, rows, cols);
    return { instance: { rows, cols, hBorders, vBorders, symbols }, solution: { h, v } };
  }
  throw new Error('could not construct a MoonSun board');
}

module.exports = { ...base, generate };
