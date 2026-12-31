'use strict';

// Generalization generator for Yajilin. The frozen generator only used
// 5x5/5x6/6x5 boards and near-perimeter loops and filtered arrow directions
// by ray length; here loops are arbitrary cell loops on 5x5..9x9 boards and
// arrows may point in any direction (including zero-length or empty rays).

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/yajilin');
const H = require('../lib/helpers');

const DIRS = { u: [-1, 0], d: [1, 0], l: [0, -1], r: [0, 1] };

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const area = rows * cols;
    const maxCells = Math.max(8, Math.floor(area * rng.float(0.3, 0.72)));
    let path;
    try { path = H.cellLoop(rng, rows, cols, { minCells: 8, maxCells }); } catch { continue; }
    const loopSet = new Set(path.map(([r, c]) => r * cols + c));
    const free = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!loopSet.has(r * cols + c)) free.push([r, c]);
    if (free.length < 2) continue;
    const shaded = H.zeros(rows, cols, false);
    const target = Math.max(1, Math.min(free.length - 1, Math.round(free.length * rng.float(0.15, 0.45))));
    let shadedCount = 0;
    for (const [r, c] of rng.shuffle(free)) {
      if (shadedCount >= target) break;
      if (Object.values(DIRS).some(([dr, dc]) => shaded[r + dr]?.[c + dc])) continue;
      shaded[r][c] = true;
      shadedCount++;
    }
    if (!shadedCount) continue;
    const clues = {};
    let clueCount = 0;
    for (const [r, c] of free) {
      if (shaded[r][c]) continue;
      const dir = rng.pick(Object.keys(DIRS));
      const [dr, dc] = DIRS[dir];
      let val = 0;
      for (let y = r + dr, x = c + dc; y >= 0 && y < rows && x >= 0 && x < cols; y += dr, x += dc) if (shaded[y][x]) val++;
      clues[`${r},${c}`] = { val, dir };
      clueCount++;
    }
    if (!clueCount) continue;
    const { h, v } = H.loopEdges(path, rows, cols);
    return { instance: { rows, cols, clues }, solution: { shaded, h, v } };
  }
  throw new Error('could not construct a Yajilin board');
}

module.exports = { ...base, generate };
