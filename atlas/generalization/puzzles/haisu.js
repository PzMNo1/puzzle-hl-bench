'use strict';

// Generalization generator for Haisu. Same construction idea as the frozen
// generator (random Hamiltonian path plus rooms) but on 6x6..9x9 boards and
// with a wider spread of room counts and clue densities.

const { makeRng } = require('../../lib/rng');
const base = require('../../puzzles/haisu');

function makePath(rng, adjacent, cols) {
  let path = [];
  for (let r = 0; r < adjacent.length / cols; r++) {
    const row = Array.from({ length: cols }, (_, c) => r * cols + c);
    path.push(...(r % 2 ? row.reverse() : row));
  }
  for (let i = 0; i < path.length * 5; i++) {
    if (rng.bool()) path.reverse();
    const next = rng.pick(adjacent[path[0]].filter((cell) => cell !== path[1]));
    const pivot = path.indexOf(next);
    path = path.slice(0, pivot).reverse().concat(path.slice(pivot));
  }
  return path;
}

function makeRegions(rng, adjacent) {
  const regions = adjacent.map((_, i) => [i]);
  const target = rng.range(Math.max(2, Math.floor(adjacent.length / 7)), Math.floor(adjacent.length / 4));
  function smallest(groups) {
    const size = Math.min(...groups.map((group) => group.length));
    return rng.pick(groups.filter((group) => group.length === size));
  }
  while (regions.length > target) {
    const group = smallest(regions);
    regions.splice(regions.indexOf(group), 1);
    const neighbours = new Set(group.flatMap((cell) => adjacent[cell]));
    const touching = regions.filter((other) => other.some((cell) => neighbours.has(cell)));
    if (!touching.length) { regions.push(group); break; }
    smallest(touching).push(...group);
  }
  return regions;
}

function generate(seed) {
  const rng = makeRng(seed);
  const rows = rng.range(6, 9), cols = rng.range(6, 9);
  const adjacent = Array.from({ length: rows * cols }, (_, i) => {
    const cells = [];
    if (i >= cols) cells.push(i - cols);
    if (i + cols < rows * cols) cells.push(i + cols);
    if (i % cols > 0) cells.push(i - 1);
    if (i % cols < cols - 1) cells.push(i + 1);
    return cells;
  });
  const path = makePath(rng, adjacent, cols);
  const regions = makeRegions(rng, adjacent);
  const regionOf = [];
  regions.forEach((cells, id) => cells.forEach((cell) => { regionOf[cell] = id; }));
  const grid = Array.from({ length: rows }, () => Array(cols).fill(null));
  const solution = grid.map((row) => row.slice());
  const visits = regions.map(() => 0);
  const arrows = { [-cols]: '^', [cols]: 'v', [-1]: '<', 1: '>' };
  for (const [i, cell] of path.entries()) {
    const r = Math.floor(cell / cols), c = cell % cols;
    if (i === 0) grid[r][c] = 'S';
    if (i === path.length - 1) grid[r][c] = 'G';
    const prev = path[i - 1];
    if (i === 0 || regionOf[cell] !== regionOf[prev]) visits[regionOf[cell]]++;
    solution[r][c] = i === 0 ? '.' : arrows[prev - cell];
  }
  const clueDensity = rng.float(0.7, 1);
  for (const [id, cells] of regions.entries()) {
    const free = cells.filter((cell) => cell !== path[0] && cell !== path.at(-1));
    if (!free.length || !rng.bool(clueDensity)) continue;
    const cell = rng.pick(free);
    grid[Math.floor(cell / cols)][cell % cols] = visits[id];
  }
  if (!grid.flat().some((v) => typeof v === 'number')) {
    const id = regions.findIndex((cells) => cells.some((cell) => cell !== path[0] && cell !== path.at(-1)));
    const cells = regions[id].filter((cell) => cell !== path[0] && cell !== path.at(-1));
    const cell = rng.pick(cells);
    grid[Math.floor(cell / cols)][cell % cols] = visits[id];
  }
  const edges = {};
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c;
    if (r && regionOf[i] !== regionOf[i - cols]) edges[`h_${r}_${c}`] = true;
    if (c && regionOf[i] !== regionOf[i - 1]) edges[`v_${r}_${c}`] = true;
  }
  return { instance: { rows, cols, grid, edges }, solution };
}

module.exports = { ...base, generate };
