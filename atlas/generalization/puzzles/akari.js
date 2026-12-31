'use strict';

// Generalization generator for Akari. The frozen generator used a fixed 8x8
// checkerboard of walls/floors and bulbs on one colour class. Here boards are
// 5x5..10x10, walls are random, and bulbs are placed greedily without seeing
// each other; any unlit floor is then made a wall (unlit cells are not on any
// bulb's line of sight, so this cannot change what is lit). Numbered walls
// are a random subset; every wall gets a clue entry.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/akari');

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 120; attempt++) {
    const n = rng.range(5, 10);
    const wall = Array.from({ length: n }, () => Array.from({ length: n }, () => rng.bool(rng.float(0.08, 0.3))));
    const bulbs = Array.from({ length: n }, () => Array(n).fill(0));
    const cells = Array.from({ length: n * n }, (_, i) => [Math.floor(i / n), i % n]);
    const bulbP = rng.float(0.2, 0.5);
    for (const [r, c] of rng.shuffle(cells)) {
      if (wall[r][c] || !rng.bool(bulbP)) continue;
      let sees = false;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        let y = r + dr, x = c + dc;
        while (y >= 0 && y < n && x >= 0 && x < n && !wall[y][x]) {
          if (bulbs[y][x]) { sees = true; break; }
          y += dr; x += dc;
        }
        if (sees) break;
      }
      if (!sees) bulbs[r][c] = 1;
    }
    const lit = Array.from({ length: n }, () => Array(n).fill(false));
    let bulbCount = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (bulbs[r][c]) {
      bulbCount++;
      lit[r][c] = true;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        let y = r + dr, x = c + dc;
        while (y >= 0 && y < n && x >= 0 && x < n && !wall[y][x]) { lit[y][x] = true; y += dr; x += dc; }
      }
    }
    if (!bulbCount) continue;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!wall[r][c] && !lit[r][c]) wall[r][c] = true;
    const walls = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (wall[r][c]) walls.push([r, c]);
    const clues = {};
    for (const [r, c] of walls) {
      let adjacent = 0;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (bulbs[r + dr]?.[c + dc]) adjacent++;
      clues[`${r},${c}`] = rng.bool(0.55) ? String(adjacent) : 'wall';
    }
    return { instance: { size: n, clues }, solution: bulbs };
  }
  throw new Error('could not construct an Akari board');
}

module.exports = { ...base, generate };
