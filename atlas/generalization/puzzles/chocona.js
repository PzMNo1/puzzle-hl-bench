'use strict';

// Generalization generator for Chocona. It constructs a random room
// partition and random shaded rectangles (including solid 2x2 blocks, which
// the frozen generator avoided). Clues are optional per room. No solver is
// consulted while constructing an instance.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/chocona');
const H = require('../lib/helpers');

function shadedRectangles(rng, rows, cols) {
  const sol = H.zeros(rows, cols, 0);
  const candidates = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    for (let h = 1; r + h <= rows; h++) for (let w = 1; c + w <= cols; w++) {
      if (h * w > 12) continue;
      if (h === 1 && w === 1 && rng.bool(0.5)) continue;
      candidates.push({ r, c, h, w });
    }
  }
  const target = Math.round(rows * cols * rng.float(0.22, 0.48));
  let count = 0;
  for (const rect of rng.shuffle(candidates)) {
    if (count >= target) break;
    let ok = true;
    for (let r = rect.r; r < rect.r + rect.h && ok; r++) for (let c = rect.c; c < rect.c + rect.w && ok; c++) {
      if (sol[r][c]) { ok = false; break; }
      for (const [rr, cc] of H.neighbors(r, c, rows, cols)) {
        if (sol[rr][cc]) { ok = false; break; }
      }
    }
    if (!ok) continue;
    for (let r = rect.r; r < rect.r + rect.h; r++) for (let c = rect.c; c < rect.c + rect.w; c++) sol[r][c] = 1;
    count += rect.h * rect.w;
  }
  return { solution: sol, count };
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(5, 9), cols = rng.range(5, 9);
  const { solution, count } = shadedRectangles(rng, rows, cols);
  if (!count) return generate(seed + 1000003); // deterministic retry with another seed
  const rooms = H.splitRectangles(rng, rows, cols, rng.range(4, Math.min(12, Math.floor(rows * cols / 4))));
  const owner = H.ownerFromRects(rooms, rows, cols);
  const edgeState = H.edgeObjectRight(owner, rows, cols);
  const grid = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ clue: null })));
  const roomCells = new Map();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const id = owner[r * cols + c];
    if (!roomCells.has(id)) roomCells.set(id, []);
    roomCells.get(id).push([r, c]);
  }
  const density = rng.float(0.55, 1);
  for (const cells of roomCells.values()) {
    if (!rng.bool(density)) continue;
    const [r, c] = rng.pick(cells);
    grid[r][c].clue = cells.reduce((n, [y, x]) => n + solution[y][x], 0);
  }
  // Guarantee at least one clue.
  if (!grid.flat().some((cell) => cell.clue !== null)) {
    const [r, c] = rng.pick(rooms.length ? rooms[0] ? [[rooms[0].r, rooms[0].c]] : [[0, 0]] : [[0, 0]]);
    const cells = roomCells.get(owner[r * cols + c]);
    const at = rng.pick(cells);
    grid[at[0]][at[1]].clue = cells.reduce((n, [y, x]) => n + solution[y][x], 0);
  }
  return { instance: { rows, cols, grid, edgeState }, solution };
}

function tamper(solution) {
  const out = solution.map((row) => row.slice());
  const rows = out.length, cols = out[0].length;
  for (let r = 0; r + 1 < rows; r++) for (let c = 0; c + 1 < cols; c++) {
    const cells = [[r, c], [r + 1, c], [r, c + 1], [r + 1, c + 1]];
    const shaded = cells.filter(([y, x]) => out[y][x] === 1);
    if (shaded.length >= 3) {
      const [y, x] = shaded[0];
      out[y][x] = 0;
      return out;
    }
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (out[r][c]) { out[r][c] = 0; return out; }
  }
  return out;
}

module.exports = { ...base, generate, tamper };
