'use strict';

// Generalization generator for Yajisan-Kazusan. The frozen generator used
// 6x6/7x7 boards, a narrow shading/clue density and fixed each clue direction
// using only forward rays on shaded cells (to dodge a site pruning bug).
// Here boards are 5x5..9x9, densities vary, and arrows on shaded cells may
// point in any direction/value (they are ignored by the rules).

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/yajisankazusan');

const DIRECTIONS = { u: [-1, 0], d: [1, 0], l: [0, -1], r: [0, 1] };

function connectedWhite(grid, rows, cols) {
  const whites = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!grid[r][c]) whites.push([r, c]);
  if (!whites.length) return false;
  const seen = new Set([whites[0].join(',')]), q = [whites[0]];
  for (let i = 0; i < q.length; i++) {
    const [r, c] = q[i];
    for (const [dr, dc] of Object.values(DIRECTIONS)) {
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < rows && cc >= 0 && cc < cols && !grid[rr][cc] && !seen.has(`${rr},${cc}`)) {
        seen.add(`${rr},${cc}`);
        q.push([rr, cc]);
      }
    }
  }
  return seen.size === whites.length;
}

function countAlong(grid, rows, cols, r, c, dir) {
  const [dr, dc] = DIRECTIONS[dir];
  let n = 0;
  for (let y = r + dr, x = c + dc; y >= 0 && y < rows && x >= 0 && x < cols; y += dr, x += dc) n += grid[y][x];
  return n;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(5, 9), cols = rng.range(5, 9);
    const grid = Array.from({ length: rows }, () => Array(cols).fill(0));
    let remaining = Math.round(rows * cols * rng.float(0.15, 0.35));
    for (const [r, c] of rng.shuffle(Array.from({ length: rows * cols }, (_, i) => [Math.floor(i / cols), i % cols]))) {
      if (Object.values(DIRECTIONS).some(([dr, dc]) => grid[r + dr]?.[c + dc])) continue;
      grid[r][c] = 1;
      if (!connectedWhite(grid, rows, cols)) grid[r][c] = 0;
      else if (--remaining === 0) break;
    }
    const clueCount = Math.round(rows * cols * rng.float(0.2, 0.55));
    const clues = {};
    let whiteClues = 0;
    for (const [r, c] of rng.shuffle(Array.from({ length: rows * cols }, (_, i) => [Math.floor(i / cols), i % cols])).slice(0, clueCount)) {
      const dir = rng.pick(Object.keys(DIRECTIONS));
      let val;
      if (grid[r][c]) val = rng.int(rows + cols); // shaded arrows are ignored
      else { val = countAlong(grid, rows, cols, r, c, dir); whiteClues++; }
      clues[`${r},${c}`] = { val, dir };
    }
    if (!whiteClues) {
      const whites = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!grid[r][c]) whites.push([r, c]);
      const [r, c] = rng.pick(whites);
      const dir = rng.pick(Object.keys(DIRECTIONS));
      clues[`${r},${c}`] = { val: countAlong(grid, rows, cols, r, c, dir), dir };
    }
    return { instance: { rows, cols, clues }, solution: grid };
  }
  throw new Error('could not construct a Yajisan-Kazusan board');
}

module.exports = { ...base, generate };
