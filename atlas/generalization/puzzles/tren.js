'use strict';

// Generalization generator for Tren. The frozen generator forced 4x4..5x4
// boards, mixed vehicle orientations and at least two distinct clue values.
// Here boards are 5x5..8x8, vehicles may share an orientation, and a random
// subset of vehicles (including multiple cells per vehicle) is clued.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/tren');

function travel(grid, rows, cols, cells) {
  const [r, c] = cells[0];
  const horizontal = cells[1][0] === r;
  const line = horizontal ? grid[r] : grid.map((row) => row[c]);
  const start = horizontal ? c : r;
  let left = start, right = start + cells.length;
  while (line[left - 1] === 0) left--;
  while (line[right] === 0) right++;
  return right - left - cells.length;
}

function generate(seed) {
  const rng = makeRng(seed);
  for (let attempt = 0; attempt < 80; attempt++) {
    const rows = rng.range(5, 8), cols = rng.range(5, 8);
    const placements = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      for (const [dr, dc] of [[0, 1], [1, 0]]) for (const length of [2, 3]) {
        if (r + dr * (length - 1) >= rows || c + dc * (length - 1) >= cols) continue;
        placements.push({ r, c, dr, dc, cells: Array.from({ length }, (_, i) => [r + dr * i, c + dc * i]) });
      }
    }
    const targetArea = Math.round(rows * cols * rng.float(0.2, 0.55));
    const solution = Array.from({ length: rows }, () => Array(cols).fill(0));
    const vehicles = [];
    let covered = 0;
    for (const vehicle of rng.shuffle(placements)) {
      if (covered >= targetArea) break;
      if (vehicle.cells.some(([r, c]) => solution[r][c])) continue;
      vehicles.push(vehicle);
      covered += vehicle.cells.length;
      for (const [r, c] of vehicle.cells) solution[r][c] = vehicles.length;
    }
    if (vehicles.length < 2) continue;
    const clues = {};
    const clueDensity = rng.float(0.4, 0.95);
    for (const vehicle of vehicles) {
      if (!rng.bool(clueDensity)) continue;
      const count = rng.bool(0.2) ? 2 : 1;
      const places = rng.shuffle(vehicle.cells).slice(0, Math.min(count, vehicle.cells.length));
      for (const [r, c] of places) clues[`${r},${c}`] = travel(solution, rows, cols, vehicle.cells);
    }
    if (!Object.keys(clues).length) {
      const vehicle = rng.pick(vehicles);
      const [r, c] = rng.pick(vehicle.cells);
      clues[`${r},${c}`] = travel(solution, rows, cols, vehicle.cells);
    }
    return { instance: { rows, cols, clues }, solution };
  }
  throw new Error('could not construct a Tren board');
}

module.exports = { ...base, generate };
