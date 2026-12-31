'use strict';

// Generalization generator for Masyu. The frozen module returned a fixed
// 4x4 loop. Here a random cell loop on 5x5..9x9 boards is built, and white
// circles (straight, with a turning neighbour) or black circles (turning,
// with both neighbours straight) are placed on eligible loop cells.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/masyu');
const H = require('../lib/helpers');

function analyse(path, rows, cols) {
  const info = new Map();
  for (let i = 0; i < path.length; i++) {
    const cur = path[i], prev = path[(i + path.length - 1) % path.length], next = path[(i + 1) % path.length];
    const ds = [H.directionBetween(cur, prev), H.directionBetween(cur, next)].sort().join('');
    info.set(cur[0] * cols + cur[1], {
      straight: ds === 'lr' || ds === 'du',
      dirs: [H.directionBetween(cur, prev), H.directionBetween(cur, next)],
      prev, next,
    });
  }
  return info;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 150; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const maxCells = Math.max(8, Math.floor(rows * cols * rng.float(0.4, 0.9)));
    let path;
    try { path = H.cellLoop(rng, rows, cols, { minCells: 8, maxCells }); } catch { continue; }
    const info = analyse(path, rows, cols);
    const white = [], black = [];
    for (const [r, c] of path) {
      const here = info.get(r * cols + c);
      const prev = info.get(here.prev[0] * cols + here.prev[1]);
      const next = info.get(here.next[0] * cols + here.next[1]);
      if (here.straight && (!prev.straight || !next.straight)) white.push([r, c]);
      if (!here.straight && prev.straight && next.straight) black.push([r, c]);
    }
    if (!white.length || !black.length) continue;
    const circles = {};
    const wd = rng.float(0.15, 0.45), bd = rng.float(0.15, 0.45);
    let w = 0, b = 0;
    for (const [r, c] of white) if (rng.bool(wd)) { circles[`${r},${c}`] = 'w'; w++; }
    for (const [r, c] of black) if (rng.bool(bd)) { circles[`${r},${c}`] = 'b'; b++; }
    if (!w && !b) continue;
    const { h, v } = H.loopEdges(path, rows, cols);
    return { instance: { rows, cols, circles }, solution: { h, v } };
  }
  throw new Error('could not construct a Masyu board');
}

module.exports = { ...base, generate };
